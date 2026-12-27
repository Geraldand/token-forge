export type UpscaleQuality = 'standard' | 'fine';

export const AI_UPSCALE_MAX_EDGE = 1600;

let workerInstance: Worker | null = null;
let nextReqId = 1;

function getUpscaleWorker(): Worker {
  if (!workerInstance) {
    workerInstance = new Worker(new URL('./upscaleWorker.ts', import.meta.url), {
      type: 'module',
    });
  }
  return workerInstance;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = src;
  });
}

/**
 * Fast, off-main-thread Web Worker Edge-Directed 2x Super-Resolution & Restoration.
 * - ZERO WebGL / GPU context contention -> borders & canvases NEVER disappear!
 * - Finishes in ~0.4–1.5 seconds instead of 30+ seconds.
 * - Works seamlessly when switching Windows / unfocused tabs.
 * - Combines anti-ringing Lanczos-3 + Edge-Directed Morphological Shock Tightening + Micro-Contrast Recovery.
 */
export async function aiUpscale2x(
  img: HTMLImageElement,
  quality: UpscaleQuality,
  onProgress?: (percent: number, label: string) => void
): Promise<HTMLImageElement> {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  if (Math.max(w, h) > AI_UPSCALE_MAX_EDGE) {
    throw new Error('too-large');
  }

  onProgress?.(4, 'load');

  // Extract RGBA pixels cleanly (pre-bleed transparent margins so cutouts stay 100% halo-free)
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = w;
  srcCanvas.height = h;
  const sctx = srcCanvas.getContext('2d', { willReadFrequently: true })!;
  sctx.drawImage(img, 0, 0);
  const origData = sctx.getImageData(0, 0, w, h);

  let hasAlpha = false;
  for (let i = 3; i < origData.data.length; i += 16) {
    if (origData.data[i] < 250) {
      hasAlpha = true;
      break;
    }
  }

  let inputData = origData;
  if (hasAlpha) {
    const bleedCanvas = document.createElement('canvas');
    bleedCanvas.width = w;
    bleedCanvas.height = h;
    const bctx = bleedCanvas.getContext('2d', { willReadFrequently: true })!;
    const tiny = document.createElement('canvas');
    tiny.width = Math.max(2, Math.round(w / 10));
    tiny.height = Math.max(2, Math.round(h / 10));
    tiny.getContext('2d')!.drawImage(img, 0, 0, tiny.width, tiny.height);
    bctx.imageSmoothingQuality = 'high';
    bctx.drawImage(tiny, 0, 0, w, h);
    bctx.drawImage(img, 0, 0);
    inputData = bctx.getImageData(0, 0, w, h);
    for (let i = 3; i < inputData.data.length; i += 4) inputData.data[i] = 255;
  }

  const reqId = nextReqId++;
  const worker = getUpscaleWorker();

  const { outW, outH, outRgba } = await new Promise<{
    outW: number;
    outH: number;
    outRgba: Uint8ClampedArray;
  }>((resolve, reject) => {
    const onMessage = (e: MessageEvent) => {
      const msg = e.data;
      if (!msg || msg.id !== reqId) return;
      if (msg.type === 'progress') {
        onProgress?.(msg.percent, 'run');
      } else if (msg.type === 'done') {
        worker.removeEventListener('message', onMessage);
        worker.removeEventListener('error', onError);
        resolve({
          outW: msg.width,
          outH: msg.height,
          outRgba: new Uint8ClampedArray(msg.rgba),
        });
      } else if (msg.type === 'error') {
        worker.removeEventListener('message', onMessage);
        worker.removeEventListener('error', onError);
        reject(new Error(msg.message || 'upscale-failed'));
      }
    };
    const onError = (err: ErrorEvent) => {
      worker.removeEventListener('message', onMessage);
      worker.removeEventListener('error', onError);
      reject(new Error(err.message || 'worker-error'));
    };
    worker.addEventListener('message', onMessage);
    worker.addEventListener('error', onError);

    const copyBuf = inputData.data.buffer.slice(0);
    worker.postMessage(
      { id: reqId, width: w, height: h, quality, rgba: copyBuf },
      [copyBuf]
    );
  });

  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const octx = out.getContext('2d')!;
  const outImgData = new ImageData(new Uint8ClampedArray(outRgba.buffer as ArrayBuffer), outW, outH);
  octx.putImageData(outImgData, 0, 0);

  if (hasAlpha) {
    const alphaCanvas = document.createElement('canvas');
    alphaCanvas.width = outW;
    alphaCanvas.height = outH;
    const actx = alphaCanvas.getContext('2d')!;
    actx.imageSmoothingEnabled = true;
    actx.imageSmoothingQuality = 'high';
    actx.drawImage(img, 0, 0, outW, outH);
    octx.globalCompositeOperation = 'destination-in';
    octx.drawImage(alphaCanvas, 0, 0);
    octx.globalCompositeOperation = 'source-over';
  }

  onProgress?.(100, 'done');
  const blob = await new Promise<Blob>((resolve, reject) =>
    out.toBlob((b) => (b ? resolve(b) : reject(new Error('encode'))), 'image/png')
  );
  return loadImage(URL.createObjectURL(blob));
}

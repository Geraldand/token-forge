import { applyBilateralDenoise } from './enhance';

export type UpscaleQuality = 'standard' | 'fine';

export const AI_UPSCALE_MAX_EDGE = 1400;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const upscalerCache: Partial<Record<UpscaleQuality, any>> = {};

function modelUrl(quality: UpscaleQuality): string {
  const dir = quality === 'fine' ? 'thick-x2' : 'medium-x2';
  return new URL(`models/${dir}/model.json`, document.baseURI).href;
}

async function getUpscaler(quality: UpscaleQuality) {
  const cached = upscalerCache[quality];
  if (cached) return cached;
  const [{ default: Upscaler }, defModule] = await Promise.all([
    import('upscaler'),
    quality === 'fine'
      ? import('@upscalerjs/esrgan-thick/2x')
      : import('@upscalerjs/esrgan-medium/2x'),
  ]);
  const base = (defModule as { default: Record<string, unknown> }).default;
  const upscaler = new Upscaler({
    // use the model files that ship inside this app (works offline, no CDN)
    model: { ...base, path: modelUrl(quality) } as never,
  });
  upscalerCache[quality] = upscaler;
  return upscaler;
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
 * Real neural super-resolution (ESRGAN-family network running locally in the browser via TensorFlow.js).
 * It re-synthesises plausible detail instead of just sharpening, so blurry regions and JPEG blocks get cleaner.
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

  onProgress?.(2, 'load');

  // 1. split colour / alpha so transparent cut-outs keep clean edges
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = w;
  srcCanvas.height = h;
  const sctx = srcCanvas.getContext('2d', { willReadFrequently: true })!;
  sctx.drawImage(img, 0, 0);
  const srcData = sctx.getImageData(0, 0, w, h);
  let hasAlpha = false;
  for (let i = 3; i < srcData.data.length; i += 16) {
    if (srcData.data[i] < 250) {
      hasAlpha = true;
      break;
    }
  }

  const colourCanvas = document.createElement('canvas');
  colourCanvas.width = w;
  colourCanvas.height = h;
  const cctx = colourCanvas.getContext('2d', { willReadFrequently: true })!;
  if (hasAlpha) {
    // bleed neighbouring colours under transparent pixels so no dark fringe is learned by the network
    const tiny = document.createElement('canvas');
    tiny.width = Math.max(2, Math.round(w / 12));
    tiny.height = Math.max(2, Math.round(h / 12));
    const tctx = tiny.getContext('2d')!;
    tctx.drawImage(img, 0, 0, tiny.width, tiny.height);
    cctx.imageSmoothingQuality = 'high';
    cctx.drawImage(tiny, 0, 0, w, h);
  }
  cctx.drawImage(img, 0, 0);

  // 2. gentle pre-clean of compression blocks
  const colourData = cctx.getImageData(0, 0, w, h);
  for (let i = 3; i < colourData.data.length; i += 4) colourData.data[i] = 255;
  applyBilateralDenoise(colourData, 22);
  cctx.putImageData(colourData, 0, 0);

  // 3. neural 2x
  onProgress?.(6, 'model');
  const upscaler = await getUpscaler(quality);
  const resultUrl: string = await upscaler.upscale(colourCanvas, {
    patchSize: quality === 'fine' ? 48 : 64,
    padding: 4,
    awaitNextFrame: true,
    progress: (amount: number) => onProgress?.(8 + Math.round(amount * 88), 'run'),
  });
  const upImg = await loadImage(resultUrl);

  // 4. recombine alpha
  const out = document.createElement('canvas');
  out.width = w * 2;
  out.height = h * 2;
  const octx = out.getContext('2d')!;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(upImg, 0, 0, out.width, out.height);
  if (hasAlpha) {
    const alphaCanvas = document.createElement('canvas');
    alphaCanvas.width = out.width;
    alphaCanvas.height = out.height;
    const actx = alphaCanvas.getContext('2d')!;
    actx.imageSmoothingQuality = 'high';
    actx.drawImage(img, 0, 0, out.width, out.height);
    octx.globalCompositeOperation = 'destination-in';
    octx.drawImage(alphaCanvas, 0, 0);
    octx.globalCompositeOperation = 'source-over';
  }

  onProgress?.(99, 'done');
  const blob = await new Promise<Blob>((resolve, reject) =>
    out.toBlob((b) => (b ? resolve(b) : reject(new Error('encode'))), 'image/png')
  );
  return loadImage(URL.createObjectURL(blob));
}

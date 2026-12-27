import { clamp } from './noise';

export interface MaskDimensions {
  width: number;
  height: number;
}

/**
 * Computes optimal working resolution for cutout masks (capped at 1280px longest edge for crisp edges & smooth brushing).
 */
export function getMaskDimensions(imgWidth: number, imgHeight: number): MaskDimensions {
  const maxDim = 1280;
  if (imgWidth <= maxDim && imgHeight <= maxDim) {
    return { width: imgWidth, height: imgHeight };
  }
  const ratio = Math.min(maxDim / imgWidth, maxDim / imgHeight);
  return {
    width: Math.max(1, Math.round(imgWidth * ratio)),
    height: Math.max(1, Math.round(imgHeight * ratio)),
  };
}

/**
 * Creates a fresh solid white cutout mask canvas (all pixels visible).
 */
export function createFullMaskCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  return canvas;
}

/**
 * Creates an empty transparent canvas (used for Pop-Out brush mask).
 */
export function createEmptyMaskCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/**
 * Clones a canvas so we can snapshot it into Undo/Redo history.
 */
export function cloneCanvas(source: HTMLCanvasElement): HTMLCanvasElement {
  const copy = document.createElement('canvas');
  copy.width = source.width;
  copy.height = source.height;
  const ctx = copy.getContext('2d')!;
  ctx.drawImage(source, 0, 0);
  return copy;
}

/**
 * Checks whether an uploaded image already contains meaningful transparency (e.g. a transparent PNG/WEBP cutout).
 */
export function detectImageHasTransparency(img: HTMLImageElement): boolean {
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, size, size);
  const data = ctx.getImageData(0, 0, size, size).data;

  let transparentPixels = 0;
  const total = size * size;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 220) transparentPixels++;
  }
  return transparentPixels / total > 0.04;
}

/**
 * Renders the source image scaled to mask dimensions and returns its ImageData.
 */
export function getImageDataAtMaskSize(
  img: HTMLImageElement,
  width: number,
  height: number
): ImageData {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, width, height);
  return ctx.getImageData(0, 0, width, height);
}

/**
 * Smoothly feathers the alpha channel of a mask canvas to eliminate jagged cutout edges.
 */
function featherMaskAlpha(
  maskImgData: ImageData,
  width: number,
  height: number,
  passes = 1
): void {
  const data = maskImgData.data;
  const alpha = new Uint8Array(width * height);
  const next = new Uint8Array(width * height);

  for (let i = 0; i < width * height; i++) {
    alpha[i] = data[i * 4 + 3];
  }

  for (let p = 0; p < passes; p++) {
    for (let y = 1; y < height - 1; y++) {
      const row = y * width;
      for (let x = 1; x < width - 1; x++) {
        const idx = row + x;
        const sum =
          alpha[idx] * 4 +
          alpha[idx - 1] * 2 +
          alpha[idx + 1] * 2 +
          alpha[idx - width] * 2 +
          alpha[idx + width] * 2 +
          alpha[idx - width - 1] +
          alpha[idx - width + 1] +
          alpha[idx + width - 1] +
          alpha[idx + width + 1];
        next[idx] = Math.round(sum / 16);
      }
    }
    alpha.set(next);
  }

  for (let i = 0; i < width * height; i++) {
    data[i * 4] = 255;
    data[i * 4 + 1] = 255;
    data[i * 4 + 2] = 255;
    data[i * 4 + 3] = alpha[i];
  }
}

/**
 * Fast, background-safe AI One-Click Background Removal powered by @imgly/background-removal.
 * Uses isnet_fp16 (2x faster), pre-scales input to mask resolution (max 1024px), prefers GPU
 * with automatic multi-threaded WASM Worker fallback, and streams smooth 0-100% progress.
 */
export async function removeBackgroundAI(
  img: HTMLImageElement,
  maskWidth: number,
  maskHeight: number,
  onProgress?: (label: string, percent: number) => void
): Promise<HTMLCanvasElement> {
  onProgress?.('準備圖片與啟動 AI 引擎...', 4);

  // Pre-scale input cleanly to max 1024px (matches mask resolution -> up to 4x faster encoding & inference!)
  const maxIn = 1024;
  const scale = Math.min(1, maxIn / Math.max(img.naturalWidth, img.naturalHeight));
  const inW = Math.max(1, Math.round(img.naturalWidth * scale));
  const inH = Math.max(1, Math.round(img.naturalHeight * scale));

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = inW;
  srcCanvas.height = inH;
  const sctx = srcCanvas.getContext('2d')!;
  sctx.imageSmoothingEnabled = true;
  sctx.imageSmoothingQuality = 'high';
  sctx.drawImage(img, 0, 0, inW, inH);

  const inputBlob = await new Promise<Blob>((resolve, reject) => {
    srcCanvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('無法轉換圖片資料'))),
      'image/png'
    );
  });

  onProgress?.('載入 AI 模型...', 10);
  const { removeBackground } = await import('@imgly/background-removal');

  let currentPct = 10;
  let inferTick: number | null = null;
  const startInferTicker = () => {
    if (inferTick !== null) return;
    inferTick = window.setInterval(() => {
      if (currentPct < 94) {
        currentPct = Math.min(94, currentPct + (currentPct < 80 ? 3 : 1));
        onProgress?.('AI 精準辨識主體邊緣中...', currentPct);
      }
    }, 350);
  };
  const stopInferTicker = () => {
    if (inferTick !== null) {
      window.clearInterval(inferTick);
      inferTick = null;
    }
  };

  const runWithDevice = (device: 'gpu' | 'cpu') =>
    removeBackground(inputBlob, {
      model: 'isnet_fp16',
      device,
      proxyToWorker: true,
      output: { format: 'image/png' },
      progress: (key: string, current: number, total: number) => {
        const ratio = total > 0 ? clamp(current / total, 0, 1) : 0.5;
        if (key.includes('fetch')) {
          const pct = Math.max(currentPct, Math.min(62, 10 + Math.round(ratio * 52)));
          currentPct = pct;
          onProgress?.('下載快取 AI 模型...', pct);
        } else {
          const pct = Math.max(currentPct, 64 + Math.round(ratio * 30));
          currentPct = pct;
          onProgress?.('AI 精準辨識主體邊緣中...', pct);
          startInferTicker();
        }
      },
    });

  let resultBlob: Blob;
  try {
    // Prefer hardware WebGPU when available; fall back smoothly to multi-threaded WASM CPU Worker
    const hasWebGpu = typeof navigator !== 'undefined' && 'gpu' in navigator;
    if (hasWebGpu) {
      try {
        resultBlob = await runWithDevice('gpu');
      } catch {
        currentPct = Math.max(currentPct, 64);
        onProgress?.('切換多執行緒引擎辨識中...', currentPct);
        startInferTicker();
        resultBlob = await runWithDevice('cpu');
      }
    } else {
      resultBlob = await runWithDevice('cpu');
    }
  } finally {
    stopInferTicker();
  }

  onProgress?.('套用去背遮罩...', 97);

  const resultUrl = URL.createObjectURL(resultBlob);
  try {
    const outImg = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = resultUrl;
    });

    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = maskWidth;
    maskCanvas.height = maskHeight;
    const mctx = maskCanvas.getContext('2d')!;
    mctx.imageSmoothingEnabled = true;
    mctx.imageSmoothingQuality = 'high';
    mctx.drawImage(outImg, 0, 0, maskWidth, maskHeight);

    mctx.globalCompositeOperation = 'source-in';
    mctx.fillStyle = '#ffffff';
    mctx.fillRect(0, 0, maskWidth, maskHeight);
    mctx.globalCompositeOperation = 'source-over';

    onProgress?.('AI 去背完成', 100);
    return maskCanvas;
  } finally {
    URL.revokeObjectURL(resultUrl);
  }
}

/**
 * Instant Zero-Network Smart Auto Cutout:
 * Samples border perimeter colors and runs edge-aware multi-seed flood-fill to strip background cleanly in <40ms.
 */
export function removeBackgroundAutoLocal(
  img: HTMLImageElement,
  maskWidth: number,
  maskHeight: number,
  tolerance = 38,
  feather = true
): HTMLCanvasElement {
  const imgData = getImageDataAtMaskSize(img, maskWidth, maskHeight);
  const src = imgData.data;
  const total = maskWidth * maskHeight;

  // Compute simple Sobel gradient magnitude to resist crossing crisp character outlines
  const grad = new Uint8Array(total);
  for (let y = 1; y < maskHeight - 1; y++) {
    const row = y * maskWidth;
    for (let x = 1; x < maskWidth - 1; x++) {
      const idx = row + x;
      const iL = (idx - 1) * 4;
      const iR = (idx + 1) * 4;
      const iU = (idx - maskWidth) * 4;
      const iD = (idx + maskWidth) * 4;

      const gx =
        Math.abs(src[iR] - src[iL]) +
        Math.abs(src[iR + 1] - src[iL + 1]) +
        Math.abs(src[iR + 2] - src[iL + 2]);
      const gy =
        Math.abs(src[iD] - src[iU]) +
        Math.abs(src[iD + 1] - src[iU + 1]) +
        Math.abs(src[iD + 2] - src[iU + 2]);
      grad[idx] = clamp((gx + gy) >> 2, 0, 255);
    }
  }

  const visited = new Uint8Array(total);
  const removed = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  // Seed flood fill from all 4 outer borders
  const pushSeed = (x: number, y: number) => {
    const idx = y * maskWidth + x;
    if (!visited[idx]) {
      visited[idx] = 1;
      removed[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < maskWidth; x++) {
    pushSeed(x, 0);
    pushSeed(x, maskHeight - 1);
  }
  for (let y = 1; y < maskHeight - 1; y++) {
    pushSeed(0, y);
    pushSeed(maskWidth - 1, y);
  }

  // Average corner background reference colors
  const cornerCoords = [
    [2, 2],
    [maskWidth - 3, 2],
    [2, maskHeight - 3],
    [maskWidth - 3, maskHeight - 3],
  ];
  const refColors = cornerCoords.map(([cx, cy]) => {
    const i = (clamp(cy, 0, maskHeight - 1) * maskWidth + clamp(cx, 0, maskWidth - 1)) * 4;
    return [src[i], src[i + 1], src[i + 2]];
  });

  const colorLimit = tolerance * 2.6;
  const localStepLimit = Math.max(18, tolerance * 0.95);
  const edgeStop = 42 + tolerance * 0.45;

  while (head < tail) {
    const curr = queue[head++];
    const cx = curr % maskWidth;
    const cy = (curr - cx) / maskWidth;
    const ci = curr * 4;
    const cr = src[ci];
    const cg = src[ci + 1];
    const cb = src[ci + 2];

    const neighbors = [
      cx > 0 ? curr - 1 : -1,
      cx < maskWidth - 1 ? curr + 1 : -1,
      cy > 0 ? curr - maskWidth : -1,
      cy < maskHeight - 1 ? curr + maskWidth : -1,
    ];

    for (let k = 0; k < 4; k++) {
      const nIdx = neighbors[k];
      if (nIdx < 0 || visited[nIdx]) continue;
      visited[nIdx] = 1;

      const ni = nIdx * 4;
      if (src[ni + 3] < 20) {
        removed[nIdx] = 1;
        queue[tail++] = nIdx;
        continue;
      }

      const nr = src[ni];
      const ng = src[ni + 1];
      const nb = src[ni + 2];

      // Compare to immediate neighbor (allows smooth background gradients!)
      const localDiff =
        Math.abs(nr - cr) * 0.35 + Math.abs(ng - cg) * 0.45 + Math.abs(nb - cb) * 0.2;

      // Compare to closest corner background reference color
      let minRefDiff = 9999;
      for (let c = 0; c < refColors.length; c++) {
        const ref = refColors[c];
        const d = Math.sqrt(
          (nr - ref[0]) * (nr - ref[0]) +
            (ng - ref[1]) * (ng - ref[1]) +
            (nb - ref[2]) * (nb - ref[2])
        );
        if (d < minRefDiff) minRefDiff = d;
      }

      if (minRefDiff <= colorLimit && localDiff <= localStepLimit && grad[nIdx] < edgeStop) {
        removed[nIdx] = 1;
        queue[tail++] = nIdx;
      }
    }
  }

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = maskWidth;
  maskCanvas.height = maskHeight;
  const mctx = maskCanvas.getContext('2d')!;
  const out = mctx.createImageData(maskWidth, maskHeight);

  for (let i = 0; i < total; i++) {
    const o = i * 4;
    out.data[o] = 255;
    out.data[o + 1] = 255;
    out.data[o + 2] = 255;
    out.data[o + 3] = removed[i] ? 0 : 255;
  }

  if (feather) {
    featherMaskAlpha(out, maskWidth, maskHeight, 2);
  }
  mctx.putImageData(out, 0, 0);
  return maskCanvas;
}

/**
 * Magic Wand background eraser: clicks at (startX, startY) in mask coordinates and removes matching color region.
 */
export function magicWandErase(
  img: HTMLImageElement,
  maskCanvas: HTMLCanvasElement,
  startX: number,
  startY: number,
  tolerance = 32,
  contiguous = true,
  feather = true
): void {
  const width = maskCanvas.width;
  const height = maskCanvas.height;
  const sx = clamp(Math.round(startX), 0, width - 1);
  const sy = clamp(Math.round(startY), 0, height - 1);

  const imgData = getImageDataAtMaskSize(img, width, height);
  const src = imgData.data;
  const mctx = maskCanvas.getContext('2d')!;
  const maskData = mctx.getImageData(0, 0, width, height);
  const md = maskData.data;

  const startIdx = sy * width + sx;
  const si = startIdx * 4;
  const targetR = src[si];
  const targetG = src[si + 1];
  const targetB = src[si + 2];
  const maxDist = tolerance * 2.8;

  const colorMatches = (pixelIdx: number): boolean => {
    const i = pixelIdx * 4;
    const dr = src[i] - targetR;
    const dg = src[i + 1] - targetG;
    const db = src[i + 2] - targetB;
    return Math.sqrt(dr * dr + dg * dg + db * db) <= maxDist;
  };

  const total = width * height;
  if (!contiguous) {
    for (let idx = 0; idx < total; idx++) {
      if (colorMatches(idx)) {
        md[idx * 4 + 3] = 0;
      }
    }
  } else {
    const visited = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    visited[startIdx] = 1;
    queue[tail++] = startIdx;

    while (head < tail) {
      const curr = queue[head++];
      md[curr * 4 + 3] = 0;
      const cx = curr % width;
      const cy = (curr - cx) / width;

      const neighbors = [
        cx > 0 ? curr - 1 : -1,
        cx < width - 1 ? curr + 1 : -1,
        cy > 0 ? curr - width : -1,
        cy < height - 1 ? curr + width : -1,
      ];

      for (let k = 0; k < 4; k++) {
        const nIdx = neighbors[k];
        if (nIdx < 0 || visited[nIdx]) continue;
        visited[nIdx] = 1;
        if (md[nIdx * 4 + 3] > 0 && colorMatches(nIdx)) {
          queue[tail++] = nIdx;
        }
      }
    }
  }

  if (feather) {
    featherMaskAlpha(maskData, width, height, 1);
  }
  mctx.putImageData(maskData, 0, 0);
}

/**
 * Paints a smooth soft-edged circular brush stroke onto a mask canvas.
 * mode = 'erase' removes alpha (destination-out), 'restore' adds white alpha (source-over).
 */
export function paintMaskStroke(
  maskCanvas: HTMLCanvasElement,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  radius: number,
  hardness: number, // 0.1 to 1.0
  mode: 'erase' | 'restore'
): void {
  const ctx = maskCanvas.getContext('2d')!;
  const dx = toX - fromX;
  const dy = toY - fromY;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const step = Math.max(1, radius * 0.22);
  const steps = Math.max(1, Math.ceil(dist / step));

  ctx.save();
  ctx.globalCompositeOperation = mode === 'erase' ? 'destination-out' : 'source-over';

  const innerR = clamp(radius * hardness * 0.85, 0, radius * 0.96);

  for (let i = 0; i <= steps; i++) {
    const t = steps === 0 ? 1 : i / steps;
    const x = fromX + dx * t;
    const y = fromY + dy * t;

    const grad = ctx.createRadialGradient(x, y, innerR, x, y, Math.max(1, radius));
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1, radius), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Fast stamp-based brush (pre-rendered soft stamp + drawImage = constant cost,
// independent of image size and CPU speed)
// ---------------------------------------------------------------------------
const stampCache = new Map<string, HTMLCanvasElement>();

function getStamp(radius: number, hardness: number): HTMLCanvasElement {
  const r = Math.max(1, Math.min(320, Math.round(radius * 2) / 2));
  const key = `${r}_${Math.round(hardness * 20)}`;
  const cached = stampCache.get(key);
  if (cached) return cached;

  const size = Math.ceil(r * 2) + 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const mid = size / 2;
  const inner = clamp(r * hardness * 0.92, 0, r - 0.5);
  const g = ctx.createRadialGradient(mid, mid, inner, mid, mid, r);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  if (stampCache.size > 60) {
    const first = stampCache.keys().next().value;
    if (first) stampCache.delete(first);
  }
  stampCache.set(key, c);
  return c;
}

export function paintMaskStrokeFast(
  maskCanvas: HTMLCanvasElement,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  radius: number,
  hardness: number,
  mode: 'erase' | 'restore'
): void {
  const ctx = maskCanvas.getContext('2d')!;
  const stamp = getStamp(radius, hardness);
  const half = stamp.width / 2;
  const dx = toX - fromX;
  const dy = toY - fromY;
  const dist = Math.hypot(dx, dy);
  const step = Math.max(0.75, radius * 0.2);
  const n = Math.max(1, Math.ceil(dist / step));

  ctx.globalCompositeOperation = mode === 'erase' ? 'destination-out' : 'source-over';
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    ctx.drawImage(stamp, fromX + dx * t - half, fromY + dy * t - half);
  }
  ctx.globalCompositeOperation = 'source-over';
}

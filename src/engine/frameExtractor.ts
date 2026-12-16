import { clamp } from './noise';

/**
 * Strips solid/outer exterior background from a canvas by running border-seeded flood-fill
 * from the 4 outer edges inward (useful before extracting a ring from a JPG or noisy token).
 */
export function stripOuterBackground(canvas: HTMLCanvasElement, tolerance = 34): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const total = w * h;

  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  // Sample 4 corner reference colors
  const corners = [
    [1, 1],
    [w - 2, 1],
    [1, h - 2],
    [w - 2, h - 2],
  ].map(([x, y]) => {
    const i = (y * w + x) * 4;
    return [d[i], d[i + 1], d[i + 2], d[i + 3]];
  });

  const maxDist = tolerance * 2.7;

  const matchesOuter = (idx: number): boolean => {
    const i = idx * 4;
    if (d[i + 3] < 24) return true;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    for (let c = 0; c < corners.length; c++) {
      const ref = corners[c];
      if (ref[3] < 24) continue;
      const dist = Math.hypot(r - ref[0], g - ref[1], b - ref[2]);
      if (dist <= maxDist) return true;
    }
    return false;
  };

  const push = (x: number, y: number) => {
    const idx = y * w + x;
    if (!visited[idx] && matchesOuter(idx)) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    push(0, y);
    push(w - 1, y);
  }

  while (head < tail) {
    const curr = queue[head++];
    d[curr * 4 + 3] = 0;
    const cx = curr % w;
    const cy = (curr - cx) / w;

    if (cx > 0) push(cx - 1, cy);
    if (cx < w - 1) push(cx + 1, cy);
    if (cy > 0) push(cx, cy - 1);
    if (cy < h - 1) push(cx, cy + 1);
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Magic wand erase directly on a working RGBA canvas (for removing overlapping ears/weapons/BG in Ring Extractor).
 */
export function wandEraseCanvas(
  canvas: HTMLCanvasElement,
  startX: number,
  startY: number,
  tolerance = 34
): void {
  const w = canvas.width;
  const h = canvas.height;
  const sx = clamp(Math.round(startX), 0, w - 1);
  const sy = clamp(Math.round(startY), 0, h - 1);

  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const startIdx = sy * w + sx;
  const si = startIdx * 4;
  if (d[si + 3] < 10) return;

  const tr = d[si];
  const tg = d[si + 1];
  const tb = d[si + 2];
  const maxDist = tolerance * 2.8;

  const total = w * h;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  visited[startIdx] = 1;
  queue[tail++] = startIdx;

  while (head < tail) {
    const curr = queue[head++];
    d[curr * 4 + 3] = 0;
    const cx = curr % w;
    const cy = (curr - cx) / w;
    const nbs = [
      cx > 0 ? curr - 1 : -1,
      cx < w - 1 ? curr + 1 : -1,
      cy > 0 ? curr - w : -1,
      cy < h - 1 ? curr + w : -1,
    ];
    for (let k = 0; k < 4; k++) {
      const ni = nbs[k];
      if (ni < 0 || visited[ni]) continue;
      visited[ni] = 1;
      const p = ni * 4;
      if (d[p + 3] > 10 && Math.hypot(d[p] - tr, d[p + 1] - tg, d[p + 2] - tb) <= maxDist) {
        queue[tail++] = ni;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Extracts ONLY the circular border ring from a prepared token canvas or image by punching out the interior
 * inside `innerFrac` and trimming beyond `outerTrim`, returning a crisp 1024x1024 transparent PNG.
 */
export async function extractRingFromSource(
  source: HTMLCanvasElement | HTMLImageElement,
  innerFrac = 0.88,
  outerTrim = 0.995,
  featherPx = 1.2
): Promise<HTMLImageElement> {
  const srcW = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const srcH = source instanceof HTMLImageElement ? source.naturalHeight : source.height;

  // Detect tight bounding box of opaque pixels so off-center frames center cleanly
  const probeSize = Math.min(256, Math.max(srcW, srcH));
  const probe = document.createElement('canvas');
  probe.width = probeSize;
  probe.height = probeSize;
  const pctx = probe.getContext('2d')!;
  pctx.drawImage(source, 0, 0, probeSize, probeSize);
  const pData = pctx.getImageData(0, 0, probeSize, probeSize).data;

  let minX = probeSize;
  let minY = probeSize;
  let maxX = 0;
  let maxY = 0;
  let foundOpaque = false;

  for (let y = 0; y < probeSize; y++) {
    for (let x = 0; x < probeSize; x++) {
      if (pData[(y * probeSize + x) * 4 + 3] > 50) {
        foundOpaque = true;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const sx = foundOpaque ? (minX / probeSize) * srcW : 0;
  const sy = foundOpaque ? (minY / probeSize) * srcH : 0;
  const sw = foundOpaque ? ((maxX - minX + 1) / probeSize) * srcW : srcW;
  const sh = foundOpaque ? ((maxY - minY + 1) / probeSize) * srcH : srcH;

  const outSize = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = outSize;
  canvas.height = outSize;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, outSize, outSize);

  const imgData = ctx.getImageData(0, 0, outSize, outSize);
  const data = imgData.data;
  const half = outSize * 0.5;
  const outerR = half * clamp(outerTrim, 0.8, 1.0);
  const innerR = outerR * clamp(innerFrac, 0.5, 0.97);
  const f = Math.max(0.5, featherPx);

  for (let y = 0; y < outSize; y++) {
    const dy = y + 0.5 - half;
    for (let x = 0; x < outSize; x++) {
      const dx = x + 0.5 - half;
      const dist = Math.hypot(dx, dy);
      const aOut = clamp((outerR + f * 0.5 - dist) / f, 0, 1);
      const aIn = clamp((dist - (innerR - f * 0.5)) / f, 0, 1);
      const mask = aOut * aIn;
      const idx = (y * outSize + x) * 4 + 3;
      data[idx] = Math.round(data[idx] * mask);
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const url = canvas.toDataURL('image/png');
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const outImg = new Image();
    outImg.onload = () => resolve(outImg);
    outImg.onerror = reject;
    outImg.src = url;
  });
}

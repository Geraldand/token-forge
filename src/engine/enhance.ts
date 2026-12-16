import { clamp } from './noise';

/**
 * Edge-preserving Bilateral / Surface Denoise:
 * Removes JPEG compression blocks and grainy blur while keeping crisp art outlines intact.
 */
export function applyBilateralDenoise(imgData: ImageData, strength: number): void {
  if (strength <= 1) return;
  const { width, height, data } = imgData;
  const src = new Uint8ClampedArray(data);
  const sigmaColor = 14 + (strength / 100) * 34;
  const invTwoSigmaSq = 1 / (2 * sigmaColor * sigmaColor);
  const mix = clamp(strength / 100, 0, 1);

  for (let y = 1; y < height - 1; y++) {
    const row = y * width;
    for (let x = 1; x < width - 1; x++) {
      const i = (row + x) * 4;
      if (src[i + 3] === 0) continue;

      const cr = src[i];
      const cg = src[i + 1];
      const cb = src[i + 2];

      let wrSum = 1.0;
      let rAcc = cr;
      let gAcc = cg;
      let bAcc = cb;

      for (let dy = -1; dy <= 1; dy++) {
        const nRow = (y + dy) * width;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const ni = (nRow + x + dx) * 4;
          if (src[ni + 3] < 20) continue;

          const dr = src[ni] - cr;
          const dg = src[ni + 1] - cg;
          const db = src[ni + 2] - cb;
          const distSq = dr * dr + dg * dg + db * db;
          const spatial = dx === 0 || dy === 0 ? 0.75 : 0.5;
          const w = spatial * Math.exp(-distSq * invTwoSigmaSq);

          rAcc += src[ni] * w;
          gAcc += src[ni + 1] * w;
          bAcc += src[ni + 2] * w;
          wrSum += w;
        }
      }

      const nr = rAcc / wrSum;
      const ng = gAcc / wrSum;
      const nb = bAcc / wrSum;

      data[i] = clamp(cr + (nr - cr) * mix, 0, 255);
      data[i + 1] = clamp(cg + (ng - cg) * mix, 0, 255);
      data[i + 2] = clamp(cb + (nb - cb) * mix, 0, 255);
    }
  }
}

/**
 * Natural Luminance Clarity (Halo-free Soft Detail Enhancement):
 * Enhances mid-frequency structure & painterly micro-contrast in luminance only,
 * using soft overshoot clamping so edges look cleaner & clearer without harsh sharpening halos.
 */
export function applyNaturalClarity(imgData: ImageData, amount: number): void {
  if (amount <= 1) return;
  const { width, height, data } = imgData;
  const total = width * height;
  const lum = new Float32Array(total);
  const blurH = new Float32Array(total);
  const blurV = new Float32Array(total);

  for (let i = 0; i < total; i++) {
    const p = i * 4;
    lum[i] = data[p] * 0.299 + data[p + 1] * 0.587 + data[p + 2] * 0.114;
  }

  // Fast 5-tap separable Gaussian blur (radius 2) for natural mid-scale detail separation
  const k0 = 0.375;
  const k1 = 0.25;
  const k2 = 0.0625;

  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      const xm2 = Math.max(0, x - 2);
      const xm1 = Math.max(0, x - 1);
      const xp1 = Math.min(width - 1, x + 1);
      const xp2 = Math.min(width - 1, x + 2);
      blurH[row + x] =
        lum[row + xm2] * k2 +
        lum[row + xm1] * k1 +
        lum[row + x] * k0 +
        lum[row + xp1] * k1 +
        lum[row + xp2] * k2;
    }
  }

  for (let y = 0; y < height; y++) {
    const ym2 = Math.max(0, y - 2) * width;
    const ym1 = Math.max(0, y - 1) * width;
    const y0 = y * width;
    const yp1 = Math.min(height - 1, y + 1) * width;
    const yp2 = Math.min(height - 1, y + 2) * width;
    for (let x = 0; x < width; x++) {
      blurV[y0 + x] =
        blurH[ym2 + x] * k2 +
        blurH[ym1 + x] * k1 +
        blurH[y0 + x] * k0 +
        blurH[yp1 + x] * k1 +
        blurH[yp2 + x] * k2;
    }
  }

  const gain = (amount / 100) * 1.1;
  const maxDelta = 26; // Soft limit prevents white/black halos around sharp lines!

  for (let i = 0; i < total; i++) {
    const p = i * 4;
    if (data[p + 3] === 0) continue;

    const rawDetail = lum[i] - blurV[i];
    // Ignore tiny micro-noise (< 1.5) and soft-compress extreme high-contrast edges (tanh rolloff)
    if (Math.abs(rawDetail) < 1.2) continue;
    const boosted = Math.tanh((rawDetail * gain) / maxDelta) * maxDelta;

    // Protect deep blacks and bright highlights from clipping
    const lNorm = lum[i] / 255;
    const midtoneWeight = 4 * lNorm * (1 - lNorm) * 0.75 + 0.25;
    const delta = boosted * midtoneWeight;

    data[p] = clamp(data[p] + delta, 0, 255);
    data[p + 1] = clamp(data[p + 1] + delta, 0, 255);
    data[p + 2] = clamp(data[p + 2] + delta, 0, 255);
  }
}

/**
 * 2x Edge-Directed Quality Upscale & Restoration:
 * Smoothly upscales low-resolution / compressed TRPG art or custom borders to 2x resolution
 * with bilateral de-blocking + halo-free natural detail reconstruction.
 */
export async function upscaleImage2x(img: HTMLImageElement): Promise<HTMLImageElement> {
  const maxDim = 2048;
  const srcW = img.naturalWidth;
  const srcH = img.naturalHeight;
  let targetW = srcW * 2;
  let targetH = srcH * 2;

  if (targetW > maxDim || targetH > maxDim) {
    const ratio = Math.min(maxDim / targetW, maxDim / targetH);
    targetW = Math.max(srcW, Math.round(targetW * ratio));
    targetH = Math.max(srcH, Math.round(targetH * ratio));
  }

  // Step 1: Pre-clean source compression artifacts gently before upscaling
  const preCanvas = document.createElement('canvas');
  preCanvas.width = srcW;
  preCanvas.height = srcH;
  const preCtx = preCanvas.getContext('2d')!;
  preCtx.drawImage(img, 0, 0);
  const preData = preCtx.getImageData(0, 0, srcW, srcH);
  applyBilateralDenoise(preData, 32);
  preCtx.putImageData(preData, 0, 0);

  // Step 2: High-quality two-stage progressive interpolation (1.41x -> 2x) reduces aliasing & blockiness
  const midW = Math.round((srcW + targetW) * 0.5);
  const midH = Math.round((srcH + targetH) * 0.5);
  const midCanvas = document.createElement('canvas');
  midCanvas.width = midW;
  midCanvas.height = midH;
  const midCtx = midCanvas.getContext('2d')!;
  midCtx.imageSmoothingEnabled = true;
  midCtx.imageSmoothingQuality = 'high';
  midCtx.drawImage(preCanvas, 0, 0, midW, midH);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = targetW;
  outCanvas.height = targetH;
  const outCtx = outCanvas.getContext('2d')!;
  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';
  outCtx.drawImage(midCanvas, 0, 0, targetW, targetH);

  // Step 3: Post-upscale bilateral edge tightening + natural halo-free clarity
  const outData = outCtx.getImageData(0, 0, targetW, targetH);
  applyBilateralDenoise(outData, 24);
  applyNaturalClarity(outData, 42);
  outCtx.putImageData(outData, 0, 0);

  const dataUrl = outCanvas.toDataURL('image/png');
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const res = new Image();
    res.onload = () => resolve(res);
    res.onerror = reject;
    res.src = dataUrl;
  });
}

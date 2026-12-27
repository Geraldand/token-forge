// Off-Main-Thread Edge-Directed 2x Super-Resolution & Artifact Restoration Worker
// Zero WebGL contention -> ZERO UI freeze, ZERO GPU context loss / border disappearing!

interface UpscaleRequest {
  id: number;
  width: number;
  height: number;
  quality: 'standard' | 'fine';
  rgba: ArrayBuffer;
}

const clamp255 = (v: number): number => (v < 0 ? 0 : v > 255 ? 255 : v);

function sinc(x: number): number {
  if (Math.abs(x) < 1e-6) return 1;
  const px = Math.PI * x;
  return Math.sin(px) / px;
}

function lanczos3(x: number): number {
  const ax = Math.abs(x);
  if (ax >= 3) return 0;
  return sinc(ax) * sinc(ax / 3);
}

/** Fast LUT bilateral de-block filter on source RGB (preserves crisp linework!) */
function bilateralDeblock(src: Uint8ClampedArray, w: number, h: number, strength: number): Uint8ClampedArray {
  if (strength <= 1) return new Uint8ClampedArray(src);
  const out = new Uint8ClampedArray(src);
  const sigma = 12 + (strength / 100) * 28;
  const invTwoSigmaSq = 1 / (2 * sigma * sigma);
  const mix = Math.min(1, strength / 100);
  const lut = new Float32Array(512);
  for (let k = 0; k < 512; k++) lut[k] = Math.exp(-(k * 32) * invTwoSigmaSq);

  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const i = (row + x) * 4;
      const cr = src[i];
      const cg = src[i + 1];
      const cb = src[i + 2];
      let wSum = 1;
      let rAcc = cr;
      let gAcc = cg;
      let bAcc = cb;

      for (let dy = -1; dy <= 1; dy++) {
        const nRow = (y + dy) * w;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const ni = (nRow + x + dx) * 4;
          const dr = src[ni] - cr;
          const dg = src[ni + 1] - cg;
          const db = src[ni + 2] - cb;
          const bin = (dr * dr + dg * dg + db * db) >> 5;
          const weight = (dx === 0 || dy === 0 ? 0.75 : 0.5) * (bin < 512 ? lut[bin] : 0);
          rAcc += src[ni] * weight;
          gAcc += src[ni + 1] * weight;
          bAcc += src[ni + 2] * weight;
          wSum += weight;
        }
      }
      const invW = 1 / wSum;
      out[i] = clamp255(cr + (rAcc * invW - cr) * mix);
      out[i + 1] = clamp255(cg + (gAcc * invW - cg) * mix);
      out[i + 2] = clamp255(cb + (bAcc * invW - cb) * mix);
    }
  }
  return out;
}

/** Separable 6-tap Lanczos-3 2x resampling with anti-ringing local min/max clamping */
function lanczos2x(src: Uint8ClampedArray, sw: number, sh: number): Uint8ClampedArray {
  const dw = sw * 2;
  const dh = sh * 2;
  const tmp = new Float32Array(dw * sh * 4);
  const out = new Uint8ClampedArray(dw * dh * 4);

  // Precompute 2-phase 6-tap weights for exact 2x upscale (phase 0: offset -0.25, phase 1: offset +0.25)
  const wPhase = [new Float32Array(6), new Float32Array(6)];
  for (let p = 0; p < 2; p++) {
    const frac = p === 0 ? -0.25 : 0.25;
    let sum = 0;
    for (let k = -2; k <= 3; k++) {
      const wt = lanczos3(k - frac);
      wPhase[p][k + 2] = wt;
      sum += wt;
    }
    for (let i = 0; i < 6; i++) wPhase[p][i] /= sum;
  }

  // Horizontal pass: sw -> dw
  for (let y = 0; y < sh; y++) {
    const sRow = y * sw;
    const dRow = y * dw;
    for (let dx = 0; dx < dw; dx++) {
      const sxCenter = dx >> 1;
      const weights = wPhase[dx & 1];
      let r = 0, g = 0, b = 0, a = 0;
      let rMin = 255, gMin = 255, bMin = 255;
      let rMax = 0, gMax = 0, bMax = 0;

      for (let k = -2; k <= 3; k++) {
        const sx = sxCenter + k < 0 ? 0 : sxCenter + k >= sw ? sw - 1 : sxCenter + k;
        const si = (sRow + sx) * 4;
        const wt = weights[k + 2];
        const sr = src[si];
        const sg = src[si + 1];
        const sb = src[si + 2];
        r += sr * wt;
        g += sg * wt;
        b += sb * wt;
        a += src[si + 3] * wt;
        if (k >= -1 && k <= 1) {
          if (sr < rMin) rMin = sr;
          if (sr > rMax) rMax = sr;
          if (sg < gMin) gMin = sg;
          if (sg > gMax) gMax = sg;
          if (sb < bMin) bMin = sb;
          if (sb > bMax) bMax = sb;
        }
      }
      // Anti-ringing clamp prevents artificial Lanczos overshoot halos!
      const di = (dRow + dx) * 4;
      tmp[di] = r < rMin ? rMin : r > rMax ? rMax : r;
      tmp[di + 1] = g < gMin ? gMin : g > gMax ? gMax : g;
      tmp[di + 2] = b < bMin ? bMin : b > bMax ? bMax : b;
      tmp[di + 3] = clamp255(a);
    }
  }

  // Vertical pass: sh -> dh
  for (let dy = 0; dy < dh; dy++) {
    const syCenter = dy >> 1;
    const weights = wPhase[dy & 1];
    const dRow = dy * dw;
    for (let dx = 0; dx < dw; dx++) {
      let r = 0, g = 0, b = 0, a = 0;
      let rMin = 255, gMin = 255, bMin = 255;
      let rMax = 0, gMax = 0, bMax = 0;

      for (let k = -2; k <= 3; k++) {
        const sy = syCenter + k < 0 ? 0 : syCenter + k >= sh ? sh - 1 : syCenter + k;
        const si = (sy * dw + dx) * 4;
        const wt = weights[k + 2];
        const sr = tmp[si];
        const sg = tmp[si + 1];
        const sb = tmp[si + 2];
        r += sr * wt;
        g += sg * wt;
        b += sb * wt;
        a += tmp[si + 3] * wt;
        if (k >= -1 && k <= 1) {
          if (sr < rMin) rMin = sr;
          if (sr > rMax) rMax = sr;
          if (sg < gMin) gMin = sg;
          if (sg > gMax) gMax = sg;
          if (sb < bMin) bMin = sb;
          if (sb > bMax) bMax = sb;
        }
      }
      const di = (dRow + dx) * 4;
      out[di] = clamp255(Math.round(r < rMin ? rMin : r > rMax ? rMax : r));
      out[di + 1] = clamp255(Math.round(g < gMin ? gMin : g > gMax ? gMax : g));
      out[di + 2] = clamp255(Math.round(b < bMin ? bMin : b > bMax ? bMax : b));
      out[di + 3] = clamp255(Math.round(a));
    }
  }
  return out;
}

/**
 * Edge-Directed Morphological Shock Filter (Osher-Rudin / Coherence Edge Tightening):
 * Physically narrows blurry soft edges back into crisp painted contours by pulling pixels
 * toward local max/min strictly within [min, max] -> ZERO white ringing halos!
 */
function edgeDirectedShockPass(data: Uint8ClampedArray, w: number, h: number, strength: number): void {
  const total = w * h;
  const lum = new Float32Array(total);
  const src = new Uint8ClampedArray(data);
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    lum[i] = src[p] * 0.299 + src[p + 1] * 0.587 + src[p + 2] * 0.114;
  }

  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const idx = row + x;
      const p = idx * 4;
      if (src[p + 3] < 8) continue;

      const c = lum[idx];
      const l = lum[idx - 1];
      const r = lum[idx + 1];
      const u = lum[idx - w];
      const d = lum[idx + w];
      const ul = lum[idx - w - 1];
      const ur = lum[idx - w + 1];
      const dl = lum[idx + w - 1];
      const dr = lum[idx + w + 1];

      // Gradient & directional curvature
      const gx = (r - l) * 0.5;
      const gy = (d - u) * 0.5;
      const gradMag = Math.hypot(gx, gy);
      if (gradMag < 2.2) continue;

      // Second derivative along the edge normal (Laplacian-like edge inflection sign)
      const lap = (l + r + u + d) * 0.2 + (ul + ur + dl + dr) * 0.05 - c;
      if (Math.abs(lap) < 0.8) continue;

      // Smooth adaptive weight: strongest on soft blurry slopes, gentle on flat/noisy areas
      const edgeWeight = Math.min(1, (gradMag - 2.2) / 28) * strength;

      // Find local 3x3 directional min/max in RGB matching min/max luminance neighbor
      let minIdx = idx;
      let maxIdx = idx;
      let minL = c;
      let maxL = c;

      const nIndices = [
        idx - 1,
        idx + 1,
        idx - w,
        idx + w,
        idx - w - 1,
        idx - w + 1,
        idx + w - 1,
        idx + w + 1,
      ];
      for (let k = 0; k < 8; k++) {
        const ni = nIndices[k];
        const nl = lum[ni];
        if (nl < minL) {
          minL = nl;
          minIdx = ni;
        }
        if (nl > maxL) {
          maxL = nl;
          maxIdx = ni;
        }
      }

      // lap < 0 => bright side of blurry edge -> pull cleanly toward bright neighbor (dilation)
      // lap > 0 => dark side of blurry edge -> pull cleanly toward dark neighbor (erosion)
      const targetIdx = lap < 0 ? maxIdx : minIdx;
      const tp = targetIdx * 4;
      const pull = Math.min(0.65, edgeWeight * Math.min(1, Math.abs(lap) / 14));

      data[p] = clamp255(Math.round(src[p] + (src[tp] - src[p]) * pull));
      data[p + 1] = clamp255(Math.round(src[p + 1] + (src[tp + 1] - src[p + 1]) * pull));
      data[p + 2] = clamp255(Math.round(src[p + 2] + (src[tp + 2] - src[p + 2]) * pull));
    }
  }
}

/** Halo-free micro-contrast & tonal depth recovery pass */
function microContrastRestore(data: Uint8ClampedArray, w: number, h: number, amount: number): void {
  const total = w * h;
  const lum = new Float32Array(total);
  const blurH = new Float32Array(total);
  const blurV = new Float32Array(total);

  for (let i = 0; i < total; i++) {
    const p = i * 4;
    lum[i] = data[p] * 0.299 + data[p + 1] * 0.587 + data[p + 2] * 0.114;
  }

  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const xm2 = x >= 2 ? x - 2 : 0;
      const xm1 = x >= 1 ? x - 1 : 0;
      const xp1 = x + 1 < w ? x + 1 : w - 1;
      const xp2 = x + 2 < w ? x + 2 : w - 1;
      blurH[row + x] =
        lum[row + xm2] * 0.0625 +
        lum[row + xm1] * 0.25 +
        lum[row + x] * 0.375 +
        lum[row + xp1] * 0.25 +
        lum[row + xp2] * 0.0625;
    }
  }

  for (let y = 0; y < h; y++) {
    const ym2 = (y >= 2 ? y - 2 : 0) * w;
    const ym1 = (y >= 1 ? y - 1 : 0) * w;
    const y0 = y * w;
    const yp1 = (y + 1 < h ? y + 1 : h - 1) * w;
    const yp2 = (y + 2 < h ? y + 2 : h - 1) * w;
    for (let x = 0; x < w; x++) {
      blurV[y0 + x] =
        blurH[ym2 + x] * 0.0625 +
        blurH[ym1 + x] * 0.25 +
        blurH[y0 + x] * 0.375 +
        blurH[yp1 + x] * 0.25 +
        blurH[yp2 + x] * 0.0625;
    }
  }

  const gain = amount * 1.15;
  const maxDelta = 24;
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    if (data[p + 3] < 8) continue;
    const detail = lum[i] - blurV[i];
    if (Math.abs(detail) < 1.2) continue;
    const boosted = Math.tanh((detail * gain) / maxDelta) * maxDelta;
    const lNorm = lum[i] / 255;
    const midW = 4 * lNorm * (1 - lNorm) * 0.72 + 0.28;
    const delta = boosted * midW;
    data[p] = clamp255(Math.round(data[p] + delta));
    data[p + 1] = clamp255(Math.round(data[p + 1] + delta));
    data[p + 2] = clamp255(Math.round(data[p + 2] + delta));
  }
}

self.onmessage = (e: MessageEvent<UpscaleRequest>) => {
  const { id, width, height, quality, rgba } = e.data;
  const postProgress = (percent: number) =>
    self.postMessage({ type: 'progress', id, percent });

  try {
    const src = new Uint8ClampedArray(rgba);
    const isFine = quality === 'fine';

    postProgress(12);
    // Stage 1: Clean compression blocks on source without blurring crisp lines
    const cleaned = bilateralDeblock(src, width, height, isFine ? 28 : 18);

    postProgress(32);
    // Stage 2: High-precision anti-ringing Lanczos-3 2x resampling
    const outW = width * 2;
    const outH = height * 2;
    const up = lanczos2x(cleaned, width, height);

    postProgress(58);
    // Stage 3: Edge-Directed Morphological Shock Tightening (turns blurry edges into crisp painted lines!)
    edgeDirectedShockPass(up, outW, outH, isFine ? 0.56 : 0.44);

    if (isFine) {
      postProgress(74);
      // Gentle contour-preserving de-staircase + second crisp edge pass for fine mode
      const smoothContour = bilateralDeblock(up, outW, outH, 14);
      up.set(smoothContour);
      edgeDirectedShockPass(up, outW, outH, 0.36);
    }

    postProgress(88);
    // Stage 4: Halo-free micro-contrast & tonal crispness restoration
    microContrastRestore(up, outW, outH, isFine ? 0.55 : 0.38);

    postProgress(97);
    const outBuf = up.buffer;
    self.postMessage(
      { type: 'done', id, width: outW, height: outH, rgba: outBuf },
      // @ts-expect-error DedicatedWorkerGlobalScope transferables overload
      [outBuf]
    );
  } catch (err) {
    self.postMessage({
      type: 'error',
      id,
      message: err instanceof Error ? err.message : 'upscale-failed',
    });
  }
};

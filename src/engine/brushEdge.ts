import { BrushEdgeConfig } from '../types';
import { clamp, fbm2D, ridgedFbm2D, valueNoise2D } from './noise';

const brushMaskCache = new Map<string, HTMLCanvasElement>();

/**
 * Generates an official TRPG sourcebook style organic brush/torn-paper edge alpha mask.
 * Matches the organic top brush edge (Mammoth banner) and right edge (Nothic vertical portrait).
 */
export function getBrushEdgeMask(
  width: number,
  height: number,
  config: BrushEdgeConfig
): HTMLCanvasElement | null {
  if (config.sides === 'none') return null;

  // Compute at capped resolution (up to 384px longest edge) and scale smoothly -> ultra fast!
  const maxMaskDim = 360;
  const scaleRatio = Math.min(1, maxMaskDim / Math.max(width, height));
  const mw = Math.max(32, Math.round(width * scaleRatio));
  const mh = Math.max(32, Math.round(height * scaleRatio));

  const key = `${mw}_${mh}_${config.sides}_${config.style}_${config.depth.toFixed(3)}_${config.scale.toFixed(2)}_${config.softness.toFixed(2)}_${config.seed}`;
  const cached = brushMaskCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = mw;
  canvas.height = mh;
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.createImageData(mw, mh);
  const data = imgData.data;

  const minDim = Math.min(mw, mh);
  const edgePx = Math.max(6, minDim * config.depth);
  const freq = 5.5 / clamp(config.scale, 0.4, 3.0);
  const seed = config.seed;

  const hasTop = config.sides === 'all' || config.sides === 'top' || config.sides === 'top-bottom';
  const hasBottom =
    config.sides === 'all' || config.sides === 'bottom' || config.sides === 'top-bottom';
  const hasLeft = config.sides === 'all' || config.sides === 'left' || config.sides === 'left-right';
  const hasRight =
    config.sides === 'all' || config.sides === 'right' || config.sides === 'left-right';

  const evalNoise = (u: number, v: number): number => {
    if (config.style === 'painterly') {
      const n1 = fbm2D(u * freq, v * freq * 1.4, 4, seed);
      const bristles = valueNoise2D(u * freq * 5.2, v * freq * 2.2, seed + 17);
      return n1 * 0.76 + bristles * 0.24;
    }
    if (config.style === 'watercolor') {
      const w = fbm2D(u * freq * 0.7, v * freq * 0.7, 3, seed + 5);
      const n = fbm2D(u * freq * 1.2 + w * 0.9, v * freq * 1.2 - w * 0.7, 4, seed + 23);
      return n;
    }
    if (config.style === 'torn-paper') {
      const r = ridgedFbm2D(u * freq * 1.35, v * freq * 1.35, 4, seed + 11);
      const micro = valueNoise2D(u * freq * 8, v * freq * 8, seed + 41);
      return r * 0.8 + micro * 0.2;
    }
    // ink splatter
    const n1 = fbm2D(u * freq * 1.5, v * freq * 1.5, 4, seed + 31);
    const splat = valueNoise2D(u * freq * 4.5, v * freq * 4.5, seed + 67);
    return clamp(n1 * 0.65 + (splat > 0.72 ? 0.45 : splat * 0.3), 0, 1);
  };

  const transitionBand = Math.max(1.5, edgePx * (0.1 + config.softness * 0.55));

  for (let y = 0; y < mh; y++) {
    const ny = y / mh;
    for (let x = 0; x < mw; x++) {
      const nx = x / mw;

      // Minimum signed distance inward from active edges
      let alpha = 1.0;

      const evalEdge = (distFromBorder: number, alongCoord: number, acrossCoord: number) => {
        if (distFromBorder > edgePx * 1.55) return 1.0;
        const n = evalNoise(alongCoord, acrossCoord);
        // Threshold contour varies organically between 0.12*edgePx and 1.28*edgePx
        const contour = edgePx * (0.12 + n * 1.16);
        const signed = distFromBorder - contour;
        return clamp((signed + transitionBand * 0.5) / transitionBand, 0, 1);
      };

      if (hasTop && y < edgePx * 1.6) {
        alpha = Math.min(alpha, evalEdge(y, nx * (mw / minDim), ny * (mh / minDim)));
      }
      if (hasBottom && mh - 1 - y < edgePx * 1.6) {
        alpha = Math.min(alpha, evalEdge(mh - 1 - y, nx * (mw / minDim) + 7.3, ny * (mh / minDim)));
      }
      if (hasLeft && x < edgePx * 1.6) {
        alpha = Math.min(alpha, evalEdge(x, ny * (mh / minDim) + 13.1, nx * (mw / minDim)));
      }
      if (hasRight && mw - 1 - x < edgePx * 1.6) {
        alpha = Math.min(alpha, evalEdge(mw - 1 - x, ny * (mh / minDim) + 19.7, nx * (mw / minDim)));
      }

      const i = (y * mw + x) * 4;
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
      data[i + 3] = Math.round(alpha * 255);
    }
  }

  ctx.putImageData(imgData, 0, 0);
  if (brushMaskCache.size > 16) {
    const first = brushMaskCache.keys().next().value;
    if (first) brushMaskCache.delete(first);
  }
  brushMaskCache.set(key, canvas);
  return canvas;
}

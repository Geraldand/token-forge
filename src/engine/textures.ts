import { TextureId } from '../types';
import { clamp, pfbm, pnoise, pvoronoi, smooth, valueNoise2D } from './noise';

export interface TexturePresetMeta {
  id: TextureId;
  previewGradient: string;
}

export const TEXTURE_PRESETS: TexturePresetMeta[] = [
  { id: 'parchment', previewGradient: 'linear-gradient(135deg, #d7c39a, #ab9268)' },
  { id: 'crimson', previewGradient: 'linear-gradient(135deg, #7d2326, #3d1013)' },
  { id: 'stone', previewGradient: 'linear-gradient(135deg, #989ca3, #5c6068)' },
  { id: 'slate', previewGradient: 'linear-gradient(135deg, #4b505c, #242730)' },
  { id: 'leather', previewGradient: 'linear-gradient(135deg, #5e3a28, #2e1a12)' },
  { id: 'wood', previewGradient: 'linear-gradient(135deg, #6b472b, #362113)' },
  { id: 'linen', previewGradient: 'linear-gradient(135deg, #b8b0a0, #7c7466)' },
  { id: 'concrete', previewGradient: 'linear-gradient(135deg, #787a7e, #4a4c50)' },
  { id: 'marble', previewGradient: 'linear-gradient(135deg, #dcdbd8, #9c9b99)' },
  { id: 'brushed-metal', previewGradient: 'linear-gradient(135deg, #6a707c, #2c3038)' },
  { id: 'blueprint', previewGradient: 'linear-gradient(135deg, #1b4d7a, #0c2640)' },
  { id: 'starfield', previewGradient: 'radial-gradient(circle at 40% 35%, #1c2238, #080a12)' },
  { id: 'paper', previewGradient: 'linear-gradient(135deg, #c9bda6, #968970)' },
  { id: 'baize', previewGradient: 'linear-gradient(135deg, #275940, #133324)' },
];

const textureCache = new Map<string, HTMLCanvasElement>();

/**
 * Generates crisp, tactile, non-blurry 512x512 physical tabletop surfaces using
 * high-frequency micro-grain, woven threads, Voronoi leather, wood fibers, and sharp mineral detail.
 */
export function getProceduralTexture(textureId: TextureId, size = 512): HTMLCanvasElement {
  const key = `${textureId}_${size}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      let r = 80;
      let g = 80;
      let b = 80;

      switch (textureId) {
        case 'parchment': {
          // Crisp cotton parchment with fine horizontal/vertical cellulose fibers & tiny flecks
          const macro = pfbm(u, v, 4, 4, 4, 11);
          const fiberH = pnoise(u, v, 24, 128, 37);
          const fiberV = pnoise(u, v, 128, 24, 53);
          const grain = valueNoise2D(x * 0.85, y * 0.85, 91);
          const speck = valueNoise2D(x * 0.45, y * 0.45, 117) > 0.94 ? -22 : 0;
          const t = 0.8 + (macro - 0.5) * 0.24 + (fiberH - 0.5) * 0.08 + (fiberV - 0.5) * 0.06 + (grain - 0.5) * 0.09;
          r = 212 * t + speck;
          g = 190 * t + speck * 0.9;
          b = 148 * t + speck * 0.7;
          break;
        }
        case 'crimson': {
          // Matches official 2014 Man portrait crimson canvas/paper texture: crisp tooth & subtle mottling
          const mottle = pfbm(u, v, 6, 6, 4, 21);
          const toothX = Math.sin(x * 1.45) * 0.5 + 0.5;
          const toothY = Math.sin(y * 1.45) * 0.5 + 0.5;
          const weave = (toothX * 0.5 + toothY * 0.5 - 0.5) * 0.11;
          const grit = (valueNoise2D(x * 0.9, y * 0.9, 63) - 0.5) * 0.14;
          const shade = 0.82 + (mottle - 0.5) * 0.34 + weave + grit;
          r = 122 * shade;
          g = 32 * shade;
          b = 35 * shade;
          break;
        }
        case 'stone': {
          // Matches official 2014 Crab weathered stone: crisp mineral grit, micro-pitting & sharp tonal flecks
          const base = pfbm(u, v, 6, 6, 5, 103);
          const [f1, f2] = pvoronoi(u, v, 16, 41);
          const edge = smooth(0.0, 0.08, f2 - f1);
          const grit = valueNoise2D(x * 1.1, y * 1.1, 211);
          const mineral = valueNoise2D(x * 0.55, y * 0.55, 307);
          const pit = mineral < 0.08 ? -26 : mineral > 0.93 ? 20 : 0;
          const vBase = 130 + (base - 0.5) * 62 - (1 - edge) * 18 + (grit - 0.5) * 28 + pit;
          r = vBase * 0.99;
          g = vBase * 1.0;
          b = vBase * 1.03;
          break;
        }
        case 'slate': {
          // Crisp stratified dark slate rock with clean cleavage lines
          const warp = pfbm(u, v, 4, 4, 3, 19) * 0.12;
          const strata = pfbm(u + warp, v * 2.5, 4, 12, 5, 313);
          const [f1, f2] = pvoronoi(u, v, 10, 88);
          const fissure = 1 - smooth(0.0, 0.04, f2 - f1);
          const grit = (valueNoise2D(x * 1.0, y * 1.0, 409) - 0.5) * 18;
          const lum = 56 + strata * 44 - fissure * 28 + grit;
          r = lum * 0.94;
          g = lum * 0.98;
          b = lum * 1.08;
          break;
        }
        case 'leather': {
          // Crisp pebbled Voronoi bookbinding leather with specular cell domes & dark creases
          const [f1, f2, cid] = pvoronoi(u, v, 36, 71);
          const crease = smooth(0.015, 0.11, f2 - f1);
          const dome = clamp(1 - f1 * 1.3, 0, 1);
          const macro = pfbm(u, v, 4, 4, 3, 13);
          const micro = (valueNoise2D(x * 1.2, y * 1.2, 151) - 0.5) * 0.08;
          const tone = (0.58 + crease * 0.34 + dome * 0.16 + (cid - 0.5) * 0.1 + (macro - 0.5) * 0.16 + micro);
          r = 96 * tone;
          g = 58 * tone;
          b = 40 * tone;
          break;
        }
        case 'wood': {
          // Crisp walnut wood planks with fine grain rings and pores
          const warp = pfbm(u, v, 3, 12, 3, 29) * 0.16;
          const rings = Math.sin((u * 18 + warp * 14) * Math.PI * 2) * 0.5 + 0.5;
          const fineFiber = pnoise(u, v, 96, 12, 79);
          const pore = valueNoise2D(x * 1.4, y * 0.25, 197) < 0.09 ? -18 : 0;
          const plankLine = x % 128 < 2 ? -24 : 0;
          const t = 0.65 + rings * 0.28 + (fineFiber - 0.5) * 0.16;
          r = 104 * t + pore + plankLine;
          g = 68 * t + pore * 0.8 + plankLine;
          b = 42 * t + pore * 0.6 + plankLine;
          break;
        }
        case 'linen': {
          // Crisp woven linen canvas (visible warp/weft thread crossings!)
          const tx = Math.floor(x / 3);
          const ty = Math.floor(y / 3);
          const fx = (x % 3) / 3;
          const fy = (y % 3) / 3;
          const over = (tx + ty) % 2 === 0;
          const threadProfile = over
            ? Math.sin(fy * Math.PI) * 0.82 + 0.18
            : Math.sin(fx * Math.PI) * 0.82 + 0.18;
          const threadVar = pnoise(tx / 170, ty / 170, 64, 64, 43) * 0.16;
          const macro = pfbm(u, v, 4, 4, 3, 17) * 0.14;
          const vTone = 0.72 + (threadProfile - 0.5) * 0.26 + threadVar + macro - 0.14;
          r = 176 * vTone;
          g = 168 * vTone;
          b = 152 * vTone;
          break;
        }
        case 'concrete': {
          // Crisp architectural concrete with fine sand aggregate and subtle formwork texture
          const base = pfbm(u, v, 8, 8, 5, 223);
          const sand = (valueNoise2D(x * 1.3, y * 1.3, 331) - 0.5) * 26;
          const pinhole = valueNoise2D(x * 0.7, y * 0.7, 419) < 0.04 ? -32 : 0;
          const lum = 102 + (base - 0.5) * 34 + sand + pinhole;
          r = lum * 0.99;
          g = lum * 1.0;
          b = lum * 1.02;
          break;
        }
        case 'marble': {
          // Crisp veined mineral marble (sharp contrasting veins, not blurry fog!)
          const w1 = pfbm(u, v, 4, 4, 4, 57);
          const w2 = pfbm(u + w1 * 0.45, v + w1 * 0.35, 6, 6, 4, 93);
          const veinWave = Math.abs(Math.sin((u * 3.5 + v * 2.5 + w2 * 2.4) * Math.PI));
          const sharpVein = Math.pow(1 - veinWave, 9.5);
          const fineVein = Math.pow(1 - Math.abs(Math.sin((u * 7 - v * 5 + w1 * 3.2) * Math.PI)), 14);
          const grain = (valueNoise2D(x * 1.1, y * 1.1, 163) - 0.5) * 6;
          const base = 216 - (w1 - 0.5) * 18 - sharpVein * 96 - fineVein * 52 + grain;
          r = base;
          g = base * 0.99;
          b = base * 0.97;
          break;
        }
        case 'brushed-metal': {
          // Razor-sharp fine horizontal anodized aluminum / brushed steel grooves
          const rowStreak = valueNoise2D(x * 0.06, y * 1.25, 887);
          const micro = valueNoise2D(x * 0.4, y * 1.5, 911);
          const sheen = 0.85 + Math.sin((u + v * 0.4) * Math.PI) * 0.24;
          const lum = (54 + rowStreak * 36 + (micro - 0.5) * 16) * sheen;
          r = lum * 0.95;
          g = lum * 0.99;
          b = lum * 1.06;
          break;
        }
        case 'blueprint': {
          // Razor-sharp tactical drafting blueprint grid
          const major = x % 64 === 0 || y % 64 === 0;
          const minor = x % 16 === 0 || y % 16 === 0;
          const grain = (valueNoise2D(x * 1.1, y * 1.1, 331) - 0.5) * 6;
          const boost = major ? 58 : minor ? 18 : 0;
          r = 16 + boost * 0.55 + grain;
          g = 46 + boost * 0.9 + grain;
          b = 80 + boost * 1.05 + grain;
          break;
        }
        case 'starfield': {
          // Clean deep night sky with crisp pinpoint stars (no muddy blurry blobs!)
          const h1 = valueNoise2D(x * 0.95, y * 0.95, 701);
          const h2 = valueNoise2D(x * 0.48, y * 0.48, 809);
          const subtleGrad = 1 - Math.abs(v - 0.5) * 0.35;
          let sr = 11 * subtleGrad;
          let sg = 14 * subtleGrad;
          let sb = 24 * subtleGrad;
          if (h1 > 0.991) {
            const bright = clamp((h1 - 0.991) / 0.009, 0, 1) * 245;
            sr += bright * 0.92;
            sg += bright * 0.96;
            sb += bright;
          } else if (h2 > 0.9965) {
            const bright = clamp((h2 - 0.9965) / 0.0035, 0, 1) * 255;
            sr += bright;
            sg += bright * 0.92;
            sb += bright * 0.78;
          }
          r = sr;
          g = sg;
          b = sb;
          break;
        }
        case 'paper': {
          // Crisp 1920s archival cotton dossier paper (CoC / Noir handouts!)
          const grain = (valueNoise2D(x * 1.2, y * 1.2, 607) - 0.5) * 20;
          const fiber = (pnoise(u, v, 64, 16, 49) - 0.5) * 14;
          const tone = pfbm(u, v, 4, 4, 3, 821);
          const vBase = 186 + (tone - 0.5) * 24 + grain + fiber;
          r = vBase * 1.02;
          g = vBase * 0.96;
          b = vBase * 0.84;
          break;
        }
        case 'baize': {
          // Crisp classic tabletop green wool baize / felt cloth
          const felt1 = valueNoise2D(x * 1.25, y * 1.25, 271);
          const felt2 = valueNoise2D(x * 0.6, y * 0.6, 443);
          const weave = (felt1 - 0.5) * 24 + (felt2 - 0.5) * 14;
          r = 26 + weave * 0.55;
          g = 68 + weave * 0.95;
          b = 48 + weave * 0.75;
          break;
        }
      }

      data[idx] = clamp(r, 0, 255);
      data[idx + 1] = clamp(g, 0, 255);
      data[idx + 2] = clamp(b, 0, 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  if (textureCache.size > 20) {
    const first = textureCache.keys().next().value;
    if (first) textureCache.delete(first);
  }
  textureCache.set(key, canvas);
  return canvas;
}

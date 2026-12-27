import { TextureId } from '../types';
import { clamp, pfbm, pnoise, valueNoise2D } from './noise';

export interface TexturePresetMeta {
  id: TextureId;
  previewGradient: string;
}

export const TEXTURE_PRESETS: TexturePresetMeta[] = [
  { id: 'parchment', previewGradient: 'linear-gradient(135deg, #d7c39a, #ab9268)' },
  { id: 'crimson', previewGradient: 'linear-gradient(135deg, #7d2326, #3d1013)' },
  { id: 'marble', previewGradient: 'linear-gradient(135deg, #dcdbd8, #9c9b99)' },
  { id: 'blueprint', previewGradient: 'linear-gradient(135deg, #1b4d7a, #0c2640)' },
  { id: 'paper', previewGradient: 'linear-gradient(135deg, #c9bda6, #968970)' },
  { id: 'baize', previewGradient: 'linear-gradient(135deg, #275940, #133324)' },
  { id: 'starfield', previewGradient: 'radial-gradient(circle at 42% 38%, #284b7a, #0e1d36 68%, #091324)' },
  { id: 'watercolor', previewGradient: 'linear-gradient(135deg, #98b4c4, #c9b99b 55%, #668096)' },
  { id: 'damask', previewGradient: 'linear-gradient(135deg, #3c3442, #1f1a24)' },
  { id: 'nautical', previewGradient: 'linear-gradient(135deg, #d8c69e, #a58f67)' },
  { id: 'washi-gold', previewGradient: 'linear-gradient(135deg, #efe8d8, #d8c7a3 60%, #c8a252)' },
  { id: 'arcane-mist', previewGradient: 'radial-gradient(circle at 42% 38%, #1f4580, #0d1d3d 66%, #d4ab58)' },
  { id: 'ember-dusk', previewGradient: 'linear-gradient(180deg, #1b171b, #4a2319 65%, #8f3e1a)' },
  { id: 'art-deco', previewGradient: 'linear-gradient(135deg, #16333d, #0d1d26 60%, #c8a050)' },
];

const LEGACY_TEXTURE_MAP: Record<string, TextureId> = {
  stone: 'watercolor',
  slate: 'damask',
  leather: 'ember-dusk',
  wood: 'nautical',
  linen: 'washi-gold',
  concrete: 'arcane-mist',
  'brushed-metal': 'art-deco',
};

const textureCache = new Map<string, HTMLCanvasElement>();

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  armLen: number,
  coreR: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const glow = ctx.createRadialGradient(x, y, 0, x, y, armLen * 0.9);
  glow.addColorStop(0, color);
  glow.addColorStop(0.35, color);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, armLen * 0.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x, y - armLen);
  ctx.quadraticCurveTo(x, y, x + armLen, y);
  ctx.quadraticCurveTo(x, y, x, y + armLen);
  ctx.quadraticCurveTo(x, y, x - armLen, y);
  ctx.quadraticCurveTo(x, y, x, y - armLen);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.arc(x, y, coreR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Generates crisp, atmospheric, scenario-driven 512x512 TRPG backgrounds.
 * Preserves the 6 classic favorites, upgrades Starfield to be brighter & richer,
 * and replaces generic noise surfaces with high-craft artistic backdrops.
 */
export function getProceduralTexture(
  rawTextureId: TextureId | string,
  size = 512,
  variant = 0
): HTMLCanvasElement {
  const textureId: TextureId = (LEGACY_TEXTURE_MAP[rawTextureId] ?? rawTextureId) as TextureId;
  const vKey =
    textureId === 'damask' || textureId === 'art-deco' || textureId === 'arcane-mist'
      ? variant & 3
      : 0;
  const key = `tex3_${textureId}_${vKey}_${size}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Pixel-driven base pass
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
          const macro = pfbm(u, v, 4, 4, 4, 11);
          const fiberH = pnoise(u, v, 24, 128, 37);
          const fiberV = pnoise(u, v, 128, 24, 53);
          const grain = valueNoise2D(x * 0.85, y * 0.85, 91);
          const speck = valueNoise2D(x * 0.45, y * 0.45, 117) > 0.94 ? -22 : 0;
          const t =
            0.8 +
            (macro - 0.5) * 0.24 +
            (fiberH - 0.5) * 0.08 +
            (fiberV - 0.5) * 0.06 +
            (grain - 0.5) * 0.09;
          r = 212 * t + speck;
          g = 190 * t + speck * 0.9;
          b = 148 * t + speck * 0.7;
          break;
        }
        case 'crimson': {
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
        case 'marble': {
          const w1 = pfbm(u, v, 4, 4, 4, 57);
          const w2 = pfbm(u + w1 * 0.45, v + w1 * 0.35, 6, 6, 4, 93);
          const veinWave = Math.abs(Math.sin((u * 3.5 + v * 2.5 + w2 * 2.4) * Math.PI));
          const sharpVein = Math.pow(1 - veinWave, 9.5);
          const fineVein = Math.pow(
            1 - Math.abs(Math.sin((u * 7 - v * 5 + w1 * 3.2) * Math.PI)),
            14
          );
          const grain = (valueNoise2D(x * 1.1, y * 1.1, 163) - 0.5) * 6;
          const base = 216 - (w1 - 0.5) * 18 - sharpVein * 96 - fineVein * 52 + grain;
          r = base;
          g = base * 0.99;
          b = base * 0.97;
          break;
        }
        case 'blueprint': {
          const major = x % 64 === 0 || y % 64 === 0;
          const minor = x % 16 === 0 || y % 16 === 0;
          const grain = (valueNoise2D(x * 1.1, y * 1.1, 331) - 0.5) * 6;
          const boost = major ? 58 : minor ? 18 : 0;
          r = 16 + boost * 0.55 + grain;
          g = 46 + boost * 0.9 + grain;
          b = 80 + boost * 1.05 + grain;
          break;
        }
        case 'paper': {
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
          const felt1 = valueNoise2D(x * 1.25, y * 1.25, 271);
          const felt2 = valueNoise2D(x * 0.6, y * 0.6, 443);
          const weave = (felt1 - 0.5) * 24 + (felt2 - 0.5) * 14;
          r = 26 + weave * 0.55;
          g = 68 + weave * 0.95;
          b = 48 + weave * 0.75;
          break;
        }
        case 'starfield': {
          // Upgraded Deep Starfield: naturally luminous sapphire-midnight sky + subtle galactic band!
          const distC = Math.hypot(u - 0.48, v - 0.46);
          const skyGlow = clamp(1 - distC * 0.95, 0, 1);
          const milkyBand = Math.exp(-Math.pow((u * 0.72 + v * 0.68 - 0.7) * 3.2, 2));
          const nebula = pfbm(u * 1.4, v * 1.4, 3, 3, 4, 709);
          const veil = milkyBand * clamp((nebula - 0.34) * 1.65, 0, 1);
          r = 14 + skyGlow * 16 + veil * 24;
          g = 28 + skyGlow * 28 + veil * 34;
          b = 54 + skyGlow * 44 + veil * 52;
          break;
        }
        case 'watercolor': {
          // Cold-press watercolor paper with layered dusty-cerulean & warm ochre pigment washes + wet-edge bloom
          const paperTooth = (valueNoise2D(x * 0.85, y * 0.85, 131) - 0.5) * 12;
          const fineGrain = (valueNoise2D(x * 1.6, y * 1.6, 257) - 0.5) * 6;
          const wash1 = pfbm(u * 1.2, v * 1.2, 3, 3, 4, 41);
          const wash2 = pfbm(u * 1.5 + 0.3, v * 1.5 + 0.2, 4, 4, 4, 83);
          // Wet pigment pooling along contour edge of wash1
          const edgePool = Math.exp(-Math.pow((wash1 - 0.52) * 14, 2)) * 0.24;
          const coolAmt = clamp((wash1 - 0.25) * 1.35, 0, 1);
          const warmAmt = clamp((wash2 - 0.35) * 1.2, 0, 1);
          r = 216 - coolAmt * 64 + warmAmt * 14 - edgePool * 48 + paperTooth + fineGrain;
          g = 210 - coolAmt * 38 + warmAmt * 4 - edgePool * 36 + paperTooth + fineGrain;
          b = 198 + coolAmt * 12 - warmAmt * 28 - edgePool * 24 + paperTooth + fineGrain;
          break;
        }
        case 'damask': {
          // Rich Victorian manor wallpaper base (subtle satin vertical weave + depth vignette)
          const satin = Math.sin(x * 1.2) * 2.5 + (valueNoise2D(x * 0.9, y * 0.9, 521) - 0.5) * 5;
          const grad = 1 - Math.hypot(u - 0.5, v - 0.5) * 0.45;
          r = (48 + satin) * grad;
          g = (40 + satin) * grad;
          b = (56 + satin) * grad;
          break;
        }
        case 'nautical': {
          // Warm aged vellum chart base (crisp compass & rhumb lines drawn cleanly in vector pass!)
          const age = pfbm(u, v, 3, 3, 4, 173);
          const grain = (valueNoise2D(x * 0.9, y * 0.9, 317) - 0.5) * 11;
          const edgeWear = clamp(Math.hypot(u - 0.5, v - 0.5) * 1.25 - 0.42, 0, 0.4);
          const t = 0.88 + (age - 0.5) * 0.18 - edgeWear * 0.34;
          r = 216 * t + grain;
          g = 198 * t + grain * 0.9;
          b = 162 * t + grain * 0.75;
          break;
        }
        case 'washi-gold': {
          // Warm handmade mulberry washi paper base (translucent fibers + gold leaf flakes drawn in vector pass!)
          const cloud = pfbm(u, v, 4, 4, 4, 211);
          const fine = (valueNoise2D(x * 1.1, y * 1.1, 419) - 0.5) * 9;
          const t = 0.93 + (cloud - 0.5) * 0.1;
          r = 232 * t + fine;
          g = 224 * t + fine * 0.95;
          b = 207 * t + fine * 0.85;
          break;
        }
        case 'arcane-mist': {
          // Crisp Royal Sapphire & Gold Celestial backdrop (zero blurry haze!)
          const distC = Math.hypot(u - 0.5, v - 0.46);
          const radialLift = clamp(1 - distC * 1.15, 0, 1);
          const sheen = Math.sin((u * 0.7 + v * 0.5) * Math.PI) * 0.18;
          const fineGrain = (valueNoise2D(x * 1.1, y * 1.1, 709) - 0.5) * 4.5;
          r = 11 + radialLift * 18 + sheen * 16 + fineGrain;
          g = 24 + radialLift * 36 + sheen * 22 + fineGrain;
          b = 52 + radialLift * 62 + sheen * 28 + fineGrain;
          break;
        }
        case 'ember-dusk': {
          // Moody charcoal-crimson studio backdrop with warm bottom-up forge radiance
          const smoke = pfbm(u * 1.3, v * 1.3, 3, 3, 4, 881);
          const bottomHeat = Math.pow(clamp((v - 0.15) / 0.85, 0, 1), 1.85);
          const centerFocus = clamp(1 - Math.abs(u - 0.5) * 1.35, 0, 1);
          const heat = bottomHeat * (0.45 + centerFocus * 0.55) * (0.72 + smoke * 0.5);
          const grain = (valueNoise2D(x * 1.0, y * 1.0, 919) - 0.5) * 6;
          r = 24 + heat * 134 + (smoke - 0.5) * 18 + grain;
          g = 18 + heat * 50 + (smoke - 0.5) * 8 + grain * 0.6;
          b = 22 + heat * 16 + (smoke - 0.5) * 8 + grain * 0.5;
          break;
        }
        case 'art-deco': {
          // Deep midnight emerald-navy lacquer base (crisp champagne-gold geometric fan motif drawn in vector pass!)
          const sheen = clamp(1 - Math.hypot(u - 0.38, v - 0.32) * 1.1, 0, 1);
          const grain = (valueNoise2D(x * 1.1, y * 1.1, 503) - 0.5) * 4;
          r = 14 + sheen * 16 + grain;
          g = 30 + sheen * 28 + grain;
          b = 40 + sheen * 32 + grain;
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

  // Crisp Vector Architectural / Celestial / Artistic Detail Passes!
  if (textureId === 'starfield') {
    const rand = seededRand(20261225);
    // Layer 1: 240 fine crisp pinpoint stars
    for (let i = 0; i < 240; i++) {
      const sx = rand() * size;
      const sy = rand() * size;
      const sr = 0.45 + rand() * 0.9;
      const alpha = 0.28 + rand() * 0.58;
      const tintPick = rand();
      ctx.fillStyle =
        tintPick < 0.25
          ? `rgba(185, 222, 255, ${alpha.toFixed(2)})`
          : tintPick < 0.42
          ? `rgba(255, 238, 200, ${alpha.toFixed(2)})`
          : `rgba(242, 248, 255, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    // Layer 2: 38 medium glowing stars with soft halo
    for (let i = 0; i < 38; i++) {
      const sx = rand() * size;
      const sy = rand() * size;
      const sr = 1.0 + rand() * 1.1;
      const haloR = sr * 4.5;
      const warm = rand() < 0.3;
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, haloR);
      g.addColorStop(0, warm ? 'rgba(255,244,218,0.95)' : 'rgba(225,242,255,0.95)');
      g.addColorStop(0.35, warm ? 'rgba(255,210,145,0.38)' : 'rgba(130,196,255,0.38)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, haloR, 0, Math.PI * 2);
      ctx.fill();
    }
    // Layer 3: 11 bright hero stars with delicate 4-point starlight cross glints
    for (let i = 0; i < 11; i++) {
      const sx = size * (0.08 + rand() * 0.84);
      const sy = size * (0.08 + rand() * 0.84);
      const arm = 5.5 + rand() * 7.5;
      const col = rand() < 0.32 ? 'rgba(255, 232, 180, 0.72)' : 'rgba(170, 220, 255, 0.78)';
      drawFourPointStar(ctx, sx, sy, arm, 1.35, col, 0.92);
    }
  } else if (textureId === 'damask') {
    // 4 Selectable Classic Ornamental Damask Motifs!
    const cell = size / 6;
    ctx.save();
    if (vKey === 0) {
      // Variant 0: Ogee Fleur (鳶尾菱格)
      for (let row = -1; row <= 7; row++) {
        for (let col = -1; col <= 7; col++) {
          const cx = col * cell + (row % 2 === 0 ? 0 : cell * 0.5);
          const cy = row * cell * 0.86;
          ctx.strokeStyle = 'rgba(222, 202, 232, 0.13)';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(cx, cy - cell * 0.43);
          ctx.bezierCurveTo(cx + cell * 0.16, cy - cell * 0.24, cx + cell * 0.34, cy - cell * 0.18, cx + cell * 0.48, cy);
          ctx.bezierCurveTo(cx + cell * 0.34, cy + cell * 0.18, cx + cell * 0.16, cy + cell * 0.24, cx, cy + cell * 0.43);
          ctx.bezierCurveTo(cx - cell * 0.16, cy + cell * 0.24, cx - cell * 0.34, cy + cell * 0.18, cx - cell * 0.48, cy);
          ctx.bezierCurveTo(cx - cell * 0.34, cy - cell * 0.18, cx - cell * 0.16, cy - cell * 0.24, cx, cy - cell * 0.43);
          ctx.closePath();
          ctx.stroke();

          ctx.fillStyle = 'rgba(225, 206, 236, 0.095)';
          ctx.beginPath();
          ctx.moveTo(cx, cy - cell * 0.22);
          ctx.quadraticCurveTo(cx + cell * 0.1, cy - cell * 0.06, cx, cy + cell * 0.22);
          ctx.quadraticCurveTo(cx - cell * 0.1, cy - cell * 0.06, cx, cy - cell * 0.22);
          ctx.fill();

          for (const s of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(cx + s * cell * 0.04, cy + cell * 0.08);
            ctx.quadraticCurveTo(cx + s * cell * 0.2, cy - cell * 0.12, cx + s * cell * 0.22, cy + cell * 0.04);
            ctx.quadraticCurveTo(cx + s * cell * 0.14, cy + cell * 0.12, cx + s * cell * 0.04, cy + cell * 0.08);
            ctx.fill();
          }
          ctx.fillStyle = 'rgba(236, 215, 175, 0.14)';
          ctx.beginPath();
          ctx.arc(cx, cy - cell * 0.31, 1.5, 0, Math.PI * 2);
          ctx.arc(cx, cy + cell * 0.31, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (vKey === 1) {
      // Variant 1: Rose Window Medallions (玫瑰花窗)
      const step = size / 5;
      for (let row = 0; row <= 5; row++) {
        for (let col = 0; col <= 5; col++) {
          const cx = col * step;
          const cy = row * step;
          const r = step * 0.42;
          ctx.strokeStyle = 'rgba(226, 208, 236, 0.14)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
          ctx.stroke();
          // 8 gothic petals
          for (let p = 0; p < 8; p++) {
            const a = (p * Math.PI * 2) / 8;
            ctx.beginPath();
            ctx.ellipse(
              cx + Math.cos(a) * r * 0.42,
              cy + Math.sin(a) * r * 0.42,
              r * 0.26,
              r * 0.1,
              a,
              0,
              Math.PI * 2
            );
            ctx.stroke();
          }
          // Quatrefoil at tile midpoint
          const mx = cx + step * 0.5;
          const my = cy + step * 0.5;
          ctx.strokeStyle = 'rgba(235, 212, 172, 0.12)';
          ctx.beginPath();
          ctx.moveTo(mx, my - step * 0.16);
          ctx.lineTo(mx + step * 0.16, my);
          ctx.lineTo(mx, my + step * 0.16);
          ctx.lineTo(mx - step * 0.16, my);
          ctx.closePath();
          ctx.stroke();
        }
      }
    } else if (vKey === 2) {
      // Variant 2: Baroque Vine Scrollwork (蔓藤卷紋)
      const step = size / 5;
      ctx.strokeStyle = 'rgba(226, 208, 236, 0.15)';
      ctx.fillStyle = 'rgba(226, 208, 236, 0.09)';
      for (let row = -1; row <= 6; row++) {
        for (let col = -1; col <= 6; col++) {
          const cx = col * step + (row % 2 === 0 ? 0 : step * 0.5);
          const cy = row * step;
          ctx.lineWidth = 1.3;
          for (const s of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(cx, cy - step * 0.46);
            ctx.bezierCurveTo(
              cx + s * step * 0.45,
              cy - step * 0.25,
              cx - s * step * 0.35,
              cy + step * 0.2,
              cx + s * step * 0.28,
              cy + step * 0.42
            );
            ctx.stroke();
            // Leaf bud
            ctx.beginPath();
            ctx.ellipse(cx + s * step * 0.22, cy - step * 0.14, step * 0.12, step * 0.055, s * 0.65, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(cx + s * step * 0.26, cy + step * 0.2, step * 0.11, step * 0.05, -s * 0.55, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    } else {
      // Variant 3: Heraldic Quilted Diamond Lattice (徽章菱網)
      const step = size / 8;
      ctx.strokeStyle = 'rgba(226, 208, 236, 0.14)';
      ctx.lineWidth = 1.05;
      for (let i = -size; i <= size * 2; i += step) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + size, size);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(i + 5, 0);
        ctx.lineTo(i + 5 + size, size);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(i, size);
        ctx.lineTo(i + size, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(i + 5, size);
        ctx.lineTo(i + 5 + size, 0);
        ctx.stroke();
      }
      // Small golden diamond studs at intersections
      ctx.fillStyle = 'rgba(236, 212, 162, 0.16)';
      for (let y = 0; y <= size; y += step * 0.5) {
        for (let x = 0; x <= size; x += step * 0.5) {
          if ((Math.round(x / (step * 0.5)) + Math.round(y / (step * 0.5))) % 2 !== 0) continue;
          ctx.beginPath();
          ctx.moveTo(x, y - 4);
          ctx.lineTo(x + 4, y);
          ctx.lineTo(x, y + 4);
          ctx.lineTo(x - 4, y);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    ctx.restore();
  } else if (textureId === 'nautical') {
    // Authentic antique nautical chart: off-center compass rose, rhumb lines & latitude grid
    const cx = size * 0.56;
    const cy = size * 0.54;
    ctx.save();

    // Subtle longitude/latitude grid
    ctx.strokeStyle = 'rgba(92, 68, 42, 0.16)';
    ctx.lineWidth = 0.85;
    for (let i = 64; i < size; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }

    // 16 radiating rhumb lines
    ctx.strokeStyle = 'rgba(84, 60, 35, 0.2)';
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16;
      ctx.lineWidth = i % 4 === 0 ? 1.1 : 0.65;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * size * 1.1, cy + Math.sin(a) * size * 1.1);
      ctx.stroke();
    }

    // Concentric cartography rings + degree ticks
    const radii = [size * 0.16, size * 0.28, size * 0.42];
    radii.forEach((rad, idx) => {
      ctx.strokeStyle = idx === 1 ? 'rgba(82, 58, 34, 0.32)' : 'rgba(82, 58, 34, 0.2)';
      ctx.lineWidth = idx === 1 ? 1.2 : 0.9;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Degree tick marks on middle ring
    ctx.strokeStyle = 'rgba(82, 58, 34, 0.28)';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 72; i++) {
      const a = (i * Math.PI * 2) / 72;
      const r0 = size * 0.28;
      const r1 = r0 + (i % 6 === 0 ? 7 : 3.5);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }

    // Crisp 8-point antique compass rose star
    const drawRose = (count: number, outer: number, inner: number, offset: number, alpha: number) => {
      for (let i = 0; i < count; i++) {
        const a = offset + (i * Math.PI * 2) / count;
        const aL = a - Math.PI / count;
        const aR = a + Math.PI / count;
        // Shaded half
        ctx.fillStyle = `rgba(74, 52, 30, ${alpha})`;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
        ctx.lineTo(cx + Math.cos(aR) * inner, cy + Math.sin(aR) * inner);
        ctx.closePath();
        ctx.fill();
        // Lit half
        ctx.fillStyle = `rgba(142, 108, 66, ${(alpha * 0.45).toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
        ctx.lineTo(cx + Math.cos(aL) * inner, cy + Math.sin(aL) * inner);
        ctx.closePath();
        ctx.fill();
      }
    };
    drawRose(4, size * 0.105, size * 0.022, Math.PI / 4, 0.28);
    drawRose(4, size * 0.155, size * 0.028, 0, 0.4);
    ctx.restore();
  } else if (textureId === 'washi-gold') {
    const rand = seededRand(88421);
    ctx.save();
    // Delicate organic translucent mulberry silk fibers
    for (let i = 0; i < 160; i++) {
      const x0 = rand() * size;
      const y0 = rand() * size;
      const len = 14 + rand() * 38;
      const ang = rand() * Math.PI * 2;
      const ctrlAng = ang + (rand() - 0.5) * 1.1;
      ctx.strokeStyle =
        rand() < 0.55 ? 'rgba(255, 252, 245, 0.42)' : 'rgba(168, 152, 128, 0.24)';
      ctx.lineWidth = 0.6 + rand() * 0.9;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(
        x0 + Math.cos(ctrlAng) * len * 0.5,
        y0 + Math.sin(ctrlAng) * len * 0.5,
        x0 + Math.cos(ang) * len,
        y0 + Math.sin(ang) * len
      );
      ctx.stroke();
    }
    // Tasteful scattered metallic gold leaf flecks (Kirihaku style)
    for (let i = 0; i < 55; i++) {
      const gx = rand() * size;
      const gy = rand() * size;
      const r = 1.6 + rand() * 4.8;
      const sides = 4 + Math.floor(rand() * 3);
      const grad = ctx.createLinearGradient(gx - r, gy - r, gx + r, gy + r);
      grad.addColorStop(0, 'rgba(248, 224, 146, 0.85)');
      grad.addColorStop(0.55, 'rgba(206, 162, 74, 0.78)');
      grad.addColorStop(1, 'rgba(168, 124, 48, 0.62)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      for (let s = 0; s < sides; s++) {
        const a = (s * Math.PI * 2) / sides + rand() * 0.45;
        const rad = r * (0.55 + rand() * 0.55);
        const px = gx + Math.cos(a) * rad;
        const py = gy + Math.sin(a) * rad;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (textureId === 'arcane-mist') {
    // Refined Royal Sapphire & Satin-Gold Celestial Filigree (4 crisp selectable motifs!)
    const rand = seededRand(55109 + vKey * 37);
    const cx = size * 0.5;
    const cy = size * 0.5;
    ctx.save();

    const goldGrad = ctx.createLinearGradient(0, 0, size, size);
    goldGrad.addColorStop(0, 'rgba(248, 218, 146, 0.65)');
    goldGrad.addColorStop(0.5, 'rgba(218, 175, 86, 0.52)');
    goldGrad.addColorStop(1, 'rgba(176, 134, 58, 0.42)');

    // Crisp background micro-stars (gold + pale ice-blue)
    for (let i = 0; i < 110; i++) {
      const sx = rand() * size;
      const sy = rand() * size;
      const sr = 0.5 + rand() * 1.1;
      const a = 0.22 + rand() * 0.58;
      ctx.fillStyle = rand() < 0.5 ? `rgba(248, 224, 158, ${a.toFixed(2)})` : `rgba(210, 232, 255, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = goldGrad;

    if (vKey === 0) {
      // Variant 0: Astrolabe Compass (星盤羅盤)
      [size * 0.16, size * 0.29, size * 0.34, size * 0.44].forEach((r, idx) => {
        ctx.lineWidth = idx === 2 ? 1.4 : 0.9;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      });
      // Eccentric ecliptic orbit circle
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(cx + size * 0.04, cy - size * 0.05, size * 0.26, 0, Math.PI * 2);
      ctx.stroke();
      // Fine degree ticks between 0.29 and 0.34
      for (let i = 0; i < 72; i++) {
        const a = (i * Math.PI * 2) / 72;
        const r0 = size * 0.29;
        const r1 = i % 6 === 0 ? size * 0.34 : size * 0.315;
        ctx.lineWidth = i % 6 === 0 ? 1.1 : 0.65;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.stroke();
      }
      // Cardinal fine crosshairs
      ctx.lineWidth = 0.8;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * size * 0.16, cy + Math.sin(a) * size * 0.16);
        ctx.lineTo(cx + Math.cos(a) * size * 0.48, cy + Math.sin(a) * size * 0.48);
        ctx.stroke();
      }
    } else if (vKey === 1) {
      // Variant 1: Zodiac 12-House Ring (黃道星環)
      [size * 0.22, size * 0.32, size * 0.42, size * 0.45].forEach((r, idx) => {
        ctx.lineWidth = idx === 2 ? 1.35 : 0.85;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.fillStyle = goldGrad;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * size * 0.22, cy + Math.sin(a) * size * 0.22);
        ctx.lineTo(cx + Math.cos(a) * size * 0.45, cy + Math.sin(a) * size * 0.45);
        ctx.stroke();
        // Mid-house diamond star node
        const ma = a + Math.PI / 12;
        const nx = cx + Math.cos(ma) * size * 0.37;
        const ny = cy + Math.sin(ma) * size * 0.37;
        ctx.beginPath();
        ctx.moveTo(nx, ny - 4);
        ctx.lineTo(nx + 4, ny);
        ctx.lineTo(nx, ny + 4);
        ctx.lineTo(nx - 4, ny);
        ctx.closePath();
        ctx.fill();
      }
    } else if (vKey === 2) {
      // Variant 2: Lunar Orbits (月相星軌)
      ctx.lineWidth = 1.0;
      [0.35, -0.35, 0.9].forEach((rot, idx) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, size * (0.43 - idx * 0.03), size * (0.21 + idx * 0.04), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.38, 0, Math.PI * 2);
      ctx.stroke();
      // Gold crescent moons at top & bottom cardinal points
      ctx.fillStyle = goldGrad;
      [
        [cx, cy - size * 0.38, 12],
        [cx, cy + size * 0.38, 12],
        [cx - size * 0.38, cy, 9],
        [cx + size * 0.38, cy, 9],
      ].forEach(([mx, my, mr], idx) => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fill();
        if (idx % 2 === 0) {
          ctx.fillStyle = '#0f234a';
          ctx.beginPath();
          ctx.arc(mx + mr * 0.38, my - mr * 0.1, mr * 0.82, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });
    } else {
      // Variant 3: Arcane Octagram Star (幾何法陣)
      [size * 0.24, size * 0.39, size * 0.43].forEach((r, idx) => {
        ctx.lineWidth = idx === 1 ? 1.3 : 0.85;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      });
      // Two interlocking rotated squares forming crisp 8-point star
      const sqR = size * 0.39;
      [0, Math.PI / 4].forEach((offset) => {
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = offset + (i * Math.PI) / 2;
          const px = cx + Math.cos(a) * sqR;
          const py = cy + Math.sin(a) * sqR;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      });
      // Inner 8-point filigree
      ctx.lineWidth = 0.8;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * size * 0.24, cy + Math.sin(a) * size * 0.24);
        ctx.lineTo(cx + Math.cos(a) * size * 0.43, cy + Math.sin(a) * size * 0.43);
        ctx.stroke();
      }
    }

    // 7 crisp golden 4-point accent stars around perimeter
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7 + 0.3;
      const dist = size * (0.28 + (i % 2) * 0.13);
      drawFourPointStar(
        ctx,
        cx + Math.cos(a) * dist,
        cy + Math.sin(a) * dist,
        6 + (i % 3) * 3,
        1.2,
        'rgba(248, 214, 134, 0.78)',
        0.85
      );
    }
    ctx.restore();
  } else if (textureId === 'ember-dusk') {
    const rand = seededRand(90321);
    ctx.save();
    // Soft out-of-focus rising embers concentrated in lower two-thirds
    for (let i = 0; i < 52; i++) {
      const ex = rand() * size;
      const ey = size * (0.22 + Math.pow(rand(), 0.72) * 0.78);
      const r = 1.2 + rand() * 3.8;
      const alpha = 0.25 + rand() * 0.65;
      const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, r * 3);
      g.addColorStop(0, `rgba(255, 232, 165, ${alpha.toFixed(2)})`);
      g.addColorStop(0.35, `rgba(255, 132, 42, ${(alpha * 0.65).toFixed(2)})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ex, ey, r * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (textureId === 'art-deco') {
    // 4 Selectable Iconic 1920s Art-Deco Geometric Gold Patterns!
    ctx.save();
    if (vKey === 0) {
      // Variant 0: Sunburst Scallop Fans (扇形日光)
      const tileW = size / 6;
      const tileH = tileW * 0.55;
      for (let row = -1; row <= Math.ceil(size / tileH) + 2; row++) {
        for (let col = -1; col <= 7; col++) {
          const cx = col * tileW + (row % 2 === 0 ? 0 : tileW * 0.5);
          const cy = row * tileH;
          const maxR = tileW * 0.52;
          ctx.fillStyle = 'rgba(15, 31, 41, 0.72)';
          ctx.beginPath();
          ctx.arc(cx, cy, maxR, Math.PI, 0);
          ctx.closePath();
          ctx.fill();
          for (let ring = 1; ring <= 4; ring++) {
            const r = (maxR * ring) / 4;
            ctx.strokeStyle = ring === 4 ? 'rgba(222, 184, 108, 0.44)' : 'rgba(210, 174, 102, 0.22)';
            ctx.lineWidth = ring === 4 ? 1.25 : 0.8;
            ctx.beginPath();
            ctx.arc(cx, cy, r, Math.PI, 0);
            ctx.stroke();
          }
          ctx.strokeStyle = 'rgba(214, 178, 106, 0.2)';
          ctx.lineWidth = 0.75;
          for (let k = 1; k <= 5; k++) {
            const a = Math.PI + (k * Math.PI) / 6;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * (maxR * 0.25), cy + Math.sin(a) * (maxR * 0.25));
            ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
            ctx.stroke();
          }
        }
      }
    } else if (vKey === 1) {
      // Variant 1: Stepped Nested Diamonds (階梯菱格)
      const stepX = size / 6;
      const stepY = size / 4.5;
      for (let row = -1; row <= 6; row++) {
        for (let col = -1; col <= 7; col++) {
          const cx = col * stepX + (row % 2 === 0 ? 0 : stepX * 0.5);
          const cy = row * stepY;
          for (let k = 1; k <= 3; k++) {
            const rx = stepX * 0.48 * (k / 3);
            const ry = stepY * 0.48 * (k / 3);
            ctx.strokeStyle = k === 3 ? 'rgba(226, 188, 112, 0.44)' : 'rgba(210, 174, 102, 0.24)';
            ctx.lineWidth = k === 3 ? 1.2 : 0.85;
            ctx.beginPath();
            ctx.moveTo(cx, cy - ry);
            ctx.lineTo(cx + rx, cy);
            ctx.lineTo(cx, cy + ry);
            ctx.lineTo(cx - rx, cy);
            ctx.closePath();
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(232, 198, 126, 0.35)';
          ctx.beginPath();
          ctx.arc(cx, cy, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (vKey === 2) {
      // Variant 2: Double-Line Hexagonal Honeycomb (六角蜂巢)
      const r = size / 11;
      const dx = r * 1.5;
      const dy = r * Math.sqrt(3);
      for (let col = -1; col <= 10; col++) {
        for (let row = -1; row <= 8; row++) {
          const cx = col * dx;
          const cy = row * dy + (col % 2 === 0 ? 0 : dy * 0.5);
          [1.0, 0.78].forEach((sc, idx) => {
            ctx.strokeStyle = idx === 0 ? 'rgba(226, 188, 112, 0.42)' : 'rgba(210, 174, 102, 0.22)';
            ctx.lineWidth = idx === 0 ? 1.2 : 0.75;
            ctx.beginPath();
            for (let s = 0; s < 6; s++) {
              const a = (s * Math.PI) / 3;
              const px = cx + Math.cos(a) * r * sc;
              const py = cy + Math.sin(a) * r * sc;
              if (s === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();
          });
          // Inner delicate 6-spoke star
          ctx.strokeStyle = 'rgba(218, 182, 108, 0.16)';
          ctx.lineWidth = 0.65;
          for (let s = 0; s < 3; s++) {
            const a = (s * Math.PI) / 3;
            ctx.beginPath();
            ctx.moveTo(cx - Math.cos(a) * r * 0.4, cy - Math.sin(a) * r * 0.4);
            ctx.lineTo(cx + Math.cos(a) * r * 0.4, cy + Math.sin(a) * r * 0.4);
            ctx.stroke();
          }
        }
      }
    } else {
      // Variant 3: Architectural Tiered Arches & Fluting (拱門射線)
      const colW = size / 6;
      const rowH = size / 3.5;
      for (let row = -1; row <= 5; row++) {
        for (let col = -1; col <= 7; col++) {
          const cx = col * colW + (row % 2 === 0 ? 0 : colW * 0.5);
          const cy = row * rowH;
          for (let k = 1; k <= 3; k++) {
            const wHalf = colW * 0.46 * (k / 3);
            const hTop = rowH * 0.46 * (k / 3);
            ctx.strokeStyle = k === 3 ? 'rgba(228, 190, 114, 0.44)' : 'rgba(210, 174, 102, 0.24)';
            ctx.lineWidth = k === 3 ? 1.2 : 0.8;
            ctx.beginPath();
            ctx.moveTo(cx - wHalf, cy + rowH * 0.5);
            ctx.lineTo(cx - wHalf, cy);
            ctx.arc(cx, cy, wHalf, Math.PI, 0);
            ctx.lineTo(cx + wHalf, cy + rowH * 0.5);
            ctx.stroke();
            if (k === 3) {
              // Vertical sunburst crown lines
              ctx.strokeStyle = 'rgba(218, 182, 108, 0.2)';
              ctx.lineWidth = 0.75;
              ctx.beginPath();
              ctx.moveTo(cx, cy - hTop);
              ctx.lineTo(cx, cy + rowH * 0.45);
              ctx.stroke();
            }
          }
        }
      }
    }
    ctx.restore();
  }

  if (textureCache.size > 20) {
    const first = textureCache.keys().next().value;
    if (first) textureCache.delete(first);
  }
  textureCache.set(key, canvas);
  return canvas;
}

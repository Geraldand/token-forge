import official2014Url from '../assets/frames/official-2014.png';
import official2024Url from '../assets/frames/official-2024.png';
import {
  BorderConfig,
  BorderPresetId,
  BorderShape,
  CanvasFrameConfig,
  FrameGrade,
  FrameMaterialId,
} from '../types';
import { clamp, fbm2D, hexToRgb, mixRgb, pvoronoi, ridgedFbm2D, smooth, valueNoise2D } from './noise';

export interface BorderPresetMeta {
  id: BorderPresetId;
  shape: BorderShape;
  defaultInnerFrac: number;
}

export const BORDER_PRESETS: BorderPresetMeta[] = [
  { id: 'official-2014', shape: 'circle', defaultInnerFrac: 0.844 },
  { id: 'official-2024', shape: 'circle', defaultInnerFrac: 0.919 },
  { id: 'minimal-circle', shape: 'circle', defaultInnerFrac: 0.91 },
  { id: 'minimal-square', shape: 'square', defaultInnerFrac: 0.91 },
  { id: 'metal-circle', shape: 'circle', defaultInnerFrac: 0.86 },
  { id: 'metal-hexagon', shape: 'hexagon', defaultInnerFrac: 0.87 },
  { id: 'metal-octagon', shape: 'octagon', defaultInnerFrac: 0.87 },
  { id: 'metal-square', shape: 'square', defaultInnerFrac: 0.87 },
  { id: 'custom', shape: 'circle', defaultInnerFrac: 0.92 },
  { id: 'none', shape: 'rect', defaultInnerFrac: 1.0 },
];

export interface MaterialPalette {
  id: FrameMaterialId;
  swatch: string;
  spec: [number, number, number];
  bright: [number, number, number];
  mid: [number, number, number];
  dark: [number, number, number];
  deep: [number, number, number];
}

export const FRAME_MATERIALS: MaterialPalette[] = [
  {
    id: 'matte',
    swatch: 'linear-gradient(135deg, #ee6c63, #cf342d 55%, #5c1212)',
    spec: [255, 184, 174],
    bright: [232, 92, 84],
    mid: [204, 48, 42],
    dark: [122, 22, 22],
    deep: [52, 9, 10],
  },
  {
    id: 'bronze',
    swatch: 'linear-gradient(135deg, #fae082, #c45c1b 52%, #421506)',
    spec: [255, 248, 204],
    bright: [238, 146, 54],
    mid: [176, 74, 22],
    dark: [92, 32, 10],
    deep: [34, 11, 4],
  },
  {
    id: 'brushed-steel',
    swatch: 'repeating-linear-gradient(90deg, #dde4ee 0 2px, #98a3b3 2px 4px)',
    spec: [252, 254, 255],
    bright: [210, 218, 230],
    mid: [142, 152, 168],
    dark: [74, 82, 96],
    deep: [28, 32, 40],
  },
  {
    id: 'aged-gold',
    swatch: 'linear-gradient(135deg, #fff4bd, #cfa03a 55%, #593c0d)',
    spec: [255, 251, 220],
    bright: [242, 200, 92],
    mid: [192, 144, 46],
    dark: [112, 78, 20],
    deep: [44, 28, 7],
  },
  {
    id: 'carved-stone',
    swatch: 'radial-gradient(circle at 35% 35%, #b5b8bd, #767a82 58%, #3c3e44)',
    spec: [214, 216, 220],
    bright: [164, 166, 170],
    mid: [116, 118, 124],
    dark: [68, 70, 76],
    deep: [32, 34, 38],
  },
  {
    id: 'walnut-wood',
    swatch: 'repeating-linear-gradient(120deg, #875936 0 3px, #52321b 3px 6px)',
    spec: [198, 152, 108],
    bright: [152, 102, 62],
    mid: [106, 66, 36],
    dark: [64, 38, 19],
    deep: [30, 17, 8],
  },
  {
    id: 'obsidian',
    swatch: 'linear-gradient(135deg, #8f98b0, #232630 45%, #07080c)',
    spec: [228, 236, 252],
    bright: [86, 94, 114],
    mid: [36, 39, 48],
    dark: [18, 20, 26],
    deep: [6, 7, 10],
  },
  {
    id: 'ivory-bone',
    swatch: 'linear-gradient(135deg, #fdf9ee, #d6cab0 58%, #73654e)',
    spec: [255, 253, 246],
    bright: [238, 230, 210],
    mid: [196, 184, 158],
    dark: [130, 118, 96],
    deep: [64, 56, 44],
  },
  {
    id: 'leather-wrap',
    swatch: 'radial-gradient(circle at 35% 35%, #8a563b, #522e1d 60%, #26130b)',
    spec: [176, 128, 98],
    bright: [134, 84, 56],
    mid: [94, 54, 34],
    dark: [56, 30, 18],
    deep: [26, 13, 8],
  },
  {
    id: 'enamel-jade',
    swatch: 'linear-gradient(135deg, #98f0c8, #288c66 52%, #0c3326)',
    spec: [226, 255, 240],
    bright: [98, 196, 152],
    mid: [40, 134, 96],
    dark: [18, 72, 52],
    deep: [7, 30, 22],
  },
];

export const BORDER_QUICK_SWATCHES = [
  '#cf342d',
  '#d87a28',
  '#d4a946',
  '#cfd7e3',
  '#4e5664',
  '#2f8f66',
  '#2f72c4',
  '#7b45b8',
  '#26262c',
];

export function getMaterial(id: FrameMaterialId): MaterialPalette {
  return FRAME_MATERIALS.find((m) => m.id === id) ?? FRAME_MATERIALS[0];
}

export function getBorderShape(preset: BorderPresetId): BorderShape {
  const found = BORDER_PRESETS.find((p) => p.id === preset);
  return found ? found.shape : 'circle';
}

export function getEffectiveInnerFrac(config: BorderConfig): number {
  if (config.preset === 'none') return 1.0;
  let base = 0.86;
  if (config.preset === 'official-2014') {
    base = 1 - (1 - 0.844) * clamp(config.thickness, 0.55, 1.65);
  } else if (config.preset === 'official-2024') {
    base = 1 - (1 - 0.919) * clamp(config.thickness, 0.55, 1.85);
  } else if (config.preset === 'minimal-circle' || config.preset === 'minimal-square') {
    const widthFrac = clamp(0.088 * config.thickness, 0.035, 0.24);
    base = 1 - widthFrac;
  } else if (config.preset === 'custom') {
    base = config.customInnerFrac;
  } else {
    const widthFrac = clamp(0.132 * config.thickness, 0.045, 0.28);
    base = 1 - widthFrac;
  }
  return clamp(base + config.innerOffset, 0.55, 1.04);
}

// =========================================================================
// Official Extracted PNG Assets
// =========================================================================
const officialFrames: { 'official-2014': HTMLImageElement | null; 'official-2024': HTMLImageElement | null } = {
  'official-2014': null,
  'official-2024': null,
};
const frameLoadListeners = new Set<() => void>();

export function onOfficialFramesLoaded(cb: () => void): () => void {
  frameLoadListeners.add(cb);
  return () => frameLoadListeners.delete(cb);
}

function preloadOfficial(key: 'official-2014' | 'official-2024', url: string) {
  const img = new Image();
  img.onload = () => {
    officialFrames[key] = img;
    frameLoadListeners.forEach((cb) => cb());
  };
  img.src = url;
}

preloadOfficial('official-2014', official2014Url);
preloadOfficial('official-2024', official2024Url);

/**
 * Shared exact half-width factor for squares (used identically by BOTH clip path AND frame shader!).
 * This guarantees the interior background NEVER pokes outside the square border!
 */
const SQUARE_APOTHEM_FACTOR = 0.92;

export function traceShapePath(
  ctx: CanvasRenderingContext2D,
  shape: BorderShape,
  cx: number,
  cy: number,
  radius: number,
  rotationDeg = 0,
  rectWidth?: number,
  rectHeight?: number
): void {
  ctx.beginPath();
  const rotRad = (rotationDeg * Math.PI) / 180;

  if (shape === 'rect') {
    const w = rectWidth ?? radius * 2;
    const h = rectHeight ?? radius * 2;
    ctx.rect(cx - w / 2, cy - h / 2, w, h);
    ctx.closePath();
    return;
  }

  if (shape === 'circle') {
    ctx.arc(cx, cy, Math.max(1, radius), 0, Math.PI * 2);
    ctx.closePath();
    return;
  }

  if (shape === 'square') {
    const halfW = radius * SQUARE_APOTHEM_FACTOR;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotRad);
    ctx.rect(-halfW, -halfW, halfW * 2, halfW * 2);
    ctx.closePath();
    ctx.restore();
    return;
  }

  const sides = shape === 'hexagon' ? 6 : 8;
  const startOffset = shape === 'hexagon' ? -Math.PI / 2 : -Math.PI / 8;
  for (let i = 0; i < sides; i++) {
    const angle = startOffset + rotRad + (i * Math.PI * 2) / sides;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

// =========================================================================
// Color Grading Helpers
// =========================================================================
function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) * 0.5;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    hue2rgb(p, q, h + 1 / 3) * 255,
    hue2rgb(p, q, h) * 255,
    hue2rgb(p, q, h - 1 / 3) * 255,
  ];
}

function gradeRgb(
  rgb: [number, number, number],
  grade: FrameGrade,
  primaryRgb: [number, number, number],
  secondaryRgb: [number, number, number],
  gradT: number
): [number, number, number] {
  if (grade.colorMode === 'original') return rgb;
  if (grade.colorMode === 'tint' && grade.tintStrength > 0.005) {
    const lum = (rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114) / 255;
    const tinted: [number, number, number] =
      lum > 0.66
        ? mixRgb(primaryRgb, [255, 253, 246], (lum - 0.66) / 0.34)
        : [
            primaryRgb[0] * (lum / 0.66),
            primaryRgb[1] * (lum / 0.66),
            primaryRgb[2] * (lum / 0.66),
          ];
    return mixRgb(rgb, tinted, grade.tintStrength);
  }
  if (grade.colorMode === 'duotone') {
    const lum = (rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114) / 255;
    const duoBase = mixRgb(primaryRgb, secondaryRgb, clamp(gradT, 0, 1));
    const duo: [number, number, number] =
      lum > 0.68
        ? mixRgb(duoBase, [255, 252, 244], (lum - 0.68) / 0.32)
        : [duoBase[0] * (lum / 0.68), duoBase[1] * (lum / 0.68), duoBase[2] * (lum / 0.68)];
    return mixRgb(rgb, duo, Math.max(0.85, grade.tintStrength));
  }
  if (grade.colorMode === 'hue') {
    const [h, s, l] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
    return hslToRgb(
      (h + grade.hueShift / 360 + 1) % 1,
      clamp(s * (1 + grade.saturationBoost / 100), 0, 1),
      l
    );
  }
  return rgb;
}

const gradedBitmapCache = new Map<string, HTMLCanvasElement>();

function getGradedBitmapFrame(
  img: HTMLImageElement,
  cacheTag: string,
  size: number,
  grade: FrameGrade,
  thickness: number,
  baseInnerFrac: number
): HTMLCanvasElement {
  const key = `${cacheTag}_${size}_${grade.colorMode}_${grade.color}_${grade.color2}_${grade.tintStrength.toFixed(2)}_${grade.hueShift}_${grade.saturationBoost}_${thickness.toFixed(2)}`;
  const cached = gradedBitmapCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (Math.abs(thickness - 1.0) > 0.03 && (cacheTag === 'official-2014' || cacheTag === 'official-2024')) {
    const srcC = document.createElement('canvas');
    srcC.width = size;
    srcC.height = size;
    const sctx = srcC.getContext('2d')!;
    sctx.drawImage(img, 0, 0, size, size);
    const srcData = sctx.getImageData(0, 0, size, size).data;
    const outData = ctx.createImageData(size, size);
    const dst = outData.data;

    const half = size * 0.5;
    const outerR = half - 1;
    const srcInnerR = outerR * baseInnerFrac;
    const dstInnerR = outerR * (1 - (1 - baseInnerFrac) * clamp(thickness, 0.55, 1.85));

    for (let y = 0; y < size; y++) {
      const dy = y + 0.5 - half;
      for (let x = 0; x < size; x++) {
        const dx = x + 0.5 - half;
        const d = Math.hypot(dx, dy);
        if (d < dstInnerR - 1.2 || d > outerR + 1.2) continue;
        const u = clamp((d - dstInnerR) / Math.max(1, outerR - dstInnerR), 0, 1);
        const srcR = srcInnerR + u * (outerR - srcInnerR);
        const inv = d > 0.001 ? srcR / d : 0;
        const sx = clamp(Math.round(half + dx * inv), 0, size - 1);
        const sy = clamp(Math.round(half + dy * inv), 0, size - 1);
        const si = (sy * size + sx) * 4;
        const di = (y * size + x) * 4;
        const aEdge = clamp(outerR + 0.5 - d, 0, 1) * clamp(d - (dstInnerR - 0.5), 0, 1);
        dst[di] = srcData[si];
        dst[di + 1] = srcData[si + 1];
        dst[di + 2] = srcData[si + 2];
        dst[di + 3] = Math.round(srcData[si + 3] * aEdge);
      }
    }
    ctx.putImageData(outData, 0, 0);
  } else {
    ctx.drawImage(img, 0, 0, size, size);
  }

  if (grade.colorMode !== 'original') {
    const imgData = ctx.getImageData(0, 0, size, size);
    const d = imgData.data;
    const pRgb = hexToRgb(grade.color);
    const sRgb = hexToRgb(grade.color2);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4;
        if (d[i + 3] < 4) continue;
        const gradT = (x / size + y / size) * 0.5;
        const out = gradeRgb([d[i], d[i + 1], d[i + 2]], grade, pRgb, sRgb, gradT);
        d[i] = clamp(out[0], 0, 255);
        d[i + 1] = clamp(out[1], 0, 255);
        d[i + 2] = clamp(out[2], 0, 255);
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  if (gradedBitmapCache.size > 20) {
    const first = gradedBitmapCache.keys().next().value;
    if (first) gradedBitmapCache.delete(first);
  }
  gradedBitmapCache.set(key, canvas);
  return canvas;
}

// =========================================================================
// Unified Physical Material + 5-Profile Token Frame Shader
// (Exact matching geometry for circle, square, hexagon, octagon!)
// =========================================================================
const unifiedFrameCache = new Map<string, HTMLCanvasElement>();

function shapeRadialMetric(
  dx: number,
  dy: number,
  shape: BorderShape,
  radius: number,
  rotRad: number
): { normR: number; normalAngle: number; along: number } {
  const angle = Math.atan2(dy, dx);
  const dist = Math.hypot(dx, dy);

  if (shape === 'circle') {
    return { normR: dist / radius, normalAngle: angle, along: (angle + Math.PI) / (Math.PI * 2) };
  }

  if (shape === 'square') {
    // Rotate into square local coordinates so apothem matches traceShapePath 100%!
    const cos = Math.cos(-rotRad);
    const sin = Math.sin(-rotRad);
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;
    const halfW = radius * SQUARE_APOTHEM_FACTOR;
    const ax = Math.abs(lx);
    const ay = Math.abs(ly);
    const normR = Math.max(ax, ay) / halfW;
    // Exact mitered normal angle per side (top/bottom/left/right)
    let localNormal = 0;
    if (ax > ay) {
      localNormal = lx >= 0 ? 0 : Math.PI;
    } else {
      localNormal = ly >= 0 ? Math.PI / 2 : -Math.PI / 2;
    }
    return {
      normR,
      normalAngle: localNormal + rotRad,
      along: (angle + Math.PI) / (Math.PI * 2),
    };
  }

  const sides = shape === 'hexagon' ? 6 : 8;
  const startOffset = shape === 'hexagon' ? -Math.PI / 2 : -Math.PI / 8;
  const sector = (Math.PI * 2) / sides;
  let rel = angle - (startOffset + rotRad);
  rel = ((rel % sector) + sector) % sector;
  const halfSector = sector * 0.5;
  const sectorCenter = angle - (rel - halfSector);
  const apothem = radius * Math.cos(halfSector);
  const projDist = dist * Math.cos(rel - halfSector);
  return {
    normR: projDist / apothem,
    normalAngle: sectorCenter,
    along: (angle + Math.PI) / (Math.PI * 2),
  };
}

/**
 * Evaluates true physical surface microstructure (NOT just color swaps!) for each of the 10 materials.
 * Returns { litDelta, darkMul, specBoost } so wood has wood grain, stone has cracks, steel has brushed grooves,
 * leather has pebbled Voronoi + stitch line, obsidian has sharp crystalline facets, etc.
 */
function evalMaterialSurface(
  matId: FrameMaterialId,
  nx: number,
  ny: number,
  u: number,
  along: number,
  dot: number
): { litDelta: number; darkMul: number; specBoost: number } {
  switch (matId) {
    case 'matte': {
      // Sleek 2024 satin-matte painted metal: smooth clean surface with ultra-fine micro sheen
      const satin = (valueNoise2D(nx * 140, ny * 140, 2024) - 0.5) * 0.03;
      return { litDelta: satin, darkMul: 1.0, specBoost: 0 };
    }
    case 'bronze': {
      // Forged hammered bronze with dark patina veins & warm specular dimples
      const warp = fbm2D(nx * 8, ny * 8, 3, 2014);
      const marble = fbm2D(nx * 11 + warp * 1.4, ny * 11 - warp * 1.1, 4, 2019);
      const [f1] = pvoronoi(nx, ny, 28, 73);
      const hammer = (0.5 - clamp(f1 * 1.5, 0, 1)) * 0.14;
      const vein = 1 - clamp((0.52 - marble) * 0.72, 0, 0.36);
      return { litDelta: (marble - 0.5) * 0.28 + hammer, darkMul: vein, specBoost: Math.max(0, dot) * 0.12 };
    }
    case 'brushed-steel': {
      // Razor-sharp concentric radial brushed metal grooves with anisotropic glint
      const groove = valueNoise2D(along * 12, u * 46, 311);
      const micro = valueNoise2D(along * 40, u * 90, 419);
      const aniso = Math.pow(Math.abs(Math.cos((along * Math.PI * 2) * 2 - 0.8)), 4) * 0.22;
      return {
        litDelta: (groove - 0.5) * 0.24 + (micro - 0.5) * 0.08 + aniso,
        darkMul: 0.92 + groove * 0.14,
        specBoost: aniso * 0.8,
      };
    }
    case 'aged-gold': {
      // Fine sandblasted satin gold with antique darkened inner/outer crevices
      const sand = (valueNoise2D(nx * 180, ny * 180, 503) - 0.5) * 0.1;
      const tarnish = fbm2D(nx * 10, ny * 10, 3, 601);
      const edgeTarnish = (u < 0.22 || u > 0.78) ? 0.84 : 1.0;
      return {
        litDelta: sand + (tarnish - 0.5) * 0.16,
        darkMul: edgeTarnish * (0.86 + tarnish * 0.18),
        specBoost: Math.max(0, dot) * 0.14,
      };
    }
    case 'carved-stone': {
      // Chiseled matte rock with Voronoi mineral cracks, grit & broad non-glossy shading
      const [f1, f2] = pvoronoi(nx, ny, 14, 88);
      const crack = 1 - smooth(0.0, 0.055, f2 - f1);
      const grit = (valueNoise2D(nx * 130, ny * 130, 197) - 0.5) * 0.22;
      const rough = fbm2D(nx * 14, ny * 14, 4, 307);
      return {
        litDelta: (rough - 0.5) * 0.26 + grit - crack * 0.35,
        darkMul: 1 - crack * 0.48,
        specBoost: -0.08,
      };
    }
    case 'walnut-wood': {
      // Fibrous wood grain rings flowing along the frame + subtle dark wood pores
      const warp = fbm2D(along * 8, u * 3, 3, 41) * 0.22;
      const rings = Math.sin((u * 9.5 + warp * 12) * Math.PI * 2) * 0.5 + 0.5;
      const pore = valueNoise2D(along * 95, u * 18, 127) < 0.12 ? -0.18 : 0;
      return {
        litDelta: (rings - 0.5) * 0.34 + pore,
        darkMul: 0.78 + rings * 0.28,
        specBoost: 0.04,
      };
    }
    case 'obsidian': {
      // Sharp ridged volcanic glass facets with razor-narrow glassy specular streaks
      const facet = ridgedFbm2D(nx * 10, ny * 10, 3, 719);
      const glint = Math.pow(clamp(facet * (0.45 + Math.max(0, dot) * 0.75), 0, 1), 3.2) * 0.55;
      return {
        litDelta: (facet - 0.5) * 0.22 + glint,
        darkMul: 0.84 + facet * 0.22,
        specBoost: glint,
      };
    }
    case 'ivory-bone': {
      // Creamy organic bone with fine longitudinal striations & weathered dark hairline fissures
      const stria = valueNoise2D(along * 18, u * 32, 223);
      const [f1, f2] = pvoronoi(nx, ny, 9, 443);
      const fissure = (1 - smooth(0.0, 0.022, f2 - f1)) * 0.45;
      const tone = fbm2D(nx * 7, ny * 7, 3, 61);
      return {
        litDelta: (stria - 0.5) * 0.14 + (tone - 0.5) * 0.14 - fissure * 0.4,
        darkMul: 1 - fissure * 0.52,
        specBoost: 0.04,
      };
    }
    case 'leather-wrap': {
      // Pebbled Voronoi leather grain + recessed saddle-stitch dashed line along ring center
      const [f1, f2, cid] = pvoronoi(nx, ny, 38, 71);
      const pebble = smooth(0.02, 0.13, f2 - f1);
      const stitchBand = Math.abs(u - 0.5) < 0.055;
      const stitchDash = Math.sin(along * Math.PI * 2 * 44) > 0.15;
      const isStitch = stitchBand && stitchDash;
      return {
        litDelta: isStitch ? 0.34 : (pebble - 0.5) * 0.24 + (cid - 0.5) * 0.08,
        darkMul: isStitch ? 1.15 : 0.72 + pebble * 0.32,
        specBoost: isStitch ? 0.1 : -0.04,
      };
    }
    case 'enamel-jade': {
      // Smooth glossy mineral veining with translucent depth & tight wet specular
      const w = fbm2D(nx * 6, ny * 6, 3, 521);
      const vein = Math.pow(1 - Math.abs(Math.sin((nx * 6 + ny * 5 + w * 2.5) * Math.PI)), 7) * 0.32;
      const wetSpec = Math.pow(Math.max(0, dot), 5) * 0.35;
      return {
        litDelta: (w - 0.5) * 0.18 + vein + wetSpec,
        darkMul: 0.9 + w * 0.15,
        specBoost: wetSpec,
      };
    }
  }
}

function getUnifiedLayeredFrame(size: number, config: BorderConfig): HTMLCanvasElement {
  const shape = getBorderShape(config.preset);
  const isMinimal = config.preset === 'minimal-circle' || config.preset === 'minimal-square';
  const effectiveMaterial: FrameMaterialId = isMinimal ? 'matte' : config.material;
  const effectiveStyle = isMinimal ? 'clean' : config.style;
  const widthFrac = isMinimal
    ? clamp(0.088 * config.thickness, 0.035, 0.24)
    : clamp(0.132 * config.thickness, 0.045, 0.28);

  const key = `uni2_${size}_${shape}_${effectiveMaterial}_${effectiveStyle}_${widthFrac.toFixed(3)}_${config.colorMode}_${config.color}_${config.color2}_${config.tintStrength.toFixed(2)}_${config.hueShift}_${config.saturationBoost}_${Math.round(config.rotation)}_${Math.round(config.lightAngle)}`;
  const cached = unifiedFrameCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  const half = size * 0.5;
  const outerR = half - 2;
  const innerFrac = 1 - widthFrac;
  const rotRad = (config.rotation * Math.PI) / 180;
  const lightRad = (config.lightAngle * Math.PI) / 180;

  const mat = getMaterial(effectiveMaterial);
  const pRgb = hexToRgb(config.color);
  const sRgb = hexToRgb(config.color2);

  for (let y = 0; y < size; y++) {
    const dy = y + 0.5 - half;
    const ny = y / size;
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - half;
      const nx = x / size;
      const { normR, normalAngle, along } = shapeRadialMetric(dx, dy, shape, outerR, rotRad);
      if (normR < innerFrac - 0.012 || normR > 1.012) continue;

      const pxScale = shape === 'square' ? outerR * SQUARE_APOTHEM_FACTOR : outerR;
      const alphaOut = clamp((1 - normR) * pxScale + 0.65, 0, 1);
      const alphaIn = clamp((normR - innerFrac) * pxScale + 0.65, 0, 1);
      const alpha = alphaOut * alphaIn;
      if (alpha <= 0.004) continue;

      const u = clamp((normR - innerFrac) / widthFrac, 0, 1);
      const dot = Math.cos(normalAngle - lightRad);
      const lit = (dot + 1) * 0.5;

      const surf = evalMaterialSurface(effectiveMaterial, nx, ny, u, along, dot);

      // 5 Distinct Architectural Cross-Section Profiles!
      let bevelBoost = 0;
      let darkMul = surf.darkMul;

      if (effectiveStyle === 'clean') {
        // 1. Clean 2024-style sleek chamfered ring
        if (u < 0.2) {
          bevelBoost = -dot * 0.36;
          darkMul *= 0.6 + (u / 0.2) * 0.4;
        } else if (u > 0.82) {
          bevelBoost = dot * 0.36;
          if (dot < -0.1) darkMul *= 0.68;
        } else {
          bevelBoost = Math.sin(((u - 0.2) / 0.62) * Math.PI) * 0.05;
        }
      } else if (effectiveStyle === 'bevel') {
        // 2. Classic heavy domed bevel medallion
        if (u < 0.16) {
          bevelBoost = -dot * 0.45;
          darkMul *= 0.32 + (u / 0.16) * 0.68;
        } else if (u > 0.84) {
          bevelBoost = dot * 0.48;
          if (dot < 0) darkMul *= 0.58;
        } else {
          bevelBoost = Math.sin(((u - 0.16) / 0.68) * Math.PI) * 0.22 * (0.35 + lit * 0.65);
        }
      } else if (effectiveStyle === 'groove') {
        // 3. Double-tier recessed groove channel
        if (u < 0.15) {
          bevelBoost = -dot * 0.42;
          darkMul *= 0.38 + (u / 0.15) * 0.62;
        } else if (u > 0.85) {
          bevelBoost = dot * 0.42;
          if (dot < 0) darkMul *= 0.62;
        } else {
          const distC = Math.abs(u - 0.5);
          if (distC < 0.11) {
            darkMul *= 0.36 + (distC / 0.11) * 0.28;
          } else if (distC < 0.19) {
            bevelBoost = 0.24 * (0.4 + lit * 0.6);
          }
        }
      } else if (effectiveStyle === 'stepped') {
        // 4. 3-Step Architectural Terrace / Coin-edge relief
        const stepBand = u < 0.33 ? 0 : u < 0.67 ? 1 : 2;
        const localU = (u - stepBand * 0.333) / 0.333;
        if (localU < 0.18) {
          // Sharp terrace riser shadow/catchlight
          bevelBoost = -dot * 0.38;
          darkMul *= 0.52 + (localU / 0.18) * 0.48;
        } else if (localU > 0.84) {
          bevelBoost = dot * 0.34;
        } else {
          // Subtle elevation difference across steps (middle terrace proudest)
          bevelBoost = stepBand === 1 ? 0.14 : stepBand === 2 ? 0.04 : -0.06;
        }
      } else {
        // 5. Studded forged rim (beveled band + metallic rivets stamped after pixel pass)
        if (u < 0.16) {
          bevelBoost = -dot * 0.42;
          darkMul *= 0.38 + (u / 0.16) * 0.62;
        } else if (u > 0.84) {
          bevelBoost = dot * 0.42;
          if (dot < 0) darkMul *= 0.62;
        } else {
          bevelBoost = Math.sin(((u - 0.16) / 0.68) * Math.PI) * 0.12;
        }
      }

      const t = clamp(lit + surf.litDelta + bevelBoost + surf.specBoost * 0.45, 0, 1);
      let rgb: [number, number, number];
      if (t > 0.82) {
        rgb = mixRgb(mat.bright, mat.spec, (t - 0.82) / 0.18);
      } else if (t > 0.54) {
        rgb = mixRgb(mat.mid, mat.bright, (t - 0.54) / 0.28);
      } else if (t > 0.24) {
        rgb = mixRgb(mat.dark, mat.mid, (t - 0.24) / 0.3);
      } else {
        rgb = mixRgb(mat.deep, mat.dark, t / 0.24);
      }

      rgb = [rgb[0] * darkMul, rgb[1] * darkMul, rgb[2] * darkMul];

      if (config.colorMode !== 'original') {
        rgb = gradeRgb(rgb, config, pRgb, sRgb, lit);
      }

      const idx = (y * size + x) * 4;
      data[idx] = clamp(rgb[0], 0, 255);
      data[idx + 1] = clamp(rgb[1], 0, 255);
      data[idx + 2] = clamp(rgb[2], 0, 255);
      data[idx + 3] = Math.round(alpha * 255);
    }
  }

  ctx.putImageData(imgData, 0, 0);

  if (effectiveStyle === 'studded') {
    const midFrac = (1 + innerFrac) * 0.5;
    const ringW = outerR * widthFrac;
    const studR = Math.max(2, ringW * 0.25);

    const drawStud = (sx: number, sy: number) => {
      ctx.beginPath();
      ctx.arc(sx + studR * 0.2, sy + studR * 0.25, studR * 1.05, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.58)';
      ctx.fill();

      const g = ctx.createRadialGradient(
        sx - studR * 0.35,
        sy - studR * 0.35,
        studR * 0.1,
        sx,
        sy,
        studR
      );
      g.addColorStop(0, `rgb(${mat.spec[0]},${mat.spec[1]},${mat.spec[2]})`);
      g.addColorStop(0.55, `rgb(${mat.mid[0]},${mat.mid[1]},${mat.mid[2]})`);
      g.addColorStop(1, `rgb(${mat.deep[0]},${mat.deep[1]},${mat.deep[2]})`);
      ctx.beginPath();
      ctx.arc(sx, sy, studR, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
    };

    if (shape === 'square') {
      const m = outerR * SQUARE_APOTHEM_FACTOR * midFrac;
      const pts: [number, number][] = [
        [-m, -m],
        [0, -m],
        [m, -m],
        [m, 0],
        [m, m],
        [0, m],
        [-m, m],
        [-m, 0],
      ];
      const cos = Math.cos(rotRad);
      const sin = Math.sin(rotRad);
      pts.forEach(([px, py]) => {
        drawStud(half + px * cos - py * sin, half + px * sin + py * cos);
      });
    } else {
      const count = shape === 'hexagon' ? 6 : shape === 'octagon' ? 8 : 12;
      const startOffset =
        shape === 'hexagon' ? -Math.PI / 2 : shape === 'octagon' ? -Math.PI / 8 : 0;
      const dist = shape === 'circle' ? outerR * midFrac : outerR * midFrac * 0.92;
      for (let i = 0; i < count; i++) {
        const a = startOffset + rotRad + (i * Math.PI * 2) / count;
        drawStud(half + Math.cos(a) * dist, half + Math.sin(a) * dist);
      }
    }
  }

  if (unifiedFrameCache.size > 20) {
    const first = unifiedFrameCache.keys().next().value;
    if (first) unifiedFrameCache.delete(first);
  }
  unifiedFrameCache.set(key, canvas);
  return canvas;
}

export function drawBorder(
  ctx: CanvasRenderingContext2D,
  config: BorderConfig,
  cx: number,
  cy: number,
  radius: number,
  customBorderImg: HTMLImageElement | null,
  interactiveProxy = false
): void {
  if (config.preset === 'none' || config.opacity <= 0.005) return;

  ctx.save();
  ctx.globalAlpha = clamp(config.opacity, 0, 1);

  if (config.outerShadow) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.62)';
    ctx.shadowBlur = radius * 0.085;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = radius * 0.03;
  }

  const drawSize = radius * 2;
  const texSize = interactiveProxy ? 256 : Math.min(1024, Math.max(384, Math.round(drawSize)));

  if (config.preset === 'official-2014' || config.preset === 'official-2024') {
    const srcImg = officialFrames[config.preset];
    if (srcImg) {
      const baseInner = config.preset === 'official-2014' ? 0.844 : 0.919;
      const graded = getGradedBitmapFrame(
        srcImg,
        config.preset,
        texSize,
        config,
        config.thickness,
        baseInner
      );
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((config.rotation * Math.PI) / 180);
      ctx.drawImage(graded, -radius, -radius, drawSize, drawSize);
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  if (config.preset === 'custom') {
    if (customBorderImg) {
      const graded = getGradedBitmapFrame(
        customBorderImg,
        `custom_${customBorderImg.src.slice(-24)}`,
        texSize,
        config,
        1.0,
        config.customInnerFrac
      );
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((config.rotation * Math.PI) / 180);
      ctx.drawImage(graded, -radius, -radius, drawSize, drawSize);
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  const frameCanvas = getUnifiedLayeredFrame(texSize, config);
  ctx.drawImage(frameCanvas, cx - radius, cy - radius, drawSize, drawSize);
  ctx.restore();
}

// =========================================================================
// Realistic Physical Art / Gallery / Picture Canvas Frames
// (Preserves thin-line & polaroid-dossier + 5 tactile real-world material frames!)
// =========================================================================
const canvasFrameCache = new Map<string, HTMLCanvasElement>();

/**
 * Renders a 4-rail 45°-mitered physical material picture frame (Wood, Gilded Gold,
 * Brushed Metal, Carved Stone, Stitched Leather) per-pixel ONLY inside the border band.
 */
function renderPhysicalPictureFrame(
  fctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  band: number,
  style: 'walnut-wood' | 'gilded-baroque' | 'brushed-aluminum' | 'stone-relief' | 'stitched-leather',
  colorHex: string,
  accentHex: string
): void {
  const baseRgb = hexToRgb(colorHex);
  const accRgb = hexToRgb(accentHex);

  // Cast deep realistic inner frame shadow onto the artwork opening FIRST
  fctx.save();
  fctx.beginPath();
  fctx.rect(band, band, w - band * 2, h - band * 2);
  fctx.clip();
  fctx.beginPath();
  fctx.rect(-40, -40, w + 80, h + 80);
  fctx.rect(band, band, w - band * 2, h - band * 2);
  fctx.shadowColor = 'rgba(0,0,0,0.78)';
  fctx.shadowBlur = Math.max(12, band * 0.72);
  fctx.shadowOffsetX = Math.max(2, band * 0.14);
  fctx.shadowOffsetY = Math.max(3, band * 0.2);
  fctx.fillStyle = '#000';
  fctx.fill('evenodd');
  fctx.restore();

  // Render physical frame border pixels into an ImageData buffer and composite over shadow
  const frameOff = document.createElement('canvas');
  frameOff.width = w;
  frameOff.height = h;
  const octx = frameOff.getContext('2d')!;
  const imgData = octx.createImageData(w, h);
  const data = imgData.data;

  const minDim = Math.min(w, h);

  for (let y = 0; y < h; y++) {
    const dTop = y;
    const dBot = h - 1 - y;
    const inVertBand = dTop < band || dBot < band;

    for (let x = 0; x < w; x++) {
      const dLeft = x;
      const dRight = w - 1 - x;
      if (!inVertBand && dLeft >= band && dRight >= band) {
        // Fast skip entire interior opening!
        x = w - band - 1;
        continue;
      }

      const d = Math.min(dTop, dBot, dLeft, dRight);
      if (d >= band) continue;

      // Determine mitered rail (0=top, 1=left, 2=right, 3=bottom)
      let rail = 0;
      let alongPx = x;
      let railLight = 1.14;
      let innerSlopeSign = 1; // +1 when inner edge faces light (bottom/right), -1 when facing away (top/left)

      if (d === dTop) {
        rail = 0;
        alongPx = x;
        railLight = 1.16;
        innerSlopeSign = -1;
      } else if (d === dLeft) {
        rail = 1;
        alongPx = y;
        railLight = 1.04;
        innerSlopeSign = -1;
      } else if (d === dRight) {
        rail = 2;
        alongPx = y;
        railLight = 0.8;
        innerSlopeSign = 1;
      } else {
        rail = 3;
        alongPx = x;
        railLight = 0.68;
        innerSlopeSign = 1;
      }

      // Distance to 45° corner miter join
      const cornerDist = Math.min(
        Math.abs(dTop - dLeft),
        Math.abs(dTop - dRight),
        Math.abs(dBot - dLeft),
        Math.abs(dBot - dRight)
      );
      const miterGroove = cornerDist < 1.35 && d < band * 0.88 ? 0.68 + (cornerDist / 1.35) * 0.32 : 1.0;

      const u = clamp(d / band, 0, 1); // 0 = outer edge, 1 = inner artwork edge
      const nx = x / minDim;
      const ny = y / minDim;
      const alongNorm = alongPx / Math.max(20, band);

      let rgb: [number, number, number] = [baseRgb[0], baseRgb[1], baseRgb[2]];

      if (style === 'walnut-wood') {
        // Authentic 45° mitered hardwood picture frame with inner gilt accent liner
        if (u > 0.88) {
          // Thin inner gilded / cream liner fillet next to artwork
          const lu = (u - 0.88) / 0.12;
          const linerShade = (0.72 + Math.sin(lu * Math.PI) * 0.42) * (0.85 + innerSlopeSign * 0.18);
          rgb = [accRgb[0] * linerShade, accRgb[1] * linerShade, accRgb[2] * linerShade];
          if (u < 0.905 || u > 0.975) rgb = [rgb[0] * 0.42, rgb[1] * 0.42, rgb[2] * 0.42];
        } else {
          const wu = u / 0.88; // 0..1 across wood molding
          // Classic hardwood molding relief curve (outer lip -> recessed cove -> proud curved rail -> inner slope)
          let moldShade = 1.0;
          if (wu < 0.14) {
            moldShade = 0.65 + (wu / 0.14) * 0.55;
          } else if (wu < 0.24) {
            // Subtle dark woodworking cove groove
            moldShade = 0.58 + Math.abs((wu - 0.19) / 0.05) * 0.35;
          } else if (wu < 0.82) {
            // Proud gently-crowned main hardwood body
            const crown = Math.sin(((wu - 0.24) / 0.58) * Math.PI);
            moldShade = 0.86 + crown * 0.3;
          } else {
            // Inner beveled slope down into artwork
            const st = (wu - 0.82) / 0.18;
            moldShade = (0.92 - st * 0.34) * (1 + innerSlopeSign * 0.22);
          }

          // Directional hardwood grain running PARALLEL to each rail!
          const warp = fbm2D(alongNorm * 0.55 + rail * 3.1, wu * 2.2, 3, 29) * 0.45;
          const rings = Math.sin((wu * 6.5 + warp * 9.5 + rail * 0.7) * Math.PI * 2) * 0.5 + 0.5;
          const fineGrain = valueNoise2D(alongPx * 0.16, d * 1.1, 79 + rail * 13);
          const pore = valueNoise2D(alongPx * 0.42, d * 1.8, 197) < 0.08 ? 0.74 : 1.0;
          const woodTex = (0.72 + rings * 0.36 + (fineGrain - 0.5) * 0.18) * pore;

          const total = railLight * moldShade * woodTex * miterGroove;
          rgb = [baseRgb[0] * total, baseRgb[1] * total, baseRgb[2] * total];
        }
      } else if (style === 'gilded-baroque') {
        // Ornate European Museum Gilded Gold Frame (beaded outer trim + antique cove + fluted gold crest + liner)
        if (u > 0.84) {
          // Recessed cream/velvet museum liner fillet
          const lu = (u - 0.84) / 0.16;
          const grain = (valueNoise2D(x * 0.9, y * 0.9, 55) - 0.5) * 0.08;
          const shade = (0.78 + Math.sin(lu * Math.PI) * 0.25 + grain) * (0.9 + innerSlopeSign * 0.14);
          rgb = [accRgb[0] * shade, accRgb[1] * shade, accRgb[2] * shade];
          if (u < 0.87) rgb = [rgb[0] * 0.35, rgb[1] * 0.35, rgb[2] * 0.35];
        } else {
          const gu = u / 0.84;
          const patina = fbm2D(nx * 14, ny * 14, 3, 2014);
          const leafGrain = (valueNoise2D(x * 0.8, y * 0.8, 91) - 0.5) * 0.1;
          let relief = 1.0;
          let tarnish = 0.85 + patina * 0.26;

          if (gu < 0.14) {
            // Outer oxidized bronze edge fillet
            relief = 0.52 + (gu / 0.14) * 0.58;
            tarnish *= 0.78;
          } else if (gu < 0.30) {
            // 3D Sculpted repeating pearl/bead trim along the rail!
            const beadU = (gu - 0.14) / 0.16;
            const beadPitch = Math.max(5, band * 0.18);
            const beadPhase = ((alongPx % beadPitch) / beadPitch) * 2 - 1;
            const beadY = beadU * 2 - 1;
            const beadR2 = beadPhase * beadPhase + beadY * beadY;
            if (beadR2 < 0.95) {
              const dome = Math.sqrt(Math.max(0, 1 - beadR2));
              relief = 0.62 + dome * 0.82 - beadPhase * 0.18 - beadY * 0.16;
            } else {
              relief = 0.32;
              tarnish *= 0.65;
            }
          } else if (gu < 0.50) {
            // Deep antique gilded cove channel
            const cu = (gu - 0.3) / 0.2;
            relief = 0.48 + Math.pow(Math.abs(cu - 0.5) * 2, 1.5) * 0.36;
            tarnish *= 0.8;
          } else if (gu < 0.84) {
            // Proud fluted classical gold crest with carved leaf ridges
            const fu = (gu - 0.5) / 0.34;
            const flutePitch = Math.max(7, band * 0.26);
            const flute = Math.sin((alongPx / flutePitch) * Math.PI * 2) * 0.5 + 0.5;
            const crown = Math.sin(fu * Math.PI);
            relief = 0.74 + crown * 0.44 + flute * crown * 0.28;
          } else {
            // Crisp inner gold bevel lip
            const iu = (gu - 0.84) / 0.16;
            relief = (1.15 - iu * 0.45) * (1 + innerSlopeSign * 0.18);
          }

          const mult = clamp(railLight * relief * tarnish * miterGroove + leafGrain, 0.15, 1.65);
          // Rich metallic specular bloom into bright pale gold
          if (mult > 1.05) {
            rgb = mixRgb(baseRgb, [255, 250, 212], clamp((mult - 1.05) / 0.6, 0, 0.85));
          } else {
            rgb = [baseRgb[0] * mult, baseRgb[1] * mult, baseRgb[2] * mult];
          }
        }
      } else if (style === 'brushed-aluminum') {
        // Modern Museum Anodized Brushed Metal Gallery Frame + thin inset archival spacer
        if (u > 0.86) {
          const lu = (u - 0.86) / 0.14;
          const spShade = 0.86 + Math.sin(lu * Math.PI) * 0.14;
          rgb = [accRgb[0] * spShade, accRgb[1] * spShade, accRgb[2] * spShade];
          if (u < 0.89) rgb = [rgb[0] * 0.32, rgb[1] * 0.32, rgb[2] * 0.32];
        } else {
          const mu = u / 0.86;
          // Razor-sharp directional brushed metal lines running along each rail
          const streak = valueNoise2D(alongPx * 0.045, d * 1.45, 311 + rail * 7);
          const micro = valueNoise2D(alongPx * 0.25, d * 1.8, 419);
          const brush = 0.84 + streak * 0.26 + (micro - 0.5) * 0.1;

          let profile = 1.0;
          if (mu < 0.1) {
            profile = 0.72 + (mu / 0.1) * 0.52;
          } else if (mu > 0.86) {
            const it = (mu - 0.86) / 0.14;
            profile = (0.95 - it * 0.38) * (1 + innerSlopeSign * 0.24);
          } else {
            // Sleek subtly-angled flat anodized metal face
            const sheen = 0.96 + Math.sin(((alongPx / Math.max(w, h)) + mu * 0.25) * Math.PI) * 0.16;
            profile = sheen;
          }

          const mult = railLight * profile * brush * miterGroove;
          if (mult > 1.15) {
            rgb = mixRgb(baseRgb, [248, 251, 255], clamp((mult - 1.15) / 0.55, 0, 0.7));
          } else {
            rgb = [baseRgb[0] * mult, baseRgb[1] * mult, baseRgb[2] * mult];
          }
        }
      } else if (style === 'stone-relief') {
        // Carved Ashlar Stone Tablet Frame with block joints, chiseled bevels & mineral grit
        const blockLen = Math.max(36, band * 2.2);
        const blockPos = (alongPx + rail * 23) % blockLen;
        const nearJoint = Math.min(blockPos, blockLen - blockPos);
        const jointGroove = nearJoint < 2.2 && u > 0.08 && u < 0.92 ? 0.42 + (nearJoint / 2.2) * 0.58 : 1.0;

        // Slight stone-to-stone color/brightness variation
        const blockId = Math.floor((alongPx + rail * 23) / blockLen);
        const blockTint = 0.92 + valueNoise2D(blockId * 3.7, rail * 5.3, 17) * 0.18;

        const [f1, f2] = pvoronoi(nx, ny, 16, 88);
        const crack = 1 - smooth(0.0, 0.048, f2 - f1);
        const grit = (valueNoise2D(x * 0.95, y * 0.95, 211) - 0.5) * 0.24;
        const mottle = fbm2D(nx * 10, ny * 10, 4, 103);

        let chisel = 1.0;
        if (u < 0.18) {
          // Chiseled outer bevel
          chisel = 0.65 + (u / 0.18) * 0.48;
        } else if (u > 0.80) {
          // Deep chiseled inner bevel
          const it = (u - 0.8) / 0.2;
          chisel = (0.92 - it * 0.44) * (1 + innerSlopeSign * 0.26);
        } else if (u > 0.44 && u < 0.56) {
          // Subtle carved architectural recess line
          chisel = 0.72 + Math.abs((u - 0.5) / 0.06) * 0.24;
        }

        const stoneTex = (0.76 + (mottle - 0.5) * 0.34 + grit) * (1 - crack * 0.42) * blockTint;
        const mult = clamp(railLight * chisel * stoneTex * jointGroove * miterGroove, 0.12, 1.38);
        rgb = [baseRgb[0] * mult, baseRgb[1] * mult, baseRgb[2] * mult];
      } else {
        // 'stitched-leather': Hand-Bound Pebbled Leather Frame with Saddle Stitching
        const [f1, f2, cid] = pvoronoi(nx, ny, 44, 71);
        const pebble = smooth(0.015, 0.12, f2 - f1);
        const dome = clamp(1 - f1 * 1.25, 0, 1);
        const macro = fbm2D(nx * 6, ny * 6, 3, 19);

        // Burnished darkened edges + soft padded cushion across center
        let cushion = 0.82 + Math.sin(u * Math.PI) * 0.3;
        if (u < 0.12) cushion *= 0.55 + (u / 0.12) * 0.45;
        if (u > 0.88) cushion *= 0.52 + ((1 - u) / 0.12) * 0.48;

        // Recessed saddle-stitch line near inner edge (u ≈ 0.74)
        const stitchDist = Math.abs(u - 0.74);
        const stitchPitch = Math.max(7, band * 0.24);
        const stitchCycle = (alongPx % stitchPitch) / stitchPitch;
        const inStitchThread = stitchDist < 0.042 && stitchCycle > 0.16 && stitchCycle < 0.76 && cornerDist > band * 0.18;
        const inStitchHole = stitchDist < 0.068 && !inStitchThread && cornerDist > band * 0.18;

        if (inStitchThread) {
          const threadLit = (0.85 + Math.sin(((stitchCycle - 0.16) / 0.6) * Math.PI) * 0.35) * railLight;
          rgb = [accRgb[0] * threadLit, accRgb[1] * threadLit, accRgb[2] * threadLit];
        } else {
          const leatherTex = 0.62 + pebble * 0.3 + dome * 0.14 + (cid - 0.5) * 0.08 + (macro - 0.5) * 0.16;
          const holeDim = inStitchHole ? 0.56 : 1.0;
          const mult = clamp(railLight * cushion * leatherTex * holeDim, 0.1, 1.35);
          rgb = [baseRgb[0] * mult, baseRgb[1] * mult, baseRgb[2] * mult];
        }
      }

      // Crisp 1px outer highlight & inner rim dark contact line
      if (d < 1.2) {
        const edgeBoost = rail <= 1 ? 1.18 : 0.65;
        rgb = [rgb[0] * edgeBoost, rgb[1] * edgeBoost, rgb[2] * edgeBoost];
      } else if (d > band - 1.5) {
        rgb = [rgb[0] * 0.48, rgb[1] * 0.48, rgb[2] * 0.48];
      }

      const i = (y * w + x) * 4;
      data[i] = clamp(rgb[0], 0, 255);
      data[i + 1] = clamp(rgb[1], 0, 255);
      data[i + 2] = clamp(rgb[2], 0, 255);
      data[i + 3] = 255;
    }
  }

  octx.putImageData(imgData, 0, 0);

  // Add 4 forged brass corner book-protectors with rivets on 'stitched-leather'
  if (style === 'stitched-leather') {
    const leg = Math.max(18, Math.round(band * 1.45));
    const thick = Math.max(8, Math.round(band * 0.48));
    const corners: [number, number, number, number][] = [
      [0, 0, 1, 1],
      [w, 0, -1, 1],
      [w, h, -1, -1],
      [0, h, 1, -1],
    ];
    corners.forEach(([cx, cy, sx, sy]) => {
      octx.save();
      octx.translate(cx, cy);
      octx.scale(sx, sy);

      // L-shaped chamfered brass corner bracket
      octx.beginPath();
      octx.moveTo(0, 0);
      octx.lineTo(leg, 0);
      octx.lineTo(leg - thick * 0.35, thick);
      octx.lineTo(thick, thick);
      octx.lineTo(thick, leg - thick * 0.35);
      octx.lineTo(0, leg);
      octx.closePath();

      const grad = octx.createLinearGradient(0, 0, leg, leg);
      grad.addColorStop(0, `rgb(${clamp(accRgb[0] * 1.3 + 35, 0, 255)},${clamp(accRgb[1] * 1.3 + 25, 0, 255)},${clamp(accRgb[2] * 1.2 + 10, 0, 255)})`);
      grad.addColorStop(0.55, `rgb(${accRgb[0]},${accRgb[1]},${accRgb[2]})`);
      grad.addColorStop(1, `rgb(${Math.round(accRgb[0] * 0.45)},${Math.round(accRgb[1] * 0.4)},${Math.round(accRgb[2] * 0.35)})`);

      octx.shadowColor = 'rgba(0,0,0,0.65)';
      octx.shadowBlur = 4;
      octx.fillStyle = grad;
      octx.fill();
      octx.shadowColor = 'transparent';
      octx.strokeStyle = 'rgba(0,0,0,0.65)';
      octx.lineWidth = 1.2;
      octx.stroke();

      // Miniature brass rivets
      const rivR = Math.max(1.8, thick * 0.16);
      const rivets: [number, number][] = [
        [leg * 0.72, thick * 0.5],
        [thick * 0.5, leg * 0.72],
        [thick * 0.48, thick * 0.48],
      ];
      rivets.forEach(([rx, ry]) => {
        octx.beginPath();
        octx.arc(rx, ry, rivR, 0, Math.PI * 2);
        octx.fillStyle = 'rgba(255,248,215,0.85)';
        octx.fill();
        octx.strokeStyle = 'rgba(40,25,10,0.85)';
        octx.lineWidth = 0.8;
        octx.stroke();
      });

      octx.restore();
    });
  }

  fctx.drawImage(frameOff, 0, 0);
}

export function drawCanvasFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frame: CanvasFrameConfig
): void {
  if (frame.style === 'none' || frame.opacity <= 0.01) return;

  const key = `cf3_${w}_${h}_${frame.style}_${frame.color}_${frame.accentColor}_${frame.thickness.toFixed(3)}_${frame.opacity.toFixed(2)}`;
  let cached = canvasFrameCache.get(key);

  if (!cached) {
    cached = document.createElement('canvas');
    cached.width = w;
    cached.height = h;
    const fctx = cached.getContext('2d')!;
    const minDim = Math.min(w, h);
    const m = Math.max(10, Math.round(minDim * frame.thickness));
    const lw = Math.max(1.2, minDim * 0.003);

    const col = frame.color;
    const acc = frame.accentColor;

    fctx.save();

    if (frame.style === 'thin-line') {
      // Preserved Minimal Hairline Frame
      fctx.shadowColor = 'rgba(0,0,0,0.65)';
      fctx.shadowBlur = 6;
      fctx.strokeStyle = col;
      fctx.lineWidth = lw * 1.15;
      fctx.strokeRect(m, m, w - m * 2, h - m * 2);

      const tick = Math.max(6, m * 0.45);
      fctx.strokeStyle = acc;
      fctx.lineWidth = lw * 1.5;
      const corners: [number, number, number, number][] = [
        [m, m, 1, 1],
        [w - m, m, -1, 1],
        [w - m, h - m, -1, -1],
        [m, h - m, 1, -1],
      ];
      corners.forEach(([cx, cy, sx, sy]) => {
        fctx.beginPath();
        fctx.moveTo(cx + sx * tick, cy);
        fctx.lineTo(cx, cy);
        fctx.lineTo(cx, cy + sy * tick);
        fctx.stroke();
      });
    } else if (frame.style === 'polaroid-dossier') {
      // Preserved Vintage Photo / Investigation Dossier Frame
      const side = Math.max(12, Math.round(m * 1.05));
      const bottom = Math.round(side * 2.4);

      fctx.save();
      fctx.beginPath();
      fctx.rect(side, side, w - side * 2, h - side - bottom);
      fctx.clip();
      fctx.beginPath();
      fctx.rect(-30, -30, w + 60, h + 60);
      fctx.rect(side, side, w - side * 2, h - side - bottom);
      fctx.shadowColor = 'rgba(0,0,0,0.68)';
      fctx.shadowBlur = 12;
      fctx.shadowOffsetX = 1;
      fctx.shadowOffsetY = 2;
      fctx.fillStyle = '#000';
      fctx.fill('evenodd');
      fctx.restore();

      fctx.beginPath();
      fctx.rect(0, 0, w, h);
      fctx.rect(side, side, w - side * 2, h - side - bottom);
      fctx.fillStyle = col;
      fctx.fill('evenodd');

      fctx.save();
      fctx.beginPath();
      fctx.rect(0, 0, w, h);
      fctx.rect(side, side, w - side * 2, h - side - bottom);
      fctx.clip('evenodd');
      const g = fctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, 'rgba(255,255,255,0.16)');
      g.addColorStop(1, 'rgba(60,40,20,0.14)');
      fctx.fillStyle = g;
      fctx.fillRect(0, 0, w, h);
      fctx.restore();

      fctx.strokeStyle = 'rgba(0,0,0,0.28)';
      fctx.lineWidth = 1.2;
      fctx.strokeRect(side, side, w - side * 2, h - side - bottom);
    } else {
      // 5 Realistic Physical Material Picture Frames!
      const band = Math.max(14, Math.round(minDim * clamp(frame.thickness * 1.35, 0.028, 0.16)));
      renderPhysicalPictureFrame(fctx, w, h, band, frame.style, col, acc);
    }

    fctx.restore();

    if (canvasFrameCache.size > 16) {
      const first = canvasFrameCache.keys().next().value;
      if (first) canvasFrameCache.delete(first);
    }
    canvasFrameCache.set(key, cached);
  }

  ctx.save();
  ctx.globalAlpha = clamp(frame.opacity, 0, 1);
  ctx.drawImage(cached, 0, 0);
  ctx.restore();
}

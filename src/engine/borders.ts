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
import { clamp, fbm2D, hexToRgb, mixRgb, pvoronoi, valueNoise2D } from './noise';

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
    id: 'patina-copper',
    swatch: 'linear-gradient(135deg, #ecc278, #8e6132 45%, #377064 82%, #1a3832)',
    spec: [255, 240, 198],
    bright: [222, 168, 92],
    mid: [148, 98, 52],
    dark: [74, 56, 42],
    deep: [28, 34, 32],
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
    id: 'smoked-titanium',
    swatch: 'linear-gradient(135deg, #b8cce8, #444d5e 42%, #181c24 85%)',
    spec: [232, 242, 255],
    bright: [132, 146, 168],
    mid: [62, 70, 84],
    dark: [28, 32, 40],
    deep: [11, 13, 18],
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
    id: 'gloss-lacquer',
    swatch: 'linear-gradient(135deg, #d8ecff, #2c68b0 38%, #102a52 78%, #071326)',
    spec: [248, 252, 255],
    bright: [92, 158, 230],
    mid: [36, 88, 156],
    dark: [16, 42, 84],
    deep: [7, 18, 38],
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

const LEGACY_MATERIAL_MAP: Record<string, FrameMaterialId> = {
  'carved-stone': 'patina-copper',
  obsidian: 'smoked-titanium',
  'leather-wrap': 'gloss-lacquer',
};

export function getMaterial(id: FrameMaterialId | string): MaterialPalette {
  const mapped = LEGACY_MATERIAL_MAP[id] ?? id;
  return FRAME_MATERIALS.find((m) => m.id === mapped) ?? FRAME_MATERIALS[0];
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
let officialFramesReadyVer = 0;
const frameLoadListeners = new Set<() => void>();

export function getOfficialFramesReadyVersion(): number {
  return officialFramesReadyVer;
}

export function onOfficialFramesLoaded(cb: () => void): () => void {
  frameLoadListeners.add(cb);
  return () => frameLoadListeners.delete(cb);
}

function preloadOfficial(key: 'official-2014' | 'official-2024', url: string) {
  const img = new Image();
  img.onload = () => {
    officialFrames[key] = img;
    officialFramesReadyVer++;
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
): {
  normR: number;
  normalAngle: number;
  along: number;
  railAxis: number;
  railId: number;
  miterGroove: number;
} {
  const angle = Math.atan2(dy, dx);
  const dist = Math.hypot(dx, dy);

  if (shape === 'circle') {
    return {
      normR: dist / radius,
      normalAngle: angle,
      along: (angle + Math.PI) / (Math.PI * 2),
      railAxis: 0,
      railId: 0,
      miterGroove: 1,
    };
  }

  if (shape === 'square') {
    const cos = Math.cos(-rotRad);
    const sin = Math.sin(-rotRad);
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;
    const halfW = radius * SQUARE_APOTHEM_FACTOR;
    const ax = Math.abs(lx);
    const ay = Math.abs(ly);
    const normR = Math.max(ax, ay) / halfW;
    let localNormal = 0;
    let railAxis = lx / halfW;
    let railId = 0;
    if (ax > ay) {
      localNormal = lx >= 0 ? 0 : Math.PI;
      railAxis = ly / halfW;
      railId = lx >= 0 ? 2 : 1;
    } else {
      localNormal = ly >= 0 ? Math.PI / 2 : -Math.PI / 2;
      railAxis = lx / halfW;
      railId = ly >= 0 ? 3 : 0;
    }
    const miterPx = Math.abs(ax - ay);
    const miterGroove = miterPx < 1.8 ? 0.74 + (miterPx / 1.8) * 0.26 : 1.0;
    return {
      normR,
      normalAngle: localNormal + rotRad,
      along: (angle + Math.PI) / (Math.PI * 2),
      railAxis,
      railId,
      miterGroove,
    };
  }

  const sides = shape === 'hexagon' ? 6 : 8;
  const startOffset = shape === 'hexagon' ? -Math.PI / 2 : -Math.PI / 8;
  const sector = (Math.PI * 2) / sides;
  let rel = angle - (startOffset + rotRad);
  rel = ((rel % sector) + sector) % sector;
  const sectorIdx =
    Math.floor((((angle - (startOffset + rotRad)) % (Math.PI * 2)) + Math.PI * 2) / sector) %
    sides;
  const halfSector = sector * 0.5;
  const sectorCenter = angle - (rel - halfSector);
  const apothem = radius * Math.cos(halfSector);
  const projDist = dist * Math.cos(rel - halfSector);
  const tangentDist = dist * Math.sin(rel - halfSector);
  const miterPx = Math.abs(Math.abs(rel - halfSector) - halfSector) * dist;
  const miterGroove = miterPx < 1.6 ? 0.78 + (miterPx / 1.6) * 0.22 : 1.0;
  return {
    normR: projDist / apothem,
    normalAngle: sectorCenter,
    along: (angle + Math.PI) / (Math.PI * 2),
    railAxis: tangentDist / apothem,
    railId: sectorIdx,
    miterGroove,
  };
}

/**
 * Evaluates true physical surface microstructure (NOT just color swaps!) for each of the 10 materials.
 * Returns { litDelta, darkMul, specBoost } so wood has wood grain, stone has cracks, steel has brushed grooves,
 * leather has pebbled Voronoi + stitch line, obsidian has sharp crystalline facets, etc.
 */
interface SurfaceResult {
  litDelta: number;
  darkMul: number;
  specBoost: number;
  accentMix?: number;
  accentRgb?: [number, number, number];
}

function evalMaterialSurface(
  matId: FrameMaterialId,
  shape: BorderShape,
  nx: number,
  ny: number,
  u: number,
  along: number,
  railAxis: number,
  railId: number,
  dot: number
): SurfaceResult {
  const mappedId = (LEGACY_MATERIAL_MAP[matId] ?? matId) as FrameMaterialId;
  const ang = along * Math.PI * 2;
  const seamCos = Math.cos(ang);
  const seamSin = Math.sin(ang);
  switch (mappedId) {
    case 'matte': {
      const satin = (valueNoise2D(nx * 140, ny * 140, 2024) - 0.5) * 0.03;
      return { litDelta: satin, darkMul: 1.0, specBoost: 0 };
    }
    case 'bronze': {
      const warp = fbm2D(nx * 8, ny * 8, 3, 2014);
      const marble = fbm2D(nx * 11 + warp * 1.4, ny * 11 - warp * 1.1, 4, 2019);
      const [f1] = pvoronoi(nx, ny, 28, 73);
      const hammer = (0.5 - clamp(f1 * 1.5, 0, 1)) * 0.14;
      const vein = 1 - clamp((0.52 - marble) * 0.72, 0, 0.36);
      return { litDelta: (marble - 0.5) * 0.28 + hammer, darkMul: vein, specBoost: Math.max(0, dot) * 0.12 };
    }
    case 'brushed-steel': {
      const groove = valueNoise2D(seamCos * 2.5 + 10, u * 44 + seamSin * 1.8, 311);
      const micro = valueNoise2D(seamCos * 6 + 20, u * 88 + seamSin * 4, 419);
      const aniso = Math.pow(Math.abs(Math.cos(ang * 2 - 0.8)), 4) * 0.22;
      return {
        litDelta: (groove - 0.5) * 0.22 + (micro - 0.5) * 0.08 + aniso,
        darkMul: 0.92 + groove * 0.14,
        specBoost: aniso * 0.8,
      };
    }
    case 'aged-gold': {
      const sand = (valueNoise2D(nx * 180, ny * 180, 503) - 0.5) * 0.1;
      const tarnish = fbm2D(nx * 10, ny * 10, 3, 601);
      const edgeTarnish = (u < 0.22 || u > 0.78) ? 0.84 : 1.0;
      return {
        litDelta: sand + (tarnish - 0.5) * 0.16,
        darkMul: edgeTarnish * (0.86 + tarnish * 0.18),
        specBoost: Math.max(0, dot) * 0.14,
      };
    }
    case 'patina-copper': {
      const patinaCloud = fbm2D(nx * 9, ny * 9, 4, 407);
      const fineCast = (valueNoise2D(nx * 150, ny * 150, 229) - 0.5) * 0.09;
      const edgeRecess = clamp(Math.max(1 - u / 0.26, (u - 0.74) / 0.26), 0, 1);
      const centerRidge = Math.sin(u * Math.PI);
      const patinaMask = clamp(edgeRecess * 0.72 + clamp((0.56 - patinaCloud) * 1.4, 0, 1) * 0.45 - centerRidge * 0.28, 0, 0.82);
      const burnish = centerRidge * Math.pow(Math.max(0, dot), 2) * 0.26;
      return {
        litDelta: fineCast + burnish + (patinaCloud - 0.5) * 0.14,
        darkMul: 0.9 + centerRidge * 0.12,
        specBoost: burnish * 0.7,
        accentMix: patinaMask,
        accentRgb: [64, 134, 118],
      };
    }
    case 'walnut-wood': {
      // Seamless natural hardwood: continuous carved slab on circles, authentic 45°-mitered parallel grain on square/polygons!
      if (shape === 'circle') {
        const gx = nx * 0.951 - ny * 0.309;
        const gy = nx * 0.309 + ny * 0.951;
        const warp = fbm2D(gx * 2.6, gy * 8.5, 3, 41) * 0.28;
        const rings = Math.sin((gy * 14 + warp * 8.5) * Math.PI * 2) * 0.5 + 0.5;
        const fineGrain = valueNoise2D(gx * 16, gy * 92, 79);
        const pore = valueNoise2D(gx * 48, gy * 150, 197) < 0.08 ? -0.14 : 0;
        return {
          litDelta: (rings - 0.5) * 0.28 + (fineGrain - 0.5) * 0.1 + pore,
          darkMul: 0.8 + rings * 0.24,
          specBoost: 0.05,
        };
      }
      const warp = fbm2D(railAxis * 1.4 + railId * 4.3, u * 2.4, 3, 41) * 0.32;
      const rings = Math.sin((u * 5.2 + warp * 7.5 + railId * 0.65) * Math.PI * 2) * 0.5 + 0.5;
      const fineGrain = valueNoise2D(railAxis * 14 + railId * 17, u * 36, 79 + railId * 11);
      const pore = valueNoise2D(railAxis * 42 + railId * 9, u * 64, 197) < 0.08 ? -0.15 : 0;
      return {
        litDelta: (rings - 0.5) * 0.3 + (fineGrain - 0.5) * 0.12 + pore,
        darkMul: 0.78 + rings * 0.26,
        specBoost: 0.04,
      };
    }
    case 'smoked-titanium': {
      const lathe = valueNoise2D(seamCos * 3 + 15, u * 64 + seamSin * 2, 733);
      const aniso1 = Math.pow(Math.abs(Math.cos(ang * 2 - 0.55)), 7) * 0.36;
      const aniso2 = Math.pow(Math.abs(Math.sin(ang * 2 - 0.2)), 12) * 0.18;
      const rimGlint = (u < 0.12 || u > 0.88) && dot > 0.15 ? 0.22 : 0;
      return {
        litDelta: (lathe - 0.5) * 0.11 + aniso1 + aniso2 + rimGlint,
        darkMul: 0.9 + lathe * 0.12,
        specBoost: aniso1 * 1.1 + rimGlint,
      };
    }
    case 'ivory-bone': {
      const stria = valueNoise2D(seamCos * 4 + 12, u * 24 + seamSin * 3, 223);
      const tone = fbm2D(nx * 6, ny * 6, 3, 61);
      const glaze = Math.pow(Math.max(0, dot), 4) * 0.22 * Math.sin(u * Math.PI);
      return {
        litDelta: (stria - 0.5) * 0.07 + (tone - 0.5) * 0.08 + glaze,
        darkMul: 0.96 + tone * 0.06,
        specBoost: glaze,
      };
    }
    case 'gloss-lacquer': {
      // Luxury cloisonné piano-lacquer enamel with crisp curved studio reflection ribbon & gilded trim edges
      const isTrim = u < 0.095 || u > 0.905;
      if (isTrim) {
        const trimLit = 0.72 + Math.max(0, dot) * 0.48;
        return {
          litDelta: 0.28 * trimLit,
          darkMul: 1.0,
          specBoost: 0.28,
          accentMix: 0.88,
          accentRgb: [228, 192, 114],
        };
      }
      // Smooth curved specular reflection ribbon sweeping along the domed enamel surface
      const arcPos = Math.abs(u - 0.36);
      const ribbon = Math.exp(-arcPos * arcPos * 62) * Math.pow(clamp((dot + 0.45) / 1.45, 0, 1), 2.2) * 0.58;
      const subBounce = Math.exp(-Math.pow(u - 0.74, 2) * 40) * Math.max(0, -dot) * 0.18;
      return {
        litDelta: ribbon + subBounce - 0.06,
        darkMul: 0.92 + Math.sin(u * Math.PI) * 0.14,
        specBoost: ribbon * 1.25,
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

  const key = `uni3_${size}_${shape}_${effectiveMaterial}_${effectiveStyle}_${widthFrac.toFixed(3)}_${config.colorMode}_${config.color}_${config.color2}_${config.tintStrength.toFixed(2)}_${config.hueShift}_${config.saturationBoost}_${Math.round(config.rotation)}_${Math.round(config.lightAngle)}`;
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
      const { normR, normalAngle, along, railAxis, railId, miterGroove } = shapeRadialMetric(
        dx,
        dy,
        shape,
        outerR,
        rotRad
      );
      if (normR < innerFrac - 0.012 || normR > 1.012) continue;

      const pxScale = shape === 'square' ? outerR * SQUARE_APOTHEM_FACTOR : outerR;
      const alphaOut = clamp((1 - normR) * pxScale + 0.65, 0, 1);
      const alphaIn = clamp((normR - innerFrac) * pxScale + 0.65, 0, 1);
      const alpha = alphaOut * alphaIn;
      if (alpha <= 0.004) continue;

      const u = clamp((normR - innerFrac) / widthFrac, 0, 1);
      const dot = Math.cos(normalAngle - lightRad);
      const lit = (dot + 1) * 0.5;

      const surf = evalMaterialSurface(
        effectiveMaterial,
        shape,
        nx,
        ny,
        u,
        along,
        railAxis,
        railId,
        dot
      );

      // 5 Distinct Architectural Cross-Section Profiles!
      // 'clean' stays 100% original; 'bevel', 'groove', 'stepped', 'studded' use true 3D normal-slope lighting!
      let darkMul = surf.darkMul * (effectiveMaterial === 'walnut-wood' ? miterGroove : 1);
      let t: number;

      if (effectiveStyle === 'clean') {
        // 1. Clean 2024-style sleek chamfered ring (preserved untouched)
        let bevelBoost = 0;
        if (u < 0.2) {
          bevelBoost = -dot * 0.36;
          darkMul *= 0.6 + (u / 0.2) * 0.4;
        } else if (u > 0.82) {
          bevelBoost = dot * 0.36;
          if (dot < -0.1) darkMul *= 0.68;
        } else {
          bevelBoost = Math.sin(((u - 0.2) / 0.62) * Math.PI) * 0.05;
        }
        t = clamp(lit + surf.litDelta + bevelBoost + surf.specBoost * 0.45, 0, 1);
      } else {
        let slope = 0;
        let elevBias = 0;
        let ridgeGleam = 0;

        if (effectiveStyle === 'bevel') {
          // 2. Sculpted Faceted Crown Prism (4-plane architectural chamfer + razor central crest!)
          if (u < 0.11) {
            // Deep recessed inner rabbet wall
            slope = 2.9;
            darkMul *= 0.38 + (u / 0.11) * 0.56;
            elevBias = -0.08;
          } else if (u < 0.48) {
            // Broad rising inner faceted chamfer plane
            const p = (u - 0.11) / 0.37;
            slope = 1.45 - p * 0.45;
            elevBias = -0.02 + p * 0.12;
            // Crisp lip catchlight at u ≈ 0.11
            if (u < 0.15) ridgeGleam = (1 - (u - 0.11) / 0.04) * 0.16 * (0.35 + (1 - lit) * 0.65);
          } else if (u <= 0.52) {
            // Sharp sculpted central crown apex ridge
            slope = ((0.5 - u) / 0.02) * 0.95;
            elevBias = 0.16;
            ridgeGleam = (1 - Math.abs(u - 0.5) / 0.02) * 0.26 * (0.45 + lit * 0.55);
          } else if (u < 0.89) {
            // Broad descending outer faceted chamfer plane
            const p = (u - 0.52) / 0.37;
            slope = -(1.0 + p * 0.45);
            elevBias = 0.1 - p * 0.12;
            if (u > 0.85) ridgeGleam = ((u - 0.85) / 0.04) * 0.14 * (0.35 + lit * 0.65);
          } else {
            // Steep grounded outer rim bevel
            slope = -2.9;
            darkMul *= 0.94 - ((u - 0.89) / 0.11) * 0.5;
            elevBias = -0.08;
          }
        } else if (effectiveStyle === 'groove') {
          // 3. Twin-Rail Fluted Inlay Channel (two sculpted rounded rails + deep dark channel + center filigree bead)
          if (u < 0.28) {
            // Inner sculpted convex rail
            const ru = u / 0.28;
            slope = (0.5 - ru) * 4.6;
            elevBias = 0.08 + Math.sin(ru * Math.PI) * 0.08;
            if (ru < 0.16) darkMul *= 0.52 + (ru / 0.16) * 0.48;
            if (ru > 0.84) darkMul *= 1 - ((ru - 0.84) / 0.16) * 0.32;
            ridgeGleam = Math.pow(Math.max(0, Math.sin(ru * Math.PI)), 6) * 0.16;
          } else if (u < 0.36) {
            // Steep inner groove wall plunging into recessed channel
            const wu = (u - 0.28) / 0.08;
            slope = -3.2;
            darkMul *= 0.72 - wu * 0.46;
            elevBias = -0.14;
          } else if (u < 0.64) {
            // Deeply milled dark satin inlay channel with delicate raised central pinstripe bead
            const distMid = Math.abs(u - 0.5);
            if (distMid < 0.055) {
              const bu = distMid / 0.055;
              slope = (0.5 - u) * 44;
              darkMul *= 0.92 - bu * 0.42;
              elevBias = 0.08 * (1 - bu);
              ridgeGleam = (1 - bu) * 0.22 * (0.4 + lit * 0.6);
            } else {
              // Deep concave channel bed with subtle corner AO near walls
              const wallProx = clamp((distMid - 0.08) / 0.06, 0, 1);
              slope = (0.5 - u) * 0.6;
              darkMul *= 0.46 - wallProx * 0.16;
              elevBias = -0.16;
            }
          } else if (u < 0.72) {
            // Steep outer groove wall catching directional light
            const wu = (u - 0.64) / 0.08;
            slope = 3.2;
            darkMul *= 0.26 + wu * 0.52;
            elevBias = -0.12 + wu * 0.14;
          } else {
            // Outer sculpted convex rail
            const ru = (u - 0.72) / 0.28;
            slope = (0.5 - ru) * 4.6;
            elevBias = 0.08 + Math.sin(ru * Math.PI) * 0.08;
            if (ru < 0.16) darkMul *= 0.68 + (ru / 0.16) * 0.32;
            if (ru > 0.84) darkMul *= 1 - ((ru - 0.84) / 0.16) * 0.5;
            ridgeGleam = Math.pow(Math.max(0, Math.sin(ru * Math.PI)), 6) * 0.16;
          }
        } else if (effectiveStyle === 'stepped') {
          // 4. 3-Tier Precision Architectural Ziggurat / Art Deco Stepped Plinth
          if (u < 0.06) {
            // Inner vertical step lip
            slope = 2.9;
            darkMul *= 0.42 + (u / 0.06) * 0.44;
            elevBias = -0.1;
          } else if (u < 0.22) {
            // Tier 1: Recessed low inner terrace
            slope = 0.18;
            darkMul *= 0.74;
            elevBias = -0.09;
          } else if (u < 0.27) {
            // Recessed AO crevice at foot of central ziggurat riser
            const cu = (u - 0.22) / 0.05;
            slope = 0.6 + cu * 1.4;
            darkMul *= 0.74 - cu * 0.44;
            elevBias = -0.14;
          } else if (u < 0.33) {
            // Crisp vertical step-up riser onto central high terrace
            const ru = (u - 0.27) / 0.06;
            slope = 3.4;
            darkMul *= 0.42 + ru * 0.58;
            elevBias = -0.04 + ru * 0.18;
            if (ru > 0.7) ridgeGleam = ((ru - 0.7) / 0.3) * 0.24;
          } else if (u < 0.67) {
            // Tier 2: Proudest elevated central plateau with razor-sharp beveled shoulders
            slope = (0.5 - u) * 0.55;
            elevBias = 0.17;
            const shoulder = Math.min(u - 0.33, 0.67 - u);
            if (shoulder < 0.035) {
              ridgeGleam = (1 - shoulder / 0.035) * 0.22 * (0.45 + lit * 0.55);
            }
          } else if (u < 0.73) {
            // Crisp vertical step-down riser from central plateau to outer ledge
            const ru = (u - 0.67) / 0.06;
            slope = -3.4;
            darkMul *= 1.0 - ru * 0.6;
            elevBias = 0.14 - ru * 0.22;
          } else if (u < 0.78) {
            // Deep drop-shadow crease at base of outer riser
            const cu = (u - 0.73) / 0.05;
            slope = -0.6;
            darkMul *= 0.32 + cu * 0.52;
            elevBias = -0.1;
          } else if (u < 0.93) {
            // Tier 3: Clean mid-elevation outer ledge
            slope = -0.18;
            darkMul *= 0.85;
            elevBias = -0.01;
          } else {
            // Crisp outer chamfered rim edge
            const ou = (u - 0.93) / 0.07;
            slope = -2.9;
            darkMul *= 0.85 - ou * 0.44;
            elevBias = -0.08;
          }
        } else {
          // 5. Forged Armor Trim Band (raised retaining lips + crisp recessed seam lines + hammered rivet track)
          if (u < 0.18) {
            // Raised inner retaining collar rail
            const ru = u / 0.18;
            slope = (0.5 - ru) * 4.0;
            elevBias = 0.07;
            if (ru < 0.2) darkMul *= 0.48 + (ru / 0.2) * 0.52;
            ridgeGleam = Math.pow(Math.max(0, Math.sin(ru * Math.PI)), 5) * 0.14;
          } else if (u < 0.23) {
            // Crisp dark forged seam line separating collar from rivet track
            const su = Math.abs(u - 0.205) / 0.025;
            slope = u < 0.205 ? -2.4 : 2.2;
            darkMul *= 0.34 + su * 0.52;
            elevBias = -0.1;
          } else if (u < 0.77) {
            // Slightly recessed broad forged plate track hosting sculpted 3D rivets
            slope = (0.5 - u) * 0.65;
            darkMul *= 0.86;
            elevBias = -0.02;
          } else if (u < 0.82) {
            // Crisp dark outer forged seam line
            const su = Math.abs(u - 0.795) / 0.025;
            slope = u < 0.795 ? -2.2 : 2.4;
            darkMul *= 0.34 + su * 0.52;
            elevBias = -0.1;
          } else {
            // Raised outer retaining collar rail
            const ru = (u - 0.82) / 0.18;
            slope = (0.5 - ru) * 4.0;
            elevBias = 0.07;
            if (ru > 0.8) darkMul *= 1 - ((ru - 0.8) / 0.2) * 0.52;
            ridgeGleam = Math.pow(Math.max(0, Math.sin(ru * Math.PI)), 5) * 0.14;
          }
        }

        // True 3D directional normal diffuse + Blinn-Phong specular catchlight
        const invN = 1 / Math.hypot(slope, 1);
        const ndotl = (-slope * dot * 0.78 + 0.625) * invN;
        const ndoth = clamp((-slope * dot * 0.433 + 0.901) * invN, 0, 1);
        const spec = Math.pow(ndoth, 18) * 0.42;
        const localShade = clamp(ndotl * 0.66 + 0.24, 0, 1);

        t = clamp(
          lit * 0.38 + localShade * 0.64 + surf.litDelta + elevBias + spec + ridgeGleam + surf.specBoost * 0.42,
          0,
          1
        );
      }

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

      if (surf.accentMix && surf.accentRgb) {
        const accentLit = 0.52 + lit * 0.58;
        const accented: [number, number, number] = [
          surf.accentRgb[0] * accentLit,
          surf.accentRgb[1] * accentLit,
          surf.accentRgb[2] * accentLit,
        ];
        rgb = mixRgb(rgb, accented, surf.accentMix);
      }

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
    const baseStudR = Math.max(2.4, ringW * 0.23);
    const lx = Math.cos(lightRad);
    const ly = Math.sin(lightRad);

    // Grade rivet palette to match frame colorMode (original / tint / duotone / hue) seamlessly!
    const gradeStud = (base: [number, number, number], litVal: number): [number, number, number] =>
      config.colorMode === 'original' ? base : gradeRgb(base, config, pRgb, sRgb, litVal);
    const sSpec = gradeStud(mat.spec, 0.96);
    const sBright = gradeStud(mat.bright, 0.78);
    const sMid = gradeStud(mat.mid, 0.5);
    const sDark = gradeStud(mat.dark, 0.24);
    const sDeep = gradeStud(mat.deep, 0.08);
    const toCss = (c: [number, number, number], a = 1) =>
      `rgba(${Math.round(clamp(c[0], 0, 255))},${Math.round(clamp(c[1], 0, 255))},${Math.round(clamp(c[2], 0, 255))},${a})`;

    const drawStud = (sx: number, sy: number, scaleMul = 1) => {
      const sr = baseStudR * scaleMul;

      // 1. Countersunk dark punched socket recess
      ctx.beginPath();
      ctx.arc(sx, sy, sr * 1.22, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.44)';
      ctx.fill();

      // Subtle caught-light lip on opposite side of recessed socket
      ctx.beginPath();
      ctx.arc(sx - lx * sr * 0.14, sy - ly * sr * 0.14, sr * 1.18, 0, Math.PI * 2);
      ctx.strokeStyle = toCss(sBright, 0.28);
      ctx.lineWidth = Math.max(0.7, sr * 0.14);
      ctx.stroke();

      // 2. Directional cast shadow opposite light vector
      ctx.beginPath();
      ctx.arc(sx - lx * sr * 0.28, sy - ly * sr * 0.28, sr * 1.04, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.58)';
      ctx.fill();

      // 3. Sculpted 3D metallic dome aligned to lightAngle
      const g = ctx.createRadialGradient(
        sx + lx * sr * 0.36,
        sy + ly * sr * 0.36,
        sr * 0.06,
        sx,
        sy,
        sr
      );
      g.addColorStop(0, toCss(sSpec));
      g.addColorStop(0.28, toCss(sBright));
      g.addColorStop(0.62, toCss(sMid));
      g.addColorStop(0.88, toCss(sDark));
      g.addColorStop(1, toCss(sDeep));
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();

      // Subtle rim bounce light on shadow edge
      ctx.beginPath();
      ctx.arc(sx, sy, sr * 0.92, 0, Math.PI * 2);
      ctx.strokeStyle = toCss(sDeep, 0.62);
      ctx.lineWidth = Math.max(0.6, sr * 0.12);
      ctx.stroke();

      // 4. Crisp pinpoint specular highlight on light shoulder
      ctx.beginPath();
      ctx.arc(sx + lx * sr * 0.36, sy + ly * sr * 0.36, Math.max(0.8, sr * 0.22), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.fill();
    };

    if (shape === 'square') {
      const m = outerR * SQUARE_APOTHEM_FACTOR * midFrac;
      const sideStep = m * 0.36;
      const cos = Math.cos(rotRad);
      const sin = Math.sin(rotRad);
      const place = (px: number, py: number, mul: number) => {
        drawStud(half + px * cos - py * sin, half + px * sin + py * cos, mul);
      };
      // 4 slightly larger anchor corner bosses + 2 symmetric rivets per rail (12 total)
      const corners: [number, number][] = [
        [-m, -m],
        [m, -m],
        [m, m],
        [-m, m],
      ];
      corners.forEach(([px, py]) => place(px, py, 1.16));
      const railPts: [number, number][] = [
        [-sideStep, -m],
        [sideStep, -m],
        [m, -sideStep],
        [m, sideStep],
        [sideStep, m],
        [-sideStep, m],
        [-m, sideStep],
        [-m, -sideStep],
      ];
      railPts.forEach(([px, py]) => place(px, py, 0.92));
    } else if (shape === 'hexagon' || shape === 'octagon') {
      const sides = shape === 'hexagon' ? 6 : 8;
      const startOffset = shape === 'hexagon' ? -Math.PI / 2 : -Math.PI / 8;
      const apothem = Math.cos(Math.PI / sides);
      const vertDist = outerR * midFrac * 0.96;
      const edgeDist = outerR * apothem * midFrac;
      for (let i = 0; i < sides; i++) {
        const va = startOffset + rotRad + (i * Math.PI * 2) / sides;
        drawStud(half + Math.cos(va) * vertDist, half + Math.sin(va) * vertDist, 1.12);
        const ea = va + Math.PI / sides;
        drawStud(half + Math.cos(ea) * edgeDist, half + Math.sin(ea) * edgeDist, 0.88);
      }
    } else {
      const count = 12;
      const dist = outerR * midFrac;
      for (let i = 0; i < count; i++) {
        const a = rotRad + (i * Math.PI * 2) / count;
        drawStud(half + Math.cos(a) * dist, half + Math.sin(a) * dist, 1.0);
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
 * Renders 4-rail 45°-mitered architectural picture & museum display frames:
 * - walnut-wood: classic mitered hardwood picture frame + gilded inner liner
 * - brushed-aluminum: modern anodized brushed gallery metal + archival spacer
 * - museum-mat: sleek outer satin molding + textured cotton rag matboard + crisp 45° beveled white-core cut
 * - brass-case: museum collector shadowbox casing + inlaid solid brushed-brass 45° mitered inner bevel
 */
function renderPhysicalPictureFrame(
  fctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  band: number,
  style: 'walnut-wood' | 'brushed-aluminum' | 'museum-mat' | 'brass-case',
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
  fctx.shadowColor = style === 'museum-mat' ? 'rgba(0,0,0,0.62)' : 'rgba(0,0,0,0.8)';
  fctx.shadowBlur = Math.max(10, band * (style === 'museum-mat' ? 0.45 : 0.72));
  fctx.shadowOffsetX = Math.max(2, band * 0.12);
  fctx.shadowOffsetY = Math.max(3, band * 0.18);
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

  for (let y = 0; y < h; y++) {
    const dTop = y;
    const dBot = h - 1 - y;
    const inVertBand = dTop < band || dBot < band;

    for (let x = 0; x < w; x++) {
      const dLeft = x;
      const dRight = w - 1 - x;
      if (!inVertBand && dLeft >= band && dRight >= band) {
        x = w - band - 1;
        continue;
      }

      const d = Math.min(dTop, dBot, dLeft, dRight);
      if (d >= band) continue;

      let rail = 0;
      let alongPx = x;
      let railLight = 1.14;
      let innerSlopeSign = -1;

      if (d === dTop) {
        rail = 0;
        alongPx = x;
        railLight = 1.15;
        innerSlopeSign = -1;
      } else if (d === dLeft) {
        rail = 1;
        alongPx = y;
        railLight = 1.04;
        innerSlopeSign = -1;
      } else if (d === dRight) {
        rail = 2;
        alongPx = y;
        railLight = 0.82;
        innerSlopeSign = 1;
      } else {
        rail = 3;
        alongPx = x;
        railLight = 0.7;
        innerSlopeSign = 1;
      }

      const cornerDist = Math.min(
        Math.abs(dTop - dLeft),
        Math.abs(dTop - dRight),
        Math.abs(dBot - dLeft),
        Math.abs(dBot - dRight)
      );
      const miterGroove =
        cornerDist < 1.3 && d < band * 0.88 ? 0.7 + (cornerDist / 1.3) * 0.3 : 1.0;

      const u = clamp(d / band, 0, 1);
      const alongNorm = alongPx / Math.max(20, band);

      let rgb: [number, number, number] = [baseRgb[0], baseRgb[1], baseRgb[2]];

      if (style === 'walnut-wood') {
        if (u > 0.88) {
          const lu = (u - 0.88) / 0.12;
          const linerShade = (0.72 + Math.sin(lu * Math.PI) * 0.42) * (0.85 + innerSlopeSign * 0.18);
          rgb = [accRgb[0] * linerShade, accRgb[1] * linerShade, accRgb[2] * linerShade];
          if (u < 0.905 || u > 0.975) rgb = [rgb[0] * 0.42, rgb[1] * 0.42, rgb[2] * 0.42];
        } else {
          const wu = u / 0.88;
          let moldShade = 1.0;
          if (wu < 0.14) {
            moldShade = 0.65 + (wu / 0.14) * 0.55;
          } else if (wu < 0.24) {
            moldShade = 0.58 + Math.abs((wu - 0.19) / 0.05) * 0.35;
          } else if (wu < 0.82) {
            const crown = Math.sin(((wu - 0.24) / 0.58) * Math.PI);
            moldShade = 0.86 + crown * 0.3;
          } else {
            const st = (wu - 0.82) / 0.18;
            moldShade = (0.92 - st * 0.34) * (1 + innerSlopeSign * 0.22);
          }

          const warp = fbm2D(alongNorm * 0.55 + rail * 3.1, wu * 2.2, 3, 29) * 0.45;
          const rings = Math.sin((wu * 6.5 + warp * 9.5 + rail * 0.7) * Math.PI * 2) * 0.5 + 0.5;
          const fineGrain = valueNoise2D(alongPx * 0.16, d * 1.1, 79 + rail * 13);
          const pore = valueNoise2D(alongPx * 0.42, d * 1.8, 197) < 0.08 ? 0.74 : 1.0;
          const woodTex = (0.72 + rings * 0.36 + (fineGrain - 0.5) * 0.18) * pore;

          const total = railLight * moldShade * woodTex * miterGroove;
          rgb = [baseRgb[0] * total, baseRgb[1] * total, baseRgb[2] * total];
        }
      } else if (style === 'brushed-aluminum') {
        if (u > 0.86) {
          const lu = (u - 0.86) / 0.14;
          const spShade = 0.86 + Math.sin(lu * Math.PI) * 0.14;
          rgb = [accRgb[0] * spShade, accRgb[1] * spShade, accRgb[2] * spShade];
          if (u < 0.89) rgb = [rgb[0] * 0.32, rgb[1] * 0.32, rgb[2] * 0.32];
        } else {
          const mu = u / 0.86;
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
            profile = 0.96 + Math.sin((alongPx / Math.max(w, h) + mu * 0.25) * Math.PI) * 0.16;
          }

          const mult = railLight * profile * brush * miterGroove;
          if (mult > 1.15) {
            rgb = mixRgb(baseRgb, [248, 251, 255], clamp((mult - 1.15) / 0.55, 0, 0.7));
          } else {
            rgb = [baseRgb[0] * mult, baseRgb[1] * mult, baseRgb[2] * mult];
          }
        }
      } else if (style === 'museum-mat') {
        // Gallery Museum Double-Layered Frame:
        // Slim outer architectural hardwood/ebony molding (0..0.24) + cotton rag matboard (0.24..0.90) + 45° beveled white-core inner cut (0.90..1.0)
        if (u < 0.24) {
          const fu = u / 0.24;
          const fineGrain = valueNoise2D(alongPx * 0.12, d * 1.1, 141 + rail * 9);
          let mold = 1.0;
          if (fu < 0.18) {
            mold = 0.74 + (fu / 0.18) * 0.42;
          } else if (fu > 0.8) {
            const it = (fu - 0.8) / 0.2;
            mold = (0.96 - it * 0.38) * (1 + innerSlopeSign * 0.22);
          } else {
            mold = 0.94 + Math.sin(((fu - 0.18) / 0.62) * Math.PI) * 0.14;
          }
          const mult = railLight * mold * (0.9 + (fineGrain - 0.5) * 0.14) * miterGroove;
          rgb = [baseRgb[0] * mult, baseRgb[1] * mult, baseRgb[2] * mult];
        } else if (u < 0.9) {
          // Archival cotton rag matboard with fine tactile paper tooth & realistic cast shadow from outer frame lip!
          const mu = (u - 0.24) / 0.66;
          const paperGrain =
            (valueNoise2D(x * 0.85, y * 0.85, 613) - 0.5) * 0.045 +
            (valueNoise2D(x * 0.35, y * 0.35, 317) - 0.5) * 0.025;
          // Cast shadow from outer frame onto top/left of matboard
          const frameLipShadow =
            mu < 0.16
              ? 1 - (1 - mu / 0.16) * (innerSlopeSign < 0 ? 0.26 : 0.1)
              : 1.0;
          // Subtle studio lighting falloff across the whole mat
          const studioLit = 1.03 - (x / w) * 0.05 - (y / h) * 0.06;
          const mult = frameLipShadow * studioLit + paperGrain;
          rgb = [accRgb[0] * mult, accRgb[1] * mult, accRgb[2] * mult];
          if (u < 0.258) rgb = [rgb[0] * 0.58, rgb[1] * 0.58, rgb[2] * 0.58];
        } else {
          // Signature 45° beveled museum white-core cut edge!
          const bu = (u - 0.9) / 0.1;
          const coreWhite: [number, number, number] = [248, 245, 238];
          const bevelShade =
            innerSlopeSign > 0
              ? 0.98 + Math.sin(bu * Math.PI) * 0.08
              : 0.68 + (1 - bu) * 0.12;
          const cornerCrease = cornerDist < 1.2 ? 0.82 : 1.0;
          rgb = [
            coreWhite[0] * bevelShade * cornerCrease,
            coreWhite[1] * bevelShade * cornerCrease,
            coreWhite[2] * bevelShade * cornerCrease,
          ];
          if (u < 0.915) {
            rgb = mixRgb(rgb, accRgb, 0.35);
          }
        }
      } else {
        // 'brass-case': Collector's Museum Shadowbox — deep satin lacquered casing + inlaid solid brushed-brass 45° inner bevel!
        if (u < 0.6) {
          const cu = u / 0.6;
          const micro = valueNoise2D(alongPx * 0.08, d * 1.2, 509 + rail * 11);
          let casing = 1.0;
          if (cu < 0.14) {
            casing = 0.68 + (cu / 0.14) * 0.5;
          } else if (cu > 0.86) {
            const st = (cu - 0.86) / 0.14;
            casing = 0.95 - st * 0.45;
          } else {
            const sheen = Math.sin((alongPx / Math.max(w, h) + cu * 0.3) * Math.PI) * 0.12;
            casing = 0.9 + Math.sin(((cu - 0.14) / 0.72) * Math.PI) * 0.14 + sheen;
          }
          const mult = railLight * casing * (0.92 + (micro - 0.5) * 0.12) * miterGroove;
          rgb = [baseRgb[0] * mult, baseRgb[1] * mult, baseRgb[2] * mult];
        } else if (u < 0.66) {
          // Deep crisp rabbet shadow separating outer casing from inlaid brass liner
          const dark = 0.32 + Math.abs((u - 0.63) / 0.03) * 0.18;
          rgb = [baseRgb[0] * dark, baseRgb[1] * dark, baseRgb[2] * dark];
        } else if (u < 0.93) {
          // Solid inlaid brushed-brass 45° beveled liner!
          const bu = (u - 0.66) / 0.27;
          const streak = valueNoise2D(alongPx * 0.05, d * 1.5, 811 + rail * 17);
          const ridge = Math.sin(bu * Math.PI);
          const sheen = 0.92 + Math.sin((alongPx / Math.max(w, h) * 1.4 + bu * 0.4) * Math.PI) * 0.22;
          const slope = 0.86 + ridge * 0.36 + (bu > 0.5 ? innerSlopeSign * 0.2 : -innerSlopeSign * 0.1);
          const mult = railLight * slope * sheen * (0.86 + streak * 0.24) * miterGroove;
          if (mult > 1.12) {
            rgb = mixRgb(accRgb, [255, 249, 224], clamp((mult - 1.12) / 0.55, 0, 0.78));
          } else {
            rgb = [accRgb[0] * mult, accRgb[1] * mult, accRgb[2] * mult];
          }
        } else {
          // Dark velvet shadow step inside brass lip
          rgb = [baseRgb[0] * 0.36, baseRgb[1] * 0.36, baseRgb[2] * 0.36];
        }
      }

      if (d < 1.2) {
        const edgeBoost = rail <= 1 ? 1.16 : 0.68;
        rgb = [rgb[0] * edgeBoost, rgb[1] * edgeBoost, rgb[2] * edgeBoost];
      } else if (d > band - 1.3 && style !== 'museum-mat') {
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
  fctx.drawImage(frameOff, 0, 0);
}

/**
 * Renders 'folio-plate': Museum Lithograph / Luxury Hardcover Bookplate Frame.
 * Crisp matte linen/vellum outer plate margin, subtle debossed plate mark,
 * vector-sharp multi-weight metallic foil rules, and classical corner cartouches.
 */
function renderFolioPlateFrame(
  fctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  band: number,
  colorHex: string,
  accentHex: string
): void {
  const baseRgb = hexToRgb(colorHex);
  const accRgb = hexToRgb(accentHex);

  // 1. Soft inner drop shadow cast onto artwork opening
  fctx.save();
  fctx.beginPath();
  fctx.rect(band, band, w - band * 2, h - band * 2);
  fctx.clip();
  fctx.beginPath();
  fctx.rect(-30, -30, w + 60, h + 60);
  fctx.rect(band, band, w - band * 2, h - band * 2);
  fctx.shadowColor = 'rgba(0,0,0,0.72)';
  fctx.shadowBlur = Math.max(10, band * 0.55);
  fctx.shadowOffsetX = 1.5;
  fctx.shadowOffsetY = 2.5;
  fctx.fillStyle = '#000';
  fctx.fill('evenodd');
  fctx.restore();

  // 2. Matte archival linen/vellum outer border body (evenodd cutout)
  fctx.save();
  fctx.beginPath();
  fctx.rect(0, 0, w, h);
  fctx.rect(band, band, w - band * 2, h - band * 2);
  fctx.clip('evenodd');

  // Subtle studio directional gradient across the folio margin
  const bgGrad = fctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(
    0,
    `rgb(${clamp(baseRgb[0] * 1.12 + 6, 0, 255)},${clamp(baseRgb[1] * 1.12 + 6, 0, 255)},${clamp(baseRgb[2] * 1.12 + 6, 0, 255)})`
  );
  bgGrad.addColorStop(0.5, `rgb(${baseRgb[0]},${baseRgb[1]},${baseRgb[2]})`);
  bgGrad.addColorStop(
    1,
    `rgb(${Math.round(baseRgb[0] * 0.82)},${Math.round(baseRgb[1] * 0.82)},${Math.round(baseRgb[2] * 0.82)})`
  );
  fctx.fillStyle = bgGrad;
  fctx.fillRect(0, 0, w, h);

  // Fine subtle tactile bookcloth/paper micro-texture overlay
  const grainOff = document.createElement('canvas');
  grainOff.width = 128;
  grainOff.height = 128;
  const gctx = grainOff.getContext('2d')!;
  const gd = gctx.createImageData(128, 128);
  for (let py = 0; py < 128; py++) {
    for (let px = 0; px < 128; px++) {
      const idx = (py * 128 + px) * 4;
      const n = valueNoise2D(px * 0.9, py * 0.9, 307);
      const weave = ((px % 2 === 0 ? 1 : -1) + (py % 2 === 0 ? 1 : -1)) * 0.04;
      const v = n > 0.5 ? 255 : 0;
      gd.data[idx] = v;
      gd.data[idx + 1] = v;
      gd.data[idx + 2] = v;
      gd.data[idx + 3] = Math.round(clamp(Math.abs(n - 0.5) * 28 + Math.abs(weave) * 24, 0, 26));
    }
  }
  gctx.putImageData(gd, 0, 0);
  const pat = fctx.createPattern(grainOff, 'repeat');
  if (pat) {
    fctx.fillStyle = pat;
    fctx.fillRect(0, 0, w, h);
  }
  fctx.restore();

  // 3. Metallic Foil Gradient (gleams top-left -> rich warm gold -> deep bronze bottom-right)
  const foilGrad = fctx.createLinearGradient(0, 0, w, h);
  foilGrad.addColorStop(
    0,
    `rgb(${clamp(accRgb[0] * 1.24 + 28, 0, 255)},${clamp(accRgb[1] * 1.22 + 22, 0, 255)},${clamp(accRgb[2] * 1.15 + 14, 0, 255)})`
  );
  foilGrad.addColorStop(0.45, `rgb(${accRgb[0]},${accRgb[1]},${accRgb[2]})`);
  foilGrad.addColorStop(
    0.72,
    `rgb(${clamp(accRgb[0] * 1.14 + 16, 0, 255)},${clamp(accRgb[1] * 1.12 + 12, 0, 255)},${clamp(accRgb[2] * 1.06 + 8, 0, 255)})`
  );
  foilGrad.addColorStop(
    1,
    `rgb(${Math.round(accRgb[0] * 0.68)},${Math.round(accRgb[1] * 0.65)},${Math.round(accRgb[2] * 0.6)})`
  );

  const outerPad = Math.max(4, band * 0.28);
  const midPad = Math.max(7, band * 0.52);
  const innerPad = band;
  const fineLw = Math.max(1, band * 0.038);
  const boldLw = Math.max(1.5, band * 0.068);

  // Subtle debossed shadow under foil lines
  fctx.save();
  fctx.strokeStyle = 'rgba(0,0,0,0.45)';
  fctx.lineWidth = boldLw;
  fctx.strokeRect(midPad + 0.8, midPad + 0.8, w - midPad * 2, h - midPad * 2);

  // Outer fine foil hairline
  fctx.strokeStyle = foilGrad;
  fctx.globalAlpha = 0.72;
  fctx.lineWidth = fineLw;
  fctx.strokeRect(outerPad, outerPad, w - outerPad * 2, h - outerPad * 2);

  // Main stepped foil rule with notched inset corners!
  fctx.globalAlpha = 0.96;
  fctx.lineWidth = boldLw;
  const notch = Math.max(8, band * 0.62);
  const x0 = midPad;
  const y0 = midPad;
  const x1 = w - midPad;
  const y1 = h - midPad;

  fctx.beginPath();
  fctx.moveTo(x0 + notch, y0);
  fctx.lineTo(x1 - notch, y0);
  fctx.lineTo(x1 - notch, y0 + notch * 0.42);
  fctx.lineTo(x1 - notch * 0.42, y0 + notch * 0.42);
  fctx.lineTo(x1 - notch * 0.42, y0 + notch);
  fctx.lineTo(x1, y0 + notch);
  fctx.lineTo(x1, y1 - notch);
  fctx.lineTo(x1 - notch * 0.42, y1 - notch);
  fctx.lineTo(x1 - notch * 0.42, y1 - notch * 0.42);
  fctx.lineTo(x1 - notch, y1 - notch * 0.42);
  fctx.lineTo(x1 - notch, y1);
  fctx.lineTo(x0 + notch, y1);
  fctx.lineTo(x0 + notch, y1 - notch * 0.42);
  fctx.lineTo(x0 + notch * 0.42, y1 - notch * 0.42);
  fctx.lineTo(x0 + notch * 0.42, y1 - notch);
  fctx.lineTo(x0, y1 - notch);
  fctx.lineTo(x0, y0 + notch);
  fctx.lineTo(x0 + notch * 0.42, y0 + notch);
  fctx.lineTo(x0 + notch * 0.42, y0 + notch * 0.42);
  fctx.lineTo(x0 + notch, y0 + notch * 0.42);
  fctx.closePath();
  fctx.stroke();

  // Crisp inner artwork rim bezel (foil + dark inner contact line)
  fctx.lineWidth = Math.max(1.2, band * 0.048);
  fctx.strokeRect(innerPad - 0.5, innerPad - 0.5, w - innerPad * 2 + 1, h - innerPad * 2 + 1);

  // Refined geometric corner diamond cartouches inside the 4 corner squares
  const sqSize = Math.max(5, band * 0.34);
  const corners: [number, number][] = [
    [outerPad + sqSize * 0.65, outerPad + sqSize * 0.65],
    [w - outerPad - sqSize * 0.65, outerPad + sqSize * 0.65],
    [w - outerPad - sqSize * 0.65, h - outerPad - sqSize * 0.65],
    [outerPad + sqSize * 0.65, h - outerPad - sqSize * 0.65],
  ];
  fctx.fillStyle = foilGrad;
  corners.forEach(([cx, cy]) => {
    const r = sqSize * 0.42;
    fctx.beginPath();
    fctx.moveTo(cx, cy - r);
    fctx.lineTo(cx + r, cy);
    fctx.lineTo(cx, cy + r);
    fctx.lineTo(cx - r, cy);
    fctx.closePath();
    fctx.fill();
  });

  // Subtle outer bevel edge
  fctx.globalAlpha = 1;
  fctx.strokeStyle = 'rgba(255,255,255,0.14)';
  fctx.lineWidth = 1;
  fctx.strokeRect(0.5, 0.5, w - 1, h - 1);
  fctx.restore();
}

const LEGACY_CANVAS_FRAME_MAP: Record<string, CanvasFrameConfig['style']> = {
  'gilded-baroque': 'folio-plate',
  'stone-relief': 'museum-mat',
  'stitched-leather': 'brass-case',
};

export function drawCanvasFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frame: CanvasFrameConfig
): void {
  const effectiveStyle = LEGACY_CANVAS_FRAME_MAP[frame.style] ?? frame.style;
  if (effectiveStyle === 'none' || frame.opacity <= 0.01) return;

  const key = `cf4_${w}_${h}_${effectiveStyle}_${frame.color}_${frame.accentColor}_${frame.thickness.toFixed(3)}_${frame.opacity.toFixed(2)}`;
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

    if (effectiveStyle === 'thin-line') {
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
    } else if (effectiveStyle === 'polaroid-dossier') {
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
    } else if (effectiveStyle === 'folio-plate') {
      const band = Math.max(18, Math.round(minDim * clamp(frame.thickness * 1.55, 0.04, 0.18)));
      renderFolioPlateFrame(fctx, w, h, band, col, acc);
    } else {
      const mult = effectiveStyle === 'museum-mat' ? 1.85 : 1.35;
      const band = Math.max(14, Math.round(minDim * clamp(frame.thickness * mult, 0.03, 0.2)));
      renderPhysicalPictureFrame(fctx, w, h, band, effectiveStyle, col, acc);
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

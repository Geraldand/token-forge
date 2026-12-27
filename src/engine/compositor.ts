import {
  BackgroundConfig,
  BadgeConfig,
  ExportConfig,
  FilterPresetId,
  ImageAdjustments,
  ShadowConfig,
  ShadowPresetId,
  SubjectEdgeConfig,
  TextLayer,
  TokenProjectConfig,
} from '../types';
import {
  drawBorder,
  drawCanvasFrame,
  getBorderShape,
  getEffectiveInnerFrac,
  getOfficialFramesReadyVersion,
  traceShapePath,
} from './borders';
import { getBrushEdgeMask } from './brushEdge';
import {
  applyBilateralDenoise,
  applyBrushTexture,
  applyDehazeCrispness,
  applyEdgeDecontamination,
  applyFineSharpen,
  applyNaturalClarity,
} from './enhance';
import { clamp, hexToRgb } from './noise';
import { drawParticles } from './particles';
import { getProceduralTexture } from './textures';

export interface RenderAssets {
  subjectImg: HTMLImageElement | null;
  subjectVersion: number;
  maskVersion: number;
  fxVersion: number;
  cutoutMaskCanvas: HTMLCanvasElement | null;
  popOutMaskCanvas: HTMLCanvasElement | null;
  fxGlowCanvas: HTMLCanvasElement | null;
  fxShadeCanvas: HTMLCanvasElement | null;
  fxTintCanvas?: HTMLCanvasElement | null;
  fxSatCanvas?: HTMLCanvasElement | null;
  customBorderImg: HTMLImageElement | null;
  customMaskImg: HTMLImageElement | null;
  customBgImg: HTMLImageElement | null;
  customBadgeImg?: HTMLImageElement | null;
}

export const SHADOW_PRESETS: Record<ShadowPresetId, Partial<ShadowConfig>> = {
  deep: {
    preset: 'deep',
    innerShadowOpacity: 0.84,
    innerShadowBlur: 36,
    innerShadowOffsetX: 6,
    innerShadowOffsetY: 8,
    innerShadowColor: '#090301',
    innerShadowOnSubject: 0.44,
    subjectShadowEnabled: true,
    subjectShadowOpacity: 0.65,
    subjectShadowBlur: 22,
    subjectShadowOffsetX: 8,
    subjectShadowOffsetY: 12,
    popOutRimShadow: 0.55,
  },
  clean: {
    preset: 'clean',
    innerShadowOpacity: 0.56,
    innerShadowBlur: 22,
    innerShadowOffsetX: 3,
    innerShadowOffsetY: 5,
    innerShadowColor: '#05070c',
    innerShadowOnSubject: 0.22,
    subjectShadowEnabled: true,
    subjectShadowOpacity: 0.58,
    subjectShadowBlur: 18,
    subjectShadowOffsetX: 5,
    subjectShadowOffsetY: 9,
    popOutRimShadow: 0.65,
  },
  dramatic: {
    preset: 'dramatic',
    innerShadowOpacity: 0.94,
    innerShadowBlur: 48,
    innerShadowOffsetX: 10,
    innerShadowOffsetY: 12,
    innerShadowColor: '#000000',
    innerShadowOnSubject: 0.62,
    subjectShadowEnabled: true,
    subjectShadowOpacity: 0.78,
    subjectShadowBlur: 26,
    subjectShadowOffsetX: 10,
    subjectShadowOffsetY: 14,
    popOutRimShadow: 0.75,
  },
  soft: {
    preset: 'soft',
    innerShadowOpacity: 0.34,
    innerShadowBlur: 24,
    innerShadowOffsetX: 2,
    innerShadowOffsetY: 4,
    innerShadowColor: '#0b0a0e',
    innerShadowOnSubject: 0.14,
    subjectShadowEnabled: true,
    subjectShadowOpacity: 0.35,
    subjectShadowBlur: 16,
    subjectShadowOffsetX: 4,
    subjectShadowOffsetY: 6,
    popOutRimShadow: 0.35,
  },
  none: {
    preset: 'none',
    innerShadowOpacity: 0,
    innerShadowBlur: 0,
    innerShadowOffsetX: 0,
    innerShadowOffsetY: 0,
    innerShadowOnSubject: 0,
    subjectShadowEnabled: false,
    subjectShadowOpacity: 0,
    popOutRimShadow: 0,
  },
};

export const FILTER_PRESETS: Record<FilterPresetId, Partial<ImageAdjustments>> = {
  none: { brightness: 0, contrast: 0, saturation: 0, hue: 0, warmth: 0, tint: 0, highlights: 0, shadows: 0, bloom: 0, sepia: 0 },
  warm: { brightness: 3, contrast: 12, saturation: 10, hue: 0, warmth: 24, tint: 4, highlights: 10, shadows: 4, bloom: 8, sepia: 8 },
  cool: { brightness: -4, contrast: 16, saturation: -14, hue: 0, warmth: -26, tint: -6, highlights: 6, shadows: -10, bloom: 0, sepia: 0 },
  vivid: { brightness: 4, contrast: 18, saturation: 32, hue: 0, warmth: 4, tint: 0, highlights: 14, shadows: 6, bloom: 12, sepia: 0 },
  muted: { brightness: 2, contrast: -6, saturation: -34, hue: 0, warmth: 4, tint: 0, highlights: -8, shadows: 14, bloom: 0, sepia: 12 },
  dramatic: { brightness: -4, contrast: 30, saturation: -8, hue: 0, warmth: -6, tint: 4, highlights: 18, shadows: -34, bloom: 14, sepia: 0 },
  vintage: { brightness: 2, contrast: 10, saturation: -32, hue: 0, warmth: 20, tint: 6, highlights: -10, shadows: 12, bloom: 6, sepia: 56 },
  bw: { brightness: 2, contrast: 26, saturation: -100, hue: 0, warmth: 0, tint: 0, highlights: 10, shadows: -14, bloom: 0, sepia: 0 },
};

// Reusable scratch canvases
let scInterior: HTMLCanvasElement | null = null;
let scTransformedSubj: HTMLCanvasElement | null = null;
let scEdgeWorkA: HTMLCanvasElement | null = null;
let scEdgeWorkB: HTMLCanvasElement | null = null;
let scPopOut: HTMLCanvasElement | null = null;
let scPopMask: HTMLCanvasElement | null = null;
let scRing: HTMLCanvasElement | null = null;
let scShadow: HTMLCanvasElement | null = null;
let scShadowLowRes: HTMLCanvasElement | null = null;
let scMaskOff: HTMLCanvasElement | null = null;
let scBloom: HTMLCanvasElement | null = null;
let scFxGlow: HTMLCanvasElement | null = null;
let scEdgeBlur: HTMLCanvasElement | null = null;

// Cached static layers so moving, zooming, and brushing hit 0.05ms blits instead of 150ms shadowBlur/gradient passes!
let bgLayerKey = '';
let bgLayerCanvas: HTMLCanvasElement | null = null;
const innerShadowCache = new Map<string, HTMLCanvasElement>();
let ringLayerKey = '';
let ringLayerCanvas: HTMLCanvasElement | null = null;
let particlesLayerKey = '';
let particlesLayerCanvas: HTMLCanvasElement | null = null;
let subjCompKey = '';
let subjCompCanvas: HTMLCanvasElement | null = null;

function ensureScratch(ref: HTMLCanvasElement | null, w: number, h: number): HTMLCanvasElement {
  const c = ref ?? document.createElement('canvas');
  if (c.width !== w) c.width = w;
  if (c.height !== h) c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.filter = 'none';
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  ctx.clearRect(0, 0, w, h);
  return c;
}

// =========================================================================
// CACHE 1: Filtered Subject ONLY (Decoupled from Cutout Mask for 60fps brush!)
// =========================================================================
let filteredSubjKey = '';
let filteredSubjCanvas: HTMLCanvasElement | null = null;

function hasActiveAdjustments(adj: ImageAdjustments): boolean {
  return (
    adj.brightness !== 0 ||
    adj.contrast !== 0 ||
    adj.saturation !== 0 ||
    adj.hue !== 0 ||
    Math.abs(adj.warmth) > 1 ||
    Math.abs(adj.tint) > 1 ||
    Math.abs(adj.highlights) > 1 ||
    Math.abs(adj.shadows) > 1 ||
    adj.bloom > 1 ||
    adj.sepia > 0 ||
    adj.denoise > 2 ||
    adj.deblur > 2 ||
    adj.clarity > 2 ||
    Math.abs(adj.texture) > 2 ||
    adj.sharpen > 2
  );
}

function getFilteredSubjectSource(
  adj: ImageAdjustments,
  assets: RenderAssets,
  maxWorkingDim: number
): { source: HTMLImageElement | HTMLCanvasElement; key: string; width: number; height: number } | null {
  const { subjectImg, subjectVersion } = assets;
  if (!subjectImg) return null;

  // Fast Zero-Loss Path: when no color/enhance adjustments are active, draw native full-res subjectImg directly!
  if (!hasActiveAdjustments(adj)) {
    return {
      source: subjectImg,
      key: `raw_${subjectVersion}_${subjectImg.naturalWidth}x${subjectImg.naturalHeight}`,
      width: subjectImg.naturalWidth,
      height: subjectImg.naturalHeight,
    };
  }

  const cap = Math.min(maxWorkingDim, Math.max(subjectImg.naturalWidth, subjectImg.naturalHeight));
  const ratio = Math.min(1, cap / Math.max(subjectImg.naturalWidth, subjectImg.naturalHeight));
  const w = Math.max(1, Math.round(subjectImg.naturalWidth * ratio));
  const h = Math.max(1, Math.round(subjectImg.naturalHeight * ratio));

  const key = `${subjectVersion}_${w}x${h}_${adj.brightness}_${adj.contrast}_${adj.saturation}_${adj.hue}_${adj.warmth}_${adj.tint}_${adj.highlights}_${adj.shadows}_${adj.bloom}_${adj.sepia}_${adj.denoise}_${adj.clarity}_${adj.sharpen}_${adj.texture}_${adj.deblur}`;
  if (filteredSubjCanvas && filteredSubjKey === key) {
    return { source: filteredSubjCanvas, key, width: w, height: h };
  }

  const canvas = filteredSubjCanvas ?? document.createElement('canvas');
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const b = clamp(100 + adj.brightness, 15, 220);
  const c = clamp(100 + adj.contrast, 20, 240);
  const s = clamp(100 + adj.saturation, 0, 250);
  const sep = clamp(adj.sepia, 0, 100);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.filter = `brightness(${b}%) contrast(${c}%) saturate(${s}%) hue-rotate(${adj.hue}deg) sepia(${sep}%)`;
  ctx.drawImage(subjectImg, 0, 0, w, h);
  ctx.filter = 'none';

  if (Math.abs(adj.warmth) > 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle =
      adj.warmth > 0
        ? `rgba(255, 148, 45, ${(adj.warmth / 100) * 0.28})`
        : `rgba(55, 145, 255, ${(-adj.warmth / 100) * 0.28})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  if (Math.abs(adj.tint) > 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle =
      adj.tint > 0
        ? `rgba(215, 72, 225, ${(adj.tint / 100) * 0.22})`
        : `rgba(52, 210, 128, ${(-adj.tint / 100) * 0.22})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  const needToneCurve = Math.abs(adj.highlights) > 1 || Math.abs(adj.shadows) > 1;
  const needPixelPass =
    needToneCurve ||
    adj.denoise > 2 ||
    adj.deblur > 2 ||
    adj.clarity > 2 ||
    Math.abs(adj.texture) > 2 ||
    adj.sharpen > 2;
  if (needPixelPass) {
    const imgData = ctx.getImageData(0, 0, w, h);
    if (needToneCurve) {
      const d = imgData.data;
      const hiAmt = adj.highlights / 100;
      const shAmt = adj.shadows / 100;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] === 0) continue;
        const r = d[i] / 255;
        const g = d[i + 1] / 255;
        const bl = d[i + 2] / 255;
        const lum = 0.299 * r + 0.587 * g + 0.114 * bl;
        // Smooth luminance weights for highlights (upper tones) and shadows (lower tones)
        const hiW = lum * lum;
        const shW = (1 - lum) * (1 - lum);
        const delta = hiAmt * hiW * 0.42 + shAmt * shW * 0.42;
        d[i] = clamp((r + delta) * 255, 0, 255);
        d[i + 1] = clamp((g + delta) * 255, 0, 255);
        d[i + 2] = clamp((bl + delta) * 255, 0, 255);
      }
    }
    if (adj.denoise > 2) applyBilateralDenoise(imgData, adj.denoise);
    if (adj.deblur > 2) applyDehazeCrispness(imgData, adj.deblur);
    if (adj.clarity > 2) applyNaturalClarity(imgData, adj.clarity);
    if (Math.abs(adj.texture) > 2) applyBrushTexture(imgData, adj.texture);
    if (adj.sharpen > 2) applyFineSharpen(imgData, adj.sharpen);
    ctx.putImageData(imgData, 0, 0);
  }

  // Painterly Orton Soft Bloom (luminous highlight glow without washing out transparent edges!)
  if (adj.bloom > 1) {
    scBloom = ensureScratch(scBloom, w, h);
    const bctx = scBloom.getContext('2d')!;
    const blurPx = Math.max(4, Math.round(Math.min(w, h) * 0.028));
    bctx.filter = `blur(${blurPx}px) brightness(122%) contrast(128%)`;
    bctx.drawImage(canvas, 0, 0);
    bctx.filter = 'none';

    // Clip glow strictly to subject silhouette, then screen-blend back
    bctx.globalCompositeOperation = 'destination-in';
    bctx.drawImage(canvas, 0, 0);
    bctx.globalCompositeOperation = 'source-over';

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = clamp((adj.bloom / 100) * 0.65, 0, 0.65);
    ctx.drawImage(scBloom, 0, 0);
    ctx.restore();
  }

  filteredSubjCanvas = canvas;
  filteredSubjKey = key;
  return { source: canvas, key, width: w, height: h };
}

// =========================================================================
// Full-Subject Edge Cleanup: Choke (Shrink) + Inward / Outward Full-Silhouette Stroke!
// Applied to the ENTIRE transformed subject so messy cutout fringes are cleanly concealed everywhere!
// =========================================================================
function applyFullSubjectEdge(
  subjCanvas: HTMLCanvasElement,
  edge: SubjectEdgeConfig,
  scaleFactor: number,
  interactiveProxy = false
): void {
  const w = subjCanvas.width;
  const h = subjCanvas.height;
  const sctx = subjCanvas.getContext('2d')!;

  // 0. Combined single-readback Edge Tighten + Color Spill Decontamination
  // Skip synchronous GPU->CPU readback stall during active drag/zoom/brush; snaps to full quality on pointerup!
  const needTighten = !interactiveProxy && (edge.edgeTighten ?? 0) > 1;
  const needDecontam = !interactiveProxy && (edge.decontaminate ?? 0) > 1;
  if (needTighten || needDecontam) {
    const imgData = sctx.getImageData(0, 0, w, h);
    if (needTighten) {
      const d = imgData.data;
      const t = clamp(edge.edgeTighten / 100, 0, 1);
      const lowCut = t * 155;
      const highCut = Math.max(lowCut + 18, 255 - t * 35);
      const invRange = 255 / Math.max(1, highCut - lowCut);
      for (let i = 3; i < d.length; i += 4) {
        const a = d[i];
        if (a === 0 || a === 255) continue;
        if (a <= lowCut) {
          d[i] = 0;
        } else if (a >= highCut) {
          d[i] = 255;
        } else {
          d[i] = Math.round((a - lowCut) * invRange);
        }
      }
    }
    if (needDecontam) {
      applyEdgeDecontamination(imgData, edge.decontaminate);
    }
    sctx.putImageData(imgData, 0, 0);
  }

  // 1. Ultra-Fine Edge Choke (supports 0.1px subpixel steps cleanly!)
  if (edge.chokePx > 0.04) {
    const rawR = edge.chokePx * scaleFactor;
    const r = Math.max(0.45, rawR);
    const subAlpha = rawR < 0.75 ? clamp(rawR / 0.75, 0.15, 1) : 1;

    scEdgeWorkA = ensureScratch(scEdgeWorkA, w, h);
    const invCtx = scEdgeWorkA.getContext('2d')!;
    invCtx.fillStyle = '#000';
    invCtx.fillRect(0, 0, w, h);
    invCtx.globalCompositeOperation = 'destination-out';
    invCtx.drawImage(subjCanvas, 0, 0);
    invCtx.globalCompositeOperation = 'source-over';

    sctx.save();
    sctx.globalCompositeOperation = 'destination-out';
    sctx.globalAlpha = subAlpha;
    const steps = interactiveProxy ? 6 : 12;
    for (let i = 0; i < steps; i++) {
      const a = (i * Math.PI * 2) / steps;
      sctx.drawImage(scEdgeWorkA, Math.cos(a) * r, Math.sin(a) * r);
    }
    sctx.restore();
  }

  // 2. Ultra-Fine Full-Image Edge Stroke (16x FASTER: stamps unblurred first, then blurs ONCE!)
  if (!edge.strokeEnabled || edge.strokeWidth <= 0.04 || edge.strokeOpacity <= 0.005) return;

  const rawStrokePx = edge.strokeWidth * scaleFactor;
  const strokePx = Math.max(0.55, rawStrokePx);
  const subWeight = rawStrokePx < 1.0 ? clamp(0.22 + rawStrokePx * 0.78, 0.2, 1) : 1;
  const effectiveOpacity = clamp(edge.strokeOpacity * subWeight, 0, 1);
  const steps = interactiveProxy ? 6 : strokePx > 4 ? 16 : 12;
  const blurRadius =
    !interactiveProxy && edge.strokeSoftness > 0.02 ? strokePx * edge.strokeSoftness * 0.85 : 0;

  if (edge.strokeDirection === 'inner') {
    scEdgeWorkA = ensureScratch(scEdgeWorkA, w, h);
    const invCtx = scEdgeWorkA.getContext('2d')!;
    invCtx.fillStyle = '#000';
    invCtx.fillRect(0, 0, w, h);
    invCtx.globalCompositeOperation = 'destination-out';
    invCtx.drawImage(subjCanvas, 0, 0);
    invCtx.globalCompositeOperation = 'source-over';

    scEdgeWorkB = ensureScratch(scEdgeWorkB, w, h);
    const bandCtx = scEdgeWorkB.getContext('2d')!;
    if (strokePx > 3.2) {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        bandCtx.drawImage(scEdgeWorkA, Math.cos(a) * strokePx * 0.5, Math.sin(a) * strokePx * 0.5);
      }
    }
    for (let i = 0; i < steps; i++) {
      const a = (i * Math.PI * 2) / steps;
      bandCtx.drawImage(scEdgeWorkA, Math.cos(a) * strokePx, Math.sin(a) * strokePx);
    }

    // Apply softness blur ONCE (instead of 16x inside loop!)
    if (blurRadius > 0.15) {
      scEdgeBlur = ensureScratch(scEdgeBlur, w, h);
      const blCtx = scEdgeBlur.getContext('2d')!;
      blCtx.filter = `blur(${blurRadius.toFixed(2)}px)`;
      blCtx.drawImage(scEdgeWorkB, 0, 0);
      blCtx.filter = 'none';
      bandCtx.clearRect(0, 0, w, h);
      bandCtx.drawImage(scEdgeBlur, 0, 0);
    }

    bandCtx.globalCompositeOperation = 'destination-in';
    bandCtx.drawImage(subjCanvas, 0, 0);

    bandCtx.globalCompositeOperation = 'source-in';
    bandCtx.fillStyle = edge.strokeColor;
    bandCtx.fillRect(0, 0, w, h);
    bandCtx.globalCompositeOperation = 'source-over';

    sctx.save();
    sctx.globalAlpha = effectiveOpacity;
    sctx.drawImage(scEdgeWorkB, 0, 0);
    sctx.restore();
  } else {
    scEdgeWorkA = ensureScratch(scEdgeWorkA, w, h);
    const tintCtx = scEdgeWorkA.getContext('2d')!;
    tintCtx.drawImage(subjCanvas, 0, 0);
    tintCtx.globalCompositeOperation = 'source-in';
    tintCtx.fillStyle = edge.strokeColor;
    tintCtx.fillRect(0, 0, w, h);
    tintCtx.globalCompositeOperation = 'source-over';

    scEdgeWorkB = ensureScratch(scEdgeWorkB, w, h);
    const outCtx = scEdgeWorkB.getContext('2d')!;
    if (strokePx > 3.2) {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        outCtx.drawImage(scEdgeWorkA, Math.cos(a) * strokePx * 0.5, Math.sin(a) * strokePx * 0.5);
      }
    }
    for (let i = 0; i < steps; i++) {
      const a = (i * Math.PI * 2) / steps;
      outCtx.drawImage(scEdgeWorkA, Math.cos(a) * strokePx, Math.sin(a) * strokePx);
    }

    if (blurRadius > 0.15) {
      scEdgeBlur = ensureScratch(scEdgeBlur, w, h);
      const blCtx = scEdgeBlur.getContext('2d')!;
      blCtx.filter = `blur(${blurRadius.toFixed(2)}px)`;
      blCtx.drawImage(scEdgeWorkB, 0, 0);
      blCtx.filter = 'none';
      outCtx.clearRect(0, 0, w, h);
      outCtx.globalAlpha = effectiveOpacity;
      outCtx.drawImage(scEdgeBlur, 0, 0);
    } else if (effectiveOpacity < 0.99) {
      scEdgeBlur = ensureScratch(scEdgeBlur, w, h);
      scEdgeBlur.getContext('2d')!.drawImage(scEdgeWorkB, 0, 0);
      outCtx.clearRect(0, 0, w, h);
      outCtx.globalAlpha = effectiveOpacity;
      outCtx.drawImage(scEdgeBlur, 0, 0);
    }
    outCtx.globalAlpha = 1;
    outCtx.drawImage(subjCanvas, 0, 0);

    sctx.clearRect(0, 0, w, h);
    sctx.drawImage(scEdgeWorkB, 0, 0);
  }
}

// =========================================================================
// CACHE 2: Pop-Out Angular Arc Mask
// =========================================================================
let arcMaskKey = '';
let arcMaskCanvas: HTMLCanvasElement | null = null;

function getCachedArcMask(
  w: number,
  h: number,
  cx: number,
  cy: number,
  innerR: number,
  centerAngle: number,
  arcSpan: number,
  feather: number
): HTMLCanvasElement {
  const maxDim = 220;
  const sc = Math.min(1, maxDim / Math.max(w, h));
  const mw = Math.max(32, Math.round(w * sc));
  const mh = Math.max(32, Math.round(h * sc));
  const key = `${mw}_${mh}_${Math.round(cx * sc)}_${Math.round(cy * sc)}_${Math.round(innerR * sc)}_${centerAngle}_${arcSpan}_${feather}`;
  if (arcMaskCanvas && arcMaskKey === key) return arcMaskCanvas;

  const canvas = arcMaskCanvas ?? document.createElement('canvas');
  canvas.width = mw;
  canvas.height = mh;
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.createImageData(mw, mh);
  const data = imgData.data;

  const mcx = cx * sc;
  const mcy = cy * sc;
  const mInner = innerR * sc;
  const fadeInStart = mInner * 0.72;
  const fadeInEnd = mInner * 0.92;

  const centerRad = (centerAngle * Math.PI) / 180;
  const halfSpanRad = (arcSpan * 0.5 * Math.PI) / 180;
  const featherRad = Math.max(0.03, (feather * Math.PI) / 180);

  for (let y = 0; y < mh; y++) {
    const dy = y - mcy;
    for (let x = 0; x < mw; x++) {
      const dx = x - mcx;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < fadeInStart) continue;

      const angle = Math.atan2(dy, dx);
      let diff = angle - centerRad;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const absDiff = Math.abs(diff);

      let angAlpha = 0;
      if (arcSpan >= 358) {
        angAlpha = 1;
      } else if (absDiff <= halfSpanRad - featherRad * 0.5) {
        angAlpha = 1;
      } else if (absDiff < halfSpanRad + featherRad * 0.5) {
        angAlpha = 1 - (absDiff - (halfSpanRad - featherRad * 0.5)) / featherRad;
      }

      if (angAlpha <= 0.002) continue;
      const radialAlpha = clamp((dist - fadeInStart) / Math.max(1, fadeInEnd - fadeInStart), 0, 1);
      const a = angAlpha * radialAlpha;

      const i = (y * mw + x) * 4;
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
      data[i + 3] = Math.round(a * 255);
    }
  }

  ctx.putImageData(imgData, 0, 0);
  arcMaskCanvas = canvas;
  arcMaskKey = key;
  return canvas;
}

export function getSubjectDrawBox(
  imgWidth: number,
  imgHeight: number,
  canvasWidth: number,
  canvasHeight: number,
  transform: TokenProjectConfig['transform']
) {
  const coverScale = Math.max(canvasWidth / imgWidth, canvasHeight / imgHeight);
  const containScale = Math.min(canvasWidth / imgWidth, canvasHeight / imgHeight);
  const baseScale =
    canvasWidth === canvasHeight ? coverScale : Math.max(containScale, coverScale * 0.85);
  const finalScale = baseScale * transform.scale;
  const drawW = imgWidth * finalScale;
  const drawH = imgHeight * finalScale;
  const centerX = canvasWidth * 0.5 + transform.x * canvasWidth;
  const centerY = canvasHeight * 0.5 + transform.y * canvasHeight;
  return { centerX, centerY, drawW, drawH, finalScale };
}

function drawInnerBackground(
  ctx: CanvasRenderingContext2D,
  bg: BackgroundConfig,
  w: number,
  h: number,
  cx: number,
  cy: number,
  innerR: number,
  isRect: boolean,
  customBgImg: HTMLImageElement | null
) {
  if (bg.mode === 'transparent') return;

  const key = `${w}_${h}_${Math.round(cx)}_${Math.round(cy)}_${Math.round(innerR)}_${isRect ? 1 : 0}_${bg.mode}_${bg.textureId}_${bg.textureVariant ?? 0}_${bg.color}_${bg.gradientColor2}_${bg.gradientType}_${bg.gradientAngle}_${bg.tint}_${bg.tintStrength.toFixed(2)}_${bg.brightness.toFixed(2)}_${bg.vignette.toFixed(2)}_${bg.textureScale.toFixed(2)}_${customBgImg ? customBgImg.src.slice(-20) : ''}`;

  if (bgLayerCanvas && bgLayerKey === key) {
    ctx.drawImage(bgLayerCanvas, 0, 0);
    return;
  }

  bgLayerCanvas = ensureScratch(bgLayerCanvas, w, h);
  const bctx = bgLayerCanvas.getContext('2d')!;

  const left = isRect ? 0 : cx - innerR;
  const top = isRect ? 0 : cy - innerR;
  const bw = isRect ? w : innerR * 2;
  const bh = isRect ? h : innerR * 2;
  const maxSpan = Math.max(bw, bh);

  bctx.save();

  if (bg.mode === 'solid') {
    bctx.fillStyle = bg.color;
    bctx.fillRect(left, top, bw, bh);
  } else if (bg.mode === 'gradient') {
    let grad: CanvasGradient;
    if (bg.gradientType === 'radial') {
      grad = bctx.createRadialGradient(
        cx - bw * 0.1,
        cy - bh * 0.1,
        maxSpan * 0.04,
        cx,
        cy,
        maxSpan * 0.65
      );
    } else {
      const rad = (bg.gradientAngle * Math.PI) / 180;
      const halfDiag = maxSpan * 0.55;
      grad = bctx.createLinearGradient(
        cx - Math.cos(rad) * halfDiag,
        cy - Math.sin(rad) * halfDiag,
        cx + Math.cos(rad) * halfDiag,
        cy + Math.sin(rad) * halfDiag
      );
    }
    grad.addColorStop(0, bg.color);
    grad.addColorStop(1, bg.gradientColor2);
    bctx.fillStyle = grad;
    bctx.fillRect(left, top, bw, bh);
  } else if (bg.mode === 'texture') {
    const tex = getProceduralTexture(bg.textureId, 512, bg.textureVariant ?? 0);
    const scaled = maxSpan * bg.textureScale;
    if (Math.abs(bg.brightness - 1) > 0.02) {
      bctx.filter = `brightness(${Math.round(bg.brightness * 100)}%)`;
    }
    bctx.drawImage(tex, cx - scaled / 2, cy - scaled / 2, scaled, scaled);
    bctx.filter = 'none';
  } else if (bg.mode === 'image') {
    if (customBgImg) {
      const coverScale =
        Math.max(bw / customBgImg.naturalWidth, bh / customBgImg.naturalHeight) * bg.textureScale;
      const dw = customBgImg.naturalWidth * coverScale;
      const dh = customBgImg.naturalHeight * coverScale;
      if (Math.abs(bg.brightness - 1) > 0.02) {
        bctx.filter = `brightness(${Math.round(bg.brightness * 100)}%)`;
      }
      bctx.drawImage(customBgImg, cx - dw / 2, cy - dh / 2, dw, dh);
      bctx.filter = 'none';
    } else {
      bctx.fillStyle = bg.color;
      bctx.fillRect(left, top, bw, bh);
    }
  }

  if (bg.tintStrength > 0.01 && bg.mode !== 'solid') {
    bctx.globalCompositeOperation = 'color';
    bctx.globalAlpha = clamp(bg.tintStrength, 0, 1);
    bctx.fillStyle = bg.tint;
    bctx.fillRect(left, top, bw, bh);
    bctx.globalCompositeOperation = 'source-over';
    bctx.globalAlpha = 1;
  }

  if (bg.vignette > 0.01) {
    const vig = bctx.createRadialGradient(cx, cy, maxSpan * 0.2, cx, cy, maxSpan * 0.62);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(0.68, `rgba(0,0,0,${(bg.vignette * 0.36).toFixed(3)})`);
    vig.addColorStop(1, `rgba(0,0,0,${(bg.vignette * 0.85).toFixed(3)})`);
    bctx.fillStyle = vig;
    bctx.fillRect(left, top, bw, bh);
  }

  bctx.restore();
  bgLayerKey = key;
  ctx.drawImage(bgLayerCanvas, 0, 0);
}

function drawRecessedInnerShadow(
  ctx: CanvasRenderingContext2D,
  shape: ReturnType<typeof getBorderShape>,
  w: number,
  h: number,
  cx: number,
  cy: number,
  innerR: number,
  rotationDeg: number,
  shadow: ShadowConfig,
  scaleFactor: number,
  strengthMultiplier = 1
) {
  const opacity = clamp(shadow.innerShadowOpacity * strengthMultiplier, 0, 1);
  if (opacity <= 0.005 || shadow.innerShadowBlur <= 0.5) return;

  // Cache recessed inner shadow per (geometry, shadow, strength) -> eliminates 4x giant 36px shadowBlur passes every frame!
  const key = `${w}_${h}_${shape}_${Math.round(cx)}_${Math.round(cy)}_${Math.round(innerR * 2)}_${Math.round(rotationDeg)}_${shadow.innerShadowColor}_${shadow.innerShadowBlur.toFixed(1)}_${shadow.innerShadowOffsetX.toFixed(1)}_${shadow.innerShadowOffsetY.toFixed(1)}_${scaleFactor.toFixed(3)}_${opacity.toFixed(3)}`;
  const cached = innerShadowCache.get(key);
  if (cached) {
    ctx.drawImage(cached, 0, 0);
    return;
  }

  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d')!;

  const [sr, sg, sb] = hexToRgb(shadow.innerShadowColor);
  const pad = Math.max(w, h) * 0.4;

  const castPass = (blur: number, ox: number, oy: number, alpha: number) => {
    octx.save();
    octx.beginPath();
    octx.rect(-pad, -pad, w + pad * 2, h + pad * 2);

    if (shape === 'rect') {
      octx.rect(0, 0, w, h);
    } else if (shape === 'circle') {
      octx.arc(cx, cy, Math.max(1, innerR), 0, Math.PI * 2, true);
    } else if (shape === 'square') {
      const r = innerR * 0.92;
      const rot = (rotationDeg * Math.PI) / 180;
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);
      const pts = [
        [-r, -r],
        [r, -r],
        [r, r],
        [-r, r],
      ];
      pts.forEach(([px, py], idx) => {
        const rx = cx + px * cos - py * sin;
        const ry = cy + px * sin + py * cos;
        if (idx === 0) octx.moveTo(rx, ry);
        else octx.lineTo(rx, ry);
      });
      octx.closePath();
    } else {
      const sides = shape === 'hexagon' ? 6 : 8;
      const startOffset = shape === 'hexagon' ? -Math.PI / 2 : -Math.PI / 8;
      const rot = (rotationDeg * Math.PI) / 180;
      for (let i = 0; i < sides; i++) {
        const a = startOffset + rot + (i * Math.PI * 2) / sides;
        const x = cx + Math.cos(a) * innerR;
        const y = cy + Math.sin(a) * innerR;
        if (i === 0) octx.moveTo(x, y);
        else octx.lineTo(x, y);
      }
      octx.closePath();
    }

    octx.shadowColor = `rgba(${sr}, ${sg}, ${sb}, ${alpha.toFixed(3)})`;
    octx.shadowBlur = blur * scaleFactor;
    octx.shadowOffsetX = ox * scaleFactor;
    octx.shadowOffsetY = oy * scaleFactor;
    octx.fillStyle = `rgba(${sr}, ${sg}, ${sb}, 1)`;
    octx.fill('evenodd');
    octx.restore();
  };

  // Clip offscreen canvas to the exact interior shape so the outer solid fill never leaks
  octx.save();
  traceShapePath(octx, shape, cx, cy, innerR, rotationDeg, w, h);
  octx.clip();
  castPass(shadow.innerShadowBlur, shadow.innerShadowOffsetX, shadow.innerShadowOffsetY, opacity);
  castPass(shadow.innerShadowBlur * 0.42, 0, 0, opacity * 0.62);
  octx.restore();

  if (innerShadowCache.size >= 4) {
    const oldest = innerShadowCache.keys().next().value;
    if (oldest) innerShadowCache.delete(oldest);
  }
  innerShadowCache.set(key, off);
  ctx.drawImage(off, 0, 0);
}

function drawParticlesCached(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  particles: TokenProjectConfig['particles']
) {
  if (!particles || particles.style === 'none' || particles.opacity <= 0.01 || particles.density <= 0) return;
  const key = `${w}_${h}_${particles.style}_${particles.density}_${particles.size.toFixed(2)}_${particles.opacity.toFixed(2)}_${particles.color}_${particles.seed}`;
  if (particlesLayerCanvas && particlesLayerKey === key) {
    ctx.drawImage(particlesLayerCanvas, 0, 0);
    return;
  }
  particlesLayerCanvas = ensureScratch(particlesLayerCanvas, w, h);
  drawParticles(particlesLayerCanvas.getContext('2d')!, w, h, particles);
  particlesLayerKey = key;
  ctx.drawImage(particlesLayerCanvas, 0, 0);
}

function drawOverlayTint(
  ctx: CanvasRenderingContext2D,
  shadow: ShadowConfig,
  w: number,
  h: number,
  cx: number,
  cy: number,
  innerR: number,
  isRect: boolean
) {
  if (shadow.overlayType === 'none' || shadow.overlayOpacity <= 0.005) return;
  const [r, g, b] = hexToRgb(shadow.overlayColor);
  const op = clamp(shadow.overlayOpacity, 0, 1);
  const rad = isRect ? Math.max(w, h) * 0.62 : innerR;

  ctx.save();
  let grad: CanvasGradient;
  if (shadow.overlayType === 'white-glow') {
    grad = ctx.createRadialGradient(cx, cy, rad * 0.38, cx, cy, rad);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(1, `rgba(255,255,255,${op.toFixed(3)})`);
  } else {
    const startStop =
      shadow.overlayType === 'soft-fade'
        ? 0.55
        : shadow.overlayType === 'medium-fade'
        ? 0.32
        : shadow.overlayType === 'vignette'
        ? 0.36
        : 0.1;
    grad = ctx.createRadialGradient(cx, cy, rad * startStop, cx, cy, rad * 1.04);
    grad.addColorStop(0, `rgba(${r},${g},${b},0)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},${op.toFixed(3)})`);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

export interface RenderOptions {
  opaqueBgColor?: string | null;
  showPopOutGuide?: boolean;
  showCutoutOverlay?: boolean;
  interactiveProxy?: boolean;
  liveBrushDirty?: boolean;
  liveBrushSeq?: number;
  compareOriginal?: boolean;
  fullRes?: boolean;
}

/**
 * Clean, minimal, highly customizable 16-icon vector Corner Badge renderer
 * with bold silhouette outline support (iconStroke) especially crisp when plate === 'none'!
 */
function drawCornerBadge(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  badge: BadgeConfig | undefined,
  customBadgeImg: HTMLImageElement | null | undefined
) {
  if (!badge || !badge.enabled || badge.opacity <= 0.01) return;
  const minDim = Math.min(w, h);
  const r = Math.max(12, minDim * clamp(badge.size, 0.06, 0.38) * 0.5);
  const cx = w * 0.5 + badge.x * w;
  const cy = h * 0.5 + badge.y * h;

  ctx.save();
  ctx.globalAlpha = clamp(badge.opacity, 0, 1);
  ctx.translate(cx, cy);
  ctx.rotate((badge.rotation * Math.PI) / 180);

  if (badge.shadow) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
    ctx.shadowBlur = r * 0.45;
    ctx.shadowOffsetX = r * 0.08;
    ctx.shadowOffsetY = r * 0.14;
  }

  // 1. Optional Backing Plate
  if (badge.plate !== 'none') {
    ctx.beginPath();
    if (badge.plate === 'circle') {
      ctx.arc(0, 0, r, 0, Math.PI * 2);
    } else if (badge.plate === 'diamond') {
      ctx.moveTo(0, -r * 1.12);
      ctx.lineTo(r * 1.12, 0);
      ctx.lineTo(0, r * 1.12);
      ctx.lineTo(-r * 1.12, 0);
      ctx.closePath();
    } else {
      ctx.moveTo(-r * 0.88, -r * 0.86);
      ctx.lineTo(r * 0.88, -r * 0.86);
      ctx.lineTo(r * 0.88, r * 0.06);
      ctx.quadraticCurveTo(r * 0.82, r * 0.76, 0, r * 1.08);
      ctx.quadraticCurveTo(-r * 0.82, r * 0.76, -r * 0.88, r * 0.06);
      ctx.closePath();
    }

    const plateGrad = ctx.createLinearGradient(-r, -r, r, r);
    const [pr, pg, pb] = hexToRgb(badge.plateColor);
    plateGrad.addColorStop(
      0,
      `rgb(${clamp(pr + 28, 0, 255)},${clamp(pg + 28, 0, 255)},${clamp(pb + 28, 0, 255)})`
    );
    plateGrad.addColorStop(
      1,
      `rgb(${Math.round(pr * 0.72)},${Math.round(pg * 0.72)},${Math.round(pb * 0.72)})`
    );
    ctx.fillStyle = plateGrad;
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.lineWidth = Math.max(1.5, r * 0.13);
    ctx.strokeStyle = badge.borderColor;
    ctx.stroke();
  }

  // 2. Crisp Vector Icon or Custom Uploaded Icon with independent iconStrokeColor!
  ctx.shadowColor = badge.plate === 'none' && badge.shadow ? 'rgba(0,0,0,0.75)' : 'transparent';
  const ir = badge.plate === 'none' ? r * 0.88 : r * 0.56;
  const strokeAmt = badge.iconStroke ?? 0;
  const outlinePx = strokeAmt > 0.05 ? Math.max(1.2, (strokeAmt / 10) * ir * 0.56) : 0;
  const iconOutlineColor = badge.iconStrokeColor ?? '#111116';

  const paintPath = () => {
    if (outlinePx > 0) {
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.lineWidth = outlinePx * 2;
      ctx.strokeStyle = iconOutlineColor;
      ctx.stroke();
      ctx.restore();
      // Remove duplicate shadow on fill pass so fill stays razor-clean
      ctx.shadowColor = 'transparent';
    }
    ctx.fillStyle = badge.iconColor;
    ctx.fill();
  };

  if (badge.icon === 'custom' && customBadgeImg) {
    const dim = ir * 2;
    if (outlinePx > 0) {
      // Crisp colored silhouette outline behind custom PNG icon
      const off = document.createElement('canvas');
      const pad = Math.ceil(outlinePx) + 2;
      const sz = Math.max(16, Math.ceil(dim + pad * 2));
      off.width = sz;
      off.height = sz;
      const octx = off.getContext('2d')!;
      octx.drawImage(customBadgeImg, pad, pad, dim, dim);
      octx.globalCompositeOperation = 'source-in';
      octx.fillStyle = iconOutlineColor;
      octx.fillRect(0, 0, sz, sz);
      octx.globalCompositeOperation = 'source-over';
      for (let k = 0; k < 12; k++) {
        const a = (k * Math.PI * 2) / 12;
        ctx.drawImage(off, -sz / 2 + Math.cos(a) * outlinePx, -sz / 2 + Math.sin(a) * outlinePx);
      }
      ctx.shadowColor = 'transparent';
    }
    ctx.drawImage(customBadgeImg, -ir, -ir, dim, dim);
  } else if (badge.icon === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? ir : ir * 0.44;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    paintPath();
  } else if (badge.icon === 'crown') {
    ctx.beginPath();
    ctx.moveTo(-ir * 0.88, ir * 0.56);
    ctx.lineTo(-ir * 0.96, -ir * 0.42);
    ctx.lineTo(-ir * 0.4, ir * 0.04);
    ctx.lineTo(0, -ir * 0.68);
    ctx.lineTo(ir * 0.4, ir * 0.04);
    ctx.lineTo(ir * 0.96, -ir * 0.42);
    ctx.lineTo(ir * 0.88, ir * 0.56);
    ctx.closePath();
    paintPath();
  } else if (badge.icon === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(0, -ir);
    ctx.lineTo(ir * 0.78, 0);
    ctx.lineTo(0, ir);
    ctx.lineTo(-ir * 0.78, 0);
    ctx.closePath();
    paintPath();
  } else if (badge.icon === 'shield') {
    ctx.beginPath();
    ctx.moveTo(-ir * 0.76, -ir * 0.74);
    ctx.lineTo(ir * 0.76, -ir * 0.74);
    ctx.lineTo(ir * 0.76, ir * 0.08);
    ctx.quadraticCurveTo(ir * 0.68, ir * 0.68, 0, ir * 0.94);
    ctx.quadraticCurveTo(-ir * 0.68, ir * 0.68, -ir * 0.76, ir * 0.08);
    ctx.closePath();
    paintPath();
  } else if (badge.icon === 'sword') {
    ctx.save();
    ctx.rotate(-Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(0, -ir);
    ctx.lineTo(ir * 0.2, -ir * 0.62);
    ctx.lineTo(ir * 0.14, ir * 0.34);
    ctx.lineTo(ir * 0.52, ir * 0.34);
    ctx.lineTo(ir * 0.52, ir * 0.52);
    ctx.lineTo(ir * 0.12, ir * 0.52);
    ctx.lineTo(ir * 0.12, ir * 0.92);
    ctx.lineTo(-ir * 0.12, ir * 0.92);
    ctx.lineTo(-ir * 0.12, ir * 0.52);
    ctx.lineTo(-ir * 0.52, ir * 0.52);
    ctx.lineTo(-ir * 0.52, ir * 0.34);
    ctx.lineTo(-ir * 0.14, ir * 0.34);
    ctx.lineTo(-ir * 0.2, -ir * 0.62);
    ctx.closePath();
    paintPath();
    ctx.restore();
  } else if (badge.icon === 'spark') {
    ctx.beginPath();
    ctx.moveTo(0, -ir);
    ctx.quadraticCurveTo(0, 0, ir, 0);
    ctx.quadraticCurveTo(0, 0, 0, ir);
    ctx.quadraticCurveTo(0, 0, -ir, 0);
    ctx.quadraticCurveTo(0, 0, 0, -ir);
    ctx.closePath();
    paintPath();
  } else if (badge.icon === 'skull') {
    ctx.beginPath();
    ctx.arc(0, -ir * 0.16, ir * 0.68, Math.PI * 0.88, Math.PI * 2.12);
    ctx.lineTo(ir * 0.42, ir * 0.48);
    ctx.lineTo(ir * 0.34, ir * 0.78);
    ctx.lineTo(-ir * 0.34, ir * 0.78);
    ctx.lineTo(-ir * 0.42, ir * 0.48);
    ctx.closePath();
    paintPath();
    ctx.fillStyle = badge.plate === 'none' ? iconOutlineColor : badge.plateColor;
    ctx.beginPath();
    ctx.arc(-ir * 0.25, -ir * 0.08, ir * 0.17, 0, Math.PI * 2);
    ctx.arc(ir * 0.25, -ir * 0.08, ir * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, ir * 0.1);
    ctx.lineTo(ir * 0.1, ir * 0.3);
    ctx.lineTo(-ir * 0.1, ir * 0.3);
    ctx.closePath();
    ctx.fill();
  } else if (badge.icon === 'heart') {
    ctx.beginPath();
    ctx.moveTo(0, ir * 0.82);
    ctx.bezierCurveTo(-ir * 1.08, ir * 0.18, -ir * 1.0, -ir * 0.78, -ir * 0.42, -ir * 0.78);
    ctx.bezierCurveTo(-ir * 0.12, -ir * 0.78, 0, -ir * 0.5, 0, -ir * 0.36);
    ctx.bezierCurveTo(0, -ir * 0.5, ir * 0.12, -ir * 0.78, ir * 0.42, -ir * 0.78);
    ctx.bezierCurveTo(ir * 1.0, -ir * 0.78, ir * 1.08, ir * 0.18, 0, ir * 0.82);
    ctx.closePath();
    paintPath();
  } else if (badge.icon === 'flame') {
    ctx.beginPath();
    ctx.moveTo(0, -ir * 0.96);
    ctx.bezierCurveTo(ir * 0.56, -ir * 0.42, ir * 0.86, ir * 0.12, ir * 0.62, ir * 0.58);
    ctx.bezierCurveTo(ir * 0.44, ir * 0.92, -ir * 0.44, ir * 0.92, -ir * 0.62, ir * 0.58);
    ctx.bezierCurveTo(-ir * 0.86, ir * 0.12, -ir * 0.52, -ir * 0.26, -ir * 0.22, -ir * 0.44);
    ctx.quadraticCurveTo(-ir * 0.32, -ir * 0.12, -ir * 0.08, -ir * 0.1);
    ctx.bezierCurveTo(-ir * 0.22, -ir * 0.46, -ir * 0.1, -ir * 0.76, 0, -ir * 0.96);
    ctx.closePath();
    paintPath();
  } else if (badge.icon === 'moon') {
    ctx.beginPath();
    ctx.arc(0, 0, ir * 0.84, Math.PI * 0.32, Math.PI * 1.68, false);
    ctx.quadraticCurveTo(-ir * 0.14, 0, Math.cos(Math.PI * 0.32) * ir * 0.84, Math.sin(Math.PI * 0.32) * ir * 0.84);
    ctx.closePath();
    paintPath();
  } else if (badge.icon === 'eye') {
    ctx.beginPath();
    ctx.moveTo(-ir * 0.96, 0);
    ctx.quadraticCurveTo(0, -ir * 0.78, ir * 0.96, 0);
    ctx.quadraticCurveTo(0, ir * 0.78, -ir * 0.96, 0);
    ctx.closePath();
    paintPath();
    // Crisp iris pupil cutout
    ctx.fillStyle = badge.plate === 'none' ? iconOutlineColor : badge.plateColor;
    ctx.beginPath();
    ctx.arc(0, 0, ir * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = badge.iconColor;
    ctx.beginPath();
    ctx.arc(0, 0, ir * 0.11, 0, Math.PI * 2);
    ctx.fill();
  } else if (badge.icon === 'bolt') {
    ctx.beginPath();
    ctx.moveTo(ir * 0.18, -ir * 0.96);
    ctx.lineTo(-ir * 0.64, ir * 0.08);
    ctx.lineTo(-ir * 0.04, ir * 0.08);
    ctx.lineTo(-ir * 0.22, ir * 0.96);
    ctx.lineTo(ir * 0.66, -ir * 0.12);
    ctx.lineTo(ir * 0.06, -ir * 0.12);
    ctx.closePath();
    paintPath();
  } else if (badge.icon === 'bow') {
    // Minimal arched hunting bow + nocked arrow
    ctx.beginPath();
    ctx.moveTo(-ir * 0.56, -ir * 0.82);
    ctx.quadraticCurveTo(ir * 0.38, 0, -ir * 0.56, ir * 0.82);
    ctx.lineTo(-ir * 0.34, ir * 0.88);
    ctx.quadraticCurveTo(ir * 0.62, 0, -ir * 0.34, -ir * 0.88);
    ctx.closePath();
    paintPath();
    // Arrow shaft & head
    ctx.beginPath();
    ctx.moveTo(-ir * 0.74, -ir * 0.08);
    ctx.lineTo(ir * 0.48, -ir * 0.08);
    ctx.lineTo(ir * 0.48, -ir * 0.28);
    ctx.lineTo(ir * 0.94, 0);
    ctx.lineTo(ir * 0.48, ir * 0.28);
    ctx.lineTo(ir * 0.48, ir * 0.08);
    ctx.lineTo(-ir * 0.74, ir * 0.08);
    ctx.closePath();
    paintPath();
  } else if (badge.icon === 'potion') {
    ctx.beginPath();
    ctx.moveTo(-ir * 0.28, -ir * 0.9);
    ctx.lineTo(ir * 0.28, -ir * 0.9);
    ctx.lineTo(ir * 0.28, -ir * 0.68);
    ctx.lineTo(ir * 0.18, -ir * 0.62);
    ctx.lineTo(ir * 0.18, -ir * 0.34);
    ctx.bezierCurveTo(ir * 0.72, -ir * 0.1, ir * 0.84, ir * 0.56, ir * 0.48, ir * 0.86);
    ctx.lineTo(-ir * 0.48, ir * 0.86);
    ctx.bezierCurveTo(-ir * 0.84, ir * 0.56, -ir * 0.72, -ir * 0.1, -ir * 0.18, -ir * 0.34);
    ctx.lineTo(-ir * 0.18, -ir * 0.62);
    ctx.lineTo(-ir * 0.28, -ir * 0.68);
    ctx.closePath();
    paintPath();
  } else if (badge.icon === 'cross') {
    // Templar / Radiant Cleric Cross
    const t = ir * 0.24;
    const f = ir * 0.42;
    ctx.beginPath();
    ctx.moveTo(-f, -ir * 0.92);
    ctx.lineTo(f, -ir * 0.92);
    ctx.lineTo(t, -t);
    ctx.lineTo(ir * 0.92, -f);
    ctx.lineTo(ir * 0.92, f);
    ctx.lineTo(t, t);
    ctx.lineTo(f, ir * 0.92);
    ctx.lineTo(-f, ir * 0.92);
    ctx.lineTo(-t, t);
    ctx.lineTo(-ir * 0.92, f);
    ctx.lineTo(-ir * 0.92, -f);
    ctx.lineTo(-t, -t);
    ctx.closePath();
    paintPath();
  } else if (badge.icon === 'wing') {
    // Swept heraldic celestial / dragon wing (unmistakable crisp 4-feather silhouette)
    ctx.beginPath();
    ctx.moveTo(-ir * 0.86, ir * 0.64);
    ctx.bezierCurveTo(-ir * 0.88, -ir * 0.24, -ir * 0.18, -ir * 0.84, ir * 0.92, -ir * 0.86);
    ctx.quadraticCurveTo(ir * 0.42, -ir * 0.4, ir * 0.16, -ir * 0.36);
    ctx.quadraticCurveTo(ir * 0.56, -ir * 0.26, ir * 0.72, -ir * 0.16);
    ctx.quadraticCurveTo(ir * 0.26, -ir * 0.02, -ir * 0.02, 0.02 * ir);
    ctx.quadraticCurveTo(ir * 0.36, ir * 0.12, ir * 0.44, ir * 0.24);
    ctx.quadraticCurveTo(ir * 0.04, ir * 0.32, -ir * 0.24, ir * 0.34);
    ctx.quadraticCurveTo(ir * 0.06, ir * 0.48, ir * 0.08, ir * 0.62);
    ctx.quadraticCurveTo(-ir * 0.36, ir * 0.74, -ir * 0.86, ir * 0.64);
    ctx.closePath();
    paintPath();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, ir * 0.72, 0, Math.PI * 2);
    paintPath();
  }

  ctx.restore();
}

function drawTextLayer(
  ctx: CanvasRenderingContext2D,
  layer: TextLayer,
  renderW: number,
  renderH: number,
  scaleFactor: number
) {
  if (!layer.text.trim()) return;
  ctx.save();
  const tx = renderW * 0.5 + layer.x * renderW;
  const ty = renderH * 0.5 + layer.y * renderH;
  ctx.translate(tx, ty);
  ctx.rotate((layer.rotation * Math.PI) / 180);

  const fontPx = Math.max(10, layer.fontSize * scaleFactor);
  const weight = layer.bold ? '700' : '400';
  ctx.font = `${weight} ${fontPx}px "${layer.fontFamily}", "Noto Sans TC", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (layer.shadow) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.82)';
    ctx.shadowBlur = 8 * scaleFactor;
    ctx.shadowOffsetX = 2 * scaleFactor;
    ctx.shadowOffsetY = 3 * scaleFactor;
  }

  const lines = layer.text.split('\n');
  const curve = layer.curve ?? 0;

  if (Math.abs(curve) > 1 && lines.length === 1) {
    // Graceful Curved Arc Text (wraps cleanly along circular token tops or bottoms!)
    const chars = Array.from(lines[0]);
    const widths = chars.map((ch) => Math.max(fontPx * 0.32, ctx.measureText(ch).width));
    const totalW = widths.reduce((a, b) => a + b, 0);
    // Curve strength maps to arc radius
    const radius = Math.max(fontPx * 1.4, (Math.min(renderW, renderH) * 24) / Math.abs(curve));
    const sign = curve > 0 ? 1 : -1;
    let cursorAngle = -(totalW / radius) * 0.5;

    for (let i = 0; i < chars.length; i++) {
      const charAngle = cursorAngle + (widths[i] * 0.5) / radius;
      ctx.save();
      ctx.translate(0, sign * radius);
      ctx.rotate(sign * charAngle);
      ctx.translate(0, -sign * radius);
      if (layer.strokeWidth > 0) {
        ctx.lineWidth = layer.strokeWidth * scaleFactor * 2;
        ctx.strokeStyle = layer.strokeColor;
        ctx.lineJoin = 'round';
        ctx.strokeText(chars[i], 0, 0);
      }
      ctx.fillStyle = layer.color;
      ctx.fillText(chars[i], 0, 0);
      ctx.restore();
      cursorAngle += widths[i] / radius;
    }
  } else {
    const lineHeight = fontPx * 1.18;
    const startY = -((lines.length - 1) * lineHeight) * 0.5;
    lines.forEach((line, idx) => {
      const ly = startY + idx * lineHeight;
      if (layer.strokeWidth > 0) {
        ctx.lineWidth = layer.strokeWidth * scaleFactor * 2;
        ctx.strokeStyle = layer.strokeColor;
        ctx.lineJoin = 'round';
        ctx.strokeText(line, 0, ly);
      }
      ctx.fillStyle = layer.color;
      ctx.fillText(line, 0, ly);
    });
  }

  ctx.restore();
}

export function renderToken(
  targetCanvas: HTMLCanvasElement,
  renderW: number,
  renderH: number,
  config: TokenProjectConfig,
  assets: RenderAssets,
  options?: RenderOptions
): void {
  if (targetCanvas.width !== renderW) targetCanvas.width = renderW;
  if (targetCanvas.height !== renderH) targetCanvas.height = renderH;

  const ctx = targetCanvas.getContext('2d')!;
  ctx.clearRect(0, 0, renderW, renderH);

  if (options?.opaqueBgColor) {
    ctx.fillStyle = options.opaqueBgColor;
    ctx.fillRect(0, 0, renderW, renderH);
  }

  const minDim = Math.min(renderW, renderH);
  const scaleFactor = minDim / 512;
  const { border, canvasFrame, brushEdge, shadow, background, particles, subjectEdge, popOut, textLayers } =
    config;
  const shape = getBorderShape(border.preset);
  const isRect = shape === 'rect';

  const borderRadius = minDim * 0.5 * border.scale;
  const borderCx = renderW * 0.5 + border.offsetX * minDim;
  const borderCy = renderH * 0.5 + border.offsetY * minDim;
  // Slightly inset clip (0.996) ensures zero 1px background bleed behind anti-aliased inner frame edge!
  const innerRadius = borderRadius * getEffectiveInnerFrac(border);

  // Optional Before/After Original Comparison Mode (hold button to inspect raw original!)
  if (options?.compareOriginal && assets.subjectImg) {
    const { centerX, centerY, drawW, drawH } = getSubjectDrawBox(
      assets.subjectImg.naturalWidth,
      assets.subjectImg.naturalHeight,
      renderW,
      renderH,
      config.transform
    );
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.translate(centerX, centerY);
    ctx.rotate((config.transform.rotation * Math.PI) / 180);
    ctx.scale(config.transform.flipH ? -1 : 1, config.transform.flipV ? -1 : 1);
    ctx.drawImage(assets.subjectImg, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
    return;
  }

  // Step 1: Preserve native high resolution!
  // - Export (fullRes): full native image resolution up to 4096px (never squashes zoomed-in portraits!)
  // - Preview: when no color adjustments are active, draws native subjectImg directly;
  //   when adjustments are active, uses smart quantized high-res tiers (1280 / 1600 / 2048) so zoom stays tack-sharp without thrashing cache!
  const neededPreviewDim = Math.max(renderW, renderH) * Math.max(1, config.transform.scale);
  const quantizedPreviewCap =
    neededPreviewDim > 1550 ? 2048 : neededPreviewDim > 1150 ? 1600 : 1280;
  const workingCap = options?.fullRes
    ? Math.min(
        4096,
        Math.max(
          renderW,
          renderH,
          assets.subjectImg
            ? Math.max(assets.subjectImg.naturalWidth, assets.subjectImg.naturalHeight)
            : 2048
        )
      )
    : options?.interactiveProxy
    ? 1024
    : quantizedPreviewCap;
  const filteredEntry = getFilteredSubjectSource(config.adjustments, assets, workingCap);

  let transformedSubj: HTMLCanvasElement | null = null;
  if (filteredEntry && assets.subjectImg) {
    const filteredSubj = filteredEntry.source;
    scTransformedSubj = ensureScratch(scTransformedSubj, renderW, renderH);
    const sctx = scTransformedSubj.getContext('2d')!;
    const { centerX, centerY, drawW, drawH } = getSubjectDrawBox(
      assets.subjectImg.naturalWidth,
      assets.subjectImg.naturalHeight,
      renderW,
      renderH,
      config.transform
    );

    // Pre-composite subject + mask + local FX in subject-space when NOT actively brushing
    // -> moving & zooming become a SINGLE GPU drawImage blit instead of 6 blend-mode passes!
    let sourceSubj: HTMLImageElement | HTMLCanvasElement = filteredSubj;
    const hasMaskOrFx = Boolean(
      assets.cutoutMaskCanvas || assets.fxTintCanvas || assets.fxSatCanvas || assets.fxShadeCanvas
    );

    if (hasMaskOrFx && !options?.liveBrushDirty) {
      const compMaxDim = options?.fullRes ? 4096 : neededPreviewDim > 1300 ? 1800 : 1280;
      const srcLong = Math.max(filteredEntry.width, filteredEntry.height);
      const compRatio = Math.min(1, compMaxDim / Math.max(1, srcLong));
      const sw = Math.max(1, Math.round(filteredEntry.width * compRatio));
      const sh = Math.max(1, Math.round(filteredEntry.height * compRatio));

      const cKey = `${filteredEntry.key}_${sw}x${sh}_${assets.maskVersion}_${assets.fxVersion}_${options?.liveBrushSeq ?? 0}_${assets.cutoutMaskCanvas ? 1 : 0}_${assets.fxTintCanvas ? 1 : 0}_${assets.fxSatCanvas ? 1 : 0}_${assets.fxShadeCanvas ? 1 : 0}`;
      if (!subjCompCanvas || subjCompKey !== cKey) {
        subjCompCanvas = ensureScratch(subjCompCanvas, sw, sh);
        const cctx = subjCompCanvas.getContext('2d')!;
        cctx.imageSmoothingEnabled = true;
        cctx.imageSmoothingQuality = 'high';
        cctx.drawImage(filteredSubj, 0, 0, sw, sh);
        if (assets.cutoutMaskCanvas) {
          cctx.globalCompositeOperation = 'destination-in';
          cctx.drawImage(assets.cutoutMaskCanvas, 0, 0, sw, sh);
          cctx.globalCompositeOperation = 'source-over';
        }
        if (assets.fxTintCanvas || assets.fxSatCanvas) {
          if (assets.fxTintCanvas) {
            cctx.save();
            cctx.globalCompositeOperation = 'color';
            cctx.drawImage(assets.fxTintCanvas, 0, 0, sw, sh);
            cctx.restore();
          }
          if (assets.fxSatCanvas) {
            cctx.save();
            cctx.globalCompositeOperation = 'saturation';
            cctx.drawImage(assets.fxSatCanvas, 0, 0, sw, sh);
            cctx.restore();
          }
          cctx.globalCompositeOperation = 'destination-in';
          cctx.drawImage(filteredSubj, 0, 0, sw, sh);
          if (assets.cutoutMaskCanvas) {
            cctx.drawImage(assets.cutoutMaskCanvas, 0, 0, sw, sh);
          }
          cctx.globalCompositeOperation = 'source-over';
        }
        if (assets.fxShadeCanvas) {
          cctx.save();
          cctx.globalCompositeOperation = 'source-atop';
          cctx.drawImage(assets.fxShadeCanvas, 0, 0, sw, sh);
          cctx.restore();
        }
        subjCompKey = cKey;
      }
      sourceSubj = subjCompCanvas;
    }

    sctx.save();
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = options?.interactiveProxy ? 'low' : 'high';
    sctx.translate(centerX, centerY);
    sctx.rotate((config.transform.rotation * Math.PI) / 180);
    sctx.scale(config.transform.flipH ? -1 : 1, config.transform.flipV ? -1 : 1);
    sctx.drawImage(sourceSubj, -drawW / 2, -drawH / 2, drawW, drawH);

    // During live brush painting, composite directly from live mutated mask/FX canvases
    if (hasMaskOrFx && options?.liveBrushDirty) {
      if (assets.cutoutMaskCanvas) {
        sctx.globalCompositeOperation = 'destination-in';
        sctx.drawImage(assets.cutoutMaskCanvas, -drawW / 2, -drawH / 2, drawW, drawH);
        sctx.globalCompositeOperation = 'source-over';
      }
      if (assets.fxTintCanvas || assets.fxSatCanvas) {
        if (assets.fxTintCanvas) {
          sctx.save();
          sctx.globalCompositeOperation = 'color';
          sctx.drawImage(assets.fxTintCanvas, -drawW / 2, -drawH / 2, drawW, drawH);
          sctx.restore();
        }
        if (assets.fxSatCanvas) {
          sctx.save();
          sctx.globalCompositeOperation = 'saturation';
          sctx.drawImage(assets.fxSatCanvas, -drawW / 2, -drawH / 2, drawW, drawH);
          sctx.restore();
        }
        sctx.globalCompositeOperation = 'destination-in';
        sctx.drawImage(filteredSubj, -drawW / 2, -drawH / 2, drawW, drawH);
        if (assets.cutoutMaskCanvas) {
          sctx.drawImage(assets.cutoutMaskCanvas, -drawW / 2, -drawH / 2, drawW, drawH);
        }
        sctx.globalCompositeOperation = 'source-over';
      }
      if (assets.fxShadeCanvas) {
        sctx.save();
        sctx.globalCompositeOperation = 'source-atop';
        sctx.drawImage(assets.fxShadeCanvas, -drawW / 2, -drawH / 2, drawW, drawH);
        sctx.restore();
      }
    }
    sctx.restore();

    // Full-image Edge Tighten + Choke + Inward/Outward Edge Stroke (fast proxy during active interaction!)
    if ((subjectEdge.edgeTighten ?? 0) > 1 || subjectEdge.chokePx > 0.04 || subjectEdge.strokeEnabled) {
      applyFullSubjectEdge(scTransformedSubj, subjectEdge, scaleFactor, Boolean(options?.interactiveProxy));
    }

    // Prepare transformed additive FX glow/sparkle layer (can softly radiate past subject edges!)
    if (assets.fxGlowCanvas) {
      scFxGlow = ensureScratch(scFxGlow, renderW, renderH);
      const fgctx = scFxGlow.getContext('2d')!;
      fgctx.save();
      fgctx.translate(centerX, centerY);
      fgctx.rotate((config.transform.rotation * Math.PI) / 180);
      fgctx.scale(config.transform.flipH ? -1 : 1, config.transform.flipV ? -1 : 1);
      fgctx.drawImage(assets.fxGlowCanvas, -drawW / 2, -drawH / 2, drawW, drawH);
      fgctx.restore();
    } else {
      scFxGlow = null;
    }

    transformedSubj = scTransformedSubj;
  } else {
    scFxGlow = null;
  }

  // Step 2: Interior layers
  scInterior = ensureScratch(scInterior, renderW, renderH);
  const ictx = scInterior.getContext('2d')!;

  ictx.save();
  traceShapePath(ictx, shape, borderCx, borderCy, innerRadius, border.rotation, renderW, renderH);
  ictx.clip();

  drawInnerBackground(
    ictx,
    background,
    renderW,
    renderH,
    borderCx,
    borderCy,
    innerRadius,
    isRect,
    assets.customBgImg
  );

  drawRecessedInnerShadow(
    ictx,
    shape,
    renderW,
    renderH,
    borderCx,
    borderCy,
    innerRadius,
    border.rotation,
    shadow,
    scaleFactor,
    1.0
  );

  if (transformedSubj && shadow.subjectShadowEnabled && shadow.subjectShadowOpacity > 0.01) {
    if (options?.interactiveProxy) {
      // 1/4-resolution shadow pass during active move/zoom/brush (16x fewer pixels = <0.4ms!)
      const lw = Math.max(32, Math.round(renderW * 0.25));
      const lh = Math.max(32, Math.round(renderH * 0.25));
      scShadowLowRes = ensureScratch(scShadowLowRes, lw, lh);
      const lctx = scShadowLowRes.getContext('2d')!;
      const offShift = lw * 2;
      lctx.save();
      lctx.shadowColor = `rgba(0, 0, 0, ${clamp(shadow.subjectShadowOpacity, 0, 1).toFixed(3)})`;
      lctx.shadowBlur = shadow.subjectShadowBlur * scaleFactor * 0.25;
      lctx.shadowOffsetX = offShift + shadow.subjectShadowOffsetX * scaleFactor * 0.25;
      lctx.shadowOffsetY = shadow.subjectShadowOffsetY * scaleFactor * 0.25;
      lctx.drawImage(transformedSubj, -offShift, 0, lw, lh);
      lctx.restore();
      ictx.drawImage(scShadowLowRes, 0, 0, renderW, renderH);
    } else {
      ictx.save();
      ictx.shadowColor = `rgba(0, 0, 0, ${clamp(shadow.subjectShadowOpacity, 0, 1).toFixed(3)})`;
      ictx.shadowBlur = shadow.subjectShadowBlur * scaleFactor;
      ictx.shadowOffsetX = shadow.subjectShadowOffsetX * scaleFactor;
      ictx.shadowOffsetY = shadow.subjectShadowOffsetY * scaleFactor;
      ictx.drawImage(transformedSubj, 0, 0);
      ictx.restore();
    }
  }

  if (transformedSubj) {
    ictx.drawImage(transformedSubj, 0, 0);
  }

  // Local Eye Glow / Sparkle / Dodge FX Brush Layer (inside frame)
  if (scFxGlow) {
    ictx.save();
    ictx.globalCompositeOperation = 'screen';
    ictx.drawImage(scFxGlow, 0, 0);
    ictx.globalCompositeOperation = 'lighter';
    ictx.globalAlpha = 0.45;
    ictx.drawImage(scFxGlow, 0, 0);
    ictx.restore();
  }

  if (transformedSubj && shadow.innerShadowOnSubject > 0.01) {
    drawRecessedInnerShadow(
      ictx,
      shape,
      renderW,
      renderH,
      borderCx,
      borderCy,
      innerRadius,
      border.rotation,
      shadow,
      scaleFactor,
      shadow.innerShadowOnSubject
    );
  }

  drawOverlayTint(ictx, shadow, renderW, renderH, borderCx, borderCy, innerRadius, isRect);

  // Atmospheric Particle Layer (Inside Frame mode - cached!)
  if (particles && particles.style !== 'none' && particles.layer === 'inside') {
    drawParticlesCached(ictx, renderW, renderH, particles);
  }
  ictx.restore();

  if (assets.customMaskImg) {
    scMaskOff = ensureScratch(scMaskOff, renderW, renderH);
    const mctx = scMaskOff.getContext('2d')!;
    mctx.drawImage(
      assets.customMaskImg,
      borderCx - borderRadius,
      borderCy - borderRadius,
      borderRadius * 2,
      borderRadius * 2
    );
    const mData = mctx.getImageData(0, 0, renderW, renderH);
    const md = mData.data;
    for (let i = 0; i < md.length; i += 4) {
      const lum = md[i] * 0.299 + md[i + 1] * 0.587 + md[i + 2] * 0.114;
      md[i + 3] = Math.round((lum / 255) * md[i + 3]);
    }
    mctx.putImageData(mData, 0, 0);

    ictx.globalCompositeOperation = 'destination-in';
    ictx.drawImage(scMaskOff, 0, 0);
    ictx.globalCompositeOperation = 'source-over';
  }

  if (brushEdge.sides !== 'none') {
    const brushMask = getBrushEdgeMask(renderW, renderH, brushEdge);
    if (brushMask) {
      ictx.globalCompositeOperation = 'destination-in';
      ictx.drawImage(brushMask, 0, 0, renderW, renderH);
      ictx.globalCompositeOperation = 'source-over';
    }
  }

  ctx.drawImage(scInterior, 0, 0);

  // Step 3A: Editorial / Gallery / Tabletop Canvas Frame
  if (canvasFrame.style !== 'none') {
    drawCanvasFrame(ctx, renderW, renderH, canvasFrame);
  }

  // Step 3B: Token Border Ring (cached with outerShadow so moving/zooming/brushing NEVER runs border shadowBlur!)
  const ringFullKey = `${renderW}_${renderH}_${Math.round(borderCx)}_${Math.round(borderCy)}_${Math.round(borderRadius * 2)}_${border.preset}_${border.material}_${border.style}_${border.thickness.toFixed(3)}_${border.rotation.toFixed(1)}_${border.opacity.toFixed(2)}_${border.outerShadow ? 1 : 0}_${border.colorMode}_${border.color}_${border.color2}_${border.tintStrength.toFixed(2)}_${border.hueShift}_${border.saturationBoost}_${Math.round(border.lightAngle)}_${border.customInnerFrac.toFixed(3)}_${assets.customBorderImg ? assets.customBorderImg.src.slice(-24) : ''}_${getOfficialFramesReadyVersion()}`;
  const ringProxyKey = `${ringFullKey}_p`;
  let activeRing: HTMLCanvasElement;
  if (ringLayerCanvas && (ringLayerKey === ringFullKey || (options?.interactiveProxy && ringLayerKey === ringProxyKey))) {
    activeRing = ringLayerCanvas;
  } else {
    ringLayerCanvas = ensureScratch(ringLayerCanvas, renderW, renderH);
    drawBorder(
      ringLayerCanvas.getContext('2d')!,
      border,
      borderCx,
      borderCy,
      borderRadius,
      assets.customBorderImg,
      options?.interactiveProxy
    );
    ringLayerKey = options?.interactiveProxy ? ringProxyKey : ringFullKey;
    activeRing = ringLayerCanvas;
  }
  scRing = activeRing;
  ctx.drawImage(activeRing, 0, 0);

  // Step 4: 3D Pop-Out Subject Breaking Over Frame (inherits full-image inward stroke seamlessly!)
  if (popOut.enabled && transformedSubj) {
    scPopMask = ensureScratch(scPopMask, renderW, renderH);
    const pmctx = scPopMask.getContext('2d')!;

    if (popOut.mode === 'full') {
      pmctx.fillStyle = '#ffffff';
      pmctx.fillRect(0, 0, renderW, renderH);
    } else {
      if (popOut.mode === 'arc' || popOut.mode === 'both') {
        const arcCanvas = getCachedArcMask(
          renderW,
          renderH,
          borderCx,
          borderCy,
          isRect ? minDim * 0.42 : innerRadius,
          popOut.centerAngle,
          popOut.arcSpan,
          popOut.feather
        );
        pmctx.drawImage(arcCanvas, 0, 0, renderW, renderH);
      }
      if ((popOut.mode === 'brush' || popOut.mode === 'both') && assets.popOutMaskCanvas) {
        pmctx.drawImage(assets.popOutMaskCanvas, 0, 0, renderW, renderH);
      }
    }

    scPopOut = ensureScratch(scPopOut, renderW, renderH);
    const pctx = scPopOut.getContext('2d')!;
    pctx.drawImage(transformedSubj, 0, 0);
    pctx.globalCompositeOperation = 'destination-in';
    pctx.drawImage(scPopMask, 0, 0);
    pctx.globalCompositeOperation = 'source-over';

    if (shadow.popOutRimShadow > 0.01 && border.preset !== 'none') {
      if (options?.interactiveProxy) {
        const lw = Math.max(32, Math.round(renderW * 0.25));
        const lh = Math.max(32, Math.round(renderH * 0.25));
        scShadowLowRes = ensureScratch(scShadowLowRes, lw, lh);
        const lctx = scShadowLowRes.getContext('2d')!;
        const offShift = lw * 2;
        lctx.save();
        lctx.shadowColor = `rgba(0, 0, 0, ${clamp(shadow.popOutRimShadow * 0.92, 0, 0.96).toFixed(3)})`;
        lctx.shadowBlur = 14 * scaleFactor * 0.25;
        lctx.shadowOffsetX = offShift + 4 * scaleFactor * 0.25;
        lctx.shadowOffsetY = 6 * scaleFactor * 0.25;
        lctx.drawImage(scPopOut, -offShift, 0, lw, lh);
        lctx.restore();
        lctx.globalCompositeOperation = 'destination-in';
        lctx.drawImage(activeRing, 0, 0, lw, lh);
        lctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(scShadowLowRes, 0, 0, renderW, renderH);
      } else {
        scShadow = ensureScratch(scShadow, renderW, renderH);
        const shctx = scShadow.getContext('2d')!;
        const offShift = renderW * 2;
        shctx.save();
        shctx.shadowColor = `rgba(0, 0, 0, ${clamp(shadow.popOutRimShadow * 0.92, 0, 0.96).toFixed(3)})`;
        shctx.shadowBlur = 14 * scaleFactor;
        shctx.shadowOffsetX = offShift + 4 * scaleFactor;
        shctx.shadowOffsetY = 6 * scaleFactor;
        shctx.drawImage(scPopOut, -offShift, 0);
        shctx.restore();

        shctx.globalCompositeOperation = 'destination-in';
        shctx.drawImage(activeRing, 0, 0);
        shctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(scShadow, 0, 0);
      }
    }

    ctx.drawImage(scPopOut, 0, 0);

    // Also render painted FX glow/sparkles on popped-out areas (e.g. glowing eyes/horn breaking over frame!)
    if (scFxGlow) {
      scShadow = ensureScratch(scShadow, renderW, renderH);
      const fgPopCtx = scShadow.getContext('2d')!;
      fgPopCtx.drawImage(scFxGlow, 0, 0);
      fgPopCtx.globalCompositeOperation = 'destination-in';
      fgPopCtx.drawImage(scPopMask, 0, 0);
      fgPopCtx.globalCompositeOperation = 'source-over';
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.drawImage(scShadow, 0, 0);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.45;
      ctx.drawImage(scShadow, 0, 0);
      ctx.restore();
    }

    if (options?.showPopOutGuide) {
      ctx.save();
      ctx.globalAlpha = 0.2;
      scShadow = ensureScratch(scShadow, renderW, renderH);
      const gctx = scShadow.getContext('2d')!;
      gctx.drawImage(scPopMask, 0, 0);
      gctx.globalCompositeOperation = 'source-in';
      gctx.fillStyle = '#38bdf8';
      gctx.fillRect(0, 0, renderW, renderH);
      ctx.drawImage(scShadow, 0, 0);
      ctx.restore();
    }
  }

  // Optional Quick-Mask Red Overlay when refining cutout
  if (options?.showCutoutOverlay && assets.subjectImg && assets.cutoutMaskCanvas) {
    const { centerX, centerY, drawW, drawH } = getSubjectDrawBox(
      assets.subjectImg.naturalWidth,
      assets.subjectImg.naturalHeight,
      renderW,
      renderH,
      config.transform
    );
    scShadow = ensureScratch(scShadow, renderW, renderH);
    const octx = scShadow.getContext('2d')!;
    octx.save();
    octx.translate(centerX, centerY);
    octx.rotate((config.transform.rotation * Math.PI) / 180);
    octx.scale(config.transform.flipH ? -1 : 1, config.transform.flipV ? -1 : 1);
    octx.fillStyle = 'rgba(239, 68, 68, 0.42)';
    octx.fillRect(-drawW / 2, -drawH / 2, drawW, drawH);
    octx.globalCompositeOperation = 'destination-out';
    octx.drawImage(assets.cutoutMaskCanvas, -drawW / 2, -drawH / 2, drawW, drawH);
    octx.restore();
    ctx.drawImage(scShadow, 0, 0);
  }

  // Step 4B: Full-Canvas Atmospheric Particle Overlay (Above Frame mode - cached!)
  if (particles && particles.style !== 'none' && particles.layer === 'above-frame') {
    drawParticlesCached(ctx, renderW, renderH, particles);
  }

  // Step 5: Corner Badge & Text Layers
  drawCornerBadge(ctx, renderW, renderH, config.badge, assets.customBadgeImg);

  for (const layer of textLayers) {
    drawTextLayer(ctx, layer, renderW, renderH, scaleFactor);
  }
}

export async function exportTokenToBlob(
  config: TokenProjectConfig,
  assets: RenderAssets,
  exportConfig: ExportConfig
): Promise<{ blob: Blob; dataUrl: string; extension: string }> {
  const outCanvas = document.createElement('canvas');
  const w = clamp(Math.round(config.canvas.width), 64, 4096);
  const h = clamp(Math.round(config.canvas.height), 64, 4096);

  renderToken(outCanvas, w, h, config, assets, {
    opaqueBgColor: exportConfig.format === 'jpeg' ? exportConfig.jpegBgColor : null,
    interactiveProxy: false,
    fullRes: true,
  });

  const mime =
    exportConfig.format === 'webp'
      ? 'image/webp'
      : exportConfig.format === 'jpeg'
      ? 'image/jpeg'
      : 'image/png';

  const ext = exportConfig.format === 'jpeg' ? 'jpg' : exportConfig.format;
  const quality = exportConfig.format === 'png' ? undefined : clamp(exportConfig.quality, 0.4, 1);

  const blob = await new Promise<Blob>((resolve, reject) => {
    outCanvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Export failed'))), mime, quality);
  });

  const dataUrl = outCanvas.toDataURL(mime, quality);
  return { blob, dataUrl, extension: ext };
}

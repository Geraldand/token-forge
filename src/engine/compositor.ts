import {
  BackgroundConfig,
  ExportConfig,
  FilterPresetId,
  ImageAdjustments,
  ShadowConfig,
  ShadowPresetId,
  SubjectEdgeConfig,
  TokenProjectConfig,
} from '../types';
import {
  drawBorder,
  drawCanvasFrame,
  getBorderShape,
  getEffectiveInnerFrac,
  traceShapePath,
} from './borders';
import { getBrushEdgeMask } from './brushEdge';
import { applyBilateralDenoise, applyNaturalClarity } from './enhance';
import { clamp, hexToRgb } from './noise';
import { getProceduralTexture } from './textures';

export interface RenderAssets {
  subjectImg: HTMLImageElement | null;
  subjectVersion: number;
  maskVersion: number;
  cutoutMaskCanvas: HTMLCanvasElement | null;
  popOutMaskCanvas: HTMLCanvasElement | null;
  customBorderImg: HTMLImageElement | null;
  customMaskImg: HTMLImageElement | null;
  customBgImg: HTMLImageElement | null;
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
  none: { brightness: 0, contrast: 0, saturation: 0, hue: 0, warmth: 0, sepia: 0 },
  warm: { brightness: 3, contrast: 12, saturation: 10, hue: 0, warmth: 24, sepia: 8 },
  cool: { brightness: -4, contrast: 16, saturation: -14, hue: 0, warmth: -26, sepia: 0 },
  vivid: { brightness: 5, contrast: 20, saturation: 32, hue: 0, warmth: 4, sepia: 0 },
  muted: { brightness: 2, contrast: -6, saturation: -34, hue: 0, warmth: 4, sepia: 12 },
  vintage: { brightness: 2, contrast: 10, saturation: -32, hue: 0, warmth: 20, sepia: 56 },
  bw: { brightness: 2, contrast: 26, saturation: -100, hue: 0, warmth: 0, sepia: 0 },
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
let scMaskOff: HTMLCanvasElement | null = null;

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

function getFilteredSubjectCanvas(
  adj: ImageAdjustments,
  assets: RenderAssets,
  maxWorkingDim: number
): HTMLCanvasElement | null {
  const { subjectImg, subjectVersion } = assets;
  if (!subjectImg) return null;

  const cap = Math.min(maxWorkingDim, Math.max(subjectImg.naturalWidth, subjectImg.naturalHeight));
  const ratio = Math.min(1, cap / Math.max(subjectImg.naturalWidth, subjectImg.naturalHeight));
  const w = Math.max(1, Math.round(subjectImg.naturalWidth * ratio));
  const h = Math.max(1, Math.round(subjectImg.naturalHeight * ratio));

  const key = `${subjectVersion}_${w}x${h}_${adj.brightness}_${adj.contrast}_${adj.saturation}_${adj.hue}_${adj.warmth}_${adj.sepia}_${adj.denoise}_${adj.clarity}`;
  if (filteredSubjCanvas && filteredSubjKey === key) {
    return filteredSubjCanvas;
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

  if (adj.denoise > 2 || adj.clarity > 2) {
    const imgData = ctx.getImageData(0, 0, w, h);
    if (adj.denoise > 2) applyBilateralDenoise(imgData, adj.denoise);
    if (adj.clarity > 2) applyNaturalClarity(imgData, adj.clarity);
    ctx.putImageData(imgData, 0, 0);
  }

  filteredSubjCanvas = canvas;
  filteredSubjKey = key;
  return canvas;
}

// =========================================================================
// Full-Subject Edge Cleanup: Choke (Shrink) + Inward / Outward Full-Silhouette Stroke!
// Applied to the ENTIRE transformed subject so messy cutout fringes are cleanly concealed everywhere!
// =========================================================================
function applyFullSubjectEdge(
  subjCanvas: HTMLCanvasElement,
  edge: SubjectEdgeConfig,
  scaleFactor: number
): void {
  const w = subjCanvas.width;
  const h = subjCanvas.height;
  const sctx = subjCanvas.getContext('2d')!;

  // 1. Edge Choke: physically shrink alpha inward by chokePx to strip white/grey cutout halos
  if (edge.chokePx > 0.1) {
    const r = edge.chokePx * scaleFactor;
    // Build inverted alpha (opaque OUTSIDE subject)
    scEdgeWorkA = ensureScratch(scEdgeWorkA, w, h);
    const invCtx = scEdgeWorkA.getContext('2d')!;
    invCtx.fillStyle = '#000';
    invCtx.fillRect(0, 0, w, h);
    invCtx.globalCompositeOperation = 'destination-out';
    invCtx.drawImage(subjCanvas, 0, 0);
    invCtx.globalCompositeOperation = 'source-over';

    // Stamp inverted mask inward around 12 angles to erode subject edge cleanly
    sctx.save();
    sctx.globalCompositeOperation = 'destination-out';
    const steps = 12;
    for (let i = 0; i < steps; i++) {
      const a = (i * Math.PI * 2) / steps;
      sctx.drawImage(scEdgeWorkA, Math.cos(a) * r, Math.sin(a) * r);
    }
    sctx.restore();
  }

  // 2. Full-Image Edge Stroke (Inward OR Outward)
  if (!edge.strokeEnabled || edge.strokeWidth <= 0.1 || edge.strokeOpacity <= 0.01) return;

  const strokePx = Math.max(0.8, edge.strokeWidth * scaleFactor);
  const steps = strokePx > 5 ? 16 : 12;

  if (edge.strokeDirection === 'inner') {
    // TRUE INWARD STROKE: paints strictly INSIDE the entire subject's edge to seamlessly hide cutout imperfections!
    // A) Inverted alpha (opaque everywhere OUTSIDE the subject)
    scEdgeWorkA = ensureScratch(scEdgeWorkA, w, h);
    const invCtx = scEdgeWorkA.getContext('2d')!;
    invCtx.fillStyle = '#000';
    invCtx.fillRect(0, 0, w, h);
    invCtx.globalCompositeOperation = 'destination-out';
    invCtx.drawImage(subjCanvas, 0, 0);
    invCtx.globalCompositeOperation = 'source-over';

    // B) Expand the outside INWARD by strokePx into scEdgeWorkB
    scEdgeWorkB = ensureScratch(scEdgeWorkB, w, h);
    const bandCtx = scEdgeWorkB.getContext('2d')!;
    if (edge.strokeSoftness > 0.04) {
      bandCtx.filter = `blur(${(strokePx * edge.strokeSoftness * 0.9).toFixed(1)}px)`;
    }
    if (strokePx > 3.5) {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        bandCtx.drawImage(scEdgeWorkA, Math.cos(a) * strokePx * 0.5, Math.sin(a) * strokePx * 0.5);
      }
    }
    for (let i = 0; i < steps; i++) {
      const a = (i * Math.PI * 2) / steps;
      bandCtx.drawImage(scEdgeWorkA, Math.cos(a) * strokePx, Math.sin(a) * strokePx);
    }
    bandCtx.filter = 'none';

    // C) Clip strictly to the subject's interior (destination-in) -> ONLY the inner rim remains!
    bandCtx.globalCompositeOperation = 'destination-in';
    bandCtx.drawImage(subjCanvas, 0, 0);

    // D) Fill inner rim with strokeColor
    bandCtx.globalCompositeOperation = 'source-in';
    bandCtx.fillStyle = edge.strokeColor;
    bandCtx.fillRect(0, 0, w, h);
    bandCtx.globalCompositeOperation = 'source-over';

    // E) Composite cleanly over the subject!
    sctx.save();
    sctx.globalAlpha = clamp(edge.strokeOpacity, 0, 1);
    sctx.drawImage(scEdgeWorkB, 0, 0);
    sctx.restore();
  } else {
    // FULL-IMAGE OUTWARD STROKE
    scEdgeWorkA = ensureScratch(scEdgeWorkA, w, h);
    const tintCtx = scEdgeWorkA.getContext('2d')!;
    tintCtx.drawImage(subjCanvas, 0, 0);
    tintCtx.globalCompositeOperation = 'source-in';
    tintCtx.fillStyle = edge.strokeColor;
    tintCtx.fillRect(0, 0, w, h);
    tintCtx.globalCompositeOperation = 'source-over';

    scEdgeWorkB = ensureScratch(scEdgeWorkB, w, h);
    const outCtx = scEdgeWorkB.getContext('2d')!;
    outCtx.globalAlpha = clamp(edge.strokeOpacity, 0, 1);
    if (edge.strokeSoftness > 0.04) {
      outCtx.filter = `blur(${(strokePx * edge.strokeSoftness * 0.9).toFixed(1)}px)`;
    }
    if (strokePx > 3.5) {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        outCtx.drawImage(scEdgeWorkA, Math.cos(a) * strokePx * 0.5, Math.sin(a) * strokePx * 0.5);
      }
    }
    for (let i = 0; i < steps; i++) {
      const a = (i * Math.PI * 2) / steps;
      outCtx.drawImage(scEdgeWorkA, Math.cos(a) * strokePx, Math.sin(a) * strokePx);
    }
    outCtx.filter = 'none';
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

  const left = isRect ? 0 : cx - innerR;
  const top = isRect ? 0 : cy - innerR;
  const bw = isRect ? w : innerR * 2;
  const bh = isRect ? h : innerR * 2;
  const maxSpan = Math.max(bw, bh);

  ctx.save();

  if (bg.mode === 'solid') {
    ctx.fillStyle = bg.color;
    ctx.fillRect(left, top, bw, bh);
  } else if (bg.mode === 'gradient') {
    let grad: CanvasGradient;
    if (bg.gradientType === 'radial') {
      grad = ctx.createRadialGradient(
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
      grad = ctx.createLinearGradient(
        cx - Math.cos(rad) * halfDiag,
        cy - Math.sin(rad) * halfDiag,
        cx + Math.cos(rad) * halfDiag,
        cy + Math.sin(rad) * halfDiag
      );
    }
    grad.addColorStop(0, bg.color);
    grad.addColorStop(1, bg.gradientColor2);
    ctx.fillStyle = grad;
    ctx.fillRect(left, top, bw, bh);
  } else if (bg.mode === 'texture') {
    const tex = getProceduralTexture(bg.textureId, 512);
    const scaled = maxSpan * bg.textureScale;
    if (Math.abs(bg.brightness - 1) > 0.02) {
      ctx.filter = `brightness(${Math.round(bg.brightness * 100)}%)`;
    }
    ctx.drawImage(tex, cx - scaled / 2, cy - scaled / 2, scaled, scaled);
    ctx.filter = 'none';
  } else if (bg.mode === 'image') {
    if (customBgImg) {
      const coverScale =
        Math.max(bw / customBgImg.naturalWidth, bh / customBgImg.naturalHeight) * bg.textureScale;
      const dw = customBgImg.naturalWidth * coverScale;
      const dh = customBgImg.naturalHeight * coverScale;
      if (Math.abs(bg.brightness - 1) > 0.02) {
        ctx.filter = `brightness(${Math.round(bg.brightness * 100)}%)`;
      }
      ctx.drawImage(customBgImg, cx - dw / 2, cy - dh / 2, dw, dh);
      ctx.filter = 'none';
    } else {
      ctx.fillStyle = bg.color;
      ctx.fillRect(left, top, bw, bh);
    }
  }

  if (bg.tintStrength > 0.01 && bg.mode !== 'solid') {
    ctx.globalCompositeOperation = 'color';
    ctx.globalAlpha = clamp(bg.tintStrength, 0, 1);
    ctx.fillStyle = bg.tint;
    ctx.fillRect(left, top, bw, bh);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  if (bg.vignette > 0.01) {
    const vig = ctx.createRadialGradient(cx, cy, maxSpan * 0.2, cx, cy, maxSpan * 0.62);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(0.68, `rgba(0,0,0,${(bg.vignette * 0.36).toFixed(3)})`);
    vig.addColorStop(1, `rgba(0,0,0,${(bg.vignette * 0.85).toFixed(3)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(left, top, bw, bh);
  }

  ctx.restore();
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

  const [sr, sg, sb] = hexToRgb(shadow.innerShadowColor);
  const pad = Math.max(w, h) * 0.4;

  const castPass = (blur: number, ox: number, oy: number, alpha: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-pad, -pad, w + pad * 2, h + pad * 2);

    if (shape === 'rect') {
      ctx.rect(0, 0, w, h);
    } else if (shape === 'circle') {
      ctx.arc(cx, cy, Math.max(1, innerR), 0, Math.PI * 2, true);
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
        if (idx === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      });
      ctx.closePath();
    } else {
      const sides = shape === 'hexagon' ? 6 : 8;
      const startOffset = shape === 'hexagon' ? -Math.PI / 2 : -Math.PI / 8;
      const rot = (rotationDeg * Math.PI) / 180;
      for (let i = 0; i < sides; i++) {
        const a = startOffset + rot + (i * Math.PI * 2) / sides;
        const x = cx + Math.cos(a) * innerR;
        const y = cy + Math.sin(a) * innerR;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }

    ctx.shadowColor = `rgba(${sr}, ${sg}, ${sb}, ${alpha.toFixed(3)})`;
    ctx.shadowBlur = blur * scaleFactor;
    ctx.shadowOffsetX = ox * scaleFactor;
    ctx.shadowOffsetY = oy * scaleFactor;
    ctx.fillStyle = `rgba(${sr}, ${sg}, ${sb}, 1)`;
    ctx.fill('evenodd');
    ctx.restore();
  };

  castPass(shadow.innerShadowBlur, shadow.innerShadowOffsetX, shadow.innerShadowOffsetY, opacity);
  castPass(shadow.innerShadowBlur * 0.42, 0, 0, opacity * 0.62);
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
  const { border, canvasFrame, brushEdge, shadow, background, subjectEdge, popOut, textLayers } =
    config;
  const shape = getBorderShape(border.preset);
  const isRect = shape === 'rect';

  const borderRadius = minDim * 0.5 * border.scale;
  const borderCx = renderW * 0.5 + border.offsetX * minDim;
  const borderCy = renderH * 0.5 + border.offsetY * minDim;
  // Slightly inset clip (0.996) ensures zero 1px background bleed behind anti-aliased inner frame edge!
  const innerRadius = borderRadius * getEffectiveInnerFrac(border);

  // Step 1: Draw cached filtered subject + apply cutout mask + full-subject inward/outward stroke!
  const filteredSubj = getFilteredSubjectCanvas(
    config.adjustments,
    assets,
    options?.interactiveProxy ? 640 : Math.max(1024, Math.max(renderW, renderH))
  );

  let transformedSubj: HTMLCanvasElement | null = null;
  if (filteredSubj && assets.subjectImg) {
    scTransformedSubj = ensureScratch(scTransformedSubj, renderW, renderH);
    const sctx = scTransformedSubj.getContext('2d')!;
    const { centerX, centerY, drawW, drawH } = getSubjectDrawBox(
      assets.subjectImg.naturalWidth,
      assets.subjectImg.naturalHeight,
      renderW,
      renderH,
      config.transform
    );
    sctx.save();
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = options?.interactiveProxy ? 'medium' : 'high';
    sctx.translate(centerX, centerY);
    sctx.rotate((config.transform.rotation * Math.PI) / 180);
    sctx.scale(config.transform.flipH ? -1 : 1, config.transform.flipV ? -1 : 1);
    sctx.drawImage(filteredSubj, -drawW / 2, -drawH / 2, drawW, drawH);

    if (assets.cutoutMaskCanvas) {
      sctx.globalCompositeOperation = 'destination-in';
      sctx.drawImage(assets.cutoutMaskCanvas, -drawW / 2, -drawH / 2, drawW, drawH);
      sctx.globalCompositeOperation = 'source-over';
    }
    sctx.restore();

    // Full-image Edge Choke + Inward/Outward Edge Stroke (covers ENTIRE character silhouette!)
    if (subjectEdge.chokePx > 0.1 || subjectEdge.strokeEnabled) {
      applyFullSubjectEdge(scTransformedSubj, subjectEdge, scaleFactor);
    }

    transformedSubj = scTransformedSubj;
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
    ictx.save();
    ictx.shadowColor = `rgba(0, 0, 0, ${clamp(shadow.subjectShadowOpacity, 0, 1).toFixed(3)})`;
    ictx.shadowBlur = shadow.subjectShadowBlur * scaleFactor;
    ictx.shadowOffsetX = shadow.subjectShadowOffsetX * scaleFactor;
    ictx.shadowOffsetY = shadow.subjectShadowOffsetY * scaleFactor;
    ictx.drawImage(transformedSubj, 0, 0);
    ictx.restore();
  }

  if (transformedSubj) {
    ictx.drawImage(transformedSubj, 0, 0);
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

  // Step 3B: Token Border Ring
  scRing = ensureScratch(scRing, renderW, renderH);
  const rctx = scRing.getContext('2d')!;
  drawBorder(
    rctx,
    border,
    borderCx,
    borderCy,
    borderRadius,
    assets.customBorderImg,
    options?.interactiveProxy
  );
  ctx.drawImage(scRing, 0, 0);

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
      shctx.drawImage(scRing, 0, 0);
      shctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(scShadow, 0, 0);
    }

    ctx.drawImage(scPopOut, 0, 0);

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

  // Step 5: Text Layers
  for (const layer of textLayers) {
    if (!layer.text.trim()) continue;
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

    if (layer.strokeWidth > 0) {
      ctx.lineWidth = layer.strokeWidth * scaleFactor * 2;
      ctx.strokeStyle = layer.strokeColor;
      ctx.lineJoin = 'round';
      ctx.strokeText(layer.text, 0, 0);
    }

    ctx.fillStyle = layer.color;
    ctx.fillText(layer.text, 0, 0);
    ctx.restore();
  }
}

export async function exportTokenToBlob(
  config: TokenProjectConfig,
  assets: RenderAssets,
  exportConfig: ExportConfig
): Promise<{ blob: Blob; dataUrl: string; extension: string }> {
  const outCanvas = document.createElement('canvas');
  const w = clamp(Math.round(config.canvas.width), 64, 2560);
  const h = clamp(Math.round(config.canvas.height), 64, 2560);

  renderToken(outCanvas, w, h, config, assets, {
    opaqueBgColor: exportConfig.format === 'jpeg' ? exportConfig.jpegBgColor : null,
    interactiveProxy: false,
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

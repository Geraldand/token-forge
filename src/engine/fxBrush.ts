import { FxBrushMode } from '../types';
import { clamp, hexToRgb } from './noise';

export const FX_QUICK_COLORS = [
  '#5ce1ff', // Arcane Cyan
  '#ffd166', // Divine Gold
  '#ff4d5a', // Crimson / Demon Eye
  '#b678ff', // Eldritch Violet
  '#4ef29b', // Emerald / Necrotic
  '#ffffff', // Pure Specular White
];

export interface FxCanvasBundle {
  glow: HTMLCanvasElement;
  shade: HTMLCanvasElement;
  tint: HTMLCanvasElement;
  sat: HTMLCanvasElement;
}

function stampSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  intensity: number
) {
  const [r, g, b] = hexToRgb(color);
  const arm = Math.max(4, radius * 1.65);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  const halo = ctx.createRadialGradient(x, y, 0, x, y, arm * 0.85);
  halo.addColorStop(0, `rgba(255, 255, 255, ${(0.85 * intensity).toFixed(3)})`);
  halo.addColorStop(0.28, `rgba(${r}, ${g}, ${b}, ${(0.55 * intensity).toFixed(3)})`);
  halo.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, arm * 0.85, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = clamp(intensity * 1.05, 0.2, 1);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x, y - arm);
  ctx.quadraticCurveTo(x, y, x + arm, y);
  ctx.quadraticCurveTo(x, y, x, y + arm);
  ctx.quadraticCurveTo(x, y, x - arm, y);
  ctx.quadraticCurveTo(x, y, x, y - arm);
  ctx.closePath();
  ctx.fill();

  const diag = arm * 0.44;
  ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.72)`;
  ctx.beginPath();
  ctx.moveTo(x - diag * 0.7, y - diag * 0.7);
  ctx.quadraticCurveTo(x, y, x + diag * 0.7, y - diag * 0.7);
  ctx.quadraticCurveTo(x, y, x + diag * 0.7, y + diag * 0.7);
  ctx.quadraticCurveTo(x, y, x - diag * 0.7, y + diag * 0.7);
  ctx.quadraticCurveTo(x, y, x - diag * 0.7, y - diag * 0.7);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function stampEmberCluster(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  intensity: number
) {
  const [r, g, b] = hexToRgb(color);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const count = 3 + Math.floor(Math.random() * 4);
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const dist = Math.random() * radius * 1.15;
    const ex = x + Math.cos(ang) * dist;
    const ey = y + Math.sin(ang) * dist;
    const er = Math.max(1.2, radius * (0.08 + Math.random() * 0.18));
    const a = clamp(intensity * (0.45 + Math.random() * 0.55), 0.15, 1);

    // Optional short rising ember tail
    if (Math.random() < 0.5) {
      const tx = ex + (Math.random() - 0.5) * er * 4;
      const ty = ey + er * (2.5 + Math.random() * 3.5);
      const lg = ctx.createLinearGradient(ex, ey, tx, ty);
      lg.addColorStop(0, `rgba(255, 248, 215, ${(a * 0.9).toFixed(2)})`);
      lg.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${(a * 0.6).toFixed(2)})`);
      lg.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.strokeStyle = lg;
      ctx.lineWidth = Math.max(0.8, er * 0.7);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }

    const glow = ctx.createRadialGradient(ex, ey, 0, ex, ey, er * 3.1);
    glow.addColorStop(0, `rgba(255, 252, 232, ${a.toFixed(2)})`);
    glow.addColorStop(0.32, `rgba(${r}, ${g}, ${b}, ${(a * 0.8).toFixed(2)})`);
    glow.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(ex, ey, er * 3.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Zero-lag imperative local FX painter operating on 4 subject-space canvases:
 * - glow: additive glow, sparkles, dodge, smoke wisps & embers
 * - shade: burn shadow (composited via multiply inside subject)
 * - tint: local hue/color glaze (composited via color blend inside subject)
 * - sat: local vibrancy/saturation boost (composited via saturation blend inside subject)
 */
export function paintFxStroke(
  fx: FxCanvasBundle,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  radius: number,
  mode: FxBrushMode,
  color: string,
  intensity: number,
  isFirstPoint: boolean
): void {
  const r = Math.max(2, radius);
  const strength = clamp(intensity, 0.08, 1);
  const dist = Math.hypot(toX - fromX, toY - fromY);

  if (mode === 'fx-sparkle') {
    const gctx = fx.glow.getContext('2d')!;
    if (isFirstPoint) {
      stampSparkle(gctx, toX, toY, r, color, strength);
    } else if (dist >= r * 1.15) {
      const steps = Math.max(1, Math.floor(dist / (r * 1.35)));
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const sx = fromX + (toX - fromX) * t + (Math.random() - 0.5) * r * 0.35;
        const sy = fromY + (toY - fromY) * t + (Math.random() - 0.5) * r * 0.35;
        stampSparkle(gctx, sx, sy, r * (0.55 + Math.random() * 0.55), color, strength * 0.85);
      }
    }
    return;
  }

  if (mode === 'fx-ember') {
    const gctx = fx.glow.getContext('2d')!;
    if (isFirstPoint) {
      stampEmberCluster(gctx, toX, toY, r, color, strength);
    } else if (dist >= r * 0.65) {
      const steps = Math.max(1, Math.floor(dist / (r * 0.75)));
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        stampEmberCluster(
          gctx,
          fromX + (toX - fromX) * t,
          fromY + (toY - fromY) * t,
          r,
          color,
          strength
        );
      }
    }
    return;
  }

  const stepSize = Math.max(1.5, r * 0.28);
  const steps = Math.max(1, Math.ceil(dist / stepSize));

  if (mode === 'fx-erase') {
    const stamp = getFxDabStamp(r, 0, 0, 0, clamp(strength * 1.2, 0.35, 1), 0.2, 0.5);
    const half = stamp.width * 0.5;
    for (const canvas of [fx.glow, fx.shade, fx.tint, fx.sat]) {
      const ctx = canvas.getContext('2d')!;
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      for (let i = 0; i <= steps; i++) {
        const t = steps === 0 ? 1 : i / steps;
        ctx.drawImage(stamp, fromX + (toX - fromX) * t - half, fromY + (toY - fromY) * t - half);
      }
      ctx.restore();
    }
    return;
  }

  if (mode === 'fx-burn') {
    const sctx = fx.shade.getContext('2d')!;
    const dabAlpha = clamp(strength * 0.14, 0.02, 0.22);
    const stamp = getFxDabStamp(r, 16, 11, 20, dabAlpha, 0, 0.55);
    const half = stamp.width * 0.5;
    sctx.save();
    sctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i <= steps; i++) {
      const t = steps === 0 ? 1 : i / steps;
      sctx.drawImage(stamp, fromX + (toX - fromX) * t - half, fromY + (toY - fromY) * t - half);
    }
    sctx.restore();
    return;
  }

  if (mode === 'fx-tint') {
    // Local Color Glaze: recolors eyes, hair streaks, armor accents while preserving 100% of original shading!
    const [cr, cg, cb] = hexToRgb(color);
    const tctx = fx.tint.getContext('2d')!;
    const dabAlpha = clamp(strength * 0.28, 0.04, 0.42);
    const stamp = getFxDabStamp(r, cr, cg, cb, dabAlpha, 0, 0.6);
    const half = stamp.width * 0.5;
    tctx.save();
    tctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i <= steps; i++) {
      const t = steps === 0 ? 1 : i / steps;
      tctx.drawImage(stamp, fromX + (toX - fromX) * t - half, fromY + (toY - fromY) * t - half);
    }
    tctx.restore();
    return;
  }

  if (mode === 'fx-saturate') {
    // Local Vibrance / Saturation Boost (composited via 'saturation' blend mode -> preserves exact hue & luma!)
    const satCtx = fx.sat.getContext('2d')!;
    const dabAlpha = clamp(strength * 0.22, 0.03, 0.34);
    const stamp = getFxDabStamp(r, 255, 0, 80, dabAlpha, 0, 0.6);
    const half = stamp.width * 0.5;
    satCtx.save();
    satCtx.globalCompositeOperation = 'source-over';
    for (let i = 0; i <= steps; i++) {
      const t = steps === 0 ? 1 : i / steps;
      satCtx.drawImage(stamp, fromX + (toX - fromX) * t - half, fromY + (toY - fromY) * t - half);
    }
    satCtx.restore();
    return;
  }

  if (mode === 'fx-smoke') {
    // Ethereal translucent mist / aura wisps with organic cloud puff jitter
    const [cr, cg, cb] = hexToRgb(color);
    const gctx = fx.glow.getContext('2d')!;
    const puffStep = Math.max(3, r * 0.42);
    const puffCount = Math.max(1, Math.ceil(dist / puffStep));
    const dabAlpha = clamp(strength * 0.14, 0.02, 0.22);
    const baseStamp = getFxDabStamp(r * 1.2, cr, cg, cb, dabAlpha, 0, 0.55);
    gctx.save();
    gctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i <= puffCount; i++) {
      const t = puffCount === 0 ? 1 : i / puffCount;
      const bx = fromX + (toX - fromX) * t;
      const by = fromY + (toY - fromY) * t;
      for (let k = 0; k < 2; k++) {
        const px = bx + (Math.random() - 0.5) * r * 0.85;
        const py = by + (Math.random() - 0.5) * r * 0.85;
        const pr = r * (0.85 + Math.random() * 0.7);
        gctx.drawImage(baseStamp, px - pr, py - pr, pr * 2, pr * 2);
      }
    }
    gctx.restore();
    return;
  }

  const gctx = fx.glow.getContext('2d')!;
  gctx.save();
  gctx.globalCompositeOperation = 'lighter';

  if (mode === 'fx-dodge') {
    const dabAlpha = clamp(strength * 0.12, 0.02, 0.2);
    const stamp = getFxDabStamp(r, 255, 246, 228, dabAlpha, 0, 0.5);
    const half = stamp.width * 0.5;
    for (let i = 0; i <= steps; i++) {
      const t = steps === 0 ? 1 : i / steps;
      gctx.drawImage(stamp, fromX + (toX - fromX) * t - half, fromY + (toY - fromY) * t - half);
    }
  } else {
    // 'fx-glow': luminous eye/rune/blade bloom (cached dual-layer halo+core stamp!)
    const [cr, cg, cb] = hexToRgb(color);
    const coreA = clamp(strength * (isFirstPoint && dist < 1 ? 0.55 : 0.22), 0.05, 0.65);
    const haloA = clamp(strength * (isFirstPoint && dist < 1 ? 0.42 : 0.16), 0.04, 0.5);
    const stamp = getGlowDabStamp(r, cr, cg, cb, haloA, coreA);
    const half = stamp.width * 0.5;
    for (let i = 0; i <= steps; i++) {
      const t = steps === 0 ? 1 : i / steps;
      gctx.drawImage(stamp, fromX + (toX - fromX) * t - half, fromY + (toY - fromY) * t - half);
    }
  }
  gctx.restore();
}

// =========================================================================
// Cached Soft Radial Dab Stamps (eliminates per-dab radial gradient allocation!)
// =========================================================================
const fxStampCache = new Map<string, HTMLCanvasElement>();

function getFxDabStamp(
  radius: number,
  r: number,
  g: number,
  b: number,
  alpha: number,
  innerFrac: number,
  midStop: number
): HTMLCanvasElement {
  const rad = Math.max(2, Math.min(240, Math.round(radius)));
  const aKey = Math.round(alpha * 100);
  const key = `d_${rad}_${r}_${g}_${b}_${aKey}_${Math.round(innerFrac * 10)}_${Math.round(midStop * 10)}`;
  const cached = fxStampCache.get(key);
  if (cached) return cached;

  const size = rad * 2 + 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const mid = size * 0.5;
  const grad = ctx.createRadialGradient(mid, mid, rad * innerFrac, mid, mid, rad);
  grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`);
  if (midStop > 0.05 && midStop < 0.95) {
    grad.addColorStop(midStop, `rgba(${r}, ${g}, ${b}, ${(alpha * 0.45).toFixed(3)})`);
  }
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  if (fxStampCache.size > 48) {
    const first = fxStampCache.keys().next().value;
    if (first) fxStampCache.delete(first);
  }
  fxStampCache.set(key, c);
  return c;
}

function getGlowDabStamp(
  radius: number,
  cr: number,
  cg: number,
  cb: number,
  haloA: number,
  coreA: number
): HTMLCanvasElement {
  const rad = Math.max(2, Math.min(180, Math.round(radius)));
  const key = `g_${rad}_${cr}_${cg}_${cb}_${Math.round(haloA * 100)}_${Math.round(coreA * 100)}`;
  const cached = fxStampCache.get(key);
  if (cached) return cached;

  const outerR = Math.ceil(rad * 1.55);
  const size = outerR * 2 + 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const mid = size * 0.5;

  const outer = ctx.createRadialGradient(mid, mid, 0, mid, mid, outerR);
  outer.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${haloA.toFixed(3)})`);
  outer.addColorStop(0.45, `rgba(${cr}, ${cg}, ${cb}, ${(haloA * 0.45).toFixed(3)})`);
  outer.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
  ctx.fillStyle = outer;
  ctx.fillRect(0, 0, size, size);

  ctx.globalCompositeOperation = 'lighter';
  const coreR = Math.max(1, rad * 0.58);
  const core = ctx.createRadialGradient(mid, mid, 0, mid, mid, coreR);
  core.addColorStop(0, `rgba(255, 255, 255, ${coreA.toFixed(3)})`);
  core.addColorStop(
    0.55,
    `rgba(${clamp(cr + 85, 0, 255)}, ${clamp(cg + 85, 0, 255)}, ${clamp(cb + 85, 0, 255)}, ${(coreA * 0.5).toFixed(3)})`
  );
  core.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, size, size);

  if (fxStampCache.size > 48) {
    const first = fxStampCache.keys().next().value;
    if (first) fxStampCache.delete(first);
  }
  fxStampCache.set(key, c);
  return c;
}

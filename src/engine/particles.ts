import { ParticleConfig, ParticleStyle } from '../types';
import { clamp, hexToRgb } from './noise';

export const PARTICLE_DEFAULT_COLORS: Record<ParticleStyle, string> = {
  none: '#ffd68a',
  embers: '#ff8a34',
  arcane: '#63d8ff',
  snow: '#eef6ff',
  starlight: '#ffe6a3',
  mist: '#a8d5cc',
  rain: '#b7d6f2',
  petals: '#f5a9bc',
  lightning: '#7be3ff',
};

function seededRand(seed: number): () => number {
  let s = (seed * 2654435761 + 1013904223) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawGlint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  arm: number,
  r: number,
  g: number,
  b: number,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const glow = ctx.createRadialGradient(x, y, 0, x, y, arm * 0.9);
  glow.addColorStop(0, `rgba(255,255,255,0.95)`);
  glow.addColorStop(0.28, `rgba(${r},${g},${b},0.65)`);
  glow.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, arm * 0.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x, y - arm);
  ctx.quadraticCurveTo(x, y, x + arm, y);
  ctx.quadraticCurveTo(x, y, x, y + arm);
  ctx.quadraticCurveTo(x, y, x - arm, y);
  ctx.quadraticCurveTo(x, y, x, y - arm);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawParticles(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: ParticleConfig
): void {
  if (config.style === 'none' || config.opacity <= 0.01 || config.density <= 0) return;

  const minDim = Math.min(w, h);
  const scale = (minDim / 512) * clamp(config.size, 0.4, 2.5);
  const [cr, cg, cb] = hexToRgb(config.color);
  const rand = seededRand(config.seed + config.style.length * 97);

  ctx.save();
  ctx.globalAlpha = clamp(config.opacity, 0, 1);

  if (config.style === 'embers') {
    ctx.globalCompositeOperation = 'screen';
    const count = Math.round(14 + config.density * 1.15);
    for (let i = 0; i < count; i++) {
      const x = rand() * w;
      const y = h * (0.08 + Math.pow(rand(), 0.72) * 0.92);
      const r = (1.1 + rand() * 3.2) * scale;
      const a = 0.35 + rand() * 0.65;
      const driftX = (rand() - 0.35) * 9 * scale;
      const driftY = -(4 + rand() * 11) * scale;

      // Subtle motion ember streak
      if (rand() < 0.45) {
        const grad = ctx.createLinearGradient(x, y, x - driftX, y - driftY);
        grad.addColorStop(0, `rgba(255, 245, 200, ${(a * 0.9).toFixed(2)})`);
        grad.addColorStop(0.45, `rgba(${cr}, ${cg}, ${cb}, ${(a * 0.6).toFixed(2)})`);
        grad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = Math.max(0.8, r * 0.65);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - driftX, y - driftY);
        ctx.stroke();
      }

      const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
      glow.addColorStop(0, `rgba(255, 250, 224, ${a.toFixed(2)})`);
      glow.addColorStop(0.32, `rgba(${cr}, ${cg}, ${cb}, ${(a * 0.78).toFixed(2)})`);
      glow.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (config.style === 'arcane') {
    ctx.globalCompositeOperation = 'screen';
    const count = Math.round(16 + config.density * 1.1);
    for (let i = 0; i < count; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = (1.2 + rand() * 3.8) * scale;
      const a = 0.25 + rand() * 0.7;

      if (rand() < 0.22) {
        drawGlint(ctx, x, y, (6 + rand() * 8) * scale, cr, cg, cb, a);
      } else {
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 3.4);
        glow.addColorStop(0, `rgba(255, 255, 255, ${(a * 0.95).toFixed(2)})`);
        glow.addColorStop(0.3, `rgba(${cr}, ${cg}, ${cb}, ${(a * 0.7).toFixed(2)})`);
        glow.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, r * 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (config.style === 'snow') {
    const count = Math.round(22 + config.density * 1.6);
    for (let i = 0; i < count; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const isBokeh = rand() < 0.18;
      const r = (isBokeh ? 3.5 + rand() * 5.5 : 0.8 + rand() * 2.2) * scale;
      const a = isBokeh ? 0.16 + rand() * 0.24 : 0.35 + rand() * 0.55;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${a.toFixed(2)})`);
      g.addColorStop(0.55, `rgba(${cr}, ${cg}, ${cb}, ${(a * 0.55).toFixed(2)})`);
      g.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (config.style === 'starlight') {
    ctx.globalCompositeOperation = 'screen';
    const count = Math.round(12 + config.density * 0.85);
    for (let i = 0; i < count; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const a = 0.38 + rand() * 0.62;
      if (rand() < 0.45) {
        drawGlint(ctx, x, y, (5 + rand() * 11) * scale, cr, cg, cb, a);
      } else {
        const r = (1.0 + rand() * 2.4) * scale;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
        g.addColorStop(0, `rgba(255,255,255,${a.toFixed(2)})`);
        g.addColorStop(0.4, `rgba(${cr},${cg},${cb},${(a * 0.55).toFixed(2)})`);
        g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (config.style === 'mist') {
    ctx.globalCompositeOperation = 'screen';
    const count = Math.round(8 + config.density * 0.45);
    for (let i = 0; i < count; i++) {
      const x = rand() * w;
      const y = h * (0.28 + rand() * 0.72);
      const rx = (28 + rand() * 68) * scale;
      const ry = rx * (0.38 + rand() * 0.28);
      const a = 0.05 + rand() * 0.1;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((rand() - 0.5) * 0.4);
      ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${a.toFixed(3)})`);
      g.addColorStop(0.55, `rgba(${cr}, ${cg}, ${cb}, ${(a * 0.45).toFixed(3)})`);
      g.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (config.style === 'rain') {
    ctx.globalCompositeOperation = 'screen';
    const count = Math.round(25 + config.density * 1.9);
    const angle = 1.32; // slight cinematic slant
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    for (let i = 0; i < count; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const len = (14 + rand() * 28) * scale;
      const a = 0.14 + rand() * 0.34;
      const g = ctx.createLinearGradient(x, y, x + dx * len, y + dy * len);
      g.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, 0)`);
      g.addColorStop(0.7, `rgba(${cr}, ${cg}, ${cb}, ${a.toFixed(2)})`);
      g.addColorStop(1, `rgba(255, 255, 255, ${(a * 0.95).toFixed(2)})`);
      ctx.strokeStyle = g;
      ctx.lineWidth = Math.max(0.7, (0.7 + rand() * 0.7) * scale);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + dx * len, y + dy * len);
      ctx.stroke();
    }
  } else if (config.style === 'petals') {
    // Drifting sculpted flower petals / leaves with organic curvature, depth-of-field, and delicate light edge
    const count = Math.round(14 + config.density * 0.72);
    const lightR = clamp(cr + 46, 0, 255);
    const lightG = clamp(cg + 42, 0, 255);
    const lightB = clamp(cb + 42, 0, 255);
    const deepR = Math.round(cr * 0.62);
    const deepG = Math.round(cg * 0.58);
    const deepB = Math.round(cb * 0.65);

    for (let i = 0; i < count; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const depth = rand(); // 0 = far/small/soft, 1 = foreground/crisp
      const len = (5.5 + depth * 9.5) * scale;
      const wid = len * (0.44 + rand() * 0.24);
      const rot = (rand() - 0.5) * Math.PI * 2;
      const tilt = 0.58 + rand() * 0.42;
      const alpha = 0.28 + depth * 0.62;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(1, tilt);
      ctx.globalAlpha = clamp(config.opacity * alpha, 0, 1);

      // Soft warm petal body gradient
      const g = ctx.createLinearGradient(-len * 0.5, -wid * 0.5, len * 0.55, wid * 0.5);
      g.addColorStop(0, `rgb(${lightR},${lightG},${lightB})`);
      g.addColorStop(0.55, `rgb(${cr},${cg},${cb})`);
      g.addColorStop(1, `rgb(${deepR},${deepG},${deepB})`);
      ctx.fillStyle = g;

      // Notched sakura / drifting organic petal silhouette
      ctx.beginPath();
      ctx.moveTo(-len * 0.52, 0);
      ctx.bezierCurveTo(-len * 0.22, -wid * 0.92, len * 0.34, -wid * 0.78, len * 0.52, -wid * 0.14);
      ctx.quadraticCurveTo(len * 0.34, 0, len * 0.52, wid * 0.14);
      ctx.bezierCurveTo(len * 0.34, wid * 0.78, -len * 0.22, wid * 0.92, -len * 0.52, 0);
      ctx.closePath();
      ctx.fill();

      // Subtle luminous rim highlight on foreground petals
      if (depth > 0.42) {
        ctx.strokeStyle = `rgba(255, 255, 255, ${(0.28 * depth).toFixed(2)})`;
        ctx.lineWidth = Math.max(0.6, 0.75 * scale);
        ctx.stroke();
      }
      ctx.restore();
    }
  } else if (config.style === 'lightning') {
    // Crackling jagged branching electric arcs + ionized sparks
    ctx.globalCompositeOperation = 'screen';
    const boltCount = Math.max(2, Math.round(2 + config.density * 0.085));

    const buildBolt = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      jitter: number,
      depth: number
    ): [number, number][] => {
      if (depth <= 0) return [[x0, y0], [x1, y1]];
      const mx = (x0 + x1) * 0.5;
      const my = (y0 + y1) * 0.5;
      const dx = x1 - x0;
      const dy = y1 - y0;
      const dLen = Math.max(1, Math.hypot(dx, dy));
      const offset = (rand() - 0.5) * jitter;
      const nx = mx + (-dy / dLen) * offset;
      const ny = my + (dx / dLen) * offset;
      const left = buildBolt(x0, y0, nx, ny, jitter * 0.56, depth - 1);
      const right = buildBolt(nx, ny, x1, y1, jitter * 0.56, depth - 1);
      return [...left.slice(0, -1), ...right];
    };

    const strokeArc = (pts: [number, number][], baseWidth: number, alpha: number) => {
      if (pts.length < 2) return;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Wide outer ionized halo
      ctx.beginPath();
      pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.strokeStyle = `rgba(${cr},${cg},${cb},${(alpha * 0.24).toFixed(3)})`;
      ctx.lineWidth = baseWidth * 4.8;
      ctx.stroke();

      // Mid plasma sheath
      ctx.strokeStyle = `rgba(${cr},${cg},${cb},${(alpha * 0.68).toFixed(3)})`;
      ctx.lineWidth = baseWidth * 2.1;
      ctx.stroke();

      // Razor-sharp white-hot core
      ctx.strokeStyle = `rgba(255,255,255,${(alpha * 0.96).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.75, baseWidth * 0.78);
      ctx.stroke();
    };

    for (let i = 0; i < boltCount; i++) {
      // Distribute arcs organically around outer framing & diagonals
      const ang = rand() * Math.PI * 2;
      const rad0 = minDim * (0.12 + rand() * 0.36);
      const x0 = w * 0.5 + Math.cos(ang) * rad0;
      const y0 = h * 0.5 + Math.sin(ang) * rad0;
      const travelAng = ang + (rand() - 0.5) * 2.2;
      const len = minDim * (0.16 + rand() * 0.28) * clamp(config.size, 0.55, 1.8);
      const x1 = x0 + Math.cos(travelAng) * len;
      const y1 = y0 + Math.sin(travelAng) * len;
      const mainPts = buildBolt(x0, y0, x1, y1, len * 0.32, 4);
      const mainW = (1.1 + rand() * 1.15) * scale;
      const a = 0.55 + rand() * 0.42;
      strokeArc(mainPts, mainW, a);

      // 1-2 crisp side branch forks
      const forks = rand() < 0.65 ? 2 : 1;
      for (let f = 0; f < forks; f++) {
        const idx = Math.max(1, Math.min(mainPts.length - 2, Math.floor(mainPts.length * (0.25 + rand() * 0.5))));
        const [bx, by] = mainPts[idx];
        const forkAng = travelAng + (rand() < 0.5 ? 1 : -1) * (0.45 + rand() * 0.65);
        const forkLen = len * (0.28 + rand() * 0.26);
        const forkPts = buildBolt(
          bx,
          by,
          bx + Math.cos(forkAng) * forkLen,
          by + Math.sin(forkAng) * forkLen,
          forkLen * 0.36,
          3
        );
        strokeArc(forkPts, mainW * 0.56, a * 0.78);
      }
    }

    // Accompanying static micro-sparks
    const sparkCount = Math.round(10 + config.density * 0.55);
    for (let s = 0; s < sparkCount; s++) {
      const sx = rand() * w;
      const sy = rand() * h;
      const sr = (0.9 + rand() * 2.0) * scale;
      const sa = 0.4 + rand() * 0.58;
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr * 3.2);
      g.addColorStop(0, `rgba(255,255,255,${sa.toFixed(2)})`);
      g.addColorStop(0.35, `rgba(${cr},${cg},${cb},${(sa * 0.72).toFixed(2)})`);
      g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, sr * 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

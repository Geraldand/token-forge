function hash2D(ix: number, iy: number, seed: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

export function valueNoise2D(x: number, y: number, seed = 42): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smoothstep(x - ix);
  const fy = smoothstep(y - iy);

  const v00 = hash2D(ix, iy, seed);
  const v10 = hash2D(ix + 1, iy, seed);
  const v01 = hash2D(ix, iy + 1, seed);
  const v11 = hash2D(ix + 1, iy + 1, seed);

  const nx0 = v00 + (v10 - v00) * fx;
  const nx1 = v01 + (v11 - v01) * fx;
  return nx0 + (nx1 - nx0) * fy;
}

export function fbm2D(x: number, y: number, octaves = 4, seed = 42): number {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  let maxAmp = 0;

  for (let i = 0; i < octaves; i++) {
    value += amplitude * valueNoise2D(x * frequency, y * frequency, seed + i * 31);
    maxAmp += amplitude;
    amplitude *= 0.5;
    frequency *= 2.02;
  }
  return value / maxAmp;
}

export function ridgedFbm2D(x: number, y: number, octaves = 3, seed = 99): number {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  let maxAmp = 0;

  for (let i = 0; i < octaves; i++) {
    const n = valueNoise2D(x * frequency, y * frequency, seed + i * 19);
    const ridge = 1 - Math.abs(n * 2 - 1);
    value += amplitude * ridge * ridge;
    maxAmp += amplitude;
    amplitude *= 0.5;
    frequency *= 2.1;
  }
  return value / maxAmp;
}

// ---------------------------------------------------------------------------
// Periodic (tileable) noise: u,v in [0,1) wrap seamlessly when fx, fy are integers
// ---------------------------------------------------------------------------
export function pnoise(u: number, v: number, fx: number, fy: number, seed = 1): number {
  const x = u * fx;
  const y = v * fy;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const tx = smoothstep(x - ix);
  const ty = smoothstep(y - iy);
  const x0 = ((ix % fx) + fx) % fx;
  const y0 = ((iy % fy) + fy) % fy;
  const x1 = (x0 + 1) % fx;
  const y1 = (y0 + 1) % fy;
  const a = hash2D(x0, y0, seed);
  const b = hash2D(x1, y0, seed);
  const c = hash2D(x0, y1, seed);
  const d = hash2D(x1, y1, seed);
  const top = a + (b - a) * tx;
  const bottom = c + (d - c) * tx;
  return top + (bottom - top) * ty;
}

export function pfbm(
  u: number,
  v: number,
  fx: number,
  fy: number,
  octaves: number,
  seed = 1
): number {
  let value = 0;
  let amp = 0.5;
  let maxAmp = 0;
  let mx = fx;
  let my = fy;
  for (let i = 0; i < octaves; i++) {
    value += amp * pnoise(u, v, mx, my, seed + i * 17);
    maxAmp += amp;
    amp *= 0.5;
    mx *= 2;
    my *= 2;
  }
  return value / maxAmp;
}

/** Periodic voronoi. Returns [F1, F2, cellHash] in cell units. */
const vOut: [number, number, number] = [0, 0, 0];
export function pvoronoi(u: number, v: number, cells: number, seed = 3): [number, number, number] {
  const x = u * cells;
  const y = v * cells;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  let f1 = 9;
  let f2 = 9;
  let id = 0;
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const cx = ix + i;
      const cy = iy + j;
      const wx = ((cx % cells) + cells) % cells;
      const wy = ((cy % cells) + cells) % cells;
      const px = cx + hash2D(wx, wy, seed);
      const py = cy + hash2D(wx, wy, seed + 57);
      const dx = px - x;
      const dy = py - y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < f1) {
        f2 = f1;
        f1 = d;
        id = hash2D(wx, wy, seed + 131);
      } else if (d < f2) {
        f2 = d;
      }
    }
  }
  vOut[0] = f1;
  vOut[1] = f2;
  vOut[2] = id;
  return vOut;
}

export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function smooth(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full.slice(0, 6), 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (c: number) => clamp(Math.round(c), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  const k = clamp(t, 0, 1);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

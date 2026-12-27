// Generates a crisp 256x256 PNG and valid Windows ICO (PNG-compressed 256x256) at build/icon.ico
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const size = 256;
const rgba = Buffer.alloc(size * size * 4);

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mix = (a, b, t) => a + (b - a) * t;

const cx = size / 2;
const cy = size / 2;
const cornerR = 46;

function roundedRectSdf(px, py, hw, hh, r) {
  const dx = Math.abs(px - cx) - (hw - r);
  const dy = Math.abs(py - cy) - (hh - r);
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
}

for (let y = 0; y < size; y++) {
  for (let x = 0; x < size; x++) {
    const idx = (y * size + x) * 4;
    const sdf = roundedRectSdf(x + 0.5, y + 0.5, 118, 118, cornerR);
    if (sdf > 1.2) continue;
    const bgAlpha = clamp(1 - sdf * 0.85, 0, 1);

    // Sleek dark obsidian studio tile background
    const gradT = (x + y) / (size * 2);
    let r = mix(30, 14, gradT);
    let g = mix(30, 14, gradT);
    let b = mix(38, 19, gradT);

    // Subtle tile rim highlight
    if (sdf > -3.5) {
      const rim = clamp((sdf + 3.5) / 3.5, 0, 1);
      r = mix(r, 72, rim * 0.6);
      g = mix(g, 72, rim * 0.6);
      b = mix(b, 88, rim * 0.6);
    }

    const dx = x + 0.5 - cx;
    const dy = y + 0.5 - cy;
    const dist = Math.hypot(dx, dy);

    // Inner deep sapphire starry disc
    if (dist < 76) {
      const innerT = clamp(dist / 76, 0, 1);
      r = mix(30, 14, innerT);
      g = mix(56, 26, innerT);
      b = mix(98, 48, innerT);
      // Center warm diamond emblem
      const manhattan = Math.abs(dx) + Math.abs(dy);
      if (manhattan < 30) {
        const dMix = clamp((30 - manhattan) / 2.2, 0, 1);
        const lit = clamp(0.65 - (dx + dy) / 70, 0.25, 1);
        r = mix(r, 245 * lit + 35, dMix);
        g = mix(g, 192 * lit + 25, dMix);
        b = mix(b, 92 * lit + 10, dMix);
      }
    }

    // Metallic beveled Tabletop Studio ring (radius 64..92)
    if (dist >= 62 && dist <= 94) {
      const aOut = clamp(93 - dist, 0, 1);
      const aIn = clamp(dist - 63, 0, 1);
      const ringAlpha = aOut * aIn;
      const u = clamp((dist - 63) / 30, 0, 1);
      const ang = Math.atan2(dy, dx);
      const dot = Math.cos(ang + Math.PI * 0.75);
      const crown = Math.sin(u * Math.PI);
      const lit = clamp(0.45 + dot * 0.42 + crown * 0.22, 0.08, 1.25);

      // Forged crimson-gold ring
      const rr = clamp(lit > 0.85 ? mix(228, 255, (lit - 0.85) / 0.4) : 216 * lit, 0, 255);
      const rg = clamp(lit > 0.85 ? mix(138, 244, (lit - 0.85) / 0.4) : 96 * lit, 0, 255);
      const rb = clamp(lit > 0.85 ? mix(62, 196, (lit - 0.85) / 0.4) : 44 * lit, 0, 255);

      r = mix(r, rr, ringAlpha);
      g = mix(g, rg, ringAlpha);
      b = mix(b, rb, ringAlpha);
    }

    rgba[idx] = clamp(Math.round(r), 0, 255);
    rgba[idx + 1] = clamp(Math.round(g), 0, 255);
    rgba[idx + 2] = clamp(Math.round(b), 0, 255);
    rgba[idx + 3] = clamp(Math.round(bgAlpha * 255), 0, 255);
  }
}

// Minimal PNG encoder
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

const rawRows = Buffer.alloc(size * (size * 4 + 1));
for (let y = 0; y < size; y++) {
  rawRows[y * (size * 4 + 1)] = 0;
  rgba.copy(rawRows, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(size, 0);
ihdr.writeUInt32BE(size, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // RGBA
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  pngChunk('IHDR', ihdr),
  pngChunk('IDAT', zlib.deflateSync(rawRows)),
  pngChunk('IEND', Buffer.alloc(0)),
]);

// Wrap 256x256 PNG into valid Windows ICO container
const icoHeader = Buffer.alloc(6);
icoHeader.writeUInt16LE(0, 0);
icoHeader.writeUInt16LE(1, 2); // ICO
icoHeader.writeUInt16LE(1, 4); // 1 image

const icoEntry = Buffer.alloc(16);
icoEntry[0] = 0; // 256
icoEntry[1] = 0; // 256
icoEntry[2] = 0;
icoEntry[3] = 0;
icoEntry.writeUInt16LE(1, 4); // color planes
icoEntry.writeUInt16LE(32, 6); // bpp
icoEntry.writeUInt32LE(png.length, 8);
icoEntry.writeUInt32LE(6 + 16, 12);

const ico = Buffer.concat([icoHeader, icoEntry, png]);
const outDir = path.join(__dirname, '..', 'build');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'icon.png'), png);
fs.writeFileSync(path.join(outDir, 'icon.ico'), ico);
console.log('Generated build/icon.png and build/icon.ico');

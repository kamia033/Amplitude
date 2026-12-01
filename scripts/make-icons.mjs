// Genererer appikon og splash uten eksterne avhengigheter.
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4);
  c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};

function png(w, h, pixel) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const [r, g, b] = pixel(x / w, y / h);
      const o = y * (w * 4 + 1) + 1 + x * 4;
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; raw[o + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const heights = [0.3, 0.55, 0.8, 0.5, 0.35];

// Fem equalizer-streker på mørk gradient.
function art(aspect) {
  return (u, v) => {
    const x = (u - 0.5) * aspect;
    const y = v;
    let r = 20 + 30 * y, g = 18 + 10 * y, b = 50 + 60 * y;
    const slot = Math.floor((x + 0.5) * 5 + 0.0);
    const fx = (x + 0.5) * 5 - slot;
    if (slot >= 0 && slot < 5 && fx > 0.2 && fx < 0.8) {
      const top = 0.5 + heights[slot] / 2;
      const bot = 0.5 - heights[slot] / 2;
      if (v > bot && v < top) { r = 125; g = 255; b = 196; }
    }
    return [r, g, b];
  };
}

mkdirSync('public', { recursive: true });
writeFileSync('public/icon.png', png(80, 80, art(0.8)));
writeFileSync('public/largeIcon.png', png(130, 130, art(0.8)));
// Splash: strekene sentrert i en 16:9-flate.
writeFileSync('public/splash.png', png(1920, 1080, (u, v) => {
  const [r, g, b] = [14, 14, 28];
  const x = (u - 0.5) * 1920;
  const slot = Math.floor(x / 60 + 2.5);
  const fx = (x / 60 + 2.5) - slot;
  if (slot >= 0 && slot < 5 && fx > 0.15 && fx < 0.85) {
    const hh = heights[slot] * 300;
    if (Math.abs(v * 1080 - 540) < hh / 2) return [125, 255, 196];
  }
  return [r, g, b];
}));

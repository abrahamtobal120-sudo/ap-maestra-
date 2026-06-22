// Generador de iconos de Zentrix App Hub (sin dependencias externas).
// Dibuja el logo (cuadro azul marino redondeado + rejilla 2x2) y exporta
// PNG en varios tamaños, más icon.icns (macOS) e icon.ico (Windows).
import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(__dirname, '../src-tauri/icons');
fs.mkdirSync(OUT, { recursive: true });

// ---------- CRC32 / PNG ----------
const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crc]);
};
const encodePNG = (w, h, rgba) => {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0; // filtro 0
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
};

// ---------- Dibujo ----------
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// SDF de rectángulo redondeado -> cobertura 0..1 (antialias ~1px)
const rrCoverage = (px, py, x0, y0, x1, y1, r) => {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const hx = (x1 - x0) / 2, hy = (y1 - y0) / 2;
  const qx = Math.abs(px - cx) - (hx - r);
  const qy = Math.abs(py - cy) - (hy - r);
  const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const dist = out + Math.min(Math.max(qx, qy), 0) - r;
  return clamp(0.5 - dist, 0, 1);
};
const blend = (dst, i, r, g, b, a) => {
  const ia = a / 255, da = dst[i + 3] / 255, oa = ia + da * (1 - ia);
  if (oa === 0) { dst[i] = dst[i + 1] = dst[i + 2] = dst[i + 3] = 0; return; }
  dst[i] = Math.round((r * ia + dst[i] * da * (1 - ia)) / oa);
  dst[i + 1] = Math.round((g * ia + dst[i + 1] * da * (1 - ia)) / oa);
  dst[i + 2] = Math.round((b * ia + dst[i + 2] * da * (1 - ia)) / oa);
  dst[i + 3] = Math.round(oa * 255);
};

const drawIcon = (S) => {
  const px = Buffer.alloc(S * S * 4); // transparente
  const u = (n) => n * S; // proporción 0..1 -> px
  // fondo azul marino redondeado con leve gradiente vertical
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const cov = rrCoverage(x + 0.5, y + 0.5, u(0.02), u(0.02), u(0.98), u(0.98), u(0.22));
      if (cov <= 0) continue;
      const t = y / S;
      const r = Math.round(19 - 9 * t), g = Math.round(49 - 18 * t), b = Math.round(92 - 48 * t);
      blend(px, (y * S + x) * 4, r, g, b, Math.round(255 * cov));
    }
  }
  // rejilla 2x2
  const tiles = [
    [0.25, 0.25, [255, 255, 255]],
    [0.535, 0.25, [255, 255, 255]],
    [0.25, 0.535, [255, 255, 255]],
    [0.535, 0.535, [30, 91, 255]],
  ];
  const tw = 0.215, rad = 0.055;
  for (const [tx, ty, [r, g, b]] of tiles) {
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const cov = rrCoverage(x + 0.5, y + 0.5, u(tx), u(ty), u(tx + tw), u(ty + tw), u(rad));
        if (cov <= 0) continue;
        blend(px, (y * S + x) * 4, r, g, b, Math.round(255 * cov));
      }
    }
  }
  return px;
};

const pngAt = (S) => encodePNG(S, S, drawIcon(S));

// ---------- ICNS ----------
const buildIcns = (entries) => {
  // entries: [{ type, png }]
  const parts = [];
  for (const { type, png } of entries) {
    const len = Buffer.alloc(4); len.writeUInt32BE(png.length + 8);
    parts.push(Buffer.concat([Buffer.from(type, 'ascii'), len, png]));
  }
  const body = Buffer.concat(parts);
  const header = Buffer.alloc(8);
  header.write('icns', 0, 'ascii');
  header.writeUInt32BE(body.length + 8, 4);
  return Buffer.concat([header, body]);
};

// ---------- ICO ----------
const buildIco = (sizes) => {
  const imgs = sizes.map((s) => ({ s, png: pngAt(s) }));
  const count = imgs.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(count, 4);
  const dir = Buffer.alloc(16 * count);
  let offset = 6 + 16 * count;
  imgs.forEach((im, i) => {
    const o = i * 16;
    dir[o] = im.s >= 256 ? 0 : im.s;
    dir[o + 1] = im.s >= 256 ? 0 : im.s;
    dir[o + 2] = 0; dir[o + 3] = 0;
    dir.writeUInt16LE(1, o + 4); dir.writeUInt16LE(32, o + 6);
    dir.writeUInt32LE(im.png.length, o + 8);
    dir.writeUInt32LE(offset, o + 12);
    offset += im.png.length;
  });
  return Buffer.concat([header, dir, ...imgs.map((im) => im.png)]);
};

// ---------- Exportar ----------
const write = (name, buf) => { fs.writeFileSync(path.join(OUT, name), buf); console.log('  ✓', name, `(${(buf.length / 1024).toFixed(1)} KB)`); };

console.log('Generando iconos de Zentrix App Hub...');
write('32x32.png', pngAt(32));
write('128x128.png', pngAt(128));
write('128x128@2x.png', pngAt(256));
write('icon.png', pngAt(512));
write('icon-source.png', pngAt(1024));
write('Square150x150Logo.png', pngAt(150));
write('StoreLogo.png', pngAt(50));

write('icon.icns', buildIcns([
  { type: 'ic11', png: pngAt(32) },
  { type: 'ic12', png: pngAt(64) },
  { type: 'ic07', png: pngAt(128) },
  { type: 'ic08', png: pngAt(256) },
  { type: 'ic09', png: pngAt(512) },
  { type: 'ic10', png: pngAt(1024) },
]));
write('icon.ico', buildIco([16, 32, 48, 64, 256]));

console.log('Listo. Iconos en', OUT);

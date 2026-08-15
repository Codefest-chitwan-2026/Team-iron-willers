import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons');
mkdirSync(outDir, { recursive: true });

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

const crc32 = (buf) => {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
};

const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
};

const writePng = (file, size, px) => {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0; // filter: none
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = px(x, y);
      const off = y * (size * 4 + 1) + 1 + x * 4;
      raw[off] = r; raw[off + 1] = g; raw[off + 2] = b; raw[off + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // RGBA
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  writeFileSync(file, png);
  console.log(`[icons] wrote ${file} (${size}x${size})`);
};

const BG = [0, 180, 216];       // theme cyan
const WHITE = [255, 255, 255];
const DARK = [7, 18, 33];       // deep navy for the inner flask accent

const render = (size) => (x, y) => {
  const cx = (size - 1) / 2;
  const cy = (size - 1) / 2;
  const dx = x - cx;
  const dy = y - cy;
  const dist = Math.sqrt(dx * dx + dy * dy);

  // rounded-square mask
  const rad = size * 0.22;
  const mx = Math.max(Math.abs(dx) - (size / 2 - rad), 0);
  const my = Math.max(Math.abs(dy) - (size / 2 - rad), 0);
  const inside = Math.sqrt(mx * mx + my * my) <= rad;
  if (!inside) return [0, 0, 0, 0];

  const ringOut = size * 0.40;
  const ringIn = size * 0.26;
  // white ring, then a dark "flask" dot at bottom of ring like a pupil
  if (dist <= ringOut && dist >= ringIn) return [...WHITE, 255];

  // small dark nucleus at the ring bottom-right for a "sci" feel
  const nx = dx - size * 0.10;
  const ny = dy - size * 0.14;
  if (Math.sqrt(nx * nx + ny * ny) <= size * 0.10) return [...DARK, 255];

  return [...BG, 255];
};

writePng(join(outDir, 'icon-192.png'), 192, render(192));
writePng(join(outDir, 'icon-512.png'), 512, render(512));
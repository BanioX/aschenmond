/** Vorschau: alle Sprites als Raster in einer PNG (Maßstab 3, auf dunklem und hellem Grund). Aufruf: tsx scripts/art-sheet.ts <datei.png> [filter] */
import { writeFileSync } from 'node:fs';
import { encodePng } from './png';
import { collect } from './artlib';
import { rgba } from '../src/art/palette';

const file = process.argv[2] ?? 'art-sheet.png', filt = process.argv[3];
const items = collect(filt ? (k) => k.includes(filt) : undefined).filter((s) => s.pix.w <= 64 || filt);
const SC = 3, cell = Math.max(...items.map((s) => Math.max(s.pix.w, s.pix.h))) * SC + 6, cols = Math.min(16, Math.max(1, Math.floor(2000 / cell)));
const rows = Math.ceil(items.length / cols), W = cols * cell, H = rows * cell, buf = new Uint8Array(W * H * 4);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const ci = Math.floor(y / cell) * cols + Math.floor(x / cell), o = (y * W + x) * 4;
  const v = ci % 2 ? 52 : 40; buf[o] = v; buf[o + 1] = v - 4; buf[o + 2] = v + 6; buf[o + 3] = 255;
}
items.forEach((s, i) => {
  const ox = (i % cols) * cell + 3, oy = Math.floor(i / cols) * cell + 3;
  for (let y = 0; y < s.pix.h * SC; y++) for (let x = 0; x < s.pix.w * SC; x++) {
    const c = s.pix.data[Math.floor(y / SC) * s.pix.w + Math.floor(x / SC)];
    if (!c) continue; const [r, g, b] = rgba(c), o = ((oy + y) * W + ox + x) * 4;
    buf[o] = r; buf[o + 1] = g; buf[o + 2] = b;
  }
});
writeFileSync(file, encodePng(W, H, buf));
console.log(items.length, 'Sprites →', file, `${W}×${H}`, items.map((s) => s.def.key).join(' '));

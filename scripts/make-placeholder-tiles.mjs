#!/usr/bin/env node
// Writes public/assets/tiles/placeholder-tiles.png: the placeholder tileset the
// Tiled maps use until the real art lands. One row of 32x32 tiles, in this order
// (tile ID in Tiled = index here): 0 floor, 1 brick, 2 steel.
// The real tileset must keep the same tile size, order and the `kind` property
// on each tile (see public/assets/README.md). No dependencies: raw PNG via zlib.

import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const T = 32;
const tiles = [floor, brick, steel];
const W = T * tiles.length;
const H = T;
const px = new Uint8Array(W * H * 4);

function set(x, y, [r, g, b]) {
  const i = (y * W + x) * 4;
  px[i] = r;
  px[i + 1] = g;
  px[i + 2] = b;
  px[i + 3] = 255;
}

function floor(x, y) {
  const edge = x === 0 || y === 0;
  const speck = (x * 7 + y * 13) % 29 === 0;
  return edge ? [52, 64, 50] : speck ? [70, 84, 66] : [60, 74, 58];
}

function brick(x, y) {
  const row = Math.floor(y / 8);
  const offset = row % 2 ? 8 : 0;
  const mortar = y % 8 === 7 || (x + offset) % 16 === 15;
  if (mortar) return [120, 104, 92];
  const shade = (y % 8) < 2 ? 18 : 0;
  return [168 + shade, 78 + shade, 52 + shade];
}

function steel(x, y) {
  const bevelLight = x < 2 || y < 2;
  const bevelDark = x > T - 3 || y > T - 3;
  const rivet = [6, 25].includes(x) && [6, 25].includes(y);
  if (rivet) return [210, 214, 220];
  if (bevelLight) return [170, 176, 184];
  if (bevelDark) return [82, 88, 96];
  return [128, 134, 142];
}

tiles.forEach((fn, t) => {
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) set(t * T + x, y, fn(x, y));
});

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // RGBA
const raw = Buffer.alloc((W * 4 + 1) * H);
for (let y = 0; y < H; y++) {
  raw[y * (W * 4 + 1)] = 0; // filter: none
  Buffer.from(px.buffer, y * W * 4, W * 4).copy(raw, y * (W * 4 + 1) + 1);
}
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw)),
  chunk('IEND', Buffer.alloc(0)),
]);

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'assets', 'tiles', 'placeholder-tiles.png');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, png);
console.log(`wrote ${out} (${W}x${H})`);

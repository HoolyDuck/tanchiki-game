// "Proving Ground": Claude's realistic art direction for Tanchiki (draft 1).
// Runs in a browser page; make-art.mjs loads it and saves window.__ART as PNGs.
//
// Rules (see docs/research/2026-12-14-realistic-art-direction.md):
// - One light, from the top left. Every solid object: 1 px near-black outline,
//   1 px highlight on its top/left edges, shade on its bottom/right edges.
// - Walls have height: an open bottom side shows a darker front face.
// - Square geometry only: corners are square or chamfered (cut at 45 degrees), never rounded.
// - Textures are periodic in 32 px, so any tile sits next to any other with no seam.
// - Colour = function: red enemies, ochre player and allies, orange explosives,
//   teal interactive. Terrain stays in cool, low-saturation olive and grey.
'use strict';
(function () {
  const T = 32;
  const P = {
    ink: '#161714',
    ground: '#68694c', groundD: '#5a5b41', groundL: '#77785a', grass: '#56603a', grassD: '#47502f', pebble: '#8a8a72',
    conc: '#72746d', concL: '#868880', concD: '#5c5e58', concFace: '#45473f', concSeam: '#5e605a',
    brick: '#7c5c4a', brickL: '#937060', brickD: '#5f4537', mortar: '#4a3d34', brickFace: '#4e3a2f',
    water: '#33494f', waterD: '#2a3d42', waterL: '#4b666c', bank: '#55553c', bankD: '#3f402c',
    ice: '#9eb0b2', iceL: '#bccacb', iceD: '#7f9496', iceEdge: '#d2dcdc',
    leaf: '#4d5a32', leafL: '#64733f', leafD: '#36401f',
    track: '#2a2b27', trackL: '#41423b',
    ochre: { base: '#b08c42', light: '#cdac62', dark: '#7c612b', deep: '#5d4920' },
    ochreAlly: { base: '#9e8a4e', light: '#b9a568', dark: '#6f6034', deep: '#514626' },
    red: { base: '#97412f', light: '#b65a46', dark: '#6a2c20', deep: '#4c1f17' },
    redHeavy: { base: '#7e3428', light: '#9a4636', dark: '#55221a', deep: '#3c1812' },
    orange: '#c8682a', orangeL: '#e08a45', orangeD: '#8e4719',
    teal: '#4f9f97', tealL: '#86d4ca', tealD: '#2f6660', tealOff: '#3b5553',
    steelDoor: '#5d6466', steelDoorL: '#768083', steelDoorD: '#41484a',
    shadow: 'rgba(10,12,6,0.32)',
  };

  // ---------- helpers
  const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const mod = (a, n) => ((a % n) + n) % n;
  // Value noise that repeats every 32 px, so tiles never show a seam.
  function pnoise(x, y, cell, seed) {
    const n = T / cell, gx = x / cell, gy = y / cell;
    const x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
    const v = (i, j) => hash(mod(i, n), mod(j, n), seed);
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * sx;
    const b = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * sx;
    return a + (b - a) * sy;
  }
  const fbm = (x, y, seed) => pnoise(x, y, 16, seed) * 0.45 + pnoise(x, y, 8, seed + 1) * 0.3 + pnoise(x, y, 4, seed + 2) * 0.17 + pnoise(x, y, 2, seed + 3) * 0.08;
  const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // Fill a rect with a per-pixel colour function of absolute (tile-local, periodic) coords.
  function texture(ctx, x, y, w, h, fn) {
    const img = ctx.getImageData(x, y, w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const c = fn(mod(x + i, T), mod(y + j, T)); const k = (j * w + i) * 4;
      if (!c) continue;
      img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = c[3] == null ? 255 : c[3];
    }
    ctx.putImageData(img, x, y);
  }
  const rect = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  const poly = (ctx, pts, c) => { ctx.fillStyle = c; ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); ctx.fill(); };
  // Chamfered box: a rectangle with 45-degree cut corners (cut per corner: tl, tr, br, bl).
  const cham = (x, y, w, h, c) => { const [a, b, d, e] = Array.isArray(c) ? c : [c, c, c, c]; return [[x + a, y], [x + w - b, y], [x + w, y + b], [x + w, y + h - d], [x + w - d, y + h], [x + e, y + h], [x, y + h - e], [x, y + a]]; };
  // Outlined, lit solid: outline, base, highlight on top-left, shade on bottom-right.
  function solid(ctx, pts, pal) {
    ctx.save();
    poly(ctx, pts, P.ink);
    const inset = (p, d) => { const cx = p.reduce((s, q) => s + q[0], 0) / p.length, cy = p.reduce((s, q) => s + q[1], 0) / p.length; return p.map(([a, b]) => [a + Math.sign(cx - a) * d, b + Math.sign(cy - b) * d]); };
    const inner = inset(pts, 1);
    ctx.beginPath(); inner.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); ctx.clip();
    poly(ctx, inner, pal.dark); // bottom/right rim stays dark
    poly(ctx, inner.map(([a, b]) => [a - 1, b - 1]), pal.light); // top/left rim lit
    poly(ctx, inset(pts, 2), pal.base);
    ctx.restore();
  }

  // ---------- ground
  const G = hex(P.ground), GD = hex(P.groundD), GL = hex(P.groundL), GR = hex(P.grass), GRD = hex(P.grassD);
  function groundPx(x, y) {
    const n = pnoise(x, y, 16, 11) * 0.35 + pnoise(x, y, 8, 12) * 0.65, g = pnoise(x, y, 16, 40) * 0.4 + pnoise(x, y, 8, 41) * 0.6, speck = hash(x, y, 5), grain = (hash(x, y, 6) - 0.5) * 0.35;
    let c = mix(GD, GL, Math.max(0, Math.min(1, (n - 0.3) * 1.5 + grain)));
    if (g > 0.58) c = mix(c, (g > 0.68 ? GRD : GR).map((v) => v + grain * 20), Math.min(0.7, (g - 0.58) * 6));
    if (speck > 0.993) c = hex(P.pebble);
    else if (speck < 0.02) c = GD.map((v) => v - 10);
    return c;
  }
  function ground(ctx, x, y) { texture(ctx, x, y, T, T, groundPx); }
  // Floor variants: same periodic ground plus a detail kept inside the tile (edges untouched).
  function groundVariant(ctx, x, y, v) {
    ground(ctx, x, y);
    const r = (i) => hash(v, i, 77);
    if (v === 0) { // a darker damp patch of earth, square-ish and irregular
      for (let i = 0; i < 6; i++) { const sx = x + 8 + (r(i) * 16 | 0), sy = y + 8 + (r(i + 7) * 16 | 0); rect(ctx, sx, sy, 2, 1, P.groundD); rect(ctx, sx, sy + 1, 1, 1, P.grassD); }
    } else if (v === 1) { // stones
      for (let i = 0; i < 5; i++) { const sx = x + 6 + (r(i) * 18 | 0), sy = y + 6 + (r(i + 9) * 18 | 0); rect(ctx, sx + 1, sy + 1, 3, 2, P.groundD); rect(ctx, sx, sy, 3, 2, P.pebble); rect(ctx, sx, sy, 1, 1, '#a3a38a'); }
    } else { // grass tufts
      for (let i = 0; i < 3; i++) { const sx = x + 6 + (r(i) * 18 | 0), sy = y + 6 + (r(i + 5) * 18 | 0); for (let k = 0; k < 3; k++) rect(ctx, sx + k, sy - (k % 2), 1, 2, k % 2 ? P.grass : P.grassD); }
    }
  }
  function rubble(ctx, x, y) {
    ground(ctx, x, y);
    const r = (i) => hash(i, 3, 91);
    for (let i = 0; i < 9; i++) {
      const sx = x + 5 + (r(i) * 20 | 0), sy = y + 5 + (r(i + 20) * 20 | 0), w = 2 + (r(i + 40) * 4 | 0), h = 2 + (r(i + 60) * 3 | 0);
      rect(ctx, sx + 1, sy + 1, w, h, 'rgba(10,12,6,0.35)'); rect(ctx, sx, sy, w, h, i % 3 ? P.conc : P.brick); rect(ctx, sx, sy, w, 1, i % 3 ? P.concL : P.brickL);
    }
  }
  function crater(ctx, x, y) {
    ground(ctx, x, y);
    // Scorched blast mark: an irregular dark polygon, lighter thrown-out rim.
    const ring = (rad, jit, seed) => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2, rr = rad + (hash(i, seed, 13) - 0.5) * jit; return [x + 16 + Math.cos(a) * rr, y + 16 + Math.sin(a) * rr]; });
    poly(ctx, ring(12, 4, 1), '#7a7a5e');
    poly(ctx, ring(10, 3, 2), '#3e3f2d');
    poly(ctx, ring(7, 2, 3), '#2b2c20');
    rect(ctx, x + 13, y + 12, 3, 2, '#4d4e3a');
  }

  // ---------- walls (concrete = steel, brick = brick, both join any wall neighbour)
  const FACE = 6; // height of the front face on an open bottom side
  function concretePx(x, y) {
    const n = fbm(x, y, 21), s = hash(x, y, 8);
    let c = mix(hex(P.concD), hex(P.concL), Math.min(1, Math.max(0, (n - 0.25) * 1.6)));
    c = mix(c, hex(P.conc), 0.5);
    // large staggered blocks on the brick grid: seams at y 7 and 23 (brick mortar rows),
    // vertical seam at x 15 (rows 8-22) / x 31 (rows 24-6), so brick and concrete line up
    const row = y >= 8 && y < 23 ? 0 : 1;
    if (y === 7 || y === 23) c = hex(P.concSeam).map((v) => v - 14);
    else if (y === 8 || y === 24) c = mix(c, [255, 255, 255], 0.12);
    else if ((row === 0 && x === 15) || (row === 1 && x === 31)) c = hex(P.concSeam).map((v) => v - 14);
    else if ((row === 0 && x === 16) || (row === 1 && x === 0)) c = mix(c, [255, 255, 255], 0.1);
    if (s > 0.992) c = hex(P.concD);
    return c;
  }
  function brickPx(x, y) {
    const course = Math.floor(y / 8), by = y % 8, off = course % 2 ? 8 : 0, bx = mod(x + off, 16), idx = Math.floor(mod(x + off, 32) / 16);
    if (by === 7 || bx === 15) return hex(P.mortar);
    const tone = hash(idx, course, 33), n = pnoise(x, y, 4, 61);
    let c = mix(hex(P.brickD), hex(P.brickL), 0.35 + tone * 0.4 + (n - 0.5) * 0.25);
    if (by === 0) c = mix(c, [255, 235, 210], 0.14);
    if (by === 6 || bx === 14) c = mix(c, [0, 0, 0], 0.18);
    return c;
  }
  // mask bits: 1 up, 2 right, 4 down, 8 left (wall of any kind there).
  function wall(ctx, x, y, mat, mask, opts = {}) {
    const U = mask & 1, R = mask & 2, D = mask & 4, L = mask & 8;
    const px = mat === 'brick' ? brickPx : concretePx;
    const face = mat === 'brick' ? P.brickFace : P.concFace;
    const top = D ? T : T - FACE;
    texture(ctx, x, y, T, top, px);
    if (!D) {
      // front face: darker, with vertical streaks; it continues sideways into joined neighbours
      texture(ctx, x, y + top, T, FACE, (i, j) => { const b = hex(face); const n = pnoise(i, 0, 4, mat === 'brick' ? 5 : 6); let c = mix(b, [0, 0, 0], 0.1 + n * 0.2); if (mat === 'brick' && (i % 16 === 15)) c = hex(P.mortar).map((v) => v - 12); if (j - (T - FACE) === 0) c = mix(c, [0, 0, 0], 0.35); return c; });
      rect(ctx, x, y + T - 1, T, 1, P.ink);
    }
    // edges: lit top/left, shaded right, outline where open
    if (!U) { rect(ctx, x, y, T, 1, P.ink); rect(ctx, x, y + 1, T, 1, 'rgba(255,255,240,0.28)'); }
    if (!L) { rect(ctx, x, y, 1, T, P.ink); rect(ctx, x + 1, y + (U ? 0 : 1), 1, top - (U ? 0 : 1), 'rgba(255,255,240,0.22)'); }
    if (!R) { rect(ctx, x + T - 1, y, 1, T, P.ink); rect(ctx, x + T - 2, y + (U ? 0 : 1), 1, top - (U ? 0 : 1), 'rgba(0,0,0,0.22)'); }
    if (!D) rect(ctx, x + (L ? 0 : 1), y + top - 1, T - (L ? 0 : 1) - (R ? 0 : 1), 1, 'rgba(0,0,0,0.25)');
    // inner corners: where two sides join but the diagonal is unknown, nothing to draw (square joins)
    if (opts.damage) damageMarks(ctx, x, y, mat, opts.damage);
  }
  function damageMarks(ctx, x, y, mat, stage) {
    // missing chips (dark holes) and cracks; stage 2 has more
    const holes = stage === 1 ? [[6, 9, 5, 4], [20, 17, 4, 3]] : [[4, 8, 7, 6], [18, 4, 6, 5], [14, 16, 9, 6], [5, 18, 4, 3]];
    for (const [hx, hy, w, h] of holes) { rect(ctx, x + hx, y + hy, w, h, '#2a221c'); rect(ctx, x + hx, y + hy, w, 1, '#1a1512'); rect(ctx, x + hx + w - 1, y + hy, 1, h, 'rgba(255,240,220,0.15)'); }
    ctx.strokeStyle = '#2a221c'; ctx.lineWidth = 1; ctx.beginPath();
    const cracks = stage === 1 ? [[[16, 3], [14, 8], [17, 13]]] : [[[16, 2], [13, 8], [17, 14], [15, 20]], [[27, 10], [23, 12], [25, 18]]];
    for (const c of cracks) c.forEach(([a, b], i) => (i ? ctx.lineTo(x + a + 0.5, y + b + 0.5) : ctx.moveTo(x + a + 0.5, y + b + 0.5)));
    ctx.stroke();
  }

  // ---------- liquids and ice (mask = same terrain neighbour)
  function water(ctx, x, y, mask) {
    const U = mask & 1, R = mask & 2, D = mask & 4, L = mask & 8;
    texture(ctx, x, y, T, T, (i, j) => {
      const n = fbm(i, j, 71), rip = pnoise(i, j * 3, 8, 83);
      let c = mix(hex(P.waterD), hex(P.water), n);
      if (rip > 0.72 && (j % 5 === 0)) c = hex(P.waterL);
      return c;
    });
    // muddy bank on open sides (straight edges, square corners)
    const B = 3;
    if (!U) { rect(ctx, x, y, T, B, P.bank); rect(ctx, x, y + B, T, 1, P.bankD); }
    if (!D) { rect(ctx, x, y + T - B, T, B, P.bank); rect(ctx, x, y + T - B - 1, T, 1, 'rgba(255,255,255,0.12)'); }
    if (!L) { rect(ctx, x, y, B, T, P.bank); rect(ctx, x + B, y + (U ? 0 : B), 1, T - (U ? 0 : B) - (D ? 0 : B), P.bankD); }
    if (!R) { rect(ctx, x + T - B, y, B, T, P.bank); rect(ctx, x + T - B - 1, y + (U ? 0 : B), 1, T - (U ? 0 : B) - (D ? 0 : B), 'rgba(255,255,255,0.1)'); }
  }
  function ice(ctx, x, y, mask) {
    const U = mask & 1, R = mask & 2, D = mask & 4, L = mask & 8;
    texture(ctx, x, y, T, T, (i, j) => { const n = fbm(i, j, 101); return mix(hex(P.iceD), hex(P.iceL), 0.3 + n * 0.6); });
    // periodic cracks: straight diagonal segments laid out in tile-local coords, away from edges
    ctx.strokeStyle = 'rgba(80,100,104,0.7)'; ctx.lineWidth = 1; ctx.beginPath();
    ctx.moveTo(x + 6.5, y + 9.5); ctx.lineTo(x + 13.5, y + 15.5); ctx.lineTo(x + 12.5, y + 22.5);
    ctx.moveTo(x + 13.5, y + 15.5); ctx.lineTo(x + 22.5, y + 13.5);
    ctx.stroke();
    rect(ctx, x + 20, y + 22, 5, 1, 'rgba(255,255,255,0.5)');
    const B = 2;
    if (!U) { rect(ctx, x, y, T, B, P.iceEdge); rect(ctx, x, y + B, T, 1, P.iceD); }
    if (!D) { rect(ctx, x, y + T - B, T, B, P.iceD); }
    if (!L) { rect(ctx, x, y, B, T, P.iceEdge); }
    if (!R) { rect(ctx, x + T - B, y, B, T, P.iceD); }
  }
  function bush(ctx, x, y, seed) {
    ground(ctx, x, y);
    // Shrub: clusters of small angular leaves (diamonds), shadow first, three greens lit from top-left.
    const leaves = [];
    for (let i = 0; i < 26; i++) {
      const a = hash(i, seed, 1) * Math.PI * 2, d = Math.sqrt(hash(i, seed, 2)) * 11;
      leaves.push([16 + Math.cos(a) * d, 16 + Math.sin(a) * d, 3 + hash(i, seed, 3) * 3]);
    }
    const dia = (cx, cy, s, c) => poly(ctx, [[x + cx, y + cy - s], [x + cx + s, y + cy], [x + cx, y + cy + s], [x + cx - s, y + cy]], c);
    for (const [cx, cy, s] of leaves) dia(cx + 2, cy + 2, s, 'rgba(10,12,6,0.4)');
    for (const [cx, cy, s] of leaves) dia(cx, cy, s + 1, P.ink);
    for (const [cx, cy, s] of leaves) dia(cx, cy, s, P.leafD);
    for (const [cx, cy, s] of leaves) dia(cx - 1, cy - 1, s - 1.5, P.leaf);
    for (const [cx, cy, s] of leaves.slice(0, 12)) dia(cx - 1.5, cy - 1.5, s - 3, P.leafL);
  }

  // ---------- tanks (facing up, centred on 16,16)
  // Each type differs in silhouette first, colour second:
  //   player: medium tank, long gun, square turret      ally: light tank, short hull, small turret
  //   enemy: wedge-nosed hull, hexagonal turret          heavy: full-width hull, big turret, muzzle brake
  const TYPES = {
    player: { pal: P.ochre, trackX: [3, 23], trackW: 6, y0: 2, y1: 30, body: cham(8, 4, 16, 24, [3, 3, 1, 1]), turret: 'square', gun: [4, 10], mark: 'star' },
    ally: { pal: P.ochreAlly, trackX: [5, 22], trackW: 5, y0: 5, y1: 28, body: cham(9, 7, 14, 19, [2, 2, 1, 1]), turret: 'small', gun: [2, 10], mark: 'bar' },
    enemy: { pal: P.red, trackX: [3, 23], trackW: 6, y0: 3, y1: 30, body: [[11, 3], [21, 3], [24, 7], [24, 28], [8, 28], [8, 7]], turret: 'hex', gun: [4, 9], mark: null },
    heavy: { pal: P.redHeavy, trackX: [1, 24], trackW: 7, y0: 1, y1: 31, body: cham(6, 3, 20, 27, [2, 2, 1, 1]), turret: 'big', gun: [4, 12], mark: null },
  };
  function hull(ctx, type, frame) {
    const t = TYPES[type], pal = t.pal, [y0, y1] = [t.y0, t.y1];
    for (const tx of t.trackX) {
      rect(ctx, tx, y0, t.trackW, y1 - y0, P.ink);
      rect(ctx, tx + 1, y0 + 1, t.trackW - 2, y1 - y0 - 2, P.track);
      for (let yy = y0 + 1 + (frame ? 1 : 0); yy < y1 - 1; yy += 3) rect(ctx, tx + 1, yy, t.trackW - 2, 1, P.trackL);
      rect(ctx, tx + 1, y0 + 1, 1, y1 - y0 - 2, 'rgba(255,255,255,0.08)');
    }
    solid(ctx, t.body, pal);
    const xs = t.body.map((p) => p[0]), ys = t.body.map((p) => p[1]);
    const bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys);
    // engine deck: grille at the rear
    for (let k = 0; k < 3; k++) rect(ctx, bx0 + 3, by1 - 6 + k * 2, bx1 - bx0 - 6, 1, pal.deep);
    // front glacis line
    rect(ctx, bx0 + 2, by0 + 4, bx1 - bx0 - 4, 1, pal.dark);
    if (type === 'heavy') { rect(ctx, bx0 + 1, by0 + 9, 2, 12, pal.dark); rect(ctx, bx1 - 3, by0 + 9, 2, 12, pal.dark); } // side skirts
  }
  function turret(ctx, type) {
    const t = TYPES[type], pal = t.pal, [gw, gl] = t.gun;
    // gun barrel first (under the turret ring), pointing up from the centre
    const gx = 16 - Math.floor(gw / 2), gy = 16 - 5 - gl;
    rect(ctx, gx - 1, gy, gw + 2, gl + 6, P.ink);
    rect(ctx, gx, gy + 1, gw, gl + 5, pal.dark); rect(ctx, gx, gy + 1, 1, gl + 5, pal.light);
    if (type === 'heavy') { rect(ctx, gx - 2, gy, gw + 4, 4, P.ink); rect(ctx, gx - 1, gy + 1, gw + 2, 2, pal.dark); } // muzzle brake
    else { rect(ctx, gx - 1, gy, gw + 2, 2, P.ink); rect(ctx, gx, gy + 1, gw, 1, pal.deep); }
    let shape;
    if (type === 'square') shape = null;
    switch (t.turret) {
      case 'square': shape = cham(8, 10, 16, 14, 4); break;
      case 'small': shape = cham(10, 10, 12, 12, 3); break;
      case 'hex': shape = [[16, 7], [25, 13], [25, 24], [7, 24], [7, 13]]; break;
      case 'big': shape = cham(6, 9, 20, 17, [4, 4, 2, 2]); break;
    }
    solid(ctx, shape, pal);
    // hatch: a small dark square, offset to the rear-left
    rect(ctx, 12, 16, 4, 4, P.ink); rect(ctx, 13, 17, 2, 2, pal.dark);
    if (t.mark === 'star') { rect(ctx, 18, 17, 3, 1, pal.light); rect(ctx, 19, 16, 1, 3, pal.light); }
    if (t.mark === 'bar') rect(ctx, 17, 18, 3, 1, pal.light);
  }
  function tankShadow(ctx) { poly(ctx, cham(4, 5, 27, 27, 3), P.shadow); }

  // ---------- gun emplacement (fixed enemy turret)
  function emplacement(ctx) {
    // sandbag-free concrete pad: square with chamfered corners and bolts
    solid(ctx, cham(2, 2, 28, 28, 5), { base: P.conc, light: P.concL, dark: P.concD });
    poly(ctx, cham(6, 6, 20, 20, 4), P.concD);
    poly(ctx, cham(7, 7, 18, 18, 3), '#6e706a');
    for (const [bx, by] of [[5, 15], [26, 15], [15, 5], [15, 26]]) { rect(ctx, bx, by, 2, 2, P.ink); }
  }

  // ---------- props
  function barrel(ctx) {
    // explosive fuel drum seen from above: orange, dark rim, filler cap, hazard band
    const ring = (r, c) => { ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; ctx.lineTo(16 + Math.cos(a) * r, 16 + Math.sin(a) * r); } ctx.closePath(); ctx.fill(); };
    ctx.save(); ctx.translate(2, 2); ring(12, P.shadow); ctx.restore();
    ring(12, P.ink); ring(11, P.orangeD); ring(10, P.orange);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 32, 32); ctx.clip();
    ctx.fillStyle = P.orangeL; ctx.beginPath(); ctx.moveTo(8, 12); ctx.lineTo(12, 8); ctx.lineTo(14, 9); ctx.lineTo(9, 14); ctx.closePath(); ctx.fill();
    ctx.restore();
    ring(6, P.orangeD); ring(5, P.orange);
    rect(ctx, 19, 11, 4, 4, P.ink); rect(ctx, 20, 12, 2, 2, '#8f8f86');
    // two black hazard ticks
    rect(ctx, 9, 19, 2, 4, P.ink); rect(ctx, 21, 19, 2, 4, P.ink);
  }
  function doorClosed(ctx, vertical) {
    // steel blast door filling the tile; teal lock light shows it is interactive
    rect(ctx, 0, 0, 32, 32, P.ink);
    rect(ctx, 1, 1, 30, 30, P.steelDoorD);
    if (!vertical) {
      rect(ctx, 1, 4, 30, 22, P.steelDoor); rect(ctx, 1, 4, 30, 1, P.steelDoorL);
      for (let i = 0; i < 4; i++) rect(ctx, 1, 9 + i * 5, 30, 1, P.steelDoorD);
      rect(ctx, 1, 26, 30, 5, '#33393b');
    } else {
      rect(ctx, 4, 1, 22, 30, P.steelDoor); rect(ctx, 4, 1, 1, 30, P.steelDoorL);
      for (let i = 0; i < 4; i++) rect(ctx, 9 + i * 5, 1, 1, 30, P.steelDoorD);
      rect(ctx, 26, 1, 5, 30, '#33393b');
    }
    rect(ctx, 13, 13, 6, 6, P.ink); rect(ctx, 14, 14, 4, 4, P.teal); rect(ctx, 14, 14, 2, 2, P.tealL);
  }
  function doorOpen(ctx) {
    // empty frame: door slid into the wall, just the rails and a dim teal light left
    rect(ctx, 0, 0, 32, 3, P.ink); rect(ctx, 0, 29, 32, 3, P.ink);
    rect(ctx, 0, 1, 32, 1, P.steelDoorD); rect(ctx, 0, 30, 32, 1, P.steelDoorD);
    rect(ctx, 2, 2, 3, 1, P.tealD); rect(ctx, 27, 2, 3, 1, P.tealD);
  }
  function switchPad(ctx, on) {
    solid(ctx, cham(5, 5, 22, 22, 3), { base: '#555a57', light: '#6d736f', dark: '#3d413f' });
    rect(ctx, 10, 10, 12, 12, P.ink);
    rect(ctx, 11, 11, 10, 10, on ? P.teal : P.tealOff);
    if (on) { rect(ctx, 11, 11, 10, 1, P.tealL); rect(ctx, 11, 11, 1, 10, P.tealL); rect(ctx, 14, 14, 4, 4, P.tealL); }
    else rect(ctx, 14, 14, 4, 4, P.tealD);
  }
  function exitPad(ctx) {
    // painted teal corner brackets and an arrow on the ground: the way out
    const c = P.teal, d = P.tealD;
    for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const ox = sx > 0 ? 3 : 25, oy = sy > 0 ? 3 : 25;
      rect(ctx, ox + 1, oy + 1, 4, 4, 'rgba(0,0,0,0)');
      rect(ctx, ox, oy, 4, 1, d); rect(ctx, ox, oy + 3, 4, 1, d);
    }
    const br = (x, y, w, h) => { rect(ctx, x + 1, y + 1, w, h, 'rgba(10,12,6,0.35)'); rect(ctx, x, y, w, h, c); };
    br(2, 2, 7, 2); br(2, 2, 2, 7); br(23, 2, 7, 2); br(28, 2, 2, 7);
    br(2, 28, 7, 2); br(2, 23, 2, 7); br(23, 28, 7, 2); br(28, 23, 2, 7);
    poly(ctx, [[16, 8], [23, 15], [19, 15], [19, 23], [13, 23], [13, 15], [9, 15]], 'rgba(10,12,6,0.35)');
    poly(ctx, [[16, 7], [22, 14], [18, 14], [18, 22], [14, 22], [14, 14], [10, 14]], c);
    rect(ctx, 14, 14, 1, 8, P.tealL);
  }
  function mine(ctx, side, lit) {
    // flat anti-tank mine: octagonal casing, faction-coloured pressure plate
    const pal = side === 'player' ? P.ochre : P.red;
    poly(ctx, cham(9, 9, 16, 16, 5), P.shadow);
    poly(ctx, cham(8, 8, 16, 16, 5), P.ink);
    poly(ctx, cham(9, 9, 14, 14, 4), '#3f4136');
    poly(ctx, cham(9, 9, 14, 14, 4).map(([a, b]) => [a, b]), '#3f4136');
    rect(ctx, 9, 9, 1, 1, '#575a4a');
    rect(ctx, 12, 12, 8, 8, P.ink);
    rect(ctx, 13, 13, 6, 6, lit ? pal.light : pal.dark);
    if (lit) { rect(ctx, 14, 14, 4, 4, side === 'player' ? '#f0d890' : '#f09080'); }
  }
  function shot(ctx, w, col, light) {
    // shell seen from above, pointing up
    const cx = w / 2;
    poly(ctx, [[cx, 0], [cx + 2, 2], [cx + 2, w], [cx - 2, w], [cx - 2, 2]], P.ink);
    poly(ctx, [[cx, 1], [cx + 1, 2], [cx + 1, w - 1], [cx - 1, w - 1], [cx - 1, 2]], col);
    rect(ctx, cx - 1, 2, 1, w - 3, light);
  }
  function bigShell(ctx) {
    poly(ctx, [[6, 0], [9, 3], [9, 12], [3, 12], [3, 3]], P.ink);
    poly(ctx, [[6, 1], [8, 3], [8, 11], [4, 11], [4, 3]], P.orange);
    rect(ctx, 4, 3, 1, 8, P.orangeL); rect(ctx, 4, 8, 4, 1, P.ink);
  }
  function boom(ctx, cx, cy, f) {
    // fireball (frames 0-2) turning into dark smoke (3-5); jagged blobs, not circles
    const blob = (r, jit, seed, c) => poly(ctx, Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2, rr = r * (1 + (hash(i, seed, 7) - 0.5) * jit); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; }), c);
    const s = [0.55, 0.85, 1, 1.05, 1.1, 1.12][f], a = [1, 1, 0.95, 0.85, 0.6, 0.35][f];
    ctx.globalAlpha = a;
    blob(40 * s, 0.35, f + 1, f < 3 ? 'rgba(40,36,30,0.75)' : 'rgba(52,50,44,0.8)');
    if (f < 4) blob(32 * s, 0.4, f + 11, f < 3 ? P.orangeD : '#4a4640');
    if (f < 3) { blob(24 * s, 0.4, f + 21, P.orange); blob(14 * s, 0.45, f + 31, '#f0b050'); }
    if (f < 2) blob(7 * s, 0.5, f + 41, '#fff0c0');
    if (f >= 3) { for (let k = 0; k < 5; k++) blob(9 * s, 0.6, f * 10 + k, 'rgba(80,78,70,0.6)'); }
    ctx.globalAlpha = 1;
  }

  // ---------- export
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const out = {};
  const COLS = 8, ROWS = 10, TS = cv(COLS * T, ROWS * T), g = TS.getContext('2d', { willReadFrequently: true });
  const at = (i) => [(i % COLS) * T, Math.floor(i / COLS) * T];
  const put = (i, fn) => { const [x, y] = at(i); fn(x, y); };
  put(0, (x, y) => ground(g, x, y));
  put(1, (x, y) => wall(g, x, y, 'brick', 0));
  put(2, (x, y) => wall(g, x, y, 'concrete', 0));
  for (let v = 0; v < 3; v++) put(3 + v, (x, y) => groundVariant(g, x, y, v));
  put(6, (x, y) => rubble(g, x, y));
  put(7, (x, y) => crater(g, x, y));
  for (let m = 0; m < 16; m++) put(8 + m, (x, y) => wall(g, x, y, 'concrete', m));
  for (let m = 0; m < 16; m++) put(24 + m, (x, y) => wall(g, x, y, 'brick', m));
  put(40, (x, y) => wall(g, x, y, 'brick', 0, { damage: 1 }));
  put(41, (x, y) => wall(g, x, y, 'brick', 0, { damage: 2 }));
  put(42, (x, y) => bush(g, x, y, 1));
  put(43, (x, y) => bush(g, x, y, 2));
  for (let m = 0; m < 16; m++) put(48 + m, (x, y) => water(g, x, y, m));
  for (let m = 0; m < 16; m++) put(64 + m, (x, y) => ice(g, x, y, m));
  out['tiles.png'] = TS.toDataURL();

  const spr = (name, w, h, fn) => { const c = cv(w, h); fn(c.getContext('2d', { willReadFrequently: true })); out['sprites/' + name + '.png'] = c.toDataURL(); };
  for (const type of ['player', 'ally', 'enemy', 'heavy']) {
    spr(type + '-hull', T, T, (c) => hull(c, type, 0));
    spr(type + '-hull-2', T, T, (c) => hull(c, type, 1));
    spr(type + '-turret', T, T, (c) => turret(c, type));
  }
  spr('tank-shadow', T, T, tankShadow);
  spr('turret-base', T, T, emplacement);
  spr('enemy-gun', T, T, (c) => { emplacement(c); turret(c, 'enemy'); });
  spr('barrel', T, T, barrel);
  spr('door-closed', T, T, (c) => doorClosed(c, false));
  spr('door-closed-v', T, T, (c) => doorClosed(c, true));
  spr('door-open', T, T, doorOpen);
  spr('switch-off', T, T, (c) => switchPad(c, false));
  spr('switch-on', T, T, (c) => switchPad(c, true));
  spr('exit', T, T, exitPad);
  spr('mine', T, T, (c) => mine(c, 'player', false));
  spr('mine-lit', T, T, (c) => mine(c, 'player', true));
  spr('enemy-mine', T, T, (c) => mine(c, 'enemy', false));
  spr('enemy-mine-lit', T, T, (c) => mine(c, 'enemy', true));
  spr('bullet', 8, 8, (c) => shot(c, 8, P.ochre.base, P.ochre.light));
  spr('enemy-bullet', 8, 8, (c) => shot(c, 8, P.red.light, '#d88070'));
  spr('shell', 12, 12, bigShell);
  spr('blast', 96, 96, (c) => boom(c, 48, 48, 1));
  spr('blast-sheet', 96 * 6, 96, (c) => { for (let f = 0; f < 6; f++) boom(c, 48 + f * 96, 48, f); });
  window.__ART = out;
})();

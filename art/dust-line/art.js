// "Dust Line": Claude's second realistic art proposal for Tanchiki (round 2).
// Runs in a browser page; make-art.mjs loads it and saves window.__ART as PNGs.
//
// Built from a close look at the original phone game's screenshots and gameplay video
// (see docs/research/2026-12-14-realistic-art-direction.md). Original art; nothing traced.
// - Walls are single blocks: every wall cell is one self-contained crate or concrete block
//   with its own bevel, a gap to its neighbour and a soft shadow to the bottom right.
//   Wall tiles are transparent around the block, so the ground shows in the gaps.
// - Ground is near-photographic texture (sand, grass, asphalt), periodic in 32 px.
// - Tanks are drawn like the blocks: same light, grain and shadow; the side is shown by a
//   coloured disc under the tank (ochre = you and allies, red = enemies) and a paint accent.
// - Light from the top left. Square and chamfered corners only.
'use strict';
(function () {
  const T = 32;
  // ---------- helpers
  const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const mod = (a, n) => ((a % n) + n) % n;
  function pnoise(x, y, cell, seed, period = T) {
    const n = period / cell, gx = x / cell, gy = y / cell, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
    const v = (i, j) => hash(mod(i, n), mod(j, n), seed);
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * sx, b = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * sx;
    return a + (b - a) * sy;
  }
  const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const shade = (c, k) => c.map((v) => clamp(v * k, 0, 255));
  // per-pixel paint into a region; fn gets tile-local periodic (x, y) and local (i, j); returns [r,g,b,(a)] or null
  function paint(ctx, x, y, w, h, fn) {
    const img = ctx.getImageData(x, y, w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const c = fn(mod(x + i, T), mod(y + j, T), i, j); if (!c) continue;
      const k = (j * w + i) * 4, a = c[3] == null ? 1 : c[3];
      img.data[k] = img.data[k] * (1 - a) + c[0] * a; img.data[k + 1] = img.data[k + 1] * (1 - a) + c[1] * a; img.data[k + 2] = img.data[k + 2] * (1 - a) + c[2] * a;
      img.data[k + 3] = Math.max(img.data[k + 3], a * 255);
    }
    ctx.putImageData(img, x, y);
  }
  const rect = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  const poly = (ctx, pts, c) => { ctx.fillStyle = c; ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); ctx.fill(); };
  const cham = (x, y, w, h, c) => { const [a, b, d, e] = Array.isArray(c) ? c : [c, c, c, c]; return [[x + a, y], [x + w - b, y], [x + w, y + b], [x + w, y + h - d], [x + w - d, y + h], [x + e, y + h], [x, y + h - e], [x, y + a]]; };
  const disc = (ctx, cx, cy, r, c, n = 24) => poly(ctx, Array.from({ length: n }, (_, i) => [cx + Math.cos(i / n * 6.2832) * r, cy + Math.sin(i / n * 6.2832) * r]), c);
  // soft shadow: blurred dark copy of a shape, offset down-right
  function softShadow(ctx, drawShape, dx = 2, dy = 2, blur = 2, alpha = 0.45) {
    ctx.save(); ctx.filter = `blur(${blur}px)`; ctx.globalAlpha = alpha; ctx.translate(dx, dy); drawShape('#0b0c08'); ctx.restore();
  }

  // ---------- ground (all periodic in 32 px)
  const SAND = [hex('#b3a274'), hex('#a39163'), hex('#c2b388')], GRASS = [hex('#4d5530'), hex('#3d4526'), hex('#626b3d')], ASPH = [hex('#4b4c4a'), hex('#3c3d3b'), hex('#5d5e5a')];
  function groundPx(kind) {
    return (x, y) => {
      const lo = pnoise(x, y, 16, 3) * 0.5 + pnoise(x, y, 8, 4) * 0.5, mid = pnoise(x, y, 4, 5), g = hash(x, y, 6) - 0.5;
      if (kind === 'sand') {
        const ripple = Math.sin((x * 0.4 + y * 0.9 + pnoise(x, y, 8, 9) * 6) * 1.2) * 0.04;
        let c = mix(SAND[1], SAND[2], clamp(lo * 0.9 + ripple + g * 0.32 + (mid - 0.5) * 0.25));
        if (hash(x, y, 7) > 0.994) c = shade(SAND[1], 0.75);
        return c;
      }
      if (kind === 'grass') {
        const blade = hash(x, Math.floor(y / 2), 8); // short vertical strokes read as grass
        let c = mix(GRASS[1], GRASS[2], clamp(lo * 0.8 + (mid - 0.5) * 0.35 + g * 0.3 + (blade > 0.8 ? 0.18 : 0)));
        const worn = pnoise(x, y, 16, 10) * 0.6 + pnoise(x, y, 8, 11) * 0.4;
        if (worn > 0.66) c = mix(c, hex('#77704c'), clamp((worn - 0.66) * 4, 0, 0.6));
        return c;
      }
      // asphalt: dark, aggregate speckle, faint tar stains
      let c = mix(ASPH[1], ASPH[0], clamp(lo * 0.7 + 0.15));
      const s = hash(x, y, 12);
      if (s > 0.9) c = mix(c, ASPH[2], 0.7); else if (s < 0.08) c = shade(c, 0.82);
      return c;
    };
  }
  const ground = (ctx, x, y, kind) => paint(ctx, x, y, T, T, groundPx(kind));
  function variant(ctx, x, y, kind, v) {
    ground(ctx, x, y, kind);
    const r = (i) => hash(v, i, kind.length * 17);
    if (kind === 'sand') {
      if (v === 0) for (let i = 0; i < 7; i++) { const sx = x + 6 + (r(i) * 20 | 0), sy = y + 6 + (r(i + 9) * 20 | 0); rect(ctx, sx + 1, sy + 1, 2, 1, 'rgba(60,50,30,.35)'); rect(ctx, sx, sy, 2, 1, '#cfc29c'); } // pebbles
      if (v === 1) paint(ctx, x + 4, y + 4, 24, 24, (px, py, i, j) => { const d = Math.hypot(i - 12, (j - 12) * 1.3); return d < 11 ? [...SAND[1], clamp((11 - d) / 11 * 0.45 * pnoise(px, py, 4, 21) * 1.5, 0, 0.5)] : null; }); // darker damp sand
      if (v === 2) paint(ctx, x + 3, y + 3, 26, 26, (px, py, i, j) => (mod(i + j * 2, 9) === 0 && pnoise(px, py, 8, 23) > 0.45 ? [...SAND[1], 0.45] : null)); // wind ripples
    } else if (kind === 'grass') {
      if (v === 0) paint(ctx, x + 5, y + 5, 22, 22, (px, py, i, j) => { const d = Math.hypot(i - 11, j - 11); return d < 10 ? [0x6f, 0x68, 0x46, clamp((10 - d) / 10 * pnoise(px, py, 4, 31) * 1.2, 0, 0.75)] : null; }); // worn earth
      if (v === 1) for (let i = 0; i < 6; i++) { const sx = x + 6 + (r(i) * 20 | 0), sy = y + 6 + (r(i + 7) * 20 | 0); for (let k = 0; k < 3; k++) rect(ctx, sx + k, sy - (k % 2), 1, 2, k % 2 ? '#5a6538' : '#363e20'); }
      if (v === 2) for (let i = 0; i < 4; i++) { const sx = x + 7 + (r(i) * 18 | 0), sy = y + 7 + (r(i + 7) * 18 | 0); rect(ctx, sx + 1, sy + 1, 3, 2, 'rgba(0,0,0,.35)'); rect(ctx, sx, sy, 3, 2, '#8c8a78'); rect(ctx, sx, sy, 1, 1, '#b0ae9c'); }
    } else {
      if (v === 0) { ctx.strokeStyle = 'rgba(20,20,18,.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 6.5, y + 9.5); ctx.lineTo(x + 12.5, y + 14.5); ctx.lineTo(x + 11.5, y + 20.5); ctx.lineTo(x + 18.5, y + 25.5); ctx.moveTo(x + 12.5, y + 14.5); ctx.lineTo(x + 21.5, y + 12.5); ctx.stroke(); }
      if (v === 1) { paint(ctx, x + 7, y + 8, 17, 15, (px, py) => [...mix(ASPH[1], ASPH[0], pnoise(px, py, 4, 41) * 0.5), 1]); rect(ctx, x + 7, y + 8, 17, 1, 'rgba(255,255,255,.08)'); rect(ctx, x + 7, y + 22, 17, 1, 'rgba(0,0,0,.3)'); } // patch
      if (v === 2) paint(ctx, x + 4, y + 4, 24, 24, (px, py, i, j) => { const d = Math.hypot(i - 12, j - 11); return d < 10 ? [20, 20, 18, clamp((10 - d) / 10 * 0.5, 0, 0.45)] : null; }); // oil stain
    }
  }
  function crater(ctx, x, y, kind) {
    ground(ctx, x, y, kind);
    const rim = kind === 'asphalt' ? '#6b6a62' : kind === 'grass' ? '#6a6343' : '#c4b48a';
    const ring = (rad, jit, seed) => Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.2832, rr = rad + (hash(i, seed, 13) - 0.5) * jit; return [x + 16 + Math.cos(a) * rr, y + 16 + Math.sin(a) * rr]; });
    ctx.save(); ctx.filter = 'blur(1px)'; poly(ctx, ring(13, 4, 1), rim); ctx.restore();
    poly(ctx, ring(10, 3, 2), '#3a3122'); poly(ctx, ring(7, 2, 3), '#1f1b14');
    poly(ctx, ring(7, 2, 3).map(([a, b]) => [a + 2, b + 2]), '#2b251a');
    for (let i = 0; i < 6; i++) { const a = hash(i, 4, 5) * 6.28, d = 12 + hash(i, 5, 5) * 3; rect(ctx, x + 16 + Math.cos(a) * d, y + 16 + Math.sin(a) * d, 2, 2, rim); }
  }
  function rubble(ctx, x, y, kind) {
    ground(ctx, x, y, kind);
    for (let i = 0; i < 10; i++) {
      const sx = x + 4 + (hash(i, 1, 91) * 22 | 0), sy = y + 4 + (hash(i, 2, 91) * 22 | 0), w = 2 + (hash(i, 3, 91) * 4 | 0), h = 2 + (hash(i, 4, 91) * 3 | 0);
      rect(ctx, sx + 1, sy + 1, w, h, 'rgba(0,0,0,.4)'); rect(ctx, sx, sy, w, h, i % 2 ? '#5b4128' : '#9a9584'); rect(ctx, sx, sy, w, 1, i % 2 ? '#7a5838' : '#bcb8a6');
    }
  }
  function roadLine(ctx, x, y, vertical) {
    ground(ctx, x, y, 'asphalt');
    for (let k = 0; k < 2; k++) { const o = 4 + k * 16; if (vertical) { rect(ctx, x + 15, y + o, 2, 8, '#c9c6b4'); rect(ctx, x + 15, y + o + 7, 2, 1, '#9c9a8c'); } else { rect(ctx, x + o, y + 15, 8, 2, '#c9c6b4'); rect(ctx, x + o, y + 16, 8, 1, '#9c9a8c'); } }
  }
  function sandPatch(ctx, x, y) { // grass worn through to sand
    ground(ctx, x, y, 'grass');
    paint(ctx, x, y, T, T, (px, py, i, j) => { const d = Math.hypot(i - 16, j - 16) + (pnoise(px, py, 4, 51) - 0.5) * 8; return d < 12 ? [...groundPx('sand')(px, py), clamp((12 - d) / 3)] : null; });
  }

  // ---------- blocks (walls): one complete block per cell, transparent around it
  const WOOD = { face: hex('#6a4a2c'), dark: hex('#3c2918'), light: hex('#8a6540'), frame: hex('#53381f') };
  const CONC = { face: hex('#959886'), dark: hex('#5f6257'), light: hex('#b2b4a3'), groove: hex('#474940') };
  const blockShape = (c) => (col) => { const x = c.x, y = c.y; rect(c.ctx, x + 2, y + 2, 27, 27, col); };
  function bevelBox(ctx, x, y, w, h, face, light, dark, ink = '#16130d') {
    rect(ctx, x, y, w, h, ink);
    rect(ctx, x + 1, y + 1, w - 2, h - 2, `rgb(${dark})`);
    rect(ctx, x + 1, y + 1, w - 3, h - 3, `rgb(${light})`);
    rect(ctx, x + 2, y + 2, w - 4, h - 4, `rgb(${face})`);
  }
  // crate: heavy frame, three horizontal planks with grain, a centre batten; stage = damage 0..2
  function crate(ctx, x, y, stage = 0, seed = 0) {
    softShadow(ctx, (c) => rect(ctx, x + 2, y + 2, 27, 27, c), 2, 2, 1.5, 0.55);
    bevelBox(ctx, x + 2, y + 2, 27, 27, WOOD.frame, WOOD.light, WOOD.dark);
    paint(ctx, x + 5, y + 5, 21, 21, (px, py, i, j) => {
      const plank = Math.floor(j / 7), pj = j % 7;
      const grain = pnoise(px * 0.25 + plank * 7, py * 3, 4, 61 + plank) * 0.5 + hash(px, py, 62 + seed) * 0.25;
      let c = mix(WOOD.dark, WOOD.light, 0.35 + grain * 0.6);
      if (pj === 0) c = shade(c, 1.18); if (pj === 6) c = shade(WOOD.dark, 0.8);
      return c;
    });
    rect(ctx, x + 14, y + 5, 3, 21, `rgb(${WOOD.frame})`); rect(ctx, x + 14, y + 5, 1, 21, `rgb(${WOOD.light})`); rect(ctx, x + 16, y + 5, 1, 21, `rgb(${WOOD.dark})`);
    for (const [nx, ny] of [[4, 4], [26, 4], [4, 26], [26, 26]]) rect(ctx, x + nx, y + ny, 1, 1, '#1d1912');
    if (stage) {
      const holes = stage === 1 ? [[7, 12, 5, 3], [19, 19, 4, 3]] : [[6, 6, 7, 6], [18, 10, 7, 8], [9, 18, 6, 6]];
      for (const [hx, hy, w, h] of holes) { rect(ctx, x + hx, y + hy, w, h, '#120e09'); rect(ctx, x + hx, y + hy + h - 1, w, 1, `rgb(${WOOD.light})`); }
      ctx.strokeStyle = '#1a140c'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 9.5, y + 4.5); ctx.lineTo(x + 12.5, y + 11.5); ctx.lineTo(x + 10.5, y + 17.5); if (stage === 2) { ctx.moveTo(x + 24.5, y + 22.5); ctx.lineTo(x + 20.5, y + 26.5); } ctx.stroke();
    }
  }
  // concrete block: pale cast block, four recessed quarter panels
  function concrete(ctx, x, y, seed = 0) {
    softShadow(ctx, (c) => rect(ctx, x + 2, y + 2, 27, 27, c), 2, 2, 1.5, 0.55);
    rect(ctx, x + 2, y + 2, 27, 27, '#1a1a15');
    paint(ctx, x + 3, y + 3, 25, 25, (px, py, i, j) => {
      const n = pnoise(px, py, 4, 71 + seed) * 0.5 + hash(px, py, 72 + seed) * 0.3;
      let c = mix(CONC.dark, CONC.light, 0.45 + n * 0.45);
      const grime = pnoise(px, py, 8, 73 + seed); if (grime > 0.6) c = shade(c, 1 - (grime - 0.6) * 0.5);
      if (i === 0 || j === 0) c = mix(c, [255, 255, 245], 0.25); if (i === 24 || j === 24) c = shade(CONC.dark, 0.85);
      // recessed quarters: groove ring, shaded inner edge
      const q = (u) => (u >= 3 && u <= 10) || (u >= 14 && u <= 21);
      if (q(i) && q(j)) {
        const ui = i < 12 ? i - 3 : i - 14, uj = j < 12 ? j - 3 : j - 14;
        if (ui === 0 || uj === 0) c = shade(CONC.groove, 1); else if (ui === 7 || uj === 7) c = mix(c, [255, 255, 245], 0.2); else c = shade(c, 0.9);
      }
      return c;
    });
  }
  function hazardBox(ctx, x, y) { // explosive look: orange crate with black stripes (also the barrel sprite)
    softShadow(ctx, (c) => rect(ctx, x + 3, y + 3, 26, 26, c), 2, 2, 1.5, 0.55);
    rect(ctx, x + 3, y + 3, 26, 26, '#16130d');
    paint(ctx, x + 4, y + 4, 24, 24, (px, py, i, j) => {
      const stripe = mod(i + j, 10) < 5; const n = hash(px, py, 81) * 0.15;
      let c = stripe ? mix(hex('#b85a1e'), hex('#d97a35'), 0.4 + n) : mix(hex('#1d1a16'), hex('#2c2822'), n * 3);
      if (i === 0 || j === 0) c = mix(c, [255, 240, 210], 0.25); if (i === 23 || j === 23) c = shade(c, 0.6);
      return c;
    });
  }
  function hedgehog(ctx, x, y) { // anti-tank obstacle: three crossed steel beams
    const beam = (a, col, off = 0) => { ctx.save(); ctx.translate(x + 16 + off, y + 16 + off); ctx.rotate(a); rect(ctx, -12, -2, 24, 4, col); ctx.restore(); };
    ctx.save(); ctx.filter = 'blur(1.2px)'; ctx.globalAlpha = 0.5; for (const a of [0.785, -0.785]) beam(a, '#0b0c08', 3); ctx.restore();
    for (const a of [0.785, -0.785]) beam(a, '#1c1d1a');
    for (const a of [0.785, -0.785]) { ctx.save(); ctx.translate(x + 16, y + 16); ctx.rotate(a); rect(ctx, -11, -1, 22, 1, '#55574f'); ctx.restore(); }
    rect(ctx, x + 14, y + 14, 4, 4, '#2c2d29'); rect(ctx, x + 14, y + 14, 2, 1, '#6a6c62');
  }
  function bush(ctx, x, y, seed) {
    const leaves = Array.from({ length: 30 }, (_, i) => { const a = hash(i, seed, 1) * 6.28, d = Math.sqrt(hash(i, seed, 2)) * 10; return [x + 16 + Math.cos(a) * d, y + 16 + Math.sin(a) * d, 2.5 + hash(i, seed, 3) * 3]; });
    ctx.save(); ctx.filter = 'blur(1.5px)'; ctx.globalAlpha = 0.55; for (const [a, b, s] of leaves) disc(ctx, a + 3, b + 3, s + 1, '#0b0c08', 8); ctx.restore();
    for (const [a, b, s] of leaves) disc(ctx, a, b, s + 0.8, '#1c2310', 7);
    for (const [a, b, s] of leaves) disc(ctx, a, b, s, '#2f3a1c', 7);
    for (const [a, b, s] of leaves.slice(0, 20)) disc(ctx, a - 0.8, b - 0.8, s - 1.2, '#46532a', 6);
    for (const [a, b, s] of leaves.slice(0, 9)) disc(ctx, a - 1.4, b - 1.4, s - 2.4, '#5f6d3a', 5);
  }

  // ---------- water and ice (these join: mask = same terrain neighbour)
  function water(ctx, x, y, mask) {
    const U = mask & 1, R = mask & 2, D = mask & 4, L = mask & 8;
    ground(ctx, x, y, 'sand');
    paint(ctx, x, y, T, T, (px, py, i, j) => {
      const edge = Math.min(U ? 99 : j, D ? 99 : 31 - j, L ? 99 : i, R ? 99 : 31 - i);
      if (edge < 3) return edge < 1 ? [...hex('#7d6f4c'), 0.9] : [...hex('#5e5537'), 1];
      const n = pnoise(px, py, 8, 91) * 0.6 + pnoise(px, py, 4, 92) * 0.4, rip = pnoise(px, py * 3, 8, 93);
      let c = mix(hex('#23363a'), hex('#3a5458'), n); if (edge < 6) c = mix(c, hex('#4a5a48'), (6 - edge) / 6 * 0.6);
      if (rip > 0.72 && py % 5 === 0) c = mix(c, hex('#7f9a96'), 0.5);
      return c;
    });
  }
  function ice(ctx, x, y, mask) {
    const U = mask & 1, R = mask & 2, D = mask & 4, L = mask & 8;
    ground(ctx, x, y, 'sand');
    paint(ctx, x, y, T, T, (px, py, i, j) => {
      const edge = Math.min(U ? 99 : j, D ? 99 : 31 - j, L ? 99 : i, R ? 99 : 31 - i);
      if (edge < 2) return [...hex('#e1e8e6'), 0.85];
      const n = pnoise(px, py, 8, 101) * 0.6 + hash(px, py, 102) * 0.15;
      return mix(hex('#8ea3a6'), hex('#c3d1d1'), n + (edge < 4 ? 0.2 : 0));
    });
    ctx.strokeStyle = 'rgba(70,92,96,.75)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 7.5, y + 10.5); ctx.lineTo(x + 14.5, y + 15.5); ctx.lineTo(x + 13.5, y + 23.5); ctx.moveTo(x + 14.5, y + 15.5); ctx.lineTo(x + 23.5, y + 13.5); ctx.stroke();
  }

  // ---------- tanks: metal models lit like the blocks; team disc under the hull
  const METAL = { base: hex('#7a7c74'), light: hex('#a4a69d'), dark: hex('#43453f'), deep: hex('#262723') };
  const TEAM = { player: '#e0a83a', ally: '#e0a83a', enemy: '#c83a28', heavy: '#c83a28' };
  const PAINT = { player: hex('#8a7442'), ally: hex('#868058'), enemy: hex('#7d4a3c'), heavy: hex('#6a3c31') }; // paint over the metal, kept dull
  const TYPES = {
    player: { tracks: [4, 22], tw: 6, ty: [3, 29], body: [9, 6, 14, 21], turret: cham(9, 10, 14, 13, 3), gun: [2, 11], hatch: [17, 16] },
    ally: { tracks: [6, 21], tw: 5, ty: [6, 27], body: [10, 8, 12, 17], turret: cham(11, 11, 10, 10, 2), gun: [2, 8], hatch: [16, 16] },
    enemy: { tracks: [4, 22], tw: 6, ty: [3, 29], body: [9, 5, 14, 22], turret: [[12, 9], [20, 9], [24, 14], [24, 22], [8, 22], [8, 14]], gun: [2, 9], hatch: [12, 16] },
    heavy: { tracks: [2, 23], tw: 7, ty: [1, 31], body: [8, 3, 16, 27], turret: cham(8, 8, 16, 17, [4, 4, 2, 2]), gun: [4, 12], hatch: [18, 17] },
  };
  const metalPx = (tint, k = 1) => (px, py, i, j, w, h) => {
    const n = hash(px, py, 111) * 0.12 + pnoise(px, py, 4, 112) * 0.1;
    let c = mix(METAL.dark, METAL.light, 0.35 + n);
    c = mix(c, tint, 0.55);
    return shade(c, k);
  };
  function teamDisc(ctx, type) {
    const col = TEAM[type];
    ctx.save(); ctx.globalAlpha = 0.3; disc(ctx, 16, 16, 15, col, 32); ctx.restore();
    ctx.save(); ctx.globalAlpha = 0.7; ctx.strokeStyle = '#120f0a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(16, 16, 15.5, 0, 6.2832); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(16, 16, 14.2, 0, 6.2832); ctx.stroke(); ctx.restore();
  }
  function hull(ctx, type, frame) {
    const t = TYPES[type];
    teamDisc(ctx, type);
    const [bx, by, bw, bh] = t.body;
    softShadow(ctx, (c) => { rect(ctx, t.tracks[0], t.ty[0], t.tracks[1] + t.tw - t.tracks[0], t.ty[1] - t.ty[0], c); }, 2, 2, 1.5, 0.5);
    for (const tx of t.tracks) {
      rect(ctx, tx, t.ty[0], t.tw, t.ty[1] - t.ty[0], '#121310');
      for (let yy = t.ty[0] + 1; yy < t.ty[1] - 1; yy++) {
        const link = mod(yy - t.ty[0] + (frame ? 1 : 0), 3);
        rect(ctx, tx + 1, yy, t.tw - 2, 1, link === 0 ? '#1d1e1a' : link === 1 ? '#4a4b45' : '#35362f');
      }
      rect(ctx, tx + 1, t.ty[0] + 1, 1, t.ty[1] - t.ty[0] - 2, 'rgba(255,255,255,.1)');
    }
    // hull: sloped front plate, deck, engine grille
    rect(ctx, bx - 1, by - 1, bw + 2, bh + 2, '#121310');
    paint(ctx, bx, by, bw, bh, (px, py, i, j) => {
      let c = metalPx(PAINT[type])(px, py);
      if (j < 4) c = shade(c, 1.15 - j * 0.03); // front plate catches light
      if (i === 0 || j === 0) c = mix(c, [255, 255, 245], 0.3); if (i === bw - 1 || j === bh - 1) c = shade(c, 0.6);
      if (j === 4) c = shade(c, 0.7);
      if (j >= bh - 6 && j < bh - 1 && i > 1 && i < bw - 2 && j % 2 === 0) c = shade(c, 0.55);
      return c;
    });
    // track guards (fenders) over the inner edge of each track, and exhausts at the rear
    for (const tx of t.tracks) { const fx = tx < 16 ? tx + t.tw - 2 : tx; rect(ctx, fx, t.ty[0] + 2, 2, t.ty[1] - t.ty[0] - 4, `rgb(${shade(mix(METAL.dark, PAINT[type], 0.5), 1)})`); rect(ctx, fx, t.ty[0] + 2, 1, t.ty[1] - t.ty[0] - 4, 'rgba(255,255,240,.18)'); }
    rect(ctx, bx + 2, by + bh - 1, 3, 2, '#121310'); rect(ctx, bx + bw - 5, by + bh - 1, 3, 2, '#121310');
    if (type === 'heavy') { rect(ctx, bx + 1, by + 7, 2, 12, 'rgba(0,0,0,.35)'); rect(ctx, bx + bw - 3, by + 7, 2, 12, 'rgba(0,0,0,.35)'); }
  }
  function turret(ctx, type) {
    const t = TYPES[type], [gw, gl] = t.gun, top = Math.min(...t.turret.map((p) => p[1]));
    const gx = 16 - gw / 2, gy = top + 1 - gl;
    softShadow(ctx, (c) => { poly(ctx, t.turret, c); rect(ctx, gx, gy, gw, gl, c); }, 2, 2, 1.2, 0.5);
    rect(ctx, gx - 1, gy - 1, gw + 2, gl + 3, '#121310');
    paint(ctx, gx, gy, gw, gl + 1, (px, py, i) => (i === 0 ? METAL.light : METAL.dark));
    if (type === 'heavy') { rect(ctx, gx - 2, gy - 1, gw + 4, 4, '#121310'); rect(ctx, gx - 1, gy, gw + 2, 2, `rgb(${METAL.dark})`); }
    else rect(ctx, gx, gy, gw, 1, `rgb(${METAL.deep})`);
    poly(ctx, t.turret, '#121310');
    const inner = t.turret.map(([a, b]) => [a + Math.sign(16 - a), b + Math.sign(16.5 - b)]);
    const xs = inner.map((p) => p[0]), ys = inner.map((p) => p[1]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
    const inside = (px, py) => { let ins = false; for (let i = 0, j = inner.length - 1; i < inner.length; j = i++) { const [xi, yi] = inner[i], [xj, yj] = inner[j]; if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) ins = !ins; } return ins; };
    paint(ctx, x0, y0, w, h, (px, py, i, j) => { if (!inside(x0 + i + 0.5, y0 + j + 0.5)) return null; const c = metalPx(PAINT[type], 1.08)(px, py); const lit = (w - i) / w * 0.5 + (h - j) / h * 0.5; return shade(c, 0.75 + lit * 0.45); });
    const [hx, hy] = t.hatch; rect(ctx, hx - 2, hy - 2, 5, 5, '#121310'); rect(ctx, hx - 1, hy - 1, 3, 3, `rgb(${METAL.dark})`); rect(ctx, hx - 1, hy - 1, 2, 1, `rgb(${METAL.light})`);
    rect(ctx, x0 + 1, y0 + h - 3, 4, 1, TEAM[type]); // team stripe on the turret
  }
  const tankShadow = (ctx) => softShadow(ctx, (c) => rect(ctx, 4, 3, 24, 26, c), 2, 2, 2, 0.45);

  // ---------- props and pads
  function emplacement(ctx) { // fixed gun's concrete pad: a low concrete block, chamfered, sandbags left out
    softShadow(ctx, (c) => poly(ctx, cham(2, 2, 28, 28, 6), c), 2, 2, 1.5, 0.5);
    poly(ctx, cham(2, 2, 28, 28, 6), '#1a1a15');
    const inner = cham(3, 3, 26, 26, 5);
    ctx.save(); ctx.beginPath(); inner.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); ctx.clip();
    for (let j = 3; j < 29; j++) for (let i = 3; i < 29; i++) { const n = pnoise(i, j, 4, 121) * 0.5 + hash(i, j, 122) * 0.3; const c = mix(CONC.dark, CONC.light, 0.3 + n * 0.4); ctx.fillStyle = `rgb(${c})`; ctx.fillRect(i, j, 1, 1); }
    ctx.restore();
    poly(ctx, cham(7, 7, 18, 18, 4), '#3b3c34'); poly(ctx, cham(8, 8, 16, 16, 3), '#5c5e54');
    teamRing(ctx, '#b23a2a');
  }
  function teamRing(ctx, col) { ctx.save(); ctx.globalAlpha = 0.8; ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.strokeRect(1.5, 1.5, 29, 29); ctx.restore(); }
  function doorBlock(ctx, vertical, open) {
    if (open) { // door slid away: steel rails left in the floor, dim teal lamps
      if (!vertical) { rect(ctx, 0, 3, 32, 2, '#2a2b27'); rect(ctx, 0, 27, 32, 2, '#2a2b27'); rect(ctx, 0, 3, 32, 1, '#5d5f57'); rect(ctx, 0, 27, 32, 1, '#5d5f57'); rect(ctx, 1, 1, 3, 2, '#2f6660'); rect(ctx, 28, 1, 3, 2, '#2f6660'); }
      else { rect(ctx, 3, 0, 2, 32, '#2a2b27'); rect(ctx, 27, 0, 2, 32, '#2a2b27'); rect(ctx, 3, 0, 1, 32, '#5d5f57'); rect(ctx, 27, 0, 1, 32, '#5d5f57'); rect(ctx, 1, 1, 2, 3, '#2f6660'); rect(ctx, 1, 28, 2, 3, '#2f6660'); }
      return;
    }
    softShadow(ctx, (c) => rect(ctx, 1, 1, 30, 30, c), 2, 2, 1.5, 0.5);
    rect(ctx, 1, 1, 30, 30, '#16130d');
    paint(ctx, 2, 2, 28, 28, (px, py, i, j) => {
      const along = vertical ? i : j; const n = hash(px, py, 131) * 0.12;
      let c = mix(hex('#4c5254'), hex('#7a8285'), 0.45 + n + (mod(along, 6) === 0 ? -0.3 : mod(along, 6) === 1 ? 0.2 : 0));
      if (i === 0 || j === 0) c = mix(c, [255, 255, 245], 0.2); if (i === 27 || j === 27) c = shade(c, 0.6);
      return c;
    });
    rect(ctx, 12, 12, 8, 8, '#16130d'); rect(ctx, 13, 13, 6, 6, '#2f6660'); rect(ctx, 14, 14, 4, 4, '#4fa39b'); rect(ctx, 14, 14, 2, 2, '#9ee0d6');
  }
  function switchPlate(ctx, on) {
    softShadow(ctx, (c) => rect(ctx, 5, 5, 22, 22, c), 1, 1, 1, 0.5);
    rect(ctx, 5, 5, 22, 22, '#16130d');
    paint(ctx, 6, 6, 20, 20, (px, py, i, j) => { let c = mix(hex('#4a4c46'), hex('#6e7068'), 0.4 + hash(px, py, 141) * 0.2); if (i === 0 || j === 0) c = shade(c, 1.3); if (i === 19 || j === 19) c = shade(c, 0.6); return c; });
    for (const [a, b] of [[7, 7], [24, 7], [7, 24], [24, 24]]) rect(ctx, a, b, 1, 1, '#1d1e1a');
    rect(ctx, 11, 11, 10, 10, '#16130d'); rect(ctx, 12, 12, 8, 8, on ? '#4fa39b' : '#2c3f3d');
    if (on) { rect(ctx, 12, 12, 8, 1, '#9ee0d6'); rect(ctx, 14, 14, 4, 4, '#bff0e8'); } else rect(ctx, 14, 14, 4, 4, '#3b5553');
  }
  function exitPad(ctx) { // painted teal marking on the ground: corner brackets and an arrow
    const paintMark = (pts) => { poly(ctx, pts.map(([a, b]) => [a + 1, b + 1]), 'rgba(0,0,0,.3)'); poly(ctx, pts, 'rgba(79,163,155,.92)'); };
    for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const ox = sx ? 30 : 2, oy = sy ? 30 : 2, dx = sx ? -1 : 1, dy = sy ? -1 : 1;
      paintMark([[ox, oy], [ox + dx * 8, oy], [ox + dx * 8, oy + dy * 2], [ox + dx * 2, oy + dy * 2], [ox + dx * 2, oy + dy * 8], [ox, oy + dy * 8]]);
    }
    paintMark([[16, 7], [23, 15], [19, 15], [19, 24], [13, 24], [13, 15], [9, 15]]);
    paint(ctx, 0, 0, 32, 32, (px, py) => (hash(px, py, 151) > 0.85 ? [0, 0, 0, 0.12] : null)); // worn paint
  }
  function mine(ctx, side, lit) {
    const col = side === 'player' ? '#c89b3c' : '#b23a2a', glow = side === 'player' ? '#f4d78a' : '#f28a78';
    softShadow(ctx, (c) => disc(ctx, 16, 16, 8, c, 8), 1.5, 1.5, 1, 0.55);
    disc(ctx, 16, 16, 8.5, '#121310', 8); disc(ctx, 16, 16, 7.5, '#3d3f36', 8); disc(ctx, 15.4, 15.4, 6.5, '#575a4e', 8); disc(ctx, 16, 16, 6, '#46483f', 8);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832 + 0.39; rect(ctx, 16 + Math.cos(a) * 6 - 0.5, 16 + Math.sin(a) * 6 - 0.5, 1, 1, '#22231e'); }
    rect(ctx, 13, 13, 6, 6, '#121310'); rect(ctx, 14, 14, 4, 4, lit ? glow : col);
    if (lit) { ctx.save(); ctx.globalAlpha = 0.35; disc(ctx, 16, 16, 6, glow, 12); ctx.restore(); }
  }
  function shot(ctx, w, col) { poly(ctx, [[w / 2, 0], [w / 2 + 2, 2], [w / 2 + 2, w], [w / 2 - 2, w], [w / 2 - 2, 2]], '#121310'); poly(ctx, [[w / 2, 1], [w / 2 + 1, 2], [w / 2 + 1, w - 1], [w / 2 - 1, w - 1], [w / 2 - 1, 2]], col); }
  function bigShell(ctx) { poly(ctx, [[6, 0], [9, 3], [9, 12], [3, 12], [3, 3]], '#121310'); poly(ctx, [[6, 1], [8, 3], [8, 11], [4, 11], [4, 3]], '#c8682a'); rect(ctx, 4, 3, 1, 8, '#e08a45'); rect(ctx, 4, 8, 4, 1, '#121310'); }
  function boom(ctx, cx, cy, f) {
    const blob = (r, jit, seed, c, blur = 0) => { ctx.save(); if (blur) ctx.filter = `blur(${blur}px)`; poly(ctx, Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 6.2832, rr = r * (1 + (hash(i, seed, 7) - 0.5) * jit); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; }), c); ctx.restore(); };
    const s = [0.5, 0.82, 1, 1.06, 1.12, 1.16][f], a = [1, 1, 0.95, 0.85, 0.6, 0.3][f];
    ctx.globalAlpha = a;
    blob(40 * s, 0.35, f + 1, f < 3 ? 'rgba(30,26,20,.7)' : 'rgba(50,48,42,.75)', 3);
    if (f < 4) blob(31 * s, 0.45, f + 11, f < 3 ? '#8e4719' : '#4a4640', 2);
    if (f < 3) { blob(24 * s, 0.45, f + 21, '#c8682a', 1.5); blob(15 * s, 0.5, f + 31, '#f0b050', 1); }
    if (f < 2) blob(7 * s, 0.5, f + 41, '#fff2c8', 1);
    if (f >= 2) for (let k = 0; k < 6; k++) { const ang = hash(k, f, 3) * 6.28, d = 14 * s; ctx.save(); ctx.translate(Math.cos(ang) * d, Math.sin(ang) * d); blob(10 * s, 0.6, f * 10 + k, 'rgba(70,68,60,.55)', 2); ctx.restore(); }
    ctx.globalAlpha = 1;
  }

  // ---------- export
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const out = {};
  const COLS = 8, ROWS = 12, TS = cv(COLS * T, ROWS * T), g = TS.getContext('2d', { willReadFrequently: true });
  const at = (i) => [(i % COLS) * T, Math.floor(i / COLS) * T];
  const put = (i, fn) => { const [x, y] = at(i); g.save(); g.beginPath(); g.rect(x, y, T, T); g.clip(); fn(x, y); g.restore(); };
  put(0, (x, y) => ground(g, x, y, 'sand'));
  put(1, (x, y) => crate(g, x, y));
  put(2, (x, y) => concrete(g, x, y));
  for (let v = 0; v < 3; v++) put(3 + v, (x, y) => variant(g, x, y, 'sand', v));
  put(6, (x, y) => rubble(g, x, y, 'sand'));
  put(7, (x, y) => crater(g, x, y, 'sand'));
  for (let m = 0; m < 16; m++) put(8 + m, (x, y) => concrete(g, x, y, m % 3));
  for (let m = 0; m < 16; m++) put(24 + m, (x, y) => crate(g, x, y, 0, m % 3));
  put(40, (x, y) => crate(g, x, y, 1));
  put(41, (x, y) => crate(g, x, y, 2));
  put(42, (x, y) => { ground(g, x, y, 'sand'); bush(g, x, y, 1); });
  put(43, (x, y) => { ground(g, x, y, 'sand'); bush(g, x, y, 2); });
  put(44, (x, y) => { ground(g, x, y, 'sand'); hedgehog(g, x, y); });
  put(45, (x, y) => hazardBox(g, x, y));
  for (let m = 0; m < 16; m++) put(48 + m, (x, y) => water(g, x, y, m));
  for (let m = 0; m < 16; m++) put(64 + m, (x, y) => ice(g, x, y, m));
  put(80, (x, y) => ground(g, x, y, 'grass'));
  for (let v = 0; v < 3; v++) put(81 + v, (x, y) => variant(g, x, y, 'grass', v));
  put(84, (x, y) => ground(g, x, y, 'asphalt'));
  for (let v = 0; v < 3; v++) put(85 + v, (x, y) => variant(g, x, y, 'asphalt', v));
  put(88, (x, y) => crater(g, x, y, 'grass'));
  put(89, (x, y) => crater(g, x, y, 'asphalt'));
  put(90, (x, y) => rubble(g, x, y, 'grass'));
  put(91, (x, y) => roadLine(g, x, y, false));
  put(92, (x, y) => roadLine(g, x, y, true));
  put(93, (x, y) => sandPatch(g, x, y));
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
  spr('barrel', T, T, (c) => hazardBox(c, 0, 0));
  spr('door-closed', T, T, (c) => doorBlock(c, false, false));
  spr('door-closed-v', T, T, (c) => doorBlock(c, true, false));
  spr('door-open', T, T, (c) => doorBlock(c, false, true));
  spr('switch-off', T, T, (c) => switchPlate(c, false));
  spr('switch-on', T, T, (c) => switchPlate(c, true));
  spr('exit', T, T, exitPad);
  spr('mine', T, T, (c) => mine(c, 'player', false));
  spr('mine-lit', T, T, (c) => mine(c, 'player', true));
  spr('enemy-mine', T, T, (c) => mine(c, 'enemy', false));
  spr('enemy-mine-lit', T, T, (c) => mine(c, 'enemy', true));
  spr('bullet', 8, 8, (c) => shot(c, 8, '#e0c070'));
  spr('enemy-bullet', 8, 8, (c) => shot(c, 8, '#e07a64'));
  spr('shell', 12, 12, bigShell);
  spr('blast', 96, 96, (c) => boom(c, 48, 48, 1));
  spr('blast-sheet', 96 * 6, 96, (c) => { for (let f = 0; f < 6; f++) boom(c, 48 + f * 96, 48, f); });
  window.__ART = out;
})();

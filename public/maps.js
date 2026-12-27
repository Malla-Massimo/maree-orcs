// Générateur de cartes : chaque niveau est décrit en quelques paramètres, puis transformé en terrain (murs, îlots, plateaux, décor).
'use strict';
const THEMES = {
  prairie: { g: '#86c931', g2: '#9ddb45', gd: '#4c8a1c', d: '#ecd090', d2: '#cfa765', cl: '#94735a', cl2: '#6d5240', tree: 'leaf', t1: '#4fae35', t2: '#2f7f2a', fl: ['#ffffff', '#ffd23e', '#ff6b4a'] },
  automne: { g: '#c9b23a', g2: '#dcc855', gd: '#85701a', d: '#e2bd88', d2: '#bb8b55', cl: '#8a6a55', cl2: '#604536', tree: 'leaf', t1: '#e8822c', t2: '#b3501b', fl: ['#ff6b4a', '#fff1a0', '#c93f2b'] },
  desert:  { g: '#e3b45c', g2: '#efc878', gd: '#a97732', d: '#f7e3b2', d2: '#dcbd82', cl: '#c4804a', cl2: '#8e5330', tree: 'cactus', t1: '#5fae5a', t2: '#38803d', fl: ['#ff7fae', '#ffffff'] },
  marais:  { g: '#6f9a4a', g2: '#82b058', gd: '#3d5f2b', d: '#a99a72', d2: '#7f7250', cl: '#6a6350', cl2: '#474235', tree: 'willow', t1: '#5a8f55', t2: '#355f3f', fl: ['#c79bff', '#e8ffb0'] },
  neige:   { g: '#e4f1f8', g2: '#ffffff', gd: '#8fb4cc', d: '#bccbd8', d2: '#93a8ba', cl: '#8b9bab', cl2: '#5f7081', tree: 'pine', t1: '#4f9a86', t2: '#2f6d63', snow: 1, fl: ['#8fd0ff', '#ffffff'] },
  citadelle: { g: '#7fbf4a', g2: '#95d25f', gd: '#477f2a', d: '#cfc8b8', d2: '#a39a88', cl: '#9a958c', cl2: '#6a665f', tree: 'leaf', t1: '#4fae35', t2: '#2f7f2a', fl: ['#ff6b4a', '#ffffff', '#ffd23e'] },
  tombes:  { g: '#6c6f8f', g2: '#7f83a6', gd: '#3b3d57', d: '#a8a0ab', d2: '#7d7482', cl: '#5a5668', cl2: '#393546', tree: 'dead', t1: '#4b4358', t2: '#322c3e', fl: ['#9dffb0', '#cbb8ff'] },
  volcan:  { g: '#5b4a4a', g2: '#6e5a58', gd: '#2d2222', d: '#c98a5a', d2: '#8f4f30', cl: '#4a3836', cl2: '#2a1d1c', tree: 'spike', t1: '#3d3032', t2: '#ff6a1f', fl: ['#ff8a2a', '#ffcf3e'] },
  cristal: { g: '#8f6fd0', g2: '#a688e6', gd: '#54388f', d: '#e0d2f5', d2: '#b49cd8', cl: '#6f55b5', cl2: '#463079', tree: 'crystal', t1: '#7ff0ff', t2: '#3fa8dc', fl: ['#7ff0ff', '#ffb3f0'] },
};
// diff : 1 à 5. hp/n = résistance et nombre des orcs, gap = espacement des îlots (petit = plus de passages).
const LEVELS = [
  { id: 'vallon',   name: 'Le Vallon',          theme: 'prairie',  w: 2600, h: 1500, lay: 'ilots',    gap: 300, caves: 2, gates: 2, diff: 1, hp: 0.76, n: 1, gold: 560, waves: 15 },
  { id: 'terrasses',name: 'Les Terrasses',      theme: 'automne',  w: 3000, h: 1700, lay: 'couloirs', gap: 215, caves: 2, gates: 3, diff: 1, hp: 0.76, n: 1, gold: 560, waves: 15 },
  { id: 'dunes',    name: 'Les Dunes',          theme: 'desert',   w: 3200, h: 1800, lay: 'ilots',    gap: 250, caves: 3, gates: 3, diff: 2, hp: 1, n: 1.05, gold: 600, waves: 20 },
  { id: 'marais',   name: 'Le Marais',          theme: 'marais',   w: 3400, h: 1900, lay: 'delta',    gap: 330, caves: 3, gates: 3, diff: 2, hp: 1, n: 1.1, gold: 600, waves: 20 },
  { id: 'citadelle',name: 'La Citadelle',       theme: 'citadelle',w: 3400, h: 2300, lay: 'anneaux',  gap: 250, caves: 4, gates: 4, diff: 3, hp: 0.9, n: 1.1, gold: 950, waves: 20 },
  { id: 'col',      name: 'Le Col gelé',        theme: 'neige',    w: 3700, h: 2100, lay: 'dedale',   gap: 270, caves: 3, gates: 3, diff: 3, hp: 0.7, n: 0.85, gold: 1000, waves: 20 },
  { id: 'tombes',   name: 'Les Mille Tombes',   theme: 'tombes',   w: 4000, h: 2250, lay: 'ilots',    gap: 225, caves: 4, gates: 4, diff: 4, hp: 0.8, n: 1.2, gold: 1000, waves: 20 },
  { id: 'volcan',   name: 'Le Volcan',          theme: 'volcan',   w: 4200, h: 2400, lay: 'couloirs', gap: 225, caves: 4, gates: 4, diff: 4, hp: 0.64, n: 1.25, gold: 1200, waves: 25 },
  { id: 'cristal',  name: 'La Mer de cristal',  theme: 'cristal',  w: 4600, h: 2600, lay: 'dedale',   gap: 250, caves: 5, gates: 5, diff: 5, hp: 0.85, n: 1.3, gold: 1700, waves: 25 },
  { id: 'siege',    name: 'Le Grand Siège',     theme: 'tombes',   w: 4800, h: 2700, lay: 'anneaux',  gap: 235, caves: 6, gates: 6, diff: 5, hp: 0.46, n: 1.2, gold: 1800, waves: 30 },
];
const DIFFS = ['', 'Facile', 'Normal', 'Difficile', 'Très difficile', 'Cauchemar'];

function seeded(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// tail : forme de goutte, l'arrière effilé dans le sens du courant
function blobPoly(r, cx, cy, rx, ry, rot = 0, rough = 1, tail = 0) {
  const n = Math.max(22, Math.round((rx + ry) * 3.14 / 17)), p = [], h = [2, 3, 4, 5].map(k => [k, (.11 / Math.sqrt(k - 1)) * rough * (r() * .8 + .3), r() * 6.283]), c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832; let q = 1; for (const [k, m, f] of h) q += m * Math.sin(k * a + f); const e = Math.pow(Math.pow(Math.abs(Math.cos(a)), 2.5) + Math.pow(Math.abs(Math.sin(a)), 2.5), -.4), x = Math.cos(a) * rx * q * e, y = Math.sin(a) * ry * q * e * (1 - tail * Math.cos(a)); p.push([cx + x * c - y * s, cy + x * s + y * c]); }
  return p;
}
function arcPoly(cx, cy, r0, r1, a0, a1, r, sq) {
  const p = [], n = Math.max(5, Math.round((a1 - a0) * r1 / 34)), w = [r() * 6, r() * 6], q = (rr, a, k) => { rr += Math.sin(a * 7 + w[k]) * 7; return [cx + Math.cos(a) * rr * sq, cy + Math.sin(a) * rr]; };
  for (let i = 0; i <= n; i++) p.push(q(r1, a0 + (a1 - a0) * i / n, 0)); for (let i = n; i >= 0; i--) p.push(q(r0, a0 + (a1 - a0) * i / n, 1));
  let o = p; for (let k = 0; k < 2; k++) { const m = []; for (let i = 0; i < o.length; i++) { const A = o[i], B = o[(i + 1) % o.length]; m.push([A[0] * .75 + B[0] * .25, A[1] * .75 + B[1] * .25], [A[0] * .25 + B[0] * .75, A[1] * .25 + B[1] * .75]); } o = m; } return o;
}
function fillPoly(M, W, H, sc, poly, v) {
  let y0 = 1e9, y1 = -1e9; for (const p of poly) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  for (let y = Math.max(0, Math.floor(y0 / sc)); y <= Math.min(H - 1, Math.ceil(y1 / sc)); y++) {
    const xs = [], Y = y * sc + .01; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > Y) !== (b[1] > Y)) xs.push(a[0] + (Y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
    xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.ceil(xs[k] / sc)), e = Math.min(W - 1, Math.floor(xs[k + 1] / sc)); x <= e; x++) M[y * W + x] = v;
  }
}
// distance euclidienne exacte à la première case où M vaut 0
function edt(M, W, H) {
  const f = new Float32Array(W * H), n = Math.max(W, H), d = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1), g = new Float32Array(n);
  for (let i = 0; i < f.length; i++) f[i] = M[i] ? 1e9 : 0;
  const line = (o, st, len) => { for (let i = 0; i < len; i++) g[i] = f[o + i * st]; let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let q = 1; q < len; q++) { let s; for (;;) { s = ((g[q] + q * q) - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); if (s <= z[k] && k > 0) k--; else break; } if (s > z[k]) { k++; } v[k] = q; z[k] = s; z[k + 1] = 1e20; }
    k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + g[v[k]]; } for (let i = 0; i < len; i++) f[o + i * st] = d[i]; };
  for (let x = 0; x < W; x++) line(x, W, H); for (let y = 0; y < H; y++) line(y * W, 1, W);
  for (let i = 0; i < f.length; i++) f[i] = Math.sqrt(f[i]); return f;
}

function buildLevel(L) {
  let seed = 7; for (const ch of L.id) seed = seed * 31 + ch.charCodeAt(0) | 0;
  const r = seeded(seed), { w, h, gap } = L, m = 170, isl = [], caves = [], gates = [], ring = L.lay === 'anneaux';
  const cx = w / 2, cy = h / 2, add = (poly, x, y, R, kind) => isl.push({ poly, x, y, R, kind });
  // Les cartes sont des lits de rivière : tout ondule ensemble (méandres), la vallée s'ouvre en bassins et se resserre en goulets.
  const amp = ring ? 0 : h * .07, my = m + amp * .7, lam = w * (.42 + r() * .12), lam2 = w * (.3 + r() * .08), f1 = r() * 6.283, f2 = r() * 6.283, sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const warp = (x, y) => { const e = sm((x - m - 100) / 420) * sm((w - m - 100 - x) / 420); return [x, cy + (y - cy) * (1 - .15 * e * (.5 + .5 * Math.sin(x / lam2 * 6.283 + f2))) + amp * e * Math.sin(x / lam * 6.283 + f1)]; };
  const safe = ring ? 520 : Math.max(560, Math.min(820, w * .2));   // pas de tours près des grottes : la horde a le temps de se former
  // contour de la zone de marche
  const region = []; { const P = 2 * (w + h - 2 * m - 2 * my), n = Math.round(P / 60), ph = [r() * 6, r() * 6]; for (let i = 0; i < n; i++) { let s = i / n * P; const o = Math.sin(i * .41 + ph[0]) * 15 + Math.sin(i * .93 + ph[1]) * 10, a = w - 2 * m, b = h - 2 * my; region.push(warp(...(s < a ? [m + s, my + o] : (s -= a) < b ? [w - m + o, my + s] : (s -= b) < a ? [w - m - s, h - my + o] : [m + o, h - my - (s - a)]))); } }
  if (ring) {
    const R = 205; add(blobPoly(r, cx, cy, R, R, 0, .12), cx, cy, R, 'castle');
    for (let i = 0; i < L.gates; i++) { const a = i / L.gates * 6.2832 + .3; gates.push({ x: cx + Math.cos(a) * (R + 14), y: cy + Math.sin(a) * (R + 14), a }); }
    const sq = (w / h) * .9, max = Math.hypot(cx, cy);
    for (let R0 = R + 95, k = 0; R0 < max; R0 += gap * .62 + 88, k++) { const th = gap * .62, n = Math.max(4, Math.round(R0 * 6.28 / (gap * 1.75))), o = r() * 6; for (let i = 0; i < n; i++) { const a0 = o + i / n * 6.2832 + 48 / R0, a1 = o + (i + 1) / n * 6.2832 - 48 / R0, am = (a0 + a1) / 2, s2 = 1 + (sq - 1) * Math.min(1, k / 3), x = cx + Math.cos(am) * (R0 + th / 2) * s2, y = cy + Math.sin(am) * (R0 + th / 2); if (x > m - 40 && y > m - 40 && x < w - m + 40 && y < h - m + 40) add(arcPoly(cx, cy, R0, R0 + th, a0, a1, r, s2), x, y, th * .5, 'isl'); } }
    const spots = L.caves === 4 ? [[0, .5], [1, .5], [.5, 0], [.5, 1]] : [[0, .22], [0, .8], [1, .22], [1, .8], [.5, 0], [.5, 1]];
    for (const [a, b] of spots) caves.push({ x: a === 0 ? m - 30 : a === 1 ? w - m + 30 : w * a, y: b === 0 ? m - 30 : b === 1 ? h - m + 30 : h * b, dx: a === 0 ? 1 : a === 1 ? -1 : 0, dy: a === 0 || a === 1 ? 0 : b === 0 ? 1 : -1 });
  } else {
    for (let i = 0; i < L.caves; i++) caves.push({ x: m - 30, y: Math.max(my + 70, Math.min(h - my - 70, h * (i + .5) / L.caves + (r() - .5) * 90)), dx: 1, dy: 0 });
    for (let i = 0; i < L.gates; i++) gates.push({ x: w - m + 34, y: Math.max(my + 70, Math.min(h - my - 70, h * (i + .5) / L.gates + (r() - .5) * 70)), a: Math.PI });
    const x0 = m + 150, x1 = w - m - 150, y0 = my, y1 = h - my;
    if (L.lay === 'couloirs') { const rows = Math.round((y1 - y0) / gap), gy = (y1 - y0) / rows; for (let j = 0; j < rows; j++) { let x = x0 - (j % 2) * 160 + r() * 80; while (x < x1 - 40) { const len = Math.min(gap * (1.5 + r() * 1.7), x1 + 100 - x), X = x + len / 2; add(blobPoly(r, X, y0 + (j + .5) * gy + (r() - .5) * 22, len / 2, gy * .5 - 42, (r() - .5) * .06, .7, .16), X, y0 + (j + .5) * gy, gy * .5 - 40, 'isl'); x += len + 84; } } }
    else if (L.lay === 'dedale') { const nx = Math.round((x1 - x0) / gap), ny = Math.round((y1 - y0) / gap), sx = (x1 - x0) / nx, sy = (y1 - y0) / ny; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const v = (i + j) % 2, X = x0 + (i + .5) * sx, Y = y0 + (j + .5) * sy; add(blobPoly(r, X + (r() - .5) * 16, Y + (r() - .5) * 16, v ? sx * .27 : sx * .56, v ? sy * .54 : sy * .25, (r() - .5) * .3, .8, v ? 0 : .18), X, Y, Math.min(sx, sy) * .28, 'isl'); } }
    else { const gy = gap * .88, ny = Math.round((y1 - y0) / gy), sy = (y1 - y0) / ny; for (let j = 0; j < ny; j++) for (let x = x0 + (j % 2) * gap * .62; x < x1 + 40; x += gap * 1.24) { const big = L.lay === 'delta' ? .62 + r() * .62 : .86 + r() * .3, X = x + (r() - .5) * gap * .2, Y = y0 + (j + .5) * sy + (r() - .5) * sy * .16, R = (gap - 84) / 2 * big; if (R > 34) add(blobPoly(r, X, Y, R * 1.36, R * .92, (r() - .5) * .24, .9, .24), X, Y, R * .88, 'isl');
      if (L.lay === 'delta' && big < .8) add(blobPoly(r, X + gap * .36, Y + gy * .12, 34, 26, 0, 1), X + gap * .36, Y, 26, 'isl'); } }
  }
  if (!ring) for (const o of isl) { o.poly = o.poly.map(p => warp(p[0], p[1])); [o.x, o.y] = warp(o.x, o.y); }
  // devant les grottes, un grand bassin : la horde s'y répand avant de couler vers les îlots ; quelques bois la divisent déjà
  for (let i = isl.length - 1; i >= 0; i--) { const o = isl[i]; if (o.kind !== 'isl' || !caves.some(c => Math.hypot(o.x - c.x, o.y - c.y) < safe - 30)) continue; if (o.R > 34 && r() < .4) o.kind = 'forest'; else isl.splice(i, 1); }
  // aucune île devant une grotte ou une porte
  const clear = c => { for (let i = isl.length - 1; i >= 0; i--) if (isl[i].kind !== 'castle' && isl[i].poly.some(p => { const u = Math.max(0, Math.min(200, (p[0] - c.x) * (c.dx || 0) + (p[1] - c.y) * (c.dy || 0))); return Math.hypot(p[0] - c.x - (c.dx || 0) * u, p[1] - c.y - (c.dy || 0) * u) < 66; })) isl.splice(i, 1); };
  caves.forEach(clear); if (!ring) gates.forEach(g => clear({ x: g.x, y: g.y, dx: -1, dy: 0 }));
  // rôles des îlots : quelques forêts (non constructibles), des plateaux (portée bonus)
  for (const o of isl) if (o.kind === 'isl') { const v = r(); if (v < .13 && o.R > 40) o.kind = 'forest'; else if (v < .42 && o.R > 52) { const a = o.poly.reduce((s, p) => [s[0] + p[0], s[1] + p[1]], [0, 0]).map(q => q / o.poly.length); o.high = o.poly.map(p => { const dx = p[0] - a[0], dy = p[1] - a[1], d = Math.hypot(dx, dy) || 1, k = Math.max(.3, 1 - 24 / d); return [a[0] + dx * k, a[1] + dy * k - 11]; }); } }
  // rasterisation : grille fine de 5 px puis champ de distance
  const S = 5, W = Math.ceil(w / S) + 1, H = Math.ceil(h / S) + 1, walk = new Uint8Array(W * H), bm = new Uint8Array(W * H), hi = new Uint8Array(W * H);
  fillPoly(walk, W, H, S, region, 1); const val = walk.slice();
  const cap = c => { for (let k = 0; k <= 22; k++) { const x = c.x + (c.dx || 0) * k * 9, y = c.y + (c.dy || 0) * k * 9; fillPoly(walk, W, H, S, Array.from({ length: 20 }, (_, i) => [x + Math.cos(i * .314) * 54, y + Math.sin(i * .314) * 54]), 1); } };
  // chaque îlot est rogné pour laisser au moins 66 px d'eau entre lui, ses voisins et la berge : aucune fente où la horde se coincerait
  for (let n = 0; n < isl.length; n++) {
    const o = isl[n], xs = o.poly.map(p => p[0]), ys = o.poly.map(p => p[1]), P = 80, x0 = Math.max(0, (Math.min(...xs) - P) / S | 0), y0 = Math.max(0, (Math.min(...ys) - P) / S | 0), x1 = Math.min(W - 1, (Math.max(...xs) + P) / S | 0), y1 = Math.min(H - 1, (Math.max(...ys) + P) / S | 0), w1 = x1 - x0 + 1, h1 = y1 - y0 + 1; if (w1 < 3 || h1 < 3) { isl.splice(n--, 1); continue; }
    const M = new Uint8Array(w1 * h1), B = new Uint8Array(w1 * h1), full = (y, x) => (y + y0) * W + x + x0; fillPoly(M, w1, h1, S, o.poly.map(p => [p[0] - x0 * S, p[1] - y0 * S]), 1); for (let y = 0; y < h1; y++) for (let x = 0; x < w1; x++) B[y * w1 + x] = walk[full(y, x)];
    const far = edt(B, w1, h1); let a = 0; for (let k = 0; k < M.length; k++) if (M[k] && far[k] * S < (o.kind === 'castle' ? 0 : 66)) M[k] = 0; const e = edt(M, w1, h1), d = edt(e.map(v => v * S > 15 ? 0 : 1), w1, h1); for (let k = 0; k < M.length; k++) { if (d[k] * S > 15) M[k] = 0; a += M[k]; }
    if (a * S * S < 5200) { isl.splice(n--, 1); continue; } for (let y = 0; y < h1; y++) for (let x = 0; x < w1; x++) if (M[y * w1 + x]) walk[full(y, x)] = 0;
    if (o.high && o.high.some(p => { const x = Math.round(p[0] / S) - x0, y = Math.round((p[1] + 14) / S) - y0; return !(x >= 0 && y >= 0 && x < w1 && y < h1 && M[y * w1 + x]); })) o.high = null;
  }
  caves.forEach(cap); if (!ring) gates.forEach(g => cap({ x: g.x, y: g.y, dx: -1, dy: 0 }));
  const inn = edt(walk, W, H), inv = walk.map(v => 1 - v), out = edt(inv, W, H);
  // on construit seulement sur les îlots, au milieu de la horde : jamais sur les bords de la carte
  for (const o of isl) { if (o.kind === 'forest' || o.kind === 'castle') fillPoly(bm, W, H, S, o.poly, 0); else fillPoly(bm, W, H, S, o.poly, 1); if (o.high) { fillPoly(bm, W, H, S, o.high.map(p => [p[0], p[1] + 20]), 0); fillPoly(bm, W, H, S, o.high, 1); fillPoly(hi, W, H, S, o.high, 1); } }
  for (let i = 0; i < bm.length; i++) if (walk[i] || !val[i]) bm[i] = 0;
  const near = (list, R) => { for (const c of list) for (let y = Math.max(0, (c.y - R) / S | 0); y < Math.min(H, (c.y + R) / S); y++) for (let x = Math.max(0, (c.x - R) / S | 0); x < Math.min(W, (c.x + R) / S); x++) if ((x * S - c.x) ** 2 + (y * S - c.y) ** 2 < R * R) bm[y * W + x] = 0; };
  near(caves, safe); near(gates, ring ? 230 : 300);   // pas de canons collés aux portes
  const bd = edt(bm, W, H), c = 10, gw = Math.ceil(w / c) + 2, gh = Math.ceil(h / c) + 2, sdf = new Float32Array(gw * gh), build = new Float32Array(gw * gh), high = new Uint8Array(gw * gh);
  const sd = (x, y) => { x = Math.max(0, Math.min(W - 1, x)); y = Math.max(0, Math.min(H - 1, y)); const i = y * W + x; return walk[i] ? inn[i] * S - 2.5 : -(out[i] * S - 2.5); };
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const X = x * 2, Y = y * 2, i = y * gw + x, j = Math.min(H - 1, Y) * W + Math.min(W - 1, X); sdf[i] = (sd(X, Y) * 2 + sd(X + 1, Y) + sd(X - 1, Y) + sd(X, Y + 1) + sd(X, Y - 1)) / 6; build[i] = bd[j] * S; high[i] = hi[j]; }
  // décor
  const deco = []; const free = (x, y) => { const i = Math.min(H - 1, y / S | 0) * W + Math.min(W - 1, x / S | 0); return walk[i] ? 0 : out[i] * S; };
  for (let y = 26; y < h; y += 58) for (let x = 20; x < w; x += 62) { const X = x + (r() - .5) * 40, Y = y + (r() - .5) * 36; if (!val[Math.min(H - 1, Y / S | 0) * W + Math.min(W - 1, X / S | 0)]) { if (free(X, Y) > 74 && [...caves, ...gates].every(q => (q.x - X) ** 2 + (q.y - Y) ** 2 > 130 * 130)) deco.push({ k: r() < .82 ? 'tree' : 'rock', x: X, y: Y, s: .85 + r() * .5, q: r() }); } }
  for (const o of isl) if (o.kind === 'forest') { for (let i = 0; i < Math.round(o.R / 11) + 2; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * .62; const p = o.poly[Math.floor(a / 6.284 * o.poly.length)], X = o.x + (p[0] - o.x) * q, Y = o.y + (p[1] - o.y) * q; if (free(X, Y) > 16) deco.push({ k: r() < .8 ? 'tree' : 'rock', x: X, y: Y, s: .7 + r() * .4, q: r() }); } }
  deco.sort((a, b) => a.y - b.y);
  const flat = []; for (let i = 0; i < w * h / 9000; i++) { const X = r() * w, Y = r() * h, f = free(X, Y); if (f > 12) flat.push({ k: r() < .5 ? 'fl' : 'tuft', x: X, y: Y, q: r() }); else if (!f && r() < .35) flat.push({ k: 'peb', x: X, y: Y, q: r() }); }
  return { L, w, h, c, gw, gh, sdf, build, high, caves, gates, isl, region, safe, deco, flat, ring, cx, cy, theme: THEMES[L.theme] };
}
if (typeof module !== 'undefined') module.exports = { THEMES, LEVELS, DIFFS, buildLevel, seeded };

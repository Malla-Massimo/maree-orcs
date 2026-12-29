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
function edt(M, W, H, ky = 1) {   // ky : poids des distances verticales
  const f = new Float32Array(W * H), n = Math.max(W, H), d = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1), g = new Float32Array(n);
  for (let i = 0; i < f.length; i++) f[i] = M[i] ? 1e9 : 0;
  const line = (o, st, len) => { for (let i = 0; i < len; i++) g[i] = f[o + i * st]; let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let q = 1; q < len; q++) { let s; for (;;) { s = ((g[q] + q * q) - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); if (s <= z[k] && k > 0) k--; else break; } if (s > z[k]) { k++; } v[k] = q; z[k] = s; z[k + 1] = 1e20; }
    k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + g[v[k]]; } for (let i = 0; i < len; i++) f[o + i * st] = d[i]; };
  for (let x = 0; x < W; x++) line(x, W, H); if (ky !== 1) for (let i = 0; i < f.length; i++) f[i] *= ky * ky; for (let y = 0; y < H; y++) line(y * W, 1, W);
  for (let i = 0; i < f.length; i++) f[i] = Math.sqrt(f[i]); return f;
}

// ---------- Terrasses : les zones de pose, surélevées ----------
// Le bord avant de chaque terrasse recule vers le haut de l'écran, la falaise tient entre les deux : le passage des monstres ne change pas.
const HAUT = 28, HAUT2 = 42, MARCHE = 27;   // hauteur d'une terrasse, et d'un plateau (portée bonus), d'un étage posé sur une grande terrasse
const PETIT = 40, NIV2 = 250;   // place minimale d'une tour (demi-largeur) ; hauteur au sol d'une terrasse à deux niveaux
const PLAT = .46, ROOM = 140;   // une tour vue de biais : profondeur du socle / largeur ; demi-largeur de la plus grosse tour possible
// contours fermés du champ F au niveau v, la roche (F < v) toujours du même côté
function contours(F, gw, gh, c, v) {
  const at = (x, y) => x < 0 || y < 0 || x >= gw || y >= gh ? -60 : F[y * gw + x], next = new Map(), P = new Map(), W = gw + 3, id = (x, y, h) => ((y + 1) * W + x + 1) * 2 + h;
  const cut = (x, y, h) => { const k = id(x, y, h); if (!P.has(k)) { const a = at(x, y), b = h ? at(x + 1, y) : at(x, y + 1), t = (v - a) / (b - a); P.set(k, h ? [(x + t) * c, y * c] : [x * c, (y + t) * c]); } return k; };
  for (let y = -1; y < gh; y++) for (let x = -1; x < gw; x++) {
    const a = at(x, y) < v, b = at(x + 1, y) < v, d = at(x + 1, y + 1) < v, e = at(x, y + 1) < v; if (a === b && b === d && d === e) continue;
    const N = () => cut(x, y, 1), S = () => cut(x, y + 1, 1), O = () => cut(x, y, 0), E = () => cut(x + 1, y, 0), go = (p, q) => next.set(p, q);
    // on tourne en gardant la roche à droite
    if (a && d && !b && !e) { go(N(), O()); go(S(), E()); go(N(), E()); next.delete(N()); go(E(), N()); go(O(), S()); next.delete(S()); continue; }
    if (b && e && !a && !d) { go(N(), O()); go(S(), E()); continue; }
    const from = a && !b ? N : b && !d ? E : d && !e ? S : O, to = !a && b ? N : !b && d ? E : !d && e ? S : O; go(from(), to());
  }
  const out = []; while (next.size) { const s0 = next.keys().next().value, l = []; let k = s0; while (next.has(k)) { const n = next.get(k); next.delete(k); l.push(P.get(k)); k = n; } if (k === s0 && l.length > 7) out.push(l); }
  return out;
}
// même contour, adouci puis découpé en pas réguliers
function lisse(l, n = 2, d = 11) {
  for (let k = 0; k < n; k++) l = l.map((p, i) => { const a = l[(i + l.length - 1) % l.length], b = l[(i + 1) % l.length]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; });
  let T = 0; const L = l.map((p, i) => { const b = l[(i + 1) % l.length], q = Math.hypot(b[0] - p[0], b[1] - p[1]); T += q; return q; }), m = Math.max(8, Math.round(T / d)), o = []; let i = 0, u = 0;
  for (let k = 0; k < m; k++) { const t = k / m * T; while (u + L[i] < t && i < l.length - 1) u += L[i++]; const f = L[i] ? (t - u) / L[i] : 0, a = l[i], b = l[(i + 1) % l.length]; o.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); } return o;
}
// bas : contour au sol ; haut : contour du dessus ; H : hauteur
function terrasse(l, H) {
  const bas = lisse(l), n = bas.length; let f = bas.map((p, i) => { const a = bas[(i + n - 1) % n], b = bas[(i + 1) % n], q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return Math.max(0, Math.min(1, (a[0] - b[0]) / q * 1.7)); });
  for (let k = 0; k < 2; k++) f = f.map((v, i) => (f[(i + n - 1) % n] + 2 * v + f[(i + 1) % n]) / 4);
  // aux coins, le dessus reste à la hauteur du mur jusqu'à rejoindre le flanc : sans cela il redescendait en pointe et pendait dans le vide
  const Y = bas.map((p, i) => p[1] - H * f[i]); for (const s of [1, -1]) for (let i = 0; i < n; i++) if (f[i] > .8) for (let k = 1, y = Y[i]; k < n; k++) { const j = ((i + s * k) % n + n) % n; if (f[j] > .8 || bas[j][1] <= y || bas[j][1] > bas[((j - s) % n + n) % n][1] + .01) break; Y[j] = y = Math.min(Y[j], y); }
  return { bas, haut: bas.map((p, i) => [p[0], p[1] - H * f[i]]), vu: bas.map((p, i) => [p[0], Y[i]]), H };   // haut : pour les règles de pose ; vu : ce qui est dessiné
}
// Un étage sur une grande terrasse : un mur à peine courbe d'un flanc à l'autre, posé là où les deux flancs sont droits pour qu'il se ferme net sur chaque bord. Les règles et le dessin suivent la même ligne. l, q : ses deux bouts ; xs : l'escalier ; vuf : le pied du mur
function etage(t, sur) {   // sur : terrasse déjà choisie et agrandie
  const P = t.vu, X = P.map(p => p[0]), Y = P.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), e = y1 - y0; if (x1 - x0 < 200 || e < 142) return null;
  const r = seeded(Math.round(x0 * 7 + y0 * 13 + x1)), H = e < 205 ? 31 : 40, sg = r() < .5 ? -1 : 1, cote = r() < .5 ? .3 : .7; if (sur ? !t.o.deux : r() < .35) return null;
  // flancs de la terrasse à la hauteur v
  const flanc = v => { const xs = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if ((a[1] > v) !== (b[1] > v)) xs.push(a[0] + (v - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }); return xs.length === 2 ? [Math.min(...xs), Math.max(...xs)] : null; };
  let B = null, bs = 1e9; for (let y = y0 + H + e * (sur ? .32 : .2); y < y1 - e * (sur ? .32 : .24); y += 4) { const F = []; for (let v = y - H - 4; v <= y + 6; v += 5) F.push(flanc(v)); if (F.some(f => !f)) continue; const L = F.map(f => f[0]), Q = F.map(f => f[1]), d = Math.max(Math.max(...L) - Math.min(...L), Math.max(...Q) - Math.min(...Q)), s = d + Math.abs(y - (y0 + H + (e - H) * .5)) * (sur ? .3 : .12); if (d < (sur ? 24 : 60) && s < bs) { bs = s; B = [y, Math.min(...L) * .65 + Math.max(...L) * .35, Math.max(...Q) * .65 + Math.min(...Q) * .35]; } }
  if (!B || B[2] - B[1] < 138) return null; const [y, l, q] = B, n = Math.round((q - l) / 9), A = sg * Math.min(9, (q - l) * .022), f = x => y + A * (Math.cos((x - l) / (q - l) * 6.283) - 1) * -.5, ligne = d => Array.from({ length: n + 1 }, (_, i) => { const x = q - (q - l) * i / n; return [x, f(x) - d]; });
  return { bas: ligne(0), haut: ligne(H), H, ouvert: 1, t, l, q, xs: q - l < 190 ? (l + q) / 2 : Math.max(l + 66, Math.min(q - 66, l + (q - l) * cote)), vuf: f };
}
// niv : pour chaque case d'une terrasse à étage, distance au bord du mur, positive en haut, négative en bas ; use : terre battue en haut et en bas de l'escalier
function niveaux(m) {
  const { gw, gh, c } = m, niv = m.niv = new Float32Array(gw * gh), use = m.use = new Float32Array(gw * gh); for (const o of m.etages) { const P = o.t.vu, X = P.map(p => p[0]), Y = P.map(p => p[1]), a = v => Math.max(0, Math.floor(v / c)); for (let y = a(Math.min(...Y) - 24); y <= Math.min(gh - 1, (Math.max(...Y) + 24) / c); y++) for (let x = a(Math.min(...X) - 24); x <= Math.min(gw - 1, (Math.max(...X) + 24) / c); x++) {
    const px = x * c, py = y * c; if (![[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]].some(q => dansPoly(P, px + q[0] * c * 1.5, py + q[1] * c * 1.5))) continue; const b = o.vuf(Math.max(o.l, Math.min(o.q, px))), h = b - o.H, k = y * gw + x; niv[k] = py < h ? h - py : py > b ? b - py : 0;
    const e = (Y, ry) => Math.max(0, 1.25 - Math.hypot((px - o.xs) / 36, (py - Y) / ry)); use[k] = Math.min(1, e(h - 12, 22) + e(b + 24, 22)); } }
}
// Dessus des terrasses et place pour une tour. plein : tout ce qui est hors des contours est de la roche (cartes à goulots). ok(i) : case où l'on peut poser.
// rim : distance signée au bord du dessus (positive dessus). build : demi-largeur que peut atteindre une tour posée là sans dépasser, 0 si interdit.
// le contour dessiné remplace celui des règles une fois les places de pose calculées
function montrer(map, S, W, H) { const m = { ...map }; for (const t of m.terr) t.haut = t.vu; niveaux(map); poser(m, S, W, H, 46, () => false); return m.rim; }
function poser(m, S, W, H, min, ok) {
  const { gw, gh, c, terr, plein } = m, on = new Uint8Array(W * H).fill(plein ? 1 : 0), R = 34, rim = new Float32Array(gw * gh).fill(1e9), build = new Float32Array(gw * gh);
  for (const t of terr) { const k = new Uint8Array(W * H); fillPoly(k, W, H, S, t.haut, 1); for (let i = 0; i < k.length; i++) on[i] ^= k[i]; }
  for (const t of m.etages) { const k = new Uint8Array(W * H); fillPoly(k, W, H, S, [...t.haut, ...[...t.bas].reverse()], 1); for (let i = 0; i < k.length; i++) if (k[i]) on[i] = 0; }
  for (const P of [...terr.map(t => t.haut), ...m.etages.map(t => [...t.haut, ...[...t.bas].reverse()])]) P.forEach((a, i) => { const b = P[(i + 1) % P.length], ex = b[0] - a[0], ey = b[1] - a[1], l = ex * ex + ey * ey || 1; for (let y = Math.max(0, Math.floor((Math.min(a[1], b[1]) - R) / c)); y <= Math.min(gh - 1, (Math.max(a[1], b[1]) + R) / c); y++) for (let x = Math.max(0, Math.floor((Math.min(a[0], b[0]) - R) / c)); x <= Math.min(gw - 1, (Math.max(a[0], b[0]) + R) / c); x++) { const px = x * c - a[0], py = y * c - a[1], u = Math.max(0, Math.min(1, (px * ex + py * ey) / l)), d = Math.hypot(px - ex * u, py - ey * u), k = y * gw + x; if (d < rim[k]) rim[k] = d; } });
  const far = edt(on, W, H, 1 / PLAT);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const k = y * gw + x, i = Math.min(H - 1, y * 2) * W + Math.min(W - 1, x * 2), X = x * c, Y = y * c; rim[k] = Math.min(R, rim[k]) * (on[i] ? 1 : -1); if (!on[i] || !ok(i, X, Y)) continue;
    const a = Math.min(ROOM, far[i] * S - 6, X - 6, m.w - 6 - X, (Y - 8) / 2.25, (m.h - 8 - Y) / PLAT); if (a >= min) build[k] = a; }
  m.rim = rim; m.build = build; return on;
}

// grands : îlots à deux niveaux trouvés au premier passage ; on refait la carte en les agrandissant, pour qu'une tour tienne en haut comme en bas
function buildLevel(L, grands) {
  if (L.lay === 'goulots') return buildGoulots(L);
  let seed = 7; for (const ch of L.id) seed = seed * 31 + ch.charCodeAt(0) | 0;
  const r = seeded(seed), { w, h, gap } = L, m = 170, isl = [], caves = [], gates = [], ring = L.lay === 'anneaux';
  const cx = w / 2, cy = h / 2, add = (poly, x, y, R, kind) => isl.push({ poly, x, y, R, kind });
  // La carte est un rectangle ; les îlots, eux, gardent des formes naturelles.
  const amp = ring ? 0 : h * .07, my = m + amp * .7; for (let i = 0; i < 4; i++) r();   // tirages gardés : les îlots restent ceux d'avant
  const safe = ring ? 520 : Math.max(560, Math.min(820, w * .2));   // pas de tours près des grottes : la horde a le temps de se former
  // contour de la zone de marche
  const region = hache([[m, my], [w - m, my], [w - m, h - my], [m, h - my]]); r(); r();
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
    if (L.lay === 'couloirs') { const rows = Math.round((y1 - y0) / gap), G = Array.from({ length: rows }, (_, j) => j % 4 === 1 && j < rows - 1 ? 1.45 : .86), u = (y1 - y0) / G.reduce((a, v) => a + v); let yr = y0; /* une rangée sur quatre est plus profonde, pour y loger deux niveaux */ for (let j = 0; j < rows; j++) { const gy = G[j] * u, yc = yr + gy / 2; yr += gy; let x = x0 - (j % 2) * 160 + r() * 80; while (x < x1 - 40) { const len = Math.min(gap * (1.5 + r() * 1.7), x1 + 100 - x), X = x + len / 2; add(blobPoly(r, X, yc + (r() - .5) * 22, len / 2, gy * .5 - 42, (r() - .5) * .06, .7, .16), X, yc, gy * .5 - 40, 'isl'); x += len + 84; } } }
    else if (L.lay === 'dedale') { const nx = Math.round((x1 - x0) / gap), ny = Math.round((y1 - y0) / gap), sx = (x1 - x0) / nx, sy = (y1 - y0) / ny; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const v = (i + j) % 2, X = x0 + (i + .5) * sx, Y = y0 + (j + .5) * sy; add(blobPoly(r, X + (r() - .5) * 16, Y + (r() - .5) * 16, v ? sx * .27 : sx * .56, v ? sy * .54 : sy * .25, (r() - .5) * .3, .8, v ? 0 : .18), X, Y, Math.min(sx, sy) * .28, 'isl'); } }
    else { const gy = gap * .88, ny = Math.round((y1 - y0) / gy), sy = (y1 - y0) / ny; for (let j = 0; j < ny; j++) for (let x = x0 + (j % 2) * gap * .62; x < x1 + 40; x += gap * 1.24) { const big = L.lay === 'delta' ? .62 + r() * .62 : .86 + r() * .3, X = x + (r() - .5) * gap * .2, Y = y0 + (j + .5) * sy + (r() - .5) * sy * .16, R = (gap - 84) / 2 * big; if (R > 34) add(blobPoly(r, X, Y, R * 1.36, R * .92, (r() - .5) * .24, .9, .24), X, Y, R * .88, 'isl');
      if (L.lay === 'delta' && big < .8) add(blobPoly(r, X + gap * .36, Y + gy * .12, 34, 26, 0, 1), X + gap * .36, Y, 26, 'isl'); } }
  }
  // devant les grottes, un grand bassin : la horde s'y répand avant de couler vers les îlots ; quelques bois la divisent déjà
  for (let i = isl.length - 1; i >= 0; i--) { const o = isl[i]; if (o.kind !== 'isl' || !caves.some(c => Math.hypot(o.x - c.x, o.y - c.y) < safe - 30)) continue; if (o.R > 34 && r() < .4) o.kind = 'forest'; else isl.splice(i, 1); }
  // aucune île devant une grotte ou une porte
  const clear = c => { for (let i = isl.length - 1; i >= 0; i--) if (isl[i].kind !== 'castle' && isl[i].poly.some(p => { const u = Math.max(0, Math.min(200, (p[0] - c.x) * (c.dx || 0) + (p[1] - c.y) * (c.dy || 0))); return Math.hypot(p[0] - c.x - (c.dx || 0) * u, p[1] - c.y - (c.dy || 0) * u) < 66; })) isl.splice(i, 1); };
  caves.forEach(clear); if (!ring) gates.forEach(g => clear({ x: g.x, y: g.y, dx: -1, dy: 0 }));
  // rôles des îlots : quelques forêts (non constructibles), des plateaux (portée bonus), d'un étage posé sur une grande terrasse
  for (const o of isl) if (o.kind === 'isl') { const v = r(); if (v < .13 && o.R > 40) o.kind = 'forest'; else if (v < .42 && o.R > 52) o.high = 1; }
  isl.forEach((o, i) => o.k = i);
  if (grands) { for (const [k, fx, fy] of grands) { const o = isl[k], X = o.poly.map(p => p[0]), Y = o.poly.map(p => p[1]), a = (Math.min(...X) + Math.max(...X)) / 2, b = (Math.min(...Y) + Math.max(...Y)) / 2, ey = (Math.max(...Y) - Math.min(...Y)) / 2 * fy, yy = Math.max(my + 70 + ey, Math.min(h - my - 70 - ey, b)); o.poly = o.poly.map(p => { const v = Math.abs((p[1] - b) * fy) / ey, q = ring ? 0 : Math.max(0, Math.min(1, (.8 - v) / .45)), g = p[0] < a ? Math.min(...X) : Math.max(...X); return [a + (p[0] + (g - p[0]) * q * q * (3 - 2 * q) * (Math.abs(p[0] - a) > Math.abs(g - a) * .5 ? 1 : 0) - a) * fx, yy + (p[1] - b) * fy]; }); o.x = a; o.y = yy; o.R *= fy; o.deux = 1; } 
    // les voisins s'écartent et rapetissent un peu au lieu d'être rognés en croissant
    for (const g of isl) if (g.deux) for (const o of isl) { if (o.deux || o.kind === 'castle' || Math.hypot(o.x - g.x, o.y - g.y) > 520) continue; const l = Math.hypot(o.x - g.x, o.y - g.y), ux = (o.x - g.x) / l, uy = (o.y - g.y) / l, pres = () => o.poly.some(p => dansPoly(g.poly, p[0], p[1]) || g.poly.some(q => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 < 5500)); for (let n = 0; n < 14 && pres(); n++) { o.poly = o.poly.map(p => [o.x + (p[0] - o.x) * .955 + ux * 4, o.y + (p[1] - o.y) * .955 + uy * 4]); o.x += ux * 4; o.y += uy * 4; o.R *= .955; } }
    isl.sort((p, q) => (q.kind === 'castle') - (p.kind === 'castle') || (q.deux || 0) - (p.deux || 0) || p.k - q.k); }
  // rasterisation : grille fine de 5 px puis champ de distance
  const S = 5, W = Math.ceil(w / S) + 1, H = Math.ceil(h / S) + 1, walk = new Uint8Array(W * H);
  fillPoly(walk, W, H, S, region, 1); const val = walk.slice();
  const cap = c => { for (let k = 0; k <= 22; k++) { const x = c.x + (c.dx || 0) * k * 9, y = c.y + (c.dy || 0) * k * 9; fillPoly(walk, W, H, S, Array.from({ length: 20 }, (_, i) => [x + Math.cos(i * .314) * 54, y + Math.sin(i * .314) * 54]), 1); } };
  // chaque îlot est rogné pour laisser au moins 66 px d'eau entre lui, ses voisins et la berge : aucune fente où la horde se coincerait
  for (let n = 0; n < isl.length; n++) {
    const o = isl[n], xs = o.poly.map(p => p[0]), ys = o.poly.map(p => p[1]), P = 80, x0 = Math.max(0, (Math.min(...xs) - P) / S | 0), y0 = Math.max(0, (Math.min(...ys) - P) / S | 0), x1 = Math.min(W - 1, (Math.max(...xs) + P) / S | 0), y1 = Math.min(H - 1, (Math.max(...ys) + P) / S | 0), w1 = x1 - x0 + 1, h1 = y1 - y0 + 1; if (w1 < 3 || h1 < 3) { isl.splice(n--, 1); continue; }
    const M = new Uint8Array(w1 * h1), B = new Uint8Array(w1 * h1), full = (y, x) => (y + y0) * W + x + x0; fillPoly(M, w1, h1, S, o.poly.map(p => [p[0] - x0 * S, p[1] - y0 * S]), 1); for (let y = 0; y < h1; y++) for (let x = 0; x < w1; x++) B[y * w1 + x] = walk[full(y, x)];
    const far = edt(B, w1, h1); let a = 0; for (let k = 0; k < M.length; k++) if (M[k] && far[k] * S < (o.kind === 'castle' ? 0 : 66)) M[k] = 0; const e = edt(M, w1, h1), d = edt(e.map(v => v * S > 15 ? 0 : 1), w1, h1); for (let k = 0; k < M.length; k++) { if (d[k] * S > 15) M[k] = 0; a += M[k]; }
    if (a * S * S < 5200) { isl.splice(n--, 1); continue; } for (let y = 0; y < h1; y++) for (let x = 0; x < w1; x++) if (M[y * w1 + x]) walk[full(y, x)] = 0;
  }
  caves.forEach(cap); if (!ring) gates.forEach(g => cap({ x: g.x, y: g.y, dx: -1, dy: 0 }));
  const inn = edt(walk, W, H), inv = walk.map(v => 1 - v), out = edt(inv, W, H);
  const c = 10, gw = Math.ceil(w / c) + 2, gh = Math.ceil(h / c) + 2, sdf = new Float32Array(gw * gh), high = new Uint8Array(gw * gh);
  const sd = (x, y) => { x = Math.max(0, Math.min(W - 1, x)); y = Math.max(0, Math.min(H - 1, y)); const i = y * W + x; return walk[i] ? inn[i] * S - 2.5 : -(out[i] * S - 2.5); };
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const X = x * 2, Y = y * 2; sdf[y * gw + x] = (sd(X, Y) * 2 + sd(X + 1, Y) + sd(X - 1, Y) + sd(X, Y + 1) + sd(X, Y - 1)) / 6; }
  // on construit seulement sur les îlots, au milieu de la horde : jamais sur les bords de la carte, ni collé aux grottes et aux portes
  const map = { w, h, gw, gh, c, terr: [], etages: [], plein: 0 }, loin = (l, R, x, y) => l.every(q => (q.x - x) ** 2 + (q.y - y) ** 2 >= R * R), ok = (i, x, y) => loin(caves, safe, x, y) && loin(gates, ring ? 230 : 300, x, y);
  for (const l of contours(sdf, gw, gh, c, -2)) { let b = null, bn = l.length * .4; for (const o of isl) { const n = l.reduce((s, p) => s + dansPoly(o.poly, p[0], p[1]), 0); if (n > bn) { bn = n; b = o; } } if (b && b.kind === 'isl') { const ys = l.map(p => p[1]), e = Math.max(...ys) - Math.min(...ys); if (b.high && e < 135) b.high = 0; map.terr.push({ ...terrasse(l, b.high ? HAUT2 : Math.max(16, Math.min(HAUT, e * .18))), o: b }); } }
  poser(map, S, W, H, PETIT, ok);
  // une île sans aucune place devient un bois : ce qui est surélevé est toujours constructible
  const vu = t => { for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (map.build[y * gw + x] && dansPoly(t.haut, x * c, y * c)) return true; return false; }, bon = map.terr.filter(vu); for (const o of isl) if (o.kind === 'isl' && !bon.some(t => t.o === o)) { o.kind = 'forest'; o.high = 0; } map.terr = bon; map.etages = bon.map(t => etage(t, grands)).filter(Boolean);
  if (!grands && map.etages.length) { const pris = []; return buildLevel(L, map.etages.map(e => { const P = e.t.vu, X = P.map(p => p[0]), Y = P.map(p => p[1]), ex = Math.max(...X) - Math.min(...X), ey = Math.max(...Y) - Math.min(...Y), fy = Math.max(1, NIV2 / ey); const fx = Math.max(1, 300 / ex, ring || L.lay === 'couloirs' ? 1 : Math.min(fy, 1.25)), a = (Math.min(...X) + Math.max(...X)) / 2, b = (Math.min(...Y) + Math.max(...Y)) / 2; return [e.t.o.k, fx, fy, a, b, ex * fx / 2 + (ring ? 10 : 40), ey * fy / 2 + (ring ? 10 : 40)]; }).sort((p, q) => p[2] - q[2]).filter(p => !pris.some(q => Math.abs(p[3] - q[3]) < p[5] + q[5] && Math.abs(p[4] - q[4]) < p[6] + q[6]) && pris.push(p))); }   // jamais deux agrandis côte à côte
  poser(map, S, W, H, PETIT, ok);
  // un étage ne reste que si l'on peut y poser des tours en haut et en bas
  { const bons = map.etages.filter(e => { const n = [0, 0], X = [new Set(), new Set()], P = e.t.haut; for (let x = Math.ceil(e.l / c); x * c < e.q; x++) for (let y = Math.max(0, Math.floor((e.vuf(x * c) - 260) / c)); y < Math.min(gh, (e.vuf(x * c) + 260) / c); y++) if (map.build[y * gw + x] && dansPoly(P, x * c, y * c)) { const k = y * c > e.vuf(x * c) - e.H / 2 ? 1 : 0; n[k]++; X[k].add(x); } e.places = [n[0], n[1], X[0].size, X[1].size]; return Math.min(...n) >= 24 && Math.min(X[0].size, X[1].size) >= 9; }); if (bons.length < map.etages.length) { map.etages = bons; poser(map, S, W, H, PETIT, ok); } } const { build, terr } = map;
  for (const t of terr) if (t.o.high) { const k = new Uint8Array(W * H); fillPoly(k, W, H, S, t.haut, 1); for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (k[Math.min(H - 1, y * 2) * W + Math.min(W - 1, x * 2)]) high[y * gw + x] = 1; }
  // décor
  const deco = []; const free = (x, y) => { const i = Math.min(H - 1, y / S | 0) * W + Math.min(W - 1, x / S | 0); return walk[i] ? 0 : out[i] * S; };
  for (let y = 26; y < h; y += 58) for (let x = 20; x < w; x += 62) { const X = x + (r() - .5) * 40, Y = y + (r() - .5) * 36; if (!val[Math.min(H - 1, Y / S | 0) * W + Math.min(W - 1, X / S | 0)]) { if (free(X, Y) > 74 && [...caves, ...gates].every(q => (q.x - X) ** 2 + (q.y - Y) ** 2 > 130 * 130)) deco.push({ k: r() < .82 ? 'tree' : 'rock', x: X, y: Y, s: .85 + r() * .5, q: r() }); } }
  for (const o of isl) if (o.kind === 'forest') { for (let i = 0; i < Math.round(o.R / 11) + 2; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * .62; const p = o.poly[Math.floor(a / 6.284 * o.poly.length)], X = o.x + (p[0] - o.x) * q, Y = o.y + (p[1] - o.y) * q; if (free(X, Y) > 16) deco.push({ k: r() < .8 ? 'tree' : 'rock', x: X, y: Y, s: .7 + r() * .4, q: r() }); } }
  deco.sort((a, b) => a.y - b.y);
  const flat = []; for (let i = 0; i < w * h / 9000; i++) { const X = r() * w, Y = r() * h, f = free(X, Y); if (f > 12) flat.push({ k: r() < .5 ? 'fl' : 'tuft', x: X, y: Y, q: r() }); else if (!f && r() < .35) flat.push({ k: 'peb', x: X, y: Y, q: r() }); }
  const rim = montrer(map, S, W, H); return { L, w, h, c, gw, gh, sdf, build, rim, niv: map.niv, use: map.use, terr, etages: map.etages, plein: 0, high, caves, gates, isl, region, safe, deco, flat, ring, cx, cy, theme: THEMES[L.theme] };
}

// ---------- Cartes à goulots ----------
// De la roche pleine, des couloirs taillés dedans, des parois droites où un laser rebondit. La place manque : `cap` tours au plus, posées sur la roche au bord des couloirs.
// roc : contours de la roche (x, y, x, y…) ; c, g : grottes et portes [x, y]. Une carte `coeur` entoure la citadelle.
const bloc = (x0, y0, x1, y1) => [x0, y0, x1, y0, x1, y1, x0, y1], los = (x, y, a, b) => [x - a, y, x, y - b, x + a, y, x, y + b], octo = (x, y, r, k = r * .42) => [x - r, y - k, x - k, y - r, x + k, y - r, x + r, y - k, x + r, y + k, x + k, y + r, x - k, y + r, x - r, y + k];
const cadre = (w, h, l, t, r, b) => [bloc(-300, -300, l, h + 300), bloc(r, -300, w + 300, h + 300), bloc(-300, -300, w + 300, t), bloc(-300, b, w + 300, h + 300)];
const GOULOTS = [
  { id: 'coude', name: 'Le Coude', theme: 'prairie', w: 2000, h: 1150, cap: 6, diff: 1, hp: 5, n: 1, gold: 620, waves: 15, c: [[120, 265]], g: [[1884, 325]],
    roc: [...cadre(2000, 1150, 150, 170, 1850, 860), bloc(-300, 360, 560, 1450), bloc(745, -300, 1240, 640), [930, 600, 1070, 600, 1035, 738, 965, 738], bloc(1430, 420, 2300, 1450), bloc(1200, -300, 2300, 230)] },
  { id: 'vannes', name: 'Les Deux Vannes', theme: 'neige', w: 2200, h: 1240, cap: 8, diff: 2, hp: 2.5, n: 1, gold: 700, waves: 15, c: [[120, 350], [120, 890]], g: [[2084, 350], [2084, 890]],
    roc: [...cadre(2200, 1240, 150, 160, 2050, 1080), bloc(470, 540, 1760, 700), [540, 120, 820, 120, 715, 285, 645, 285], [540, 580, 645, 415, 715, 415, 820, 580], octo(1110, 350, 92), [1400, 120, 1680, 120, 1575, 285, 1505, 285], [1400, 580, 1505, 415, 1575, 415, 1680, 580],
      octo(680, 890, 92), [970, 660, 1250, 660, 1145, 825, 1075, 825], [970, 1120, 1075, 955, 1145, 955, 1250, 1120], octo(1540, 890, 92)] },
  { id: 'boucle', name: 'La Boucle', theme: 'desert', w: 2300, h: 1400, cap: 9, diff: 2, hp: 7, n: 1, gold: 760, waves: 20, c: [[120, 270], [320, 1105]], g: [[2184, 370]],
    roc: [...cadre(2300, 1400, 150, 160, 2150, 1240), bloc(-300, 380, 350, 1700), bloc(300, 820, 740, 960), bloc(570, 370, 790, 620), [990, -300, 1210, -300, 1210, 960, 1370, 1010, 1340, 1090, 1050, 1090, 990, 1040],
      [1400, 480, 1620, 480, 1680, 540, 1680, 790, 1840, 820, 1880, 880, 1760, 960, 1590, 1090, 1370, 740], [1800, 590, 1870, 540, 2600, 540, 2600, 1700, 2030, 1700, 2030, 650, 1870, 650]] },
  { id: 'losanges', name: 'Les Losanges', theme: 'automne', w: 2300, h: 1400, cap: 10, diff: 3, hp: .9, n: 1.05, gold: 850, waves: 20, c: [[120, 330], [120, 700], [120, 1070]], g: [[2184, 330], [2184, 700], [2184, 1070]],
    roc: [...cadre(2300, 1400, 150, 100, 2150, 1300), los(620, 290, 135, 95), los(870, 415, 135, 95), los(1120, 540, 135, 95), [1160, 700, 1420, 560, 1720, 700, 1420, 840], los(1120, 860, 135, 95), los(870, 985, 135, 95), los(620, 1110, 135, 95)] },
  { id: 'colonnes', name: 'Les Colonnes', theme: 'volcan', w: 2620, h: 1480, cap: 12, diff: 4, hp: 8, n: 1.1, gold: 1000, waves: 20, c: [[120, 400], [120, 740], [120, 1080]], g: [[2504, 400], [2504, 740], [2504, 1080]],
    roc: [...cadre(2620, 1480, 150, 130, 2470, 1350), [520, 60, 680, 60, 680, 290, 850, 440, 850, 520, 760, 610, 660, 610, 520, 440], [520, 1420, 680, 1420, 680, 1190, 850, 1040, 850, 960, 760, 870, 660, 870, 520, 1040],
      bloc(1040, 60, 1380, 260), [1040, 380, 1420, 380, 1460, 430, 1460, 620, 1040, 620], bloc(1130, 712, 1330, 768), [1040, 860, 1460, 860, 1460, 1050, 1420, 1100, 1040, 1100], bloc(1040, 1220, 1380, 1420), [1620, 60, 1730, 60, 1730, 560, 1620, 500], [1620, 1420, 1730, 1420, 1730, 920, 1620, 980], [1840, 250, 1950, 250, 1950, 600, 2010, 680, 2010, 800, 1950, 880, 1950, 1230, 1840, 1230],
      bloc(2060, 60, 2160, 480), bloc(2060, 1000, 2160, 1420)] },
  { id: 'coeur', name: 'Le Cœur', theme: 'tombes', w: 2600, h: 1800, cap: 14, diff: 5, hp: .8, n: 1.15, gold: 1200, waves: 25, ring: 1, safe: 270, c: [[140, 900], [2460, 900], [1300, 140], [1300, 1660]], g: 4,
    roc: cadre(2600, 1800, 170, 170, 2430, 1630) },
];
for (const L of GOULOTS) LEVELS.push(Object.assign(L, { lay: 'goulots', caves: L.c.length, gates: L.g.length || L.g }));

// coins cassés de k pixels, puis bords découpés tous les 40 px : le dessin n'arrondit que les coins
function taille(p, k = 20) { const o = [], n = p.length / 2; for (let i = 0; i < n; i++) { const P = j => [p[(j + n) % n * 2], p[(j + n) % n * 2 + 1]], a = P(i - 1), b = P(i), c = P(i + 1); for (const q of [a, c]) { const l = Math.hypot(q[0] - b[0], q[1] - b[1]), t = Math.min(k, l * .3) / l; o.push([b[0] + (q[0] - b[0]) * t, b[1] + (q[1] - b[1]) * t]); } } return o; }
function hache(p, d = 40) { const o = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / d)); for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }); return o; }
const dansPoly = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > y) !== (b[1] > y) && x < a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])) r = !r; } return r; };

function buildGoulots(L) {
  let seed = 7; for (const ch of L.id) seed = seed * 31 + ch.charCodeAt(0) | 0; const r = seeded(seed), { w, h } = L, ring = !!L.ring, cx = w / 2, cy = h / 2, S = 5, W = Math.ceil(w / S) + 1, H = Math.ceil(h / S) + 1;
  const solid = L.roc.map(p => taille(p)), gates = [], caves = L.c.map(([x, y]) => ring && Math.abs(x - cx) < 9 ? { x, y, dx: 0, dy: y < cy ? 1 : -1 } : { x, y, dx: x < cx ? 1 : -1, dy: 0 });
  if (ring) {   // une salle ronde autour de la citadelle, six gorges qui y mènent, des rochers à l'entrée des gorges
    for (let i = 0; i < L.g; i++) { const a = i / L.g * 6.2832 + .3; gates.push({ x: cx + Math.cos(a) * 219, y: cy + Math.sin(a) * 219, a }); }
    const N = 6, sq = 1.32; for (let i = 0; i < N; i++) { const a0 = i / N * 6.2832 + .26, a1 = a0 + 6.2832 / N, p = [], at = (R, a, k) => p.push(cx + Math.cos(a) * R * k, cy + Math.sin(a) * R); for (let k = 0; k <= 5; k++) at(415, a0 + .1 + (a1 - a0 - .2) * k / 5, 1.12); for (let k = 5; k >= 0; k--) at(585 + (k % 2) * 34, a0 + .11 + (a1 - a0 - .22) * k / 5, sq); solid.push(taille(p, 14)); }
    for (let i = 0; i < N; i++) { const a = i / N * 6.2832 + .26, x = cx + Math.cos(a) * 690 * sq, y = cy + Math.sin(a) * 640; if (x > 300 && x < w - 300 && y > 260 && y < h - 260 && caves.every(c => Math.hypot(c.x - x, c.y - y) > 330)) solid.push(taille(octo(x, y, 62), 12)); }
  } else for (const [x, y] of L.g) gates.push({ x, y, a: Math.PI });
  const walk = new Uint8Array(W * H).fill(1); for (const p of solid) fillPoly(walk, W, H, S, p, 0);
  const isl = solid.map(p => { const q = hache(p);
    const c = p.reduce((s, v) => [s[0] + v[0] / p.length, s[1] + v[1] / p.length], [0, 0]); return { poly: q, x: c[0], y: c[1], R: 80, kind: 'roc' }; });
  if (ring) { const p = Array.from({ length: 40 }, (_, i) => [cx + Math.cos(i / 40 * 6.2832) * 205, cy + Math.sin(i / 40 * 6.2832) * 205]); solid.push(p); fillPoly(walk, W, H, S, p, 0); isl.push({ poly: p, x: cx, y: cy, R: 205, kind: 'castle' }); }
  const seul = walk.slice(), cap = c => { for (let k = 0; k <= 9; k++) { const x = c.x + (c.dx || 0) * k * 9, y = c.y + (c.dy || 0) * k * 9; fillPoly(walk, W, H, S, Array.from({ length: 20 }, (_, i) => [x + Math.cos(i * .314) * 54, y + Math.sin(i * .314) * 54]), 1); } }; caves.forEach(cap); if (!ring) gates.forEach(g => cap({ x: g.x, y: g.y, dx: -1, dy: 0 }));
  const inn = edt(walk, W, H), out = edt(walk.map(v => 1 - v), W, H), safe = L.safe || 330;
  const c = 10, gw = Math.ceil(w / c) + 2, gh = Math.ceil(h / c) + 2, sdf = new Float32Array(gw * gh), high = new Uint8Array(gw * gh);
  const sd = (x, y) => { x = Math.max(0, Math.min(W - 1, x)); y = Math.max(0, Math.min(H - 1, y)); const i = y * W + x; return walk[i] ? inn[i] * S - 2.5 : -(out[i] * S - 2.5); };
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const X = x * 2, Y = y * 2, i = y * gw + x; sdf[i] = (sd(X, Y) * 2 + sd(X + 1, Y) + sd(X - 1, Y) + sd(X, Y + 1) + sd(X, Y - 1)) / 6; }
  // on construit sur la roche, à moins de 120 px d'un couloir
  const map = { w, h, gw, gh, c, plein: 1, etages: [], terr: contours(sdf, gw, gh, c, -2).filter(l => !ring || Math.hypot(l[0][0] - cx, l[0][1] - cy) > 240).map(l => terrasse(l, HAUT)) }, loin = (l, R, x, y) => l.every(q => (q.x - x) ** 2 + (q.y - y) ** 2 >= R * R);
  poser(map, S, W, H, 42, (i, x, y) => !seul[i] && out[i] * S < 120 && loin(caves, safe, x, y) && loin(gates, ring ? 200 : 210, x, y) && (!ring || Math.hypot(x - cx, y - cy) > 230)); const { build, terr } = map;
  const free = (x, y) => { const i = Math.min(H - 1, y / S | 0) * W + Math.min(W - 1, x / S | 0); return walk[i] ? 0 : out[i] * S; }, deco = [], flat = [];
  for (let y = 26; y < h; y += 58) for (let x = 20; x < w; x += 62) { const X = x + (r() - .5) * 40, Y = y + (r() - .5) * 36; if (X > 0 && Y > 0 && free(X, Y) > 150 && [...caves, ...gates].every(q => (q.x - X) ** 2 + (q.y - Y) ** 2 > 140 * 140) && (!ring || Math.hypot(X - cx, Y - cy) > 260)) deco.push({ k: r() < .82 ? 'tree' : 'rock', x: X, y: Y, s: .8 + r() * .45, q: r() }); }
  for (let i = 0; i < w * h / 9000; i++) { const X = r() * w, Y = r() * h, f = free(X, Y); if (f > 12) flat.push({ k: r() < .5 ? 'fl' : 'tuft', x: X, y: Y, q: r() }); else if (!f && r() < .35) flat.push({ k: 'peb', x: X, y: Y, q: r() }); }
  const edges = solid.flatMap(p => p.map((a, i) => { const b = p[(i + 1) % p.length]; return [a[0], a[1], b[0], b[1]]; }));
  const rim = montrer(map, S, W, H); return { L, w, h, c, gw, gh, sdf, build, rim, niv: map.niv, use: map.use, terr, etages: [], plein: 1, high, caves, gates, isl, region: [], safe, deco, flat, ring, cx, cy, theme: THEMES[L.theme], solid, edges, net: 1 };
}
// Trajet d'un laser posé en x, y et tourné vers a : il sort de la roche, puis rebondit `n` fois sur les parois. Rien si la roche est trop épaisse devant lui.
function rayon(M, x, y, a, len, n) {
  let dx = Math.cos(a), dy = Math.sin(a), left = len, inside = M.solid.some(p => dansPoly(p, x, y)), start = inside; const pts = []; let px = x, py = y, last = -1; if (!inside) pts.push([x, y]);
  for (let k = 0; k < 60 && left > 1; k++) {
    let t = left, e = -1; for (let i = 0; i < M.edges.length; i++) { if (i === last) continue; const [ax, ay, bx, by] = M.edges[i], ex = bx - ax, ey = by - ay, d = dx * ey - dy * ex; if (Math.abs(d) < 1e-9) continue; const u = ((ax - px) * ey - (ay - py) * ex) / d, v = ((ax - px) * dy - (ay - py) * dx) / d; if (u > .01 && u < t && v >= 0 && v <= 1) { t = u; e = i; } }
    px += dx * t; py += dy * t; left -= t; last = e; if (e < 0 || px < 0 || py < 0 || px > M.w || py > M.h) { if (!inside) pts.push([px, py]); break; }
    const next = M.solid.some(p => dansPoly(p, px + dx * .5, py + dy * .5));
    if (inside && !next) { if (start && len - left > 150) return null; pts.push([px, py]); inside = start = false; }
    else if (!inside && next) { pts.push([px, py]); if (n-- <= 0) break; const [ax, ay, bx, by] = M.edges[e], l = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / l, ny = (bx - ax) / l, q = 2 * (dx * nx + dy * ny); dx -= q * nx; dy -= q * ny; }
  }
  return pts.length > 1 ? pts : null;
}
if (typeof module !== 'undefined') module.exports = { THEMES, LEVELS, DIFFS, buildLevel, rayon, seeded };

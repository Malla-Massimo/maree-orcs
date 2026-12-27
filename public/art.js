// Pastilles des éléments et des combos, et planche des effets (fumées, flammes, flaques, projectiles).
'use strict';
const INK = '#2b1d14';
const TAU = Math.PI * 2;

let LW = 1;   // épaisseur des contours (affinée pour les canons)
function blob(c, fill, path, lw = 5) { c.beginPath(); path(c); c.closePath(); c.fillStyle = fill; c.fill(); if (lw) { c.lineWidth = lw * LW; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); } }
const ell = (x, y, rx, ry, a = 0) => c => c.ellipse(x, y, rx, ry, a, 0, TAU);
const rr = (x, y, w, h, r) => c => c.roundRect(x, y, w, h, r);
const pts = (...p) => c => { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); };
function shine(c, x, y, rx, ry, a = -.5, o = .55) { c.fillStyle = `rgba(255,255,255,${o})`; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); }

// ---------- Couleurs ----------
const _rgb = h => { if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; return [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)); };
// k > 0 éclaircit vers le blanc, k < 0 assombrit vers l'encre
function shade(h, k) { const a = _rgb(h), b = k > 0 ? [255, 255, 255] : [30, 16, 24], q = Math.abs(k); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * q).toString(16).padStart(2, '0')).join(''); }
const lum = h => { const [r, g, b] = _rgb(h); return (r * .3 + g * .59 + b * .11) / 255; };

// ---------- 30 motifs, centrés sur (0,0), rayon d'environ 26 ----------
const poly = (n, r0, r1, a0 = -Math.PI / 2) => c => { for (let i = 0; i < n * 2; i++) { const a = a0 + i / n * Math.PI, r = i % 2 ? r1 : r0; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } };
const strokeP = (c, col, lw, path) => { c.lineCap = c.lineJoin = 'round'; c.beginPath(); path(c); c.lineWidth = lw + 7 * LW; c.strokeStyle = INK; c.stroke(); c.lineWidth = lw; c.strokeStyle = col; c.stroke(); };
const dotE = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const flameP = s => c => { c.moveTo(0, -27 * s); c.bezierCurveTo(6 * s, -14 * s, 21 * s, -8 * s, 18 * s, 9 * s); c.bezierCurveTo(16 * s, 28 * s, -16 * s, 28 * s, -18 * s, 9 * s); c.bezierCurveTo(-20 * s, 0, -12 * s, -6 * s, -11 * s, -15 * s); c.bezierCurveTo(-5 * s, -12 * s, -2 * s, -18 * s, 0, -27 * s); };
const MOTIF = {
  flamme(c, k) { blob(c, k, flameP(1)); c.save(); c.translate(0, 9); blob(c, shade(k, .6), flameP(.52), 0); c.restore(); },
  goutte(c, k) { blob(c, k, q => { q.moveTo(0, -27); q.bezierCurveTo(8, -12, 19, -3, 19, 8); q.bezierCurveTo(19, 30, -19, 30, -19, 8); q.bezierCurveTo(-19, -3, -8, -12, 0, -27); }); shine(c, -8, 8, 4, 8, .3, .7); },
  rocher(c, k) { blob(c, k, pts(-24, 18, -21, -5, -8, -21, 9, -19, 23, -3, 24, 18)); blob(c, shade(k, .35), pts(-19, -4, -8, -18, 8, -16, 1, -4), 0); blob(c, shade(k, -.3), pts(1, -4, 21, -3, 21, 15, 8, 15), 0); },
  spirale(c, k) { strokeP(c, k, 8, q => { for (let i = 0; i <= 40; i++) { const a = i / 40 * 11.5, r = 2.5 + i * .56; q.lineTo(Math.cos(a) * r, Math.sin(a) * r); } }); },
  eclair(c, k) { blob(c, k, pts(6, -28, -17, 4, -3, 4, -9, 28, 18, -7, 3, -7, 14, -28)); },
  flocon(c, k) { const p = q => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, x = Math.cos(a), y = Math.sin(a); q.moveTo(0, 0); q.lineTo(x * 23, y * 23); for (const s of [-1, 1]) { q.moveTo(x * 13, y * 13); q.lineTo(x * 13 + Math.cos(a + s * .9) * 9, y * 13 + Math.sin(a + s * .9) * 9); } } }; strokeP(c, lum(k) < .6 ? shade(k, .5) : k, 5, p); },
  feuille(c, k) { blob(c, k, q => { q.moveTo(-19, 22); q.bezierCurveTo(-30, -14, 2, -27, 24, -24); q.bezierCurveTo(26, 0, 12, 28, -19, 22); }); c.strokeStyle = shade(k, -.45); c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-23, 26); c.quadraticCurveTo(-4, 4, 15, -15); c.moveTo(-6, 7); c.lineTo(-10, -7); c.moveTo(-2, 4); c.lineTo(12, 5); c.stroke(); },
  crane(c, k) { const b = shade(k, .62); blob(c, b, rr(-11, 8, 22, 17, 5)); blob(c, b, ell(0, -4, 22, 19)); dotE(c, -8.5, -2, 6.5, INK); dotE(c, 8.5, -2, 6.5, INK); dotE(c, -8, -2, 2.5, k); dotE(c, 9, -2, 2.5, k); blob(c, INK, pts(0, 5, -3, 11, 3, 11), 0); c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); for (const x of [-4, 4]) { c.moveTo(x, 17); c.lineTo(x, 24); } c.stroke(); },
  soleil(c, k) { blob(c, shade(k, -.12), poly(9, 28, 17)); blob(c, shade(k, .3), ell(0, 0, 14, 14), 4); shine(c, -4, -5, 5, 3, -.5, .8); },
  lune(c, k) { blob(c, shade(k, .2), q => { q.arc(0, 0, 25, .75, TAU - .75 + .3, false); q.quadraticCurveTo(-7, -4, 18, 17); }); dotE(c, -13, -6, 4, shade(k, -.25)); dotE(c, -10, 9, 3, shade(k, -.25)); },
  engrenage(c, k) { blob(c, k, q => { for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, r = i % 4 < 2 ? 27 : 19; q.lineTo(Math.cos(a) * r, Math.sin(a) * r); } }); blob(c, shade(k, -.45), ell(0, 0, 8, 8), 4); shine(c, -8, -11, 5, 2.5); },
  rune(c, k) { blob(c, shade(k, -.35), pts(0, -28, 20, -10, 20, 12, 0, 28, -20, 12, -20, -10)); c.strokeStyle = shade(k, .65); c.lineWidth = 5; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(-6, 17); c.lineTo(-6, -15); c.lineTo(9, -5); c.lineTo(-6, 3); c.lineTo(9, 15); c.stroke(); },
  bulle(c, k) { blob(c, k, ell(-5, 5, 19, 19)); shine(c, -12, -3, 6, 4, -.6, .85); blob(c, shade(k, .3), ell(16, -14, 9, 9), 4); blob(c, shade(k, .15), ell(18, 17, 6, 6), 4); },
  atome(c, k) { for (let i = 0; i < 3; i++) { c.save(); c.rotate(i * Math.PI / 3); strokeP(c, k, 4, ell(0, 0, 25, 9.5)); c.restore(); } for (let i = 0; i < 3; i++) { c.save(); c.rotate(i * Math.PI / 3); c.strokeStyle = k; c.lineWidth = 4; c.beginPath(); c.ellipse(0, 0, 25, 9.5, 0, 0, TAU); c.stroke(); c.restore(); } blob(c, shade(k, .6), ell(0, 0, 8, 8), 4); },
  tentacule(c, k) { const p = q => { q.moveTo(-10, 25); q.bezierCurveTo(-24, -2, -6, -24, 10, -18); q.bezierCurveTo(24, -12, 14, 5, 4, -3); }; strokeP(c, k, 13, p); for (const [x, y, r] of [[-13, 12, 3.5], [-13, 0, 3.2], [-7, -11, 3], [5, -15, 2.5]]) dotE(c, x, y, r, shade(k, .6)); },
  epine(c, k) { strokeP(c, k, 8, q => { q.moveTo(-23, 18); q.bezierCurveTo(-10, -22, 8, 26, 23, -16); }); for (const [x, y, a] of [[-15, -1, -2.3], [-2, 3, 1.9], [2, 0, -1.3], [15, 4, .7]]) { c.save(); c.translate(x, y); c.rotate(a); blob(c, shade(k, .55), pts(0, -5, 15, 0, 0, 5), 3.5); c.restore(); } },
  nuage(c, k) { const p = q => { q.moveTo(-18, 15); q.arc(-15, 5, 11, 1.7, 4.5); q.arc(-3, -7, 13, 3.5, 5.7); q.arc(14, 3, 12, 4.7, 7.7); }; blob(c, k, p); shine(c, -5, -10, 7, 4, -.3, .8); },
  plume(c, k) { blob(c, k, q => { q.moveTo(-16, 25); q.bezierCurveTo(-26, -6, 2, -30, 20, -26); q.bezierCurveTo(24, -12, 16, -6, 12, -4); q.lineTo(15, 2); q.bezierCurveTo(8, 12, 0, 18, -16, 25); }); strokeP(c, shade(k, .65), 0.5, q => { q.moveTo(-22, 28); q.quadraticCurveTo(-4, 4, 12, -18); }); },
  vague(c, k) { blob(c, k, q => { q.moveTo(-27, 20); q.bezierCurveTo(-24, -14, 0, -30, 20, -16); q.bezierCurveTo(28, -8, 22, 2, 14, 0); q.bezierCurveTo(16, -10, 2, -8, 4, 5); q.bezierCurveTo(6, 16, 18, 19, 27, 20); }); c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(-3, -17, 15, -11); c.stroke(); },
  cristal(c, k) { blob(c, shade(k, -.2), pts(8, 22, 12, -6, 20, -13, 26, -4, 23, 22), 4); blob(c, k, pts(-12, 23, -16, -10, -3, -28, 9, -10, 8, 23)); blob(c, shade(k, .55), pts(-12, -9, -3, -24, -3, 19, -9, 19), 0); },
  arcenciel(c) { c.lineCap = 'butt'; c.strokeStyle = INK; c.lineWidth = 28; c.beginPath(); c.arc(0, 15, 17, Math.PI - .12, TAU + .12); c.stroke(); ['#ff5a4a', '#ffd23e', '#5ed05a', '#4aa8ff'].forEach((q, i) => { c.strokeStyle = q; c.lineWidth = 5.4; c.beginPath(); c.arc(0, 15, 25 - i * 5.2, Math.PI, TAU); c.stroke(); }); },
  fiole(c, k) { blob(c, '#e9f6ff', q => { q.moveTo(-7, -22); q.lineTo(-7, -7); q.lineTo(-21, 17); q.quadraticCurveTo(-22, 26, -13, 26); q.lineTo(13, 26); q.quadraticCurveTo(22, 26, 21, 17); q.lineTo(7, -7); q.lineTo(7, -22); }); blob(c, k, pts(-11, 6, 11, 6, 18, 20, 13, 23, -13, 23, -18, 20), 0); blob(c, '#a8703c', rr(-9, -28, 18, 9, 3), 4); dotE(c, -4, 14, 3, '#fff'); dotE(c, 5, 10, 2, '#fff'); },
  aimant(c, k) { c.lineCap = 'butt'; const p = (lw, s, a = 1) => { c.strokeStyle = s; c.lineWidth = lw; c.beginPath(); c.moveTo(-15, 24 * a); c.lineTo(-15, -4); c.arc(0, -4, 15, Math.PI, TAU); c.lineTo(15, 24 * a); c.stroke(); }; p(21, INK, 1.12); p(12, k); c.fillStyle = '#eef3f8'; c.fillRect(-21, 13, 12, 11); c.fillRect(9, 13, 12, 11); },
  oeil(c, k) { blob(c, '#fff', q => { q.moveTo(-28, 0); q.quadraticCurveTo(0, -34, 28, 0); q.quadraticCurveTo(0, 34, -28, 0); }); blob(c, k, ell(0, 0, 12, 12), 3.5); blob(c, INK, ell(0, 0, 4, 9), 0); shine(c, -5, -5, 3, 2.5, 0, 1); },
  piece(c, k) { blob(c, shade(k, -.3), ell(3, 3, 23, 23)); blob(c, k, ell(-1, -1, 23, 23)); c.strokeStyle = shade(k, -.35); c.lineWidth = 3.5; c.beginPath(); c.arc(-1, -1, 15.5, 0, TAU); c.stroke(); c.save(); c.translate(-1, -1); blob(c, shade(k, .6), poly(4, 11, 4), 0); c.restore(); },
  fleur(c, k) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - 1.57; blob(c, k, ell(Math.cos(a) * 15, Math.sin(a) * 15, 11, 11), 4.5); } blob(c, lum(k) > .75 ? '#ff9a3a' : '#ffe14a', ell(0, 0, 9.5, 9.5), 4); },
  fantome(c, k) { blob(c, shade(k, .5), q => { q.moveTo(-19, 24); q.lineTo(-19, -5); q.bezierCurveTo(-19, -34, 19, -34, 19, -5); q.lineTo(19, 24); q.lineTo(11, 16); q.lineTo(5, 24); q.lineTo(-2, 16); q.lineTo(-9, 24); q.lineTo(-13, 17); }); dotE(c, -6, -7, 4.5, INK); dotE(c, 8, -7, 4.5, INK); blob(c, INK, ell(1, 4, 4, 5.5), 0); },
  lame(c, k) { c.save(); c.rotate(.7); blob(c, shade(k, .3), pts(0, -31, 7, -21, 7, 9, -7, 9, -7, -21)); blob(c, shade(k, -.15), pts(0, -28, 5, -20, 5, 9, 0, 9), 0); blob(c, '#ffd23e', rr(-13, 8, 26, 6, 3), 4); blob(c, '#8a5a2b', rr(-4, 14, 8, 13, 3), 4); c.restore(); },
  champignon(c, k) { blob(c, '#fff3d6', rr(-8, 0, 16, 25, 6)); blob(c, k, q => { q.moveTo(-26, 5); q.bezierCurveTo(-26, -34, 26, -34, 26, 5); q.quadraticCurveTo(0, 13, -26, 5); }); for (const [x, y, r] of [[-12, -6, 5], [5, -15, 5], [14, -2, 4]]) dotE(c, x, y, r, '#fff'); },
  etoile(c, k) { blob(c, shade(k, -.05), poly(5, 28, 13)); blob(c, shade(k, .6), poly(5, 15, 7), 0); },
};
function drawMotif(c, name, col, x, y, s = 1, rot = 0) { c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); (MOTIF[name] || MOTIF.etoile)(c, col); c.restore(); }

// ---------- Pastilles ----------
// Élément de base : son orbe. Combo : un médaillon de pierre et de métal, avec son emblème gravé.
function essIcon(key, px) {
  const e = ESS[key], k = mkCv(px), c = k.getContext('2d'); c.scale(px / 100, px / 100); c.imageSmoothingQuality = 'high';
  if (e.tier === 1 && SPR.deco.s['orb_' + key]) { const g = c.createRadialGradient(50, 50, 5, 50, 50, 48); g.addColorStop(0, e.col + 'aa'); g.addColorStop(1, e.col + '00'); c.fillStyle = g; c.fillRect(0, 0, 100, 100); c.drawImage(spriteIcon('deco', 'orb_' + key, Math.round(px * 1)), 0, 0, 100, 100); return k; }
  const rim = e.tier === 3 ? ['#fff0b0', '#d99a24', '#6a3e0c'] : ['#e6e2d8', '#8d8577', '#3a342c'], disc = (r, a, b, m) => { const g = c.createLinearGradient(20, 50 - r, 80, 50 + r); g.addColorStop(0, a); g.addColorStop(.5, m || b); g.addColorStop(1, b); c.fillStyle = g; c.beginPath(); c.arc(50, 50, r, 0, TAU); c.fill(); };
  if (e.tier === 3) { c.fillStyle = '#c0841c'; for (let i = 0; i < 8; i++) { c.save(); c.translate(50, 50); c.rotate(i / 8 * TAU); c.beginPath(); c.moveTo(-7, -40); c.lineTo(0, -50); c.lineTo(7, -40); c.fill(); c.restore(); } }
  disc(46, rim[0], rim[2], rim[1]); disc(39, rim[2], rim[0], rim[1]); const g = c.createRadialGradient(42, 36, 3, 50, 50, 38); g.addColorStop(0, shade(e.col, -.35)); g.addColorStop(1, shade(e.col, -.82)); c.fillStyle = g; c.beginPath(); c.arc(50, 50, 36, 0, TAU); c.fill();
  c.save(); c.shadowColor = e.col; c.shadowBlur = px * .1; drawMotif(c, e.mo, lum(e.col) < .3 ? shade(e.col, .35) : e.col, 50, 50, .98); c.restore();
  const s = c.createLinearGradient(0, 14, 0, 52); s.addColorStop(0, 'rgba(255,255,255,.34)'); s.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = s; c.beginPath(); c.ellipse(50, 33, 29, 18, 0, 0, TAU); c.fill(); return k;
}

// ---------- Planche des effets : le décor en haut, les effets dessous ----------
const FXH = 1270;
function buildAtlas() {
  const D = SPR.deco, W = D.w, H = D.h + FXH, cv = mkCv(W, H), c = cv.getContext('2d'), S = {}; let x = 8, y = D.h + 8, h = 0; c.drawImage(IMG.decor, 0, 0);
  for (const n in D.s) { const s = D.s[n]; S[n] = [(s[0] + .5) / W, (s[1] + .5) / H, (s[0] + s[2] - .5) / W, (s[1] + s[3] - .5) / H]; }
  const add = (name, w, hh, draw) => { if (x + w + 8 > W) { x = 8; y += h + 16; h = 0; } c.save(); c.translate(x, y); c.beginPath(); c.rect(-4, -4, w + 8, hh + 8); c.clip(); draw(c, w, hh); c.restore(); S[name] = [x / W, y / H, (x + w) / W, (y + hh) / H]; x += w + 16; h = Math.max(h, hh); };
  // bruit lissé, pour des bords et des matières irréguliers
  const rnd = seeded(77), N = 64, G = Float32Array.from({ length: N * N }, rnd), n2 = (u, v) => { const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, f = a * a * (3 - 2 * a), g = b * b * (3 - 2 * b), at = (p, q) => G[(q & 63) * N + (p & 63)]; return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g; }, fbm = (u, v) => n2(u, v) * .5 + n2(u * 2.1 + 9, v * 2.1) * .27 + n2(u * 4.3, v * 4.3 + 5) * .15 + n2(u * 9, v * 9) * .08, sat = v => v < 0 ? 0 : v > 1 ? 1 : v, ss = (a, b, v) => { v = sat((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const px = (name, s, f) => add(name, s, s, k => { const t = mkCv(s), q = t.getContext('2d'), im = q.createImageData(s, s); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const u = (i + .5) / s * 2 - 1, v = (j + .5) / s * 2 - 1, [l, a] = f(u, v, Math.hypot(u, v), Math.atan2(v, u)), o = (j * s + i) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = sat(l) * 255; im.data[o + 3] = sat(a) * 255; } q.putImageData(im, 0, 0); k.drawImage(t, 0, 0); });
  px('glow', 128, (u, v, d) => [1, Math.pow(sat(1 - d), 1.8)]);
  px('feuille', 48, (u, v) => { const w = .42 * Math.sqrt(sat(1 - v * v)) * (1 - v * .25); return [.8 + (Math.abs(u) < .05 ? .3 : 0) + u * .3, ss(w, w - .1, Math.abs(u))]; });
  px('dot', 64, (u, v, d) => [1, ss(1, .82, d)]);
  px('shadow', 96, (u, v, d) => [1, ss(1, .25, d)]);
  px('ball', 64, (u, v, d) => [sat(1.05 - Math.hypot(u + .35, v + .45) * .62) + (Math.hypot(u + .35, v + .42) < .2 ? .3 : 0), ss(.95, .86, d)]);
  px('ring', 256, (u, v, d) => [1, ss(.99, .93, d) * (ss(.55, .95, d) ** 2 * .75 + ss(.88, .94, d) * .25)]);
  px('range', 512, (u, v, d) => [1, ss(.99, .985, d) * (.13 + ss(.965, .975, d) * .8)]);
  px('puff', 128, (u, v, d) => { const n = fbm(u * 2.4 + 20, v * 2.4 + 20); return [.62 + sat(.55 - v * .32 - u * .15) * .5 * (.6 + n * .8), ss(1, .12, d + (n - .5) * 1.1)]; });
  px('fume', 128, (u, v, d) => { const n = fbm(u * 3 + 40, v * 3 + 3); return [.8 + n * .3, ss(1, .1, d + (n - .5) * .9) * .8]; });
  px('flame', 128, (u, v) => { const w = (.62 - Math.abs(v - .25) * .3) * (v < 0 ? 1 + v * .85 : Math.sqrt(sat(1 - v * v))), n = (fbm(u * 2 + 7, v * 2.6 + 31) - .5) * .7, e = Math.abs(u + n * .6 * (1 - v)) / Math.max(.02, w); return [1, ss(1, .25, e) * ss(-1, -.6, v)]; });
  px('pop', 96, (u, v, d, a) => [.9, ss(.95, .4, d + (fbm(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + 9) - .5) * 1.3)]);
  px('star', 64, (u, v, d) => [1, sat(Math.pow(sat(1 - d * 1.5), 2) * 1.6 + sat(1 - Math.abs(u) * 14) * sat(1 - Math.abs(v)) ** 2 + sat(1 - Math.abs(v) * 14) * sat(1 - Math.abs(u)) ** 2)]);
  for (let q = 0; q < 4; q++) px('splat' + q, 96, (u, v, d, a) => { const n = fbm(u * 5 + q * 11 + 3, v * 5 + q * 7), e = .38 + n2(Math.cos(a) * 2.6 + q * 5 + 9, Math.sin(a) * 2.6 + 9) * .55; return [.8 + n * .35, Math.max(ss(e, e - .16, d), ss(.68, .74, n2(u * 9 + q * 3 + 30, v * 9 + 30)) * ss(.95, .6, d) * .9) * (.75 + n * .4)]; });
  // flaque : bord irrégulier, liseré clair, reflets
  for (let q = 0; q < 3; q++) px('pool' + q, 256, (u, v, d, a) => { const e = .84 + (fbm(Math.cos(a) * 1.7 + 9 + q * 4, Math.sin(a) * 1.7 + 9) - .5) * .52, n = fbm(u * 3 + 11 * q, v * 5); return [.62 + n * .42 + ss(e - .16, e - .05, d) * .24 + ss(.68, .74, n) * .28, ss(e, e - .05, d)]; });
  px('ice', 256, (u, v, d, a) => { const e = .86 + (n2(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + 9) - .5) * .4; let c1 = 9, c2 = 9; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const U = u * 3.2 + 8, V = v * 3.2 + 8, I = Math.floor(U) + i, J = Math.floor(V) + j, p = Math.hypot(I + G[(J & 63) * N + (I & 63)] - U, J + G[(I & 63) * N + (J & 63)] - V); if (p < c1) { c2 = c1; c1 = p; } else if (p < c2) c2 = p; } return [.78 + (c1 < .3 ? .06 : 0) + ss(.09, .02, c2 - c1) * .35 - c1 * .12, ss(e, e - .03, d) * (.72 + ss(.1, .02, c2 - c1) * .28)]; });
  px('fissure', 256, (u, v, d, a) => { const e = .85 + (fbm(Math.cos(a) * 2 + 9, Math.sin(a) * 2 + 9) - .5) * .4, n = Math.abs(fbm(u * 3 + 3, v * 3 + 8) - .5); return [1, ss(e, e - .1, d) * ss(.09, .01, n)]; });
  // volutes : un amas de boules, éclairé du haut à gauche, base plate
  for (let q = 0; q < 3; q++) { const B = Array.from({ length: 15 }, (_, i) => { const u = (i / 14 - .5) * 1.1, h = 1 - u * u * 2.2; return [u + (rnd() - .5) * .16, .34 - rnd() * .8 * h, .25 + rnd() * .2 * h]; }), F = (u, v) => { let m = 0; for (const b of B) { const d = 1 - Math.hypot(u - b[0], (v - b[1]) * 1.15) / b[2]; if (d > 0) m += d * d * 1.5; } return Math.min(1.5, Math.sqrt(m)) + (fbm(u * 3.4 + 11 + q * 7, v * 3.4 + 21) - .5) * .75; };
    px('nuage' + q, 192, (u, v) => { const f = F(u, v); return [.78 - v * .2 + (f - F(u - .07, v - .11)) * .5 + (fbm(u * 5 + 3, v * 5 + q) - .5) * .16, ss(.04, .78, f) * ss(1, .8, Math.max(Math.abs(u), Math.abs(v)))]; }); }
  add('swirl', 256, 256, k => { const g = k.createRadialGradient(128, 128, 0, 128, 128, 126); g.addColorStop(0, 'rgba(6,0,18,1)'); g.addColorStop(.22, 'rgba(26,8,66,.96)'); g.addColorStop(.6, 'rgba(100,56,200,.45)'); g.addColorStop(1, 'rgba(120,60,240,0)'); k.fillStyle = g; k.fillRect(0, 0, 256, 256); k.lineCap = 'round'; for (let q = 0; q < 26; q++) { const o = rnd() * 6.28, r0 = 20 + rnd() * 70; k.strokeStyle = `rgba(${200 + rnd() * 55 | 0},${180 + rnd() * 60 | 0},255,${.1 + rnd() * .4})`; k.lineWidth = 1 + rnd() * 5; k.beginPath(); for (let i = 0; i < 22; i++) { const a = o + i * .11, r = r0 + i * 1.7; k.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } k.stroke(); } });
  add('white', 16, 16, k => { k.fillStyle = '#fff'; k.fillRect(-4, -4, 24, 24); });
  add('line', 16, 64, k => { const g = k.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.35, 'rgba(255,255,255,.5)'); g.addColorStop(.5, '#fff'); g.addColorStop(.65, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = g; k.fillRect(-4, 0, 24, 64); });
  // projectiles en gris clair : le rendu les teinte
  const met = (k, y0, y1) => { const g = k.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#d5d8dc'); g.addColorStop(.8, '#6c7178'); g.addColorStop(1, '#3c4046'); return g; };
  px('p_boulet', 64, (u, v, d) => [sat(1.1 - Math.hypot(u + .3, v + .4) * .78), ss(.8, .7, d)]);
  add('p_rafale', 96, 40, k => { k.fillStyle = met(k, 8, 32); k.beginPath(); k.moveTo(6, 10); k.lineTo(58, 10); k.quadraticCurveTo(86, 12, 91, 20); k.quadraticCurveTo(86, 28, 58, 30); k.lineTo(6, 30); k.fill(); k.fillStyle = 'rgba(0,0,0,.35)'; k.fillRect(14, 10, 3, 20); });
  add('p_obus', 80, 64, k => { k.fillStyle = met(k, 10, 54); k.beginPath(); k.moveTo(8, 11); k.lineTo(40, 11); k.quadraticCurveTo(74, 14, 74, 32); k.quadraticCurveTo(74, 50, 40, 53); k.lineTo(8, 53); k.fill(); k.fillStyle = 'rgba(0,0,0,.4)'; k.fillRect(16, 11, 4, 42); k.fillRect(36, 11, 3, 42); });
  px('p_mortier', 72, (u, v, d, a) => [sat(1.1 - Math.hypot(u + .3, v + .4) * .8), ss(.82 + (Math.cos(a * 8) > .8 ? .12 : 0), .72, d)]);
  add('shard', 64, 32, k => { k.fillStyle = met(k, 2, 30); k.beginPath(); k.moveTo(4, 16); k.lineTo(26, 5); k.lineTo(60, 16); k.lineTo(26, 27); k.fill(); k.fillStyle = 'rgba(255,255,255,.6)'; k.beginPath(); k.moveTo(8, 15); k.lineTo(26, 6); k.lineTo(56, 15); k.fill(); });
  add('missile', 96, 48, k => { k.fillStyle = met(k, 12, 36); k.beginPath(); k.moveTo(20, 13); k.lineTo(62, 13); k.quadraticCurveTo(90, 17, 90, 24); k.quadraticCurveTo(90, 31, 62, 35); k.lineTo(20, 35); k.fill(); k.fillStyle = '#7a3030'; k.beginPath(); k.moveTo(14, 5); k.lineTo(34, 14); k.lineTo(34, 34); k.lineTo(14, 43); k.fill(); });
  for (const m in MOTIF) add('m_' + m, 64, 64, k => { const e = Object.values(ESS).find(q => q.mo === m); drawMotif(k, m, e ? e.col : '#ffd23e', 32, 32, .98); });
  if (y + h > H) throw new Error('planche pleine ' + (y + h - H)); return { cv, S };
}

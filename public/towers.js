// Les tours : 68 styles, chacun en quatre étapes de plus en plus imposantes. Une tour garde la trace de tout ce qu'on lui ajoute : matières de ses éléments, anciens corps, et un objet par amélioration. Repère : pied de la tour en (0,0), une unité = une unité du monde.
'use strict';
const STYLES = {
  medieval: { nm: 'Médiéval' }, steampunk: { nm: 'Steampunk' }, futur: { nm: 'Futuriste' }, pirate: { nm: 'Pirate' }, samourai: { nm: 'Samouraï' }, azteque: { nm: 'Aztèque' }, ferraille: { nm: 'Ferraille' }, nain: { nm: 'Forteresse naine' }, empire: { nm: 'Empire galactique' }, rebelle: { nm: 'Rébellion' }, viking: { nm: 'Viking' },
  dragon: { nm: 'Dragon' }, necro: { nm: 'Nécropole' }, portail: { nm: 'Portail' }, elfe: { nm: 'Elfique' }, abysses: { nm: 'Abysses' }, insecte: { nm: 'Ruche' }, alien: { nm: 'Extraterrestre' }, citrouille: { nm: 'Citrouille' }, celeste: { nm: 'Céleste' }, volcan: { nm: 'Volcan' }, glace: { nm: 'Palais de glace' },
  // d'après les images de référence : im = image, so = socle, pr = accessoires, fl = petites tours qui l'accompagnent
  arcane: { nm: 'Tour des arcanes', im: 'arcane', so: 'sombre', pr: 'cristaux' }, jungle: { nm: 'Jungle', im: 'jungle', so: 'pierre', pr: 'pics' }, egypte: { nm: 'Égyptien', im: 'egypte', so: 'pierre', pr: 'brasero' }, tempete: { nm: 'Tempête', im: 'tempete', so: 'pierre', pr: 'cristaux' }, cristal: { nm: 'Cristal de mage', im: 'cristal', so: 'sombre', pr: 'cristaux' }, champi: { nm: 'Champignon', im: 'champi', so: 'pierre', pr: 'pics' },
  jumele: { nm: 'Canons jumelés', im: 'r_jumele', so: 'metal', pr: 'tourelle' }, ion: { nm: 'Tour ionique', im: 'r_ion', so: 'metal', pr: 'cristaux' }, plasma: { nm: 'Plasma', im: 'r_plasma', so: 'metal', pr: 'tourelle' }, rail: { nm: 'Canon électrique', im: 'r_rail', so: 'metal', pr: 'tourelle' }, bio: { nm: 'Bio-mutant', im: 'r_bio', so: 'sombre', pr: 'pics' }, prisme: { nm: 'Prisme', im: 'r_cristal', so: 'metal', pr: 'cristaux' },
  baliste: { nm: 'Baliste', im: 'r_baliste', so: 'pierre', pr: 'pics' }, trebuchet: { nm: 'Trébuchet', im: 'r_trebuchet', so: 'pierre', pr: 'banniere' }, chaudron: { nm: 'Chaudron', im: 'r_chaudron', so: 'pierre', pr: 'brasero' }, arbalete: { nm: 'Arbalète à répétition', im: 'r_arbalete', so: 'pierre', pr: 'pics' }, cloche: { nm: 'Beffroi', im: 'r_cloche', so: 'pierre', pr: 'banniere' }, mortier: { nm: 'Mortier blindé', im: 'r_mortier', so: 'metal', pr: 'tourelle' },
  forge: { nm: 'Forge', im: 'r_forge', so: 'metal', pr: 'brasero' }, gatling: { nm: 'Mitrailleuse', im: 'r_gatling', so: 'metal', pr: 'tourelle' }, tesla: { nm: 'Tesla', im: 'r_tesla', so: 'metal', pr: 'cristaux' }, scie: { nm: 'Scies', im: 'r_scie', so: 'metal', pr: 'pics' }, presse: { nm: 'Presse runique', im: 'r_presse', so: 'metal', pr: 'brasero' }, gaz: { nm: 'Gaz toxique', im: 'r_gaz', so: 'metal', pr: 'tourelle' },
  ossuaire: { nm: 'Ossuaire', im: 'r_ossuaire', so: 'sombre', pr: 'statue' }, enfer: { nm: 'Porte des enfers', im: 'r_enfer', so: 'sombre', pr: 'brasero' }, vampire: { nm: 'Vampire', im: 'r_vampire', so: 'sombre', pr: 'statue' }, vigie: { nm: 'Vigie pirate', im: 'r_vigie', so: 'pierre', pr: 'banniere' }, serpent: { nm: 'Temple du serpent', im: 'r_serpent', so: 'pierre', pr: 'brasero' }, pagode: { nm: 'Pagode', im: 'r_pagode', so: 'pierre', pr: 'brasero' },
  // corps et arme séparés (CORPS et ARMS dans summons.js)
  romain: { nm: 'Romain' }, grec: { nm: 'Grec' }, pharaon: { nm: 'Pharaon' }, muraille: { nm: 'Grande Muraille' }, western: { nm: 'Western' }, nautilus: { nm: 'Nautilus' }, cyber: { nm: 'Cyberpunk', so: 'metal' }, babylone: { nm: 'Babylone' }, orient: { nm: 'Mille et une nuits' }, druide: { nm: 'Druidique' }, gothique: { nm: 'Cathédrale', so: 'sombre' }, bunker: { nm: 'Bunker', so: 'metal' }, silo: { nm: 'Pas de tir', so: 'metal' }, tsar: { nm: 'Kremlin' }, mali: { nm: 'Cité de terre' }, observatoire: { nm: 'Observatoire', so: 'sombre' },
};
const cannonLevel = t => Math.min(16, t.lvl);
const cannonStage = t => { const l = cannonLevel(t); return !t.sty || l < 2 && !t.arme ? 0 : l < 5 ? 1 : l < 8 ? 2 : l < 11 ? 3 : 4; };
const _from = [1, 2, 5, 8, 11], _step = [0, .07, .06, .05, .035];
// À l'intérieur d'une étape, la tour grandit un peu à chaque niveau
// Cartes à goulots : peu de tours et toute la carte à l'écran, les petites sont dessinées plus grandes
const _gros = [1.35, 1.32, 1.15, 1, 1], _brut = t => (1 + (cannonLevel(t) - _from[cannonStage(t)]) * _step[cannonStage(t)]) * (MAP && MAP.L.cap ? _gros[cannonStage(t)] : 1);
// Une tour ne déborde jamais de sa terrasse : t.room est la demi-largeur libre autour d'elle (voir roomAt). Elle grandit à chaque niveau, de moins en moins vite quand la place manque.
const cannonGrow = t => { const g = _brut(t); if (!t.room || t.room >= ROOM) return g; const n = towerSize(t).w * .44 * g; return g / Math.sqrt(1 + n * n * (1 / t.room ** 2 - 1 / ROOM ** 2)); };
const TOWER_H = [46, 62, 92, 128, 168], SOCLE_UP = [0, 0, 5, 9, 12];
const towerImg = (sty, s) => STYLES[sty].im || sty + '_' + s;
// Éléments de base d'une tour, du premier reçu au dernier
function towerEls(t) { const l = []; const go = k => ESS[k].from ? ESS[k].from.forEach(go) : l.includes(k) || l.push(k); (t.ess || []).forEach(go); return l; }
// Petites tours accolées : les anciens corps, puis un corps pour chaque élément que la tour ne montre pas encore
function towerAnnex(t) {
  const s = cannonStage(t), n = [0, 1, 2, 3, 4][s]; if (!s) return []; const out = (t.skins || []).filter(q => STYLES[q[0]]).map(q => [q[0], q[1]]), on = [t.sty, ...out.map(q => q[0])];
  towerEls(t).forEach((e, i) => { const L = STYLE_FOR[e]; if (!L || on.some(q => L.includes(q))) return; const c = L.filter(q => !on.includes(q)).slice(0, 4), q = c[(t.dna >>> i) % c.length]; if (q) { out.push([q, 0]); on.push(q); } }); return out.slice(-n);
}
const SLOT = [[-.6, -.05, .56], [.6, -.03, .52], [.38, .1, .36], [-.36, .11, .34]];   // place des annexes : x, y et hauteur, en parts de la tour
// Corps + arme : boîte de l'ensemble en unités du modèle, pied du corps en (0,0). k : échelle de l'arme, py : hauteur de la plate-forme
const COS28 = .883, _duo = new Map();
function duo(sty, s, arm) {
  const key = sty + s + arm; let q = _duo.get(key); if (q) return q; const B = SPR.towers[sty + '_' + s], A = SPR.arms[arm], [H, P] = SPR.tops[sty + '_' + s], k = P / .58, py = H * COS28, b = B[4], a = A[4] * k;
  q = { k, py, bw: B[0] * b, up: Math.max(B[1] * B[3] * b, py + A[1] * A[3] * a), dn: B[1] * (1 - B[3]) * b, w: 2 * Math.max(B[0] * B[2] * b, B[0] * (1 - B[2]) * b, A[0] * A[2] * a, A[0] * (1 - A[2]) * a) }; _duo.set(key, q); return q;
}
function towerFit(sty, s, side, arm) {
  const D = CORPS.includes(sty) ? duo(sty, s, arm || sty) : null, T = D ? [D.w, D.up + D.dn, .5, D.up / (D.up + D.dn)] : SPR.towers[towerImg(sty, s)], a = T[0] / (T[1] * T[3]); let h = TOWER_H[s] * (side ? .9 : 1), w = h * a; const m = TOWER_H[s] * (side ? .82 : .98); if (w > m) { w = m; h = w / a; }
  const b = D ? Math.min(w, h / D.up * D.bw) : w;   // largeur du corps seul : l'arme peut dépasser du socle
  return { w, b, h, H: h / T[3], sw: s > 1 ? Math.max(b * (s > 2 ? 1.26 : 1.14), side ? b * 1.5 : 0) : 0 };
}
// Dimensions sans attendre les images : largeur, hauteur, et point d'où partent les tirs
const _size = new Map();
function towerSize(t) {
  const s = cannonStage(t), n = towerAnnex(t).length, key = (s ? t.sty + (armOf(t) || '') : 'base') + s + (n ? '+' : ''); let z = _size.get(key); if (z) return z;
  if (!s) { const T = SPR.towers.base_1, k = TOWER_H[0] / (T[1] * T[3]); z = { w: T[0] * k, h: TOWER_H[0], d: T[1] * (1 - T[3]) * k, x0: -T[0] * T[2] * k }; }
  else { const q = towerFit(t.sty, s, n, armOf(t)), up = s > 1 ? SOCLE_UP[s] : 0; z = { w: Math.max(q.w * 1.24, q.sw * 1.14, n ? q.w * 1.95 : 0), h: q.h + up + 6, d: Math.max(q.H - q.h, q.sw * .34, q.w * .24) + 4 }; z.x0 = -z.w / 2; }
  z.top = z.h * (!s ? .62 : .8); _size.set(key, z); return z;
}
const cannonReach = t => towerSize(t).top * cannonGrow(t);   // hauteur du bout du canon au-dessus du sol
// Images dont la tour a besoin ; vrai si le corps principal est là (les annexes s'ajoutent dès qu'elles arrivent)
const bodyReady = (sty, s, arm, fn) => { const a = need('t_' + towerImg(sty, s), fn), b = !CORPS.includes(sty) || need('t_' + (arm || sty) + '_a1', fn); return a && b; }, annexReady = (t, fn) => towerAnnex(t).map(q => bodyReady(q[0], 2, null, fn) ? 1 : 0).join('');
function towerReady(t, fn) { const s = cannonStage(t); if (s) annexReady(t, fn); return s ? !!bodyReady(t.sty, s, armOf(t), fn) : !!need('t_base_1', fn); }
const towerSig = t => { const s = cannonStage(t); return s ? [t.sty, armOf(t), s, t.pal, t.dna % 997, towerEls(t).join('.'), towerAnnex(t).map(q => q.join('.')).join('_'), annexReady(t), (t.ups || []).map(upProp).join('.')].join() : 'base'; };

// Chaque amélioration pose un objet au pied de la tour : [image, hauteur, teinte]
const EL_PROP = { feu: ['prop_brasero', 1.1, 0], huile: ['prop_brasero', 1, 40], eau: ['prop_cristaux', .9, -60], roche: ['roc_e', .75, 0], vent: ['prop_banniere', 1.35, 180], foudre: ['prop_cristaux', 1, 130], glace: ['glace_0', 1, 0], plante: ['buis_d', .95, 0], peste: ['prop_statue', 1.1, 60], lumiere: ['cristal_1', 1, 140], ombre: ['violet_0', 1, 0], metal: ['prop_tourelle', 1, 0], arcane: ['cristal_0', 1, 60], acide: ['prop_cristaux', 1, -150] };
const ST_PROP = { dmg: 'prop_tourelle', rate: 'prop_tourelle', count: 'prop_tourelle', range: 'prop_banniere', crit: 'prop_banniere', critM: 'prop_statue', luck: 'prop_statue', gold: 'prop_statue', area: 'prop_brasero', dur: 'prop_brasero', knock: 'prop_pics', pierce: 'prop_pics' };
const upProp = c => c.fam === 'stat' ? 's' + c.riders[0][0] : c.fam === 'summon' ? 'i' : 'e' + (c.mix ? c.mix.with && ESS[c.el] && !ESS[c.el].from ? c.el : 'arcane' : c.el);
const propOf = k => { if (k === 'i') return ['prop_statue', 1.25, 0]; const n = k.slice(1); if (k[0] === 's') return [ST_PROP[n] || 'prop_pics', n === 'range' ? 1.4 : 1, n === 'crit' ? 90 : n === 'gold' ? 30 : 0]; let e = n; while (ESS[e] && ESS[e].from) e = ESS[e].from[0]; return EL_PROP[e] || EL_PROP.arcane; };

// ---------- Matières : chaque élément marque la pierre, à côté des autres ----------
function matter(c, e, r, x0, y0, w, h, u) {   // boîte de la tour, u : échelle d'un trait ; le résultat est ensuite découpé sur sa silhouette
  const X = (m = 0) => x0 + w * (m + r() * (1 - 2 * m)), Y = (a = 0, b = 1) => y0 + h * (a + r() * (b - a)), n = k => Math.round(k * Math.max(1, w * h / 2600 / u / u) ** .5), line = (p, col, lw, glow) => { c.lineCap = c.lineJoin = 'round'; c.shadowColor = glow || 'transparent'; c.shadowBlur = glow ? 9 : 0; c.strokeStyle = col; c.lineWidth = lw * u; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); c.shadowBlur = 0; }, dot = (x, y, a, b, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a * u, b * u, 0, 0, TAU); c.fill(); };
  const crack = (x, y, a, k, j = .9) => { const p = [[x, y]]; for (let i = 0; i < k; i++) { a += (r() - .5) * j; x += Math.cos(a) * 5 * u; y += Math.sin(a) * 5 * u; p.push([x, y]); } return p; };
  const drips = (k, a, b, hi, al = 1) => { c.globalAlpha = al; for (let i = 0; i < n(k); i++) { const x = X(), y = Y(.02, .62), l = (7 + r() * 22) * u, q = (1.3 + r() * 2.1) * u, g = c.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.beginPath(); c.moveTo(x - q * 3.2, y); c.quadraticCurveTo(x - q, y + q * .8, x - q, y + q * 3); c.lineTo(x - q, y + l); c.arc(x, y + l, q * 1.25, Math.PI, 0, true); c.lineTo(x + q, y + q * 3); c.quadraticCurveTo(x + q, y + q * .8, x + q * 3.2, y); c.quadraticCurveTo(x, y - q * 1.5, x - q * 3.2, y); c.fill(); line([[x - q * .35, y + q * 2], [x - q * .35, y + l]], hi, .55); } c.globalAlpha = 1; };
  switch (e) {
    case 'feu': for (let i = 0; i < n(9); i++) { const p = crack(X(), Y(.25), r() * TAU, 4 + r() * 4 | 0); line(p, '#c22c04', 3.4, '#ff5a10'); line(p, '#ffb030', 1.3); } for (let i = 0; i < n(14); i++) dot(X(), Y(), .9, .9, '#ffdf80'); break;
    case 'huile': drips(12, '#3b2c22', '#0e0a0a', 'rgba(210,190,255,.55)'); break;
    case 'acide': drips(13, '#c8ff3a', '#4f9c08', 'rgba(255,255,220,.8)'); for (let i = 0; i < n(10); i++) { const x = X(), y = Y(.3), q = 1 + r() * 2; dot(x, y, q, q, '#8ee01c'); dot(x - q * .3 * u, y - q * .3 * u, q * .35, q * .35, '#f4ffc0'); } break;
    case 'peste': for (let i = 0; i < n(17); i++) { const x = X(), y = Y(.1), q = 1.4 + r() * 3; dot(x, y, q * 1.25, q * 1.15, '#3f4a14'); dot(x, y, q, q * .9, '#9fae34'); dot(x - q * .3 * u, y - q * .3 * u, q * .42, q * .36, '#e9f08a'); } drips(4, '#8a9c2c', '#4a5414', 'rgba(240,255,170,.5)'); break;
    case 'eau': c.globalAlpha = .8; for (let i = 0; i < n(13); i++) { const x = X(), y = Y(0, .5), l = (16 + r() * 30) * u; const g = c.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, 'rgba(120,215,255,.95)'); g.addColorStop(1, 'rgba(30,110,190,0)'); c.fillStyle = g; const q = (1.4 + r() * 2.6) * u; c.fillRect(x - q, y, q * 2, l); line([[x - q * .5, y + 2 * u], [x - q * .5, y + l * .8]], 'rgba(255,255,255,.75)', .6); } c.globalAlpha = 1; for (let i = 0; i < n(9); i++) dot(X(), Y(), 1, 1, '#eafaff'); break;
    case 'glace': for (let i = 0; i < n(15); i++) { const x = X(), y = Y(0, .95), q = (3 + r() * 6) * u; const g = c.createLinearGradient(x, y - q, x, y + q); g.addColorStop(0, '#ffffff'); g.addColorStop(1, 'rgba(150,215,250,.25)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - q, y - q * .3); c.lineTo(x + q, y - q * .4); for (let k = 0; k < 4; k++) { const a = x + q - k * q * .55; c.lineTo(a - q * .16, y + q * (.7 + r() * 1.5)); c.lineTo(a - q * .42, y); } c.closePath(); c.fill(); } for (let i = 0; i < n(18); i++) dot(X(), Y(), .7, .7, '#ffffff'); break;
    case 'foudre': for (let i = 0; i < n(8); i++) { const p = crack(X(), Y(), r() * TAU, 5 + r() * 5 | 0, 2.6); line(p, '#4a9cff', 2.6, '#7fd0ff'); line(p, '#fbffff', 1); } break;
    case 'plante': for (let i = 0; i < n(5); i++) { const p = crack(X(), Y(.45), -Math.PI / 2 + (r() - .5), 7 + r() * 6 | 0, 1); line(p, '#24400e', 2.3); line(p, '#5c8c22', 1); for (const q of p) if (r() < .85) { const f = r() < .5 ? 1 : -1; c.save(); c.translate(q[0], q[1]); c.rotate(r() * TAU); dot(2 * u * f, 0, 2.7, 1.4, r() < .5 ? '#79b52c' : '#4f8a1e'); c.restore(); } } for (let i = 0; i < n(26); i++) { const x = X(), y = Y(.4); dot(x, y, 1.8 + r() * 2.6, 1.2 + r() * 1.4, ['#4c7a1c', '#6a9c2a', '#3a6014'][i % 3]); } break;
    case 'roche': for (let i = 0; i < n(12); i++) { const x = X(), y = Y(.35), q = (3 + r() * 4.5) * u, p = Array.from({ length: 6 }, (_, k) => { const a = k / 6 * TAU + r() * .5; return [x + Math.cos(a) * q * 1.2, y + Math.sin(a) * q * .85]; }); c.fillStyle = '#5a5148'; c.beginPath(); p.forEach(q => c.lineTo(q[0], q[1] + 1.2 * u)); c.fill(); c.fillStyle = ['#a39a8a', '#8c8375', '#b5ac9a'][i % 3]; c.beginPath(); p.forEach(q => c.lineTo(q[0], q[1])); c.fill(); line([p[3], p[4], p[5]], 'rgba(255,250,235,.7)', .9); } break;
    case 'vent': c.globalAlpha = .85; for (let i = 0; i < n(8); i++) { const x = X(), y = Y(), q = (5 + r() * 7) * u, p = []; for (let k = 0; k < 16; k++) { const a = k * .42, d = q * (1 - k / 17); p.push([x + Math.cos(a) * d * 1.5, y + Math.sin(a) * d * .7]); } line(p, 'rgba(190,240,232,.9)', 1.5, '#dffff8'); } c.globalAlpha = 1; break;
    case 'lumiere': for (let i = 0; i < n(6); i++) { const y = Y(.05), p = Array.from({ length: 9 }, (_, k) => [x0 + w * k / 8, y + (k % 2 ? 2 : -2) * u]); line(p, '#7a4d08', 2.3); line(p, '#ffe08a', 1.2, '#ffd040'); } for (let i = 0; i < n(9); i++) { const x = X(), y = Y(), q = (2 + r() * 3) * u; line([[x - q, y], [x + q, y]], '#fffbe0', .8, '#ffe070'); line([[x, y - q], [x, y + q]], '#fffbe0', .8, '#ffe070'); } break;
    case 'ombre': for (let i = 0; i < n(10); i++) { const x = X(), y = y0 + h, l = h * (.25 + r() * .5), q = (3 + r() * 4) * u, g = c.createLinearGradient(0, y, 0, y - l); g.addColorStop(0, 'rgba(22,6,40,.95)'); g.addColorStop(1, 'rgba(90,30,150,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - q, y); c.bezierCurveTo(x - q * 2, y - l * .5, x + q * 2, y - l * .6, x + (r() - .5) * q * 3, y - l); c.bezierCurveTo(x + q * 3, y - l * .4, x, y - l * .4, x + q, y); c.fill(); } for (let i = 0; i < n(4); i++) { const x = X(.15), y = Y(.3, .9); for (const f of [-1, 1]) { c.shadowColor = '#d060ff'; c.shadowBlur = 6; dot(x + f * 2 * u, y, 1.2, .8, '#f3c0ff'); c.shadowBlur = 0; } } break;
    case 'metal': for (let i = 0; i < n(8); i++) { const a = (7 + r() * 8) * u, b = (5 + r() * 5) * u, x = X() - a / 2, y = Y(.12) - b / 2, g = c.createLinearGradient(x, y, x + a, y + b); g.addColorStop(0, '#dfe5ea'); g.addColorStop(.45, '#8b949c'); g.addColorStop(1, '#4b525a'); c.fillStyle = '#22262a'; c.fillRect(x - .7 * u, y - .7 * u, a + 1.4 * u, b + 1.8 * u); c.fillStyle = g; c.fillRect(x, y, a, b); for (const [p, q] of [[.14, .2], [.86, .2], [.14, .8], [.86, .8]]) { dot(x + a * p, y + b * q, .85, .85, '#30363c'); dot(x + a * p - .2 * u, y + b * q - .2 * u, .45, .45, '#ffffff'); } } break;
    default: for (let i = 0; i < n(9); i++) { const x = X(.05), y = Y(.05), q = (2.4 + r() * 2.4) * u, G = [[[0, -1], [0, 1], [.8, .4]], [[-.7, 1], [0, -1], [.7, 1], [-.5, .3], [.5, .3]], [[-.7, -.8], [.7, -.8], [-.6, .9], [.7, .9]], [[0, -1], [.7, 0], [0, 1], [-.7, 0], [0, -1]], [[-.6, -1], [-.6, 1], [.6, 0], [-.6, -.2]]][r() * 5 | 0].map(([a, b]) => [x + a * q, y + b * q * 1.2]); line(G, '#6a18c0', 2.6, '#b060ff'); line(G, '#f4d8ff', 1.1, '#c080ff'); }
  }
}
const EL_TINT = { feu: ['#ff6a1a', .4], huile: ['#4a3626', .55], eau: ['#4a90b8', .42], roche: ['#a89a84', .5], vent: ['#a8dcd0', .42], foudre: ['#6ab4ff', .42], glace: ['#a4dcff', .62], plante: ['#6a9c2c', .5], peste: ['#86903c', .45], lumiere: ['#ffd860', .45], ombre: ['#5e4282', .52], metal: ['#98a4b0', .62], arcane: ['#8a62c0', .42], acide: ['#86b83a', .42] };
const layer = c => { const k = mkCv(c.canvas.width, c.canvas.height).getContext('2d'); k.setTransform(c.getTransform()); k.imageSmoothingQuality = 'high'; return k; }, flat = (c, k, op, a = 1) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = op; c.globalAlpha = a; c.drawImage(k.canvas, 0, 0); c.restore(); };

function drawTower(c, t) {
  const s = cannonStage(t); c.imageSmoothingQuality = 'high';
  if (!s) { const T = SPR.towers.base_1, k = TOWER_H[0] / (T[1] * T[3]); c.drawImage(IMG.t_base_1, -T[0] * T[2] * k, -TOWER_H[0], T[0] * k, T[1] * k); return; }
  const S = STYLES[t.sty], dna = t.dna || 0, r = seeded(dna % 997 + 11), A = towerAnnex(t), q = towerFit(t.sty, s, A.length, armOf(t)), up = s > 1 ? SOCLE_UP[s] : 0, els = towerEls(t), hues = [0, 24, -28, 48], u = q.h / 78;
  const body = (k, sty, pal, x, y, h, flip, arm) => {
    if (CORPS.includes(sty)) {   // le corps, puis l'arme posée sur sa plate-forme
      const st = arm ? s : 2, a = arm || sty, D = duo(sty, st, a), u = h / D.up, one = (n, T, e, py, fl, hue) => { const im = IMG['t_' + n]; if (!im) return; k.save(); if (hue) k.filter = `hue-rotate(${hue}deg)`; k.translate(x, y - py * u); if (fl) k.scale(-1, 1); k.drawImage(im, -T[0] * T[2] * T[4] * e * u, -T[1] * T[3] * T[4] * e * u, T[0] * T[4] * e * u, T[1] * T[4] * e * u); k.restore(); };
      one(sty + '_' + st, SPR.towers[sty + '_' + st], 1, 0, false, pal ? hues[pal % 4] : 0); one(a + '_a1', SPR.arms[a], D.k, D.py, arm ? dna & 8 : flip); return;
    }
    const n = towerImg(sty, sty === t.sty ? s : 2), T = SPR.towers[n], im = IMG['t_' + n]; if (!im) return; const H = h / T[3], w = H * T[0] / T[1]; k.save(); if (pal) k.filter = `hue-rotate(${hues[pal % 4]}deg)`; k.translate(x, y); if (flip) k.scale(-1, 1); k.drawImage(im, -w * T[2], -h, w, H); k.restore(); };
  const spr = (k, n, x, y, h, f, hue) => { if (hue) k.filter = `hue-rotate(${hue}deg)`; drawSprite(k, 'deco', n, x, y, n === 'prop_pics' ? h * .66 : h, f); k.filter = 'none'; };
  if (s > 1) { const n = 'socle_' + (S.so || (els.includes('metal') ? 'metal' : els.includes('ombre') || els.includes('arcane') ? 'sombre' : 'pierre')), d = SPR.deco.s[n]; drawSprite(c, 'deco', n, 0, 4, q.sw * d[3] / d[2]); }
  // le tout est monté à part, puis marqué par ses éléments
  const B = layer(c), put = i => { const a = A[i]; if (!a) return; const [x, y, k] = SLOT[i], h = q.h * k, f = towerFit(a[0], 2), kk = Math.min(h / f.h, q.b * .56 / f.w); body(B, a[0], a[1], x * q.b, -up + y * q.h * .55 + 2, f.h * kk, x > 0); };
  put(0); put(1); body(B, t.sty, t.pal, 0, -up + 2, q.h, dna & 8 && s > 1 && S.im, armOf(t)); put(2); put(3);
  const main = layer(c); body(main, t.sty, t.pal, 0, -up + 2, q.h, dna & 8 && s > 1 && S.im, armOf(t));
  const own = els.find(e => (STYLE_FOR[e] || []).includes(t.sty)), L = els.filter(e => e !== own || els.length > 1 || s > 1).slice(-4), W = q.w, x0 = -W / 2, y0 = -up - q.h;
  // une zone de la tour par élément : deux éléments se partagent la gauche et la droite, trois ou quatre des bandes en biais
  L.forEach((e, i) => {
    const m = L.length, P = layer(main), M = layer(main), [col, al] = EL_TINT[e] || EL_TINT.arcane, a = (dna % 7) * .12 - .36, cx = m > 1 ? x0 + W * (i + .5) / m : 0, hw = m > 1 ? W / m * .5 : W, dx = Math.cos(a), dy = Math.sin(a), cy = y0 + q.h / 2, g = M.createLinearGradient(cx - dx * hw * 1.7, cy - dy * hw * 1.7, cx + dx * hw * 1.7, cy + dy * hw * 1.7), k = e === own ? .55 : 1;
    g.addColorStop(0, i && m > 1 ? 'rgba(0,0,0,0)' : '#000'); g.addColorStop(.3, '#000'); g.addColorStop(.7, '#000'); g.addColorStop(1, i < m - 1 ? 'rgba(0,0,0,0)' : '#000'); M.fillStyle = g; M.fillRect(x0 - W, y0 - 20, W * 3, q.h * 2);
    P.fillStyle = col; P.fillRect(x0 - W, y0 - 20, W * 3, q.h * 2); flat(P, M, 'destination-in'); flat(main, P, 'color', al * k * .5); flat(main, P, 'overlay', .16 * k);
    P.save(); P.setTransform(1, 0, 0, 1, 0, 0); P.clearRect(0, 0, P.canvas.width, P.canvas.height); P.restore(); matter(P, e, seeded(dna % 997 + e.length * 31 + e.charCodeAt(0)), x0, y0 + q.h * .05, W, q.h * .95, u); flat(P, M, 'destination-in'); flat(main, P, 'source-atop', k * (s < 2 ? .65 : .75));
  });
  // on ne garde que la silhouette du corps ; les annexes restent dans leur propre style
  const sil = layer(c); body(sil, t.sty, t.pal, 0, -up + 2, q.h, dna & 8 && s > 1 && S.im, armOf(t)); flat(main, sil, 'destination-in'); flat(B, main, 'source-atop'); if (A.length > 2) { put(2); put(3); } flat(c, B, 'source-over');
  // un objet par amélioration, de part et d'autre du pied
  const K = (t.ups || []).map(upProp), N = Math.min(K.length, 15), rx = Math.max(q.b * .52, q.sw * .46), ry = Math.max(q.b * .15, q.sw * .17), ph = q.h * [0, .2, .2, .185, .165][s], O = []; for (let i = 0; i < N; i++) { const j = i >> 1, f = i & 1 ? 1 : -1, a = Math.PI / 2 + f * (1.42 - j * (N > 8 ? .19 : .3)); O.push([propOf(K[i]), Math.cos(a) * rx, Math.sin(a) * ry + 2, f > 0]); }
  O.sort((a, b) => a[2] - b[2]); for (const [[n, k, hue], x, y, f] of O) if (SPR.deco.s[n]) spr(c, n, x, y - up * .4, ph * k * (n === 'prop_banniere' ? 1.15 : 1), f, hue);
}
// Portrait dans un carré, redessiné quand l'image arrive
function cannonIcon(t, px, zoom = 1) {
  const k = mkCv(px), c = k.getContext('2d'), q = { arme: t.arme, sty: t.sty, arm: t.arm, lvl: t.lvl, pal: t.pal, dna: t.dna, ess: [...t.ess || []], ups: [...t.ups || []], skins: [...t.skins || []] }, go = () => { if (!towerReady(q)) return; const z = towerSize(q), R = Math.max(z.w, z.h + z.d) * 1.03 * (1 + Math.max(0, 1.3 - cannonStage(q) * .33) * .35), s = px / R * zoom; c.clearRect(0, 0, px, px); c.save(); c.translate(px / 2 - (z.x0 + z.w / 2) * s, px / 2 + (z.h - z.d) / 2 * s); c.scale(s, s); const g = c.createRadialGradient(0, 0, 2, 0, 0, z.w * .55); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.scale(1, .42); c.fillStyle = g; c.fillRect(-z.w, -z.w, z.w * 2, z.w * 2); c.restore(); drawTower(c, q); c.restore(); };
  if (towerReady(q, go)) go(); return k;
}

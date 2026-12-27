// Chargement des images (dossier img) et sprites tirés des planches décrites dans sprites.js.
'use strict';
const IMG = {}, _wait = {};
let _busy = 0; const _todo = [];
// Image prête : la renvoie tout de suite. Sinon la charge, puis appelle fn.
function need(name, fn) {
  if (IMG[name]) return IMG[name];
  if (_wait[name]) { if (fn) _wait[name].push(fn); return null; }
  _wait[name] = fn ? [fn] : []; _todo.push(name); _pump(); return null;
}
function _pump() {
  while (_busy < 6 && _todo.length) { const n = _todo.shift(); _busy++; _load(n).then(im => { IMG[n] = im; }, () => { }).then(() => { _busy--; const l = _wait[n] || []; delete _wait[n]; if (IMG[n]) for (const f of l) f(IMG[n]); _pump(); }); }
}
async function _load(n, tries = 3) {
  const url = `img/${n}.webp`;
  for (let k = 0; ; k++) try { const r = await fetch(url); if (!r.ok) throw new Error(r.status); return await createImageBitmap(await r.blob()); }
  catch (e) {
    if (k + 1 < tries) { await new Promise(f => setTimeout(f, 400 * (k + 1))); continue; }
    return await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
  }
}
const loadAll = (names, step) => { let k = 0; return Promise.all(names.map(n => new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('image ' + n)), 90000), f = () => { clearTimeout(t); if (step) step(++k / names.length); ok(); }; if (need(n, f)) f(); }))); };
const mkCv = (w, h = w) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };

// Dessine un sprite d'une planche, pied posé en (x, y), hauteur h
function drawSprite(c, sheet, name, x, y, h, flip) {
  const s = SPR[sheet].s[name], im = IMG[sheet === 'mobs' ? 'monstres' : 'decor']; if (!s || !im) return 0; const w = h * s[2] / s[3];
  c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); c.drawImage(im, s[0], s[1], s[2], s[3], -w * s[4], -h * s[5], w, h); c.restore(); return w;
}
// Sprite entier centré dans un carré
function spriteIcon(sheet, name, px, flip) {
  const k = mkCv(px), c = k.getContext('2d'), s = SPR[sheet].s[name], im = IMG[sheet === 'mobs' ? 'monstres' : 'decor']; if (!s || !im) return k;
  const q = px * .96 / Math.max(s[2], s[3]), w = s[2] * q, h = s[3] * q; c.imageSmoothingQuality = 'high'; if (flip) { c.translate(px, 0); c.scale(-1, 1); } c.drawImage(im, s[0], s[1], s[2], s[3], (px - w) / 2, (px - h) / 2, w, h); return k;
}
const mobName = code => { const f = FAMS[code >> 3].id, r = ROLES[code & 7]; return f === 'dragon' ? `dragon_${r}_0` : `${f}_${r}`; };
const mobIcon = (code, px) => spriteIcon('mobs', mobName(code), px, true);
// Alliés invoqués : sprite, puis teinte éventuelle
const UNIT_SPR = { dragonnet: ['dragon_runner'], squelette: ['mort_grunt'], necromancien: ['mort_shaman'], mage: ['elfe_shaman'], outremonde: ['allie_horreur'], drone: ['allie_drone'], golem: ['allie_golem'], loup: ['bete_grunt'], fantome: ['allie_fantome'] };
const unitIcon = (kind, px) => { const n = UNIT_SPR[kind][0]; return spriteIcon('mobs', n.startsWith('dragon') ? n + '_0' : n, px, true); };

// Briques des cartes d'évolution : déclencheurs, effets, bonus et conditions.
'use strict';

const RARITIES = [
  { id: 'commun',     name: 'Commun',     pow: 1.0, riders: 1, cond: 0, col: '#5aa9e6' },
  { id: 'rare',       name: 'Rare',       pow: 1.4, riders: 2, cond: 0, col: '#37c871' },
  { id: 'epique',     name: 'Épique',     pow: 1.9, riders: 2, cond: 1, col: '#b35cf0' },
  { id: 'legendaire', name: 'Légendaire', pow: 2.7, riders: 3, cond: 1, col: '#ffae1a' },
];

// Déclencheurs. p = chance de base, w = poids de tirage, txt décrit le moment.
const TRIGGERS = {
  hit:      { w: 10, p: .07, nm: "à l'impact",            txt: 'Quand il touche un monstre' },
  crit:     { w: 8,  p: .40, nm: 'du tireur d’élite',     txt: 'Sur un coup critique' },
  kill:     { w: 10, p: .16, nm: 'du bourreau',           txt: 'Quand il tue un monstre' },
  nth:      { w: 9,  n: [6, 16], nm: 'du métronome',      txt: n => `Tous les ${n} tirs` },
  timer:    { w: 8,  s: [3, 7], nm: "de l'horloger",      txt: n => `Toutes les ${n} s` },
  multi:    { w: 7,  n: [5, 12], nm: 'du massacre',       txt: n => `Quand un tir touche ${n} monstres ou plus` },
  leak:     { w: 5,  p: .5,  pow: 2.2, nm: 'du dernier rempart', txt: 'Quand un monstre passe la porte' },
  killBurn: { w: 5,  p: .38, need: 'burn', nm: 'des cendres',    txt: 'Quand un monstre en feu meurt' },
  killSlow: { w: 5,  p: .38, need: 'slow', nm: 'du gel',         txt: 'Quand un monstre ralenti meurt' },
  killAcid: { w: 5,  p: .38, need: 'acid', nm: 'corrosif',       txt: 'Quand un monstre empoisonné meurt' },
  killStun: { w: 4,  p: .45, need: 'stun', nm: 'de la foudre',   txt: 'Quand un monstre paralysé meurt' },
  big:      { w: 6,  p: .30, nm: 'du tueur de géants',    txt: 'Quand il touche un gros monstre' },
  crowd:    { w: 7,  p: .28, nm: 'de la cohue',           txt: 'Quand il tue un monstre en pleine foule' },
  last:     { w: 5,  p: .22, nm: 'de la porte',           txt: 'Quand il tue un monstre près du château' },
};

// Effets. d = dégâts (en % de la puissance de la tourelle), r = rayon.
const EFFECTS = {
  boom:    { w: 10, nm: 'Explosion',        d: 1.0, r: 34, col: '#ff8a2a', txt: e => `explosion de ${e.D} dégâts qui repousse la foule` },
  chain:   { w: 9,  nm: 'Éclair',           d: .8, n: 6, col: '#ffe14a', txt: e => `éclair qui rebondit sur ${e.n} monstres (${e.D} dégâts)` },
  nova:    { w: 8,  nm: 'Nova de givre',    d: .35, r: 48, s: 2.2, col: '#8fe3ff', txt: e => `nova qui ralentit pendant ${e.s} s (${e.D} dégâts)` },
  fire:    { w: 8,  nm: 'Brasier',          d: .22, r: 30, s: 3, col: '#ff5a1f', txt: e => `flaque de feu pendant ${e.s} s` },
  acid:    { w: 8,  nm: 'Flaque acide',     d: .18, r: 32, s: 4, col: '#b6f02c', txt: e => `flaque d’acide pendant ${e.s} s, elle ignore les armures` },
  vortex:  { w: 6,  nm: 'Trou noir',        d: .10, r: 62, s: 1.6, col: '#8a4dff', txt: e => `trou noir qui aspire la horde pendant ${e.s} s` },
  repel:   { w: 7,  nm: 'Onde de choc',     d: .3, r: 70, f: 230, col: '#ffffff', txt: e => `onde qui fait refluer la horde (${e.D} dégâts)` },
  shards:  { w: 8,  nm: 'Éclats',           d: .55, n: 8, col: '#dfe7ef', txt: e => `${e.n} éclats perforants dans toutes les directions (${e.D} dégâts)` },
  missile: { w: 7,  nm: 'Missiles',         d: .7, n: 3, col: '#ff5d73', txt: e => `${e.n} missiles à tête chercheuse (${e.D} dégâts)` },
  orbital: { w: 5,  nm: 'Rayon orbital',    d: 3.2, r: 26, col: '#6df7ff', txt: e => `rayon tombé du ciel (${e.D} dégâts)` },
  gold:    { w: 5,  nm: 'Pluie d’or',       g: 2, col: '#ffd23e', txt: e => `+${e.g} pièces d’or` },
  heal:    { w: 3,  nm: 'Réparation',    h: .12, col: '#ff7d9c', txt: e => `le château récupère ${e.h} PV` },
  plague:  { w: 6,  nm: 'Contagion',        d: .3, r: 44, col: '#7be04b', txt: e => `transmet feu, givre et acide aux voisins (${e.D} dégâts)` },
  mark:    { w: 6,  nm: 'Marque',           r: 46, s: 4, col: '#ff3d6e', txt: e => `marque les monstres pendant ${e.s} s : +35 % de dégâts subis` },
  frenzy:  { w: 6,  nm: 'Frénésie',         s: 2.5, col: '#ff9ae0', txt: e => `le canon tire 60 % plus vite pendant ${e.s} s` },
  stun:    { w: 6,  nm: 'Coup de tonnerre', d: .3, r: 40, s: .9, col: '#fff3a0', txt: e => `étourdit la zone pendant ${e.s} s` },
  exec:    { w: 5,  nm: 'Guillotine',       r: 52, x: .16, col: '#c9ced6', txt: e => `achève les monstres sous ${e.xp} % de PV autour (pas les boss)` },
  lava:    { w: 0, nm: 'Coulée de lave', d: .3, r: 36, s: 4, col: '#ff4a12', txt: e => `coulée de lave pendant ${e.s} s : brûle et ralentit` },
  water:   { w: 0, nm: 'Mare',         d: .08, r: 48, s: 4, col: '#3a9bf0', txt: e => `mare profonde pendant ${e.s} s : courant contraire et ralentissement` },
  mud:     { w: 0, nm: 'Bourbier',     d: .06, r: 46, s: 5, col: '#7a5a3a', txt: e => `bourbier pendant ${e.s} s : la horde s’y enlise` },
  thorn:   { w: 0, nm: 'Ronces',       d: .2, r: 38, s: 4, col: '#4fb83a', txt: e => `ronces pendant ${e.s} s : blessent et accrochent` },
  spore:   { w: 0, nm: 'Spores',       d: .15, r: 46, s: 3.5, col: '#b6c94a', txt: e => `nuage de spores pendant ${e.s} s : poison et panique` },
  rad:     { w: 0, nm: 'Radiations',   d: .18, r: 44, s: 4, col: '#7dff3a', txt: e => `zone radioactive pendant ${e.s} s : ronge et affaiblit` },
  ice:     { w: 0, nm: 'Glaçage',      d: .06, r: 44, s: 3, col: '#c9f3ff', txt: e => `plaque de glace pendant ${e.s} s : fige par à-coups` },
  steam:   { w: 0, nm: 'Geyser',       d: .5, r: 44, s: 1, col: '#eef6fa', txt: e => `geyser de vapeur (${e.D} dégâts) qui projette la horde` },
  tornado: { w: 0, nm: 'Tornade',      d: .14, r: 44, s: 3, col: '#bff5e4', txt: e => `tornade qui remonte la horde pendant ${e.s} s` },
  firenado:{ w: 0, nm: 'Tornade de feu', d: .2, r: 44, s: 3, col: '#ff8f2a', txt: e => `tornade de feu qui remonte la horde pendant ${e.s} s` },
  wave:    { w: 0, nm: 'Vague',        d: .3, r: 52, s: 1.6, col: '#5ab4ff', txt: e => `vague qui refoule tout pendant ${e.s} s` },
  meteor:  { w: 0, nm: 'Météore',      d: 2.4, r: 46, s: .8, col: '#ff7a2a', txt: e => `météore (${e.D} dégâts)` },
  petrify: { w: 0, nm: 'Pétrification', d: .2, r: 36, s: 1.8, col: '#b9b2a6', txt: e => `change la zone en statues pendant ${e.s} s : elles barrent le passage` },
  fear:    { w: 0, nm: 'Terreur',      r: 46, s: 1.3, col: '#8f6fe0', txt: e => `terreur : la horde fait demi-tour pendant ${e.s} s` },
  banish:  { w: 0, nm: 'Bannissement', n: 6, r: 44, col: '#a06bff', txt: e => `renvoie ${e.n} monstres à leur grotte` },
  oil:     { w: 5,  nm: 'Marée d’huile',    r: 42, s: 4, col: '#4b3b52', txt: e => `flaque d’huile pendant ${e.s} s : ralentit, et s’enflamme` },
};

// Bonus chiffrés (s'additionnent entre eux).
const RIDERS = {
  dmg:   { v: [.10, .22], w: 10, txt: v => `+${pc(v)} dégâts` },
  rate:  { v: [.08, .18], w: 10, txt: v => `+${pc(v)} cadence` },
  range: { v: [.06, .13], w: 8,  txt: v => `+${pc(v)} portée` },
  area:  { v: [.10, .22], w: 7,  txt: v => `+${pc(v)} taille des zones` },
  crit:  { v: [.04, .09], w: 7,  txt: v => `+${pc(v)} coups critiques` },
  critM: { v: [.25, .60], w: 6,  txt: v => `+${pc(v)} dégâts critiques` },
  knock: { v: [.25, .60], w: 6,  txt: v => `+${pc(v)} recul` },
  dur:   { v: [.15, .35], w: 6,  txt: v => `+${pc(v)} durée des effets` },
  luck:  { v: [.12, .28], w: 7,  txt: v => `+${pc(v)} fréquence des pouvoirs` },
  pierce:{ v: [1, 2],     w: 6, int: 1, txt: v => `+${v} monstre traversé` },
  count: { v: [1, 1],     w: 2, int: 1, flat: 1, txt: v => `+${v} tir simultané` },
  gold:  { v: [.05, .12], w: 5,  txt: v => `+${pc(v)} or par monstre tué` },
};

// Conditions : bonus qui dépend de la partie en cours. f(t,G) côté tourelle, h(i,G) côté cible.
const CONDS = {
  neigh:  { v: .05, txt: 'par canon voisin',                    f: (t) => Math.min(8, t.neigh) },
  alone:  { v: .45, txt: 'sans canon voisin',        f: (t) => t.neigh ? 0 : 1 },
  horde:  { v: .035, txt: 'par tranche de 200 monstres en jeu',       f: (t, G) => Math.min(30, G.n / 200) },
  wound:  { v: .08, txt: 'par tranche de 10 % de PV perdus',        f: (t, G) => (1 - G.hp / G.maxHp) * 10 },
  waves:  { v: .022, txt: 'par vague atteinte',                     f: (t, G) => G.wave },
  kinds:  { v: .06, txt: 'par type de canon différent',   f: (t, G) => G.kinds },
  rich:   { v: .03, txt: 'par tranche de 100 pièces gardées (max 20)', f: (t, G) => Math.min(20, G.gold / 100) },
  trophy: { v: .02, txt: 'selon le nombre de ses victimes (jusqu’à 50 fois)',    f: (t) => Math.min(50, t.kw / 100) },
  high:   { v: .38, txt: 'si le canon est sur un plateau',       f: (t) => t.high ? 1 : 0 },
  low:    { v: .28, txt: 'si le canon est au niveau du sol',     f: (t) => t.high ? 0 : 1 },
  hSlow:  { v: .35, txt: 'contre les monstres ralentis',             h: (i, G) => G.SL[i] > 0 },
  hBurn:  { v: .35, txt: 'contre les monstres en feu',               h: (i, G) => G.BU[i] > 0 },
  hAcid:  { v: .35, txt: 'contre les monstres empoisonnés',   h: (i, G) => G.AC[i] > 0 },
  hBig:   { v: .45, txt: 'contre les gros monstres',                 h: (i, G) => G.R[i] > 6 },
  hFull:  { v: .50, txt: 'contre les monstres intacts',              h: (i, G) => G.HP[i] >= G.MH[i] * .98 },
  hLow:   { v: .45, txt: 'contre les monstres sous 40 % de PV',      h: (i, G) => G.HP[i] < G.MH[i] * .4 },
  hGate:  { v: .32, txt: 'près du château',       h: (i, G) => G.nearGate(i) },
};
const COND_STATS = { dmg: 'dégâts', rate: 'cadence', luck: 'chance de déclenchement' };

function pc(v) { return Math.round(v * 100) + ' %'; }

function pickW(rng, table, filter) {
  let tot = 0; const ks = [];
  for (const k in table) { const w = filter ? filter(k, table[k]) : table[k].w; if (w > 0) { ks.push([k, w]); tot += w; } }
  let r = rng() * tot;
  for (const [k, w] of ks) { r -= w; if (r <= 0) return k; }
  return ks[ks.length - 1][0];
}

// Construit un sort : déclencheur + effet, avec une force k. Sans rng : valeurs moyennes (sorts des essences).
function mkProc(rng, trig, eff, k0) {
  const T = TRIGGERS[trig], E = EFFECTS[eff], u = rng || (() => .5), pow = k0 * (T.pow || 1), pr = { trig, eff };
  if (T.p) pr.p = Math.min(1, T.p * (T.p < 1 ? .85 + u() * .3 : 1));
  if (T.n) pr.n = Math.round(T.n[0] + u() * (T.n[1] - T.n[0]));
  if (T.s) pr.per = Math.round((T.s[0] + u() * (T.s[1] - T.s[0])) * 2) / 2;
  const comp = T.n ? (trig === 'multi' ? .8 : pr.n / 9) : T.s ? pr.per / 4 : 1, k = pow * comp;
  if (E.d) pr.d = E.d * k;
  if (E.r) pr.r = Math.round(E.r * Math.min(2, Math.pow(pow, .35)));
  if (E.s) pr.s = Math.round(E.s * Math.min(2, Math.pow(k, .35)) * 10) / 10;
  if (E.n) pr.cnt = Math.max(2, Math.round(E.n * Math.min(3, Math.pow(k, .5))));
  if (E.g) pr.g = Math.max(1, Math.round(E.g * k));
  if (E.h) pr.h = Math.max(.05, Math.round(E.h * k * 20) / 20);
  if (E.x) pr.x = Math.min(.45, E.x * Math.pow(k, .5));
  if (E.f) pr.f = E.f * Math.min(2, Math.pow(k, .4));
  return pr;
}

const nf = v => v >= 100 ? Math.round(v) : Math.round(v * 10) / 10;
const frn = v => String(v).replace('.', ',');
function procText(p, power) {
  const T = TRIGGERS[p.trig], E = EFFECTS[p.eff];
  let when = typeof T.txt === 'function' ? T.txt(frn(p.n || p.per)) : T.txt; const odds = p.p && p.p < .95 ? `, 1 fois sur ${Math.max(2, Math.round(1 / p.p))}` : '';
  return { when, what: E.txt({ D: frn(nf((p.d || 0) * power)), n: p.cnt, s: frn(p.s), g: p.g, h: frn(p.h), xp: Math.round((p.x || 0) * 100) }) + odds };
}
const riderLines = a => a.riders.map(([id, v]) => RIDERS[id].txt(v));
const condLine = a => a.cond ? `+${frn(nf(a.cond.v * 100))} % ${COND_STATS[a.cond.stat]} ${CONDS[a.cond.id].txt}` : '';

if (typeof module !== 'undefined') module.exports = { RARITIES, TRIGGERS, EFFECTS, RIDERS, CONDS, COND_STATS, pickW, pc, mkProc, procText, nf, frn, riderLines, condLine };

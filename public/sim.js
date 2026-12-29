// Simulation : horde-fluide, tourelles, projectiles, vagues. Aucun accès au DOM (testable sous Node).
'use strict';
if (typeof require !== 'undefined' && typeof LEVELS === 'undefined') {
  Object.assign(globalThis, require('./maps.js'), require('./augments.js'), require('./summons.js'), require('./families.js'), require('./reactions.js'), require('./rules.js')); Object.assign(globalThis, require('./essences.js'));
}
// Vies : chaque monstre passé coûte 1 PV, un chef BOSS_PV ; REGEN : part rendue après chaque vague
const BOSS_PV = 500, REGEN = .1;
const DT = 1 / 30, MAXN = 66000, KR = .62,   // KR : taille d'un monstre ordinaire ; petits, ils tiennent à des dizaines de milliers
  DIAG = Math.SQRT2, LEAK_R = 20;
// Carte courante (remplie par setMap)
let MAP, C, GW, GH, NC, SDF, BUILD, HIGH, CAVES, GATES, OPEN, GNEAR, ABRI;
function setMap(m) {
  MAP = m; C = m.c; GW = m.gw; GH = m.gh; NC = GW * GH; SDF = m.sdf; BUILD = m.build; HIGH = m.high; CAVES = m.caves; GATES = m.gates;
  const o = []; for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) if (SDF[y * GW + x] > -14) o.push(y * GW + x); OPEN = Int32Array.from(o);
  GNEAR = new Uint8Array(NC); for (const c of OPEN) { const x = c % GW * C, y = (c / GW | 0) * C; if (GATES.some(g => (g.x - x) ** 2 + (g.y - y) ** 2 < 55 * 55)) GNEAR[c] = 1; }
  ABRI = new Uint8Array(NC); if (m.L.cap) for (const c of OPEN) { const x = c % GW * C, y = (c / GW | 0) * C; if (CAVES.some(g => (g.x - x) ** 2 + (g.y - y) ** 2 < 250 * 250)) ABRI[c] = 1; }   // cartes à goulots : à l'abri devant la grotte, pour que la horde se forme
}

const TYPES = [
  { id: 'grunt',  name: 'Orc',        hp: 10,   r: 3.4, spd: 62,   gold: 1, armor: 0 },
  { id: 'runner', name: 'Coureur',    hp: 7,    r: 3.1, spd: 108,   gold: 1, armor: 0 },
  { id: 'shield', name: 'Cuirassé',   hp: 22,   r: 4.0, spd: 54,   gold: 2, armor: 4 },
  { id: 'split',  name: 'Bedonnant',  hp: 26,   r: 5.4, spd: 54,   gold: 2, armor: 0 },
  { id: 'brute',  name: 'Brute',      hp: 120,  r: 7.5, spd: 46,   gold: 8, armor: 0 },
  { id: 'shaman', name: 'Chaman',     hp: 60,   r: 4.8, spd: 54,   gold: 7, armor: 0 },
  { id: 'boss',   name: 'Chef de guerre', hp: 1500, r: 19, spd: 34,  gold: 160, armor: 0 },
];

// Réglages d'équilibrage : résistance des orcs (base, puis croissance par vague jusqu'à 5, 12, et après), prix des canons et des évolutions
// eco : les grandes cartes rapportent plus, il y a plus à couvrir ; open : une grotte et une porte de plus toutes les `open` vagues
// kill0, kill1 : pièces gagnées en tuant toute une vague ; end0, end1 : prime de fin de vague ; cost : hausse du prix à chaque tour posée
const BAL = { n: 12.5, hp: .28, g1: 1.1, g2: 1.5, g3: 1.38, late: .26, lvl: .1, cost: .14, up: 80, up1: 1.42, upAll: 1.02, kill0: 200, kill1: 60, end0: 50, end1: 6, start: 1, inv: 1, flow: 28, eco: .5, open: 6,
  // horde : monstres d'une vague à partir de `full` ; kn : ce que gagne un effet de zone à toucher une foule plus dense (exposant)
  part: .15, gou: 2.5, froid: .12, horde: 30000, full: 10, kn: .45, mult: 1.5,
  // résistance en plus sur les cartes à goulots, réglée pour que chacune fasse perdre des PV
  hpCap: { coude: 26, vannes: 2.2, boucle: 32, losanges: 7, colonnes: 7, coeur: 4 },
  // taille de la horde par carte, réglée sur des parties simulées (tools/regle.js)
  flux: { vallon: .74, terrasses: .31, dunes: .52, marais: .4, citadelle: .39, col: .48, tombes: .38, volcan: .33, cristal: .4, siege: .47, coude: 5, vannes: 2.6, boucle: 5, losanges: 2.5, colonnes: 5.5, coeur: 2.2 } };

const MODES = { first: 'Premier', dense: 'Foule', strong: 'Costaud', near: 'Proche' };

function bil(F, x, y) {
  let gx = x / C, gy = y / C;
  gx = gx < 0 ? 0 : gx > GW - 1.001 ? GW - 1.001 : gx; gy = gy < 0 ? 0 : gy > GH - 1.001 ? GH - 1.001 : gy;
  const ix = gx | 0, iy = gy | 0, fx = gx - ix, fy = gy - iy, k = iy * GW + ix;
  return (F[k] * (1 - fx) + F[k + 1] * fx) * (1 - fy) + (F[k + GW] * (1 - fx) + F[k + GW + 1] * fx) * fy;
}
// rayon au sol d'un canon : il grossit avec son niveau
const cannonFoot = t => 24 + 2.6 * (Math.min(16, t.lvl) - 1);
const NBX = [1, -1, 0, 0, 1, 1, -1, -1], NBY = [0, 0, 1, -1, 1, -1, 1, -1];
const RIVER = 19;   // demi-largeur d'une rivière
const CLEAR = 96;   // terrain qu'une tour neuve demande autour d'elle, en plus de l'emprise de ses voisines : trois ou quatre tours par îlot, pas dix
const cannonZone = t => cannonFoot(t) + (MAP.L.cap ? 26 : CLEAR);   // cartes à goulots : le nombre de tours est limité, elles peuvent se serrer
// place pour une tour en x, y : la demi-largeur qu'elle peut atteindre sans dépasser sa terrasse. Tout le carré autour du point doit être permis.
const roomAt = (x, y) => { if (!(x > 20 && y > 20 && x < MAP.w - 20 && y < MAP.h - 20)) return 0; const k = (y / C | 0) * GW + (x / C | 0); return Math.min(BUILD[k], BUILD[k + 1], BUILD[k + GW], BUILD[k + GW + 1]); }, canBuildAt = (x, y) => roomAt(x, y) > 0;
// comme roomAt, mais sans marches d'une case à l'autre : pour l'aperçu
const roomDoux = (x, y) => { if (!roomAt(x, y)) return 0; const i = x / C | 0, j = y / C | 0, u = x / C - i, v = y / C - j, k = j * GW + i; return (BUILD[k] * (1 - u) + BUILD[k + 1] * u) * (1 - v) + (BUILD[k + GW] * (1 - u) + BUILD[k + GW + 1] * u) * v; };
const highAt = (x, y) => HIGH[Math.round(y / C) * GW + Math.round(x / C)] > 0;

// étape d'une tour, de 0 (canon de base) à 4
const STAGE = l => l < 2 ? 0 : l < 5 ? 1 : l < 8 ? 2 : l < 11 ? 3 : 4;
// Pioche des styles : les moins vus d'abord
function makeDeck(rng, seen = {}) { return STYLE_LIST.map(sty => ({ sty, pal: (seen[sty] || [0, 0])[1] % 4, o: (seen[sty] || [0, 0])[0] + rng() * .9 })).sort((a, b) => a.o - b.o).map(({ sty, pal }) => ({ sty, pal })); }

class Sim {
  constructor(opt = {}) {
    this.rng = opt.rng || Math.random; this.L = opt.level || LEVELS[0]; this.hard = opt.hard ?? 1; this.H = HARD[this.hard]; this.eco = Math.pow(this.L.w * this.L.h / 3.9e6, BAL.eco); this.horde = opt.horde || 1; if (!MAP || MAP.L !== this.L) setMap(buildLevel(this.L));
    const f = () => new Float32Array(MAXN);
    // RX, RY, RG, RF : position, foulée et profil lissés pour l'affichage
    // Orcs (tableaux parallèles) : BU/SL/AC/ST/MK = temps restant feu, givre, acide, étourdi, marqué
    for (const k of ['X', 'Y', 'VX', 'VY', 'HP', 'MH', 'R', 'AGE', 'FL', 'BU', 'BD', 'SL', 'AC', 'AD', 'ST', 'MK', 'PH', 'SP', 'FE', 'PE', 'UP', 'RX', 'RY', 'RG', 'RF', 'EG', 'NG']) this[k] = f();
    this.FM = new Uint8Array(MAXN);   // famille du monstre
    this.combos = {}; this.rxAt = {};
    this.TY = new Uint8Array(MAXN); this.GA = new Uint8Array(MAXN); this.SRC = new Int16Array(MAXN); this.UID = new Int32Array(MAXN);
    this.n = 0; this.uid = 1;
    this.cs = new Int32Array(NC + 1); this.ord = new Int32Array(MAXN); this.cell = new Int32Array(MAXN); this.fill = new Int32Array(NC);
    this.rho = new Float32Array(NC); this.r0 = new Float32Array(NC); this.gvx = new Float32Array(NC); this.gvy = new Float32Array(NC); this.cnt = new Float32Array(NC);
    this.D = GATES.map(() => new Float32Array(NC)); this.FX = GATES.map(() => new Float32Array(NC)); this.FY = GATES.map(() => new Float32Array(NC)); this.FS = GATES.map(() => new Float32Array(NC).fill(1)); this.liq = null; this.dirty = 0; this.svx = new Float32Array(NC); this.svy = new Float32Array(NC); this.scn = new Float32Array(NC);
    this.solver = { g: 0, n: -1, K: new Float32Array(NC * 9), V: new Int32Array(NC * 9), D: new Float32Array(NC) };
    this.deck = opt.deck || makeDeck(this.rng); this.units = []; this.graves = [];
    this.towers = []; this.shots = []; this.zones = []; this.fx = []; this.pend = []; this.sq = [];
    this.gold = Math.round(this.L.gold * BAL.start * this.H.gold / 10) * 10; this.walls = []; this.wallAt = new Uint8Array(NC); this.riv = new Uint8Array(NC); this.wx = null; this.wg = this.wr = 1; this.ws = [1, 1, 1]; this.left = CAVES.map(() => [0, 0, 0]); this.maxHp = this.hp = this.H.pv; this.tries = this.relances = 0; this.depart = this.avant = null; this.frais = 0; this.pauses = []; this.wave = 0; this.time = 0; this.tick = 0; this.kills = 0; this.leaks = 0;
    this.lateT = 0; this.rage = 0; this.zk = 1; this.mid = false; this.state = 'build'; this.queue = []; this.spawnRate = 0; this.spawnAcc = 0; this.kinds = 0; this.evo = 0;
    this.taken = new Set(); this.seen = opt.seen || new Set(); this.tid = 1; this.budget = 0; this.winWave = this.L.waves;
    for (let g = 0; g < GATES.length; g++) { this.solver.g = g; this.solver.n = -1; while (!this.solve(1e9)); } this.solver.g = 0; this.libre = { D: this.D.map(a => a.slice()), FX: this.FX.map(a => a.slice()), FY: this.FY.map(a => a.slice()), FS: this.FS.map(a => a.slice()) };   // le courant sans rivière : ceux qui nagent le suivent toujours
    this.travel = Math.max(...CAVES.map(c => Math.min(...this.D.map(D => D[Math.round(c.y / C) * GW + Math.round(c.x / C)])))) / 62;
    this.pace = Math.min(1.6, Math.max(1, this.travel / 38)); this.travel /= this.pace;   // grandes cartes : la horde court plus vite
    // les vagues dépendent seulement de la carte, de la difficulté et du numéro de horde : on peut les apprendre d'un essai à l'autre
    this.dice = w => { let h = this.horde * 7919 + this.hard * 104729 + w * 1299709; for (const ch of this.L.id) h = Math.imul(h, 31) + ch.charCodeAt(0) | 0; return seeded(h); }; const ord = this.dice(0);
    const sh = n => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(ord() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    this.ordC = sh(CAVES.length); this.ordG = sh(GATES.length);
    const near = this.D.map((D, g) => [D[Math.round(CAVES[this.ordC[0]].y / C) * GW + Math.round(CAVES[this.ordC[0]].x / C)], g]).sort((a, b) => b[0] - a[0]); if (MAP.ring) { const f = near[1][1]; this.ordG.splice(this.ordG.indexOf(f), 1); this.ordG.unshift(f); }   // citadelles : la première porte n'est pas la plus proche
    this.next = this.genWave(1); this.pause();
  }

  // ---------- Champ d'écoulement ----------
  // Dijkstra donne la distance à chaque porte ; `liquid` en tire un vrai courant. Refait seulement quand une rivière change le terrain.
  // calcul étalé sur plusieurs pas : au plus `max` cases par appel, renvoie true quand une porte est finie
  solve(max) {
    const S = this.solver, g = S.g, riv = this.riv, D = S.D, K = S.K, V = S.V; if (S.fin >= 0) return this.flow(S); let n = S.n;
    const push = (k, v) => { let i = n++; while (i > 0) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = k; V[i] = v; };
    if (n < 0) { n = 0; D.fill(1e9); const gx = Math.round(GATES[g].x / C), gy = Math.round(GATES[g].y / C); for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const c = (gy + y) * GW + gx + x; D[c] = 0; push(0, c); } }
    while (n && max-- > 0) {
      const k = K[0], c = V[0]; n--;
      if (n) { const lk = K[n], lv = V[n]; let i = 0; for (;;) { let m = 2 * i + 1; if (m >= n) break; if (m + 1 < n && K[m + 1] < K[m]) m++; if (K[m] >= lk) break; K[i] = K[m]; V[i] = V[m]; i = m; } K[i] = lk; V[i] = lv; }
      if (k > D[c]) continue;
      const x = c % GW;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, nc = c + dy * GW + dx;
        if (nx < 0 || nx >= GW || nc < 0 || nc >= NC || SDF[nc] < 8) continue;   // un goulet plus étroit qu'un orc n'est pas un passage
        const s = SDF[nc];
        const w = C * (dx && dy ? DIAG : 1) * (1 + (s < 14 ? (14 - s) * .22 : 0));
        if (k + w < D[nc]) { D[nc] = k + w; if (!riv[nc]) push(k + w, nc); }
      }
    }
    S.n = n; if (n) return false;
    S.fin = 0; return max === 0 || max > 1e6 ? this.flow(S, 1e9) : false;
  }
  // direction de la pente, par tranches elle aussi (pas d'à-coup)
  flow(S, m = 9000) {
    const G = GATES.length, g = S.g, D = S.D, FX = this.FX[g], FY = this.FY[g], e = Math.min(OPEN.length, S.fin + m);
    for (let o = S.fin; o < e; o++) { const c = OPEN[o];
      let gx, gy;
      if (D[c] < 1e8) {
        // somme des voisins praticables en descente : ne pointe jamais vers un mur
        const v = D[c]; gx = gy = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const q = v - D[c + dy * GW + dx]; if (q > 0) { const k = dx && dy ? .5 : 1; gx += dx * q * k; gy += dy * q * k; } }
      } else { gx = SDF[c + 1] - SDF[c - 1]; gy = SDF[c + GW] - SDF[c - GW]; }
      const l = Math.sqrt(gx * gx + gy * gy) || 1; FX[c] = gx / l; FY[c] = gy / l;
    }
    if (e < OPEN.length) { S.fin = e; return false; }
    S.fin = -1; S.n = -1; this.D[g].set(D); this.liquid(g); this.dirty--; S.g = (g + 1) % G; return true;
  }
  // Le courant d'un liquide : une source à chaque grotte, un puits à la porte, des berges étanches. Il remplit toute la largeur, se partage autour
  // des îlots, accélère dans les goulets et s'étale dans les bassins. Calculé sur une grille deux fois plus large, puis étendu.
  liquid(g) {
    const W = Math.ceil(GW / 2), H = Math.ceil(GH / 2), N = W * H, at = q => Math.round(q.y / C / 2) * W + Math.round(q.x / C / 2);
    let L = this.liq; if (!L) L = this.liq = { K: new Float32Array(N * 9), V: new Int32Array(N * 9), phi: GATES.map(() => new Float32Array(N)), dc: null, ver: -1 };
    if (L.ver !== this.walls.length + this.tid * 100 || !L.dc) {   // terrain et distances depuis les grottes
      L.ver = this.walls.length + this.tid * 100; const o = L.op = new Uint8Array(N); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const c = y * 2 * GW + x * 2; if (y * 2 < GH && x * 2 < GW && SDF[c] >= 8 && !this.riv[c]) o[y * W + x] = 1; }
      L.sd = Float32Array.from(o, (_, i) => SDF[Math.min(GH - 1, (i / W | 0) * 2) * GW + Math.min(GW - 1, i % W * 2)]); L.dc = CAVES.map(c => this.far(at(c), W, H));
    }
    const { op, sd, dc } = L, dg = this.far(at(GATES[g]), W, H), base = dc.map((_, i) => dg[at(CAVES[i])]), k = new Float32Array(N), ph = L.phi[g], warm = L.done && L.done[g];
    // un bras qui rallonge beaucoup reçoit peu de monde ; le courant est plus fort au milieu qu'au bord
    for (let c = 0; c < N; c++) if (op[c]) { let d = 1e9; for (let i = 0; i < dc.length; i++) d = Math.min(d, dc[i][c] + dg[c] - base[i]); k[c] = (.012 + Math.exp(-Math.max(0, d) / 180)) * Math.min(1, .3 + sd[c] / 45); }
    const kr = new Float32Array(N), kd = new Float32Array(N), kk = new Float32Array(N), src = new Float32Array(N), cells = [[], []], hm = (a, b) => a && b ? 2 * a * b / (a + b) : 0;
    for (let c = 0; c < N - W; c++) { kr[c] = hm(k[c], k[c + 1]); kd[c] = hm(k[c], k[c + W]); } for (const c of CAVES) src[at(c)] = 1; const sink = new Uint8Array(N), gc = at(GATES[g]); for (const o of [0, 1, -1, W, -W]) sink[gc + o] = 1;
    for (let c = W; c < N - W; c++) if (op[c]) { kk[c] = kr[c] + kr[c - 1] + kd[c] + kd[c - W]; if (sink[c]) ph[c] = 0; else if (kk[c]) cells[(c % W + (c / W | 0)) & 1].push(c); }
    if (!warm) for (let c = 0; c < N; c++) ph[c] = op[c] && !sink[c] && dg[c] < 1e8 ? dg[c] * .05 : 0;
    const A = cells.map(l => Int32Array.from(l)), om = 2 / (1 + Math.sin(Math.PI / Math.max(W, H) * 1.3)); for (let q = 0, m = warm ? 160 : Math.max(W, H) * 2.4; q < m; q++) for (const l of A) for (let j = 0; j < l.length; j++) { const c = l[j]; ph[c] += om * ((kr[c] * ph[c + 1] + kr[c - 1] * ph[c - 1] + kd[c] * ph[c + W] + kd[c - W] * ph[c - W] + src[c]) / kk[c] - ph[c]); }
    (L.done = L.done || [])[g] = 1; const vx = new Float32Array(N), vy = new Float32Array(N), sp = new Float32Array(N); let a = 0, b = 0;
    for (let c = W; c < N - W; c++) if (op[c]) { vx[c] = kr[c] * (ph[c] - ph[c + 1]) + kr[c - 1] * (ph[c - 1] - ph[c]); vy[c] = kd[c] * (ph[c] - ph[c + W]) + kd[c - W] * (ph[c - W] - ph[c]); const v = sp[c] = Math.hypot(vx[c], vy[c]); a += v * Math.sqrt(v); b += v; } const ref = (a / (b || 1)) ** 2 || 1;
    const FX = this.FX[g], FY = this.FY[g], FS = this.FS[g], D = this.D[g];
    for (let o = 0; o < OPEN.length; o++) { const c = OPEN[o]; if (D[c] > 1e8) { FS[c] = 1; continue; } const x = c % GW, y = c / GW | 0, p = (y >> 1) * W + (x >> 1); if (dg[p] < 1e8 && dg[p] > D[c] * 1.3 + 160) { FS[c] = 1; continue; }   // passage que la grille large ne voit pas
      const u = (x & 1) / 2, v = (y & 1) / 2; let X = 0, Y = 0, S = 0, T = 0;
      for (const [q, f] of [[p, (1 - u) * (1 - v)], [p + 1, u * (1 - v)], [p + W, (1 - u) * v], [p + W + 1, u * v]]) if (f && q < N && op[q]) { X += vx[q] * f; Y += vy[q] * f; S += sp[q] * f; T += f; }
      if (!T || !(S > 0)) { FS[c] = .8; continue; } const l = Math.hypot(X, Y) || 1, m = S / T / ref, w = .16 + 1.4 * Math.exp(-m * 9), dx = FX[c], dy = FY[c]; X = X / l + dx * w; Y = Y / l + dy * w;   // eau morte : on suit le chemin le plus court
      FS[c] = Math.max(.72, Math.min(1.35, Math.pow(m, .3))); if (D[c] < 130) { X = GATES[g].x - x * C; Y = GATES[g].y - y * C; FS[c] = 1; }
      else if (SDF[c] < 26) {   // contre une berge on glisse, sans rester collé au nez d'un îlot
        let nx = SDF[c + 1] - SDF[c - 1], ny = SDF[c + GW] - SDF[c - GW]; const q = Math.hypot(nx, ny) || 1, h = Math.min(1, (26 - SDF[c]) / 16); nx /= q; ny /= q; const n = Math.hypot(X, Y) || 1; X /= n; Y /= n; const vn = X * nx + Y * ny;
        if (vn < 0) { X -= vn * nx * h; Y -= vn * ny * h; const t = -X * ny + Y * nx; if (Math.abs(t) < .5) { const e = (t || -dx * ny + dy * nx) < 0 ? -1 : 1; X -= ny * e * .6; Y += nx * e * .6; } }
      }
      const n = Math.hypot(X, Y); if (n < .05) continue; FX[c] = X / n; FY[c] = Y / n;
    }
  }
  // distance de marche depuis une case de la grille large
  far(s, W, H) {
    const { K, V, op, sd } = this.liq, D = new Float32Array(W * H).fill(1e9); let n = 1; K[0] = 0; V[0] = s; D[s] = 0;
    while (n) { const k = K[0], c = V[0]; n--; if (n) { const lk = K[n], lv = V[n]; let i = 0; for (;;) { let m = 2 * i + 1; if (m >= n) break; if (m + 1 < n && K[m + 1] < K[m]) m++; if (K[m] >= lk) break; K[i] = K[m]; V[i] = V[m]; i = m; } K[i] = lk; V[i] = lv; } if (k > D[c]) continue;
      for (let j = 0; j < 8; j++) { const dx = NBX[j], dy = NBY[j], q = c + dy * W + dx; if (q < 0 || q >= D.length || !op[q]) continue; const v = k + 2 * C * (dx && dy ? DIAG : 1) * (1 + (sd[q] < 14 ? (14 - sd[q]) * .1 : 0)); if (v < D[q]) { D[q] = v; let i = n++; while (i > 0) { const p = (i - 1) >> 1; if (K[p] <= v) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = v; V[i] = q; } } }
    return D;
  }

  // ---------- Vagues ----------
  genWave(w) {
    const r = this.dice(w), themes = [['Marée', {}], ['Ruée', { runner: 5 }], ['Mur d’acier', { shield: 4 }], ['Gros ventres', { split: 4 }], ['Colosses', { brute: 4 }], ['Sabbat', { shaman: 5 }], ['Mêlée', { runner: 2, shield: 2, split: 2, brute: 2, shaman: 2 }]];
    let [name, boost] = w < 3 ? themes[0] : themes[Math.floor(r() * themes.length)];
    let count = Math.min(13000, Math.round((BAL.n * Math.pow(w, 1.92) + 45) * BAL.flux[this.L.id] * this.H.n * (1 + (this.L.n - 1) * Math.min(1, w / 12))));
    const W = { grunt: 100, runner: w > 1 ? 10 + w : 0, shield: w > 3 ? 4 + w * .9 : 0, split: w > 4 ? 3 + w * .5 : 0, brute: w > 5 ? .6 + w * .1 : 0, shaman: w > 6 ? .8 + w * .05 : 0 };
    for (const k in boost) W[k] = (W[k] || { runner: 8, shield: 4, split: 3, brute: .5, shaman: .8 }[k]) * boost[k];
    if (boost.brute) count *= .75; if (boost.shield || boost.split) count *= .88;
    count = Math.round(count);
    const tot = Object.values(W).reduce((a, b) => a + b, 0), q = [], mix = {};
    // familles de la vague : la première de la carte pour commencer, puis des mélanges ; tous les sept tours, tout le monde vient
    const pool = FAM_POOL[this.L.id].map(id => FAM[id]), open = pool.slice(0, w < 3 ? 1 : w < 5 ? 2 : w < 7 ? 3 : 9).filter(f => !LAY[f] || w > (f === TAUPE ? 3 : 5)), bazar = w % 7 === 0;
    const any = land => { const l = land ? open.filter(f => !LAY[f]) : open; return l[Math.floor(r() * l.length)]; }, first = w < 3 ? open[0] : w === 3 ? open[1] : any(w < 11); let second = w < 3 ? first : any(); for (let k = 0; k < 4 && second === first && w > 2; k++) second = any();
    const fam = () => bazar ? any() : r() < (w < 3 ? 0 : .34) ? second : first; count = Math.max(1, Math.round(count / (bazar ? 1.05 : FAMS[first].hp * .66 + FAMS[second].hp * .34)));   // des costauds viennent moins nombreux
    // `count` donne le poids de la vague (vies, pièces, durée) ; `N` monstres se le partagent
    const N = Math.max(count, Math.round(BAL.horde * (this.L.horde || 1) * Math.min(1, Math.pow(w / BAL.full, 1.15)) / 100) * 100), m = count / N;
    TYPES.forEach((t, i) => { const n = Math.round(N * (W[t.id] || 0) / tot); for (let j = 0; j < n; j++) { const c = i + fam() * 8; mix[c] = (mix[c] || 0) + 1; q.push(c); } });
    for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; }
    if (w % 5 === 0) { const nb = 1 + Math.floor(w / 20); for (let i = 0; i < nb; i++) { const c = 6 + (i ? second : first) * 8; mix[c] = (mix[c] || 0) + 1; q.splice(Math.floor(q.length * (.35 + .5 * r())), 0, c); } }
    const who = bazar ? 'Grand bazar' : first === second ? FAMS[first].nm : `${FAMS[first].nm} et ${FAMS[second].nm.toLowerCase()}`; name = name === 'Marée' ? who : `${who} : ${name.toLowerCase()}`;
    // chaque vague choisit ses portes : la marée ne suit pas toujours le même lit
    // l'ordre d'ouverture des grottes et des portes est tiré en début de partie : les nouvelles s'ajoutent aux anciennes
    // une porte neuve commence par un filet d'orcs, le temps de s'y installer
    const mk = (ord, k, e) => { const a = ord.map(() => 0); ord.slice(0, k).forEach((i, j) => { a[i] = (.35 + r() * r() * 1.6) * (j ? Math.min(1, .2 + .2 * (w + e - BAL.open * j)) : 1); }); const t = a.reduce((x, y) => x + y, 0); return a.map(v => v / t); };
    const caves = mk(this.ordC, 1 + Math.floor(w / BAL.open), 0), gates = mk(this.ordG, 1 + Math.floor((w + 1) / BAL.open), 1);
    const e = w > 6 ? 6 + (w - 6) * 9 / (this.L.waves - 6) : w;   // les longues parties durcissent plus lentement : même résistance à la dernière vague
    const ramp = Math.min(1, (w - 1) / 12), sf = this.L.diff === 2 ? .92 : .66, soft = w > 3 ? sf + (1 - sf) * Math.min(1, (w - 4) / 10) : 1, hpL = (.85 + (this.L.hp - .85) * ramp) * soft;   // grandes cartes : le temps de couvrir plusieurs passages
    // chaque monstre a sa grotte dès l'annonce : le joueur sait combien il en sortira, et d'où
    const out = CAVES.map(() => [0, 0, 0]); for (let i = 0; i < q.length; i++) { let c = 0, u = r(); while (c < caves.length - 1 && (u -= caves[c]) > 0) c++; if (!caves[c]) c = caves.findIndex(v => v > 0); out[c][LAY[q[i] >> 3]]++; q[i] |= c << 8; }
    const pay = q.reduce((a, c) => a + TYPES[c & 7].gold * ((c & 7) === 6 ? 1 : m), 0), H = this.H, sky = WX_POOL[this.L.id], wx = w >= H.from && r() < H.wx ? sky[Math.floor(r() * sky.length)] : null;
    return { w, m, ref: count, out, pay, wx, wxT: 5 + r() * 8, name, q, mix, fams: bazar ? open : [...new Set([first, second])], count: q.length, gates, caves, hp: H.hp * hpL * BAL.hp * (this.L.cap ? BAL.hpCap[this.L.id] : 1) * Math.pow(BAL.g1, e - 1) * Math.pow(BAL.g2, Math.max(0, Math.min(e, 12) - 6)) * Math.pow(BAL.g3, Math.max(0, e - 12)) * (1 + BAL.late * Math.max(0, e - 7)), rate: q.length / Math.max(8, count / (12 + count / BAL.flow)) };
  }
  startWave() {
    if (this.state !== 'build') return false;
    this.depart = this.photo(); this.frais = 0; const v = this.cur = this.next; this.wave = v.w; this.zk = Math.pow(1 / v.m, BAL.kn); this.queue = v.q.slice(); this.spawnAcc = 0; this.state = 'wave'; this.waveT = 0; this.left = v.out.map(a => [...a]);
    this.next = this.genWave(v.w + 1); for (const t of this.towers) { t.hands = {}; t.wk = t.kills; t.part = 0; } return true;
  }
  // code : rôle (0 à 6) + 8 fois la famille
  spawn(code, x, y, gate, hpm, age = 0) {
    if (this.n >= MAXN) return -1;
    code &= 255; const i = this.n++, ty = code & 7, F = FAMS[code >> 3], T = TYPES[ty]; this.FM[i] = code >> 3; this.UP[i] = this.RG[i] = 0; this.RX[i] = x; this.RY[i] = y; this.RF[i] = GATES[gate].x > x ? 1 : -1;
    this.X[i] = x; this.Y[i] = y; this.VX[i] = this.VY[i] = 0; this.FE[i] = this.PE[i] = 0; this.TY[i] = ty; this.GA[i] = gate; this.R[i] = ty === 6 ? T.r : T.r * KR;
    this.HP[i] = this.MH[i] = T.hp * F.hp * hpm; this.AGE[i] = age; this.EG[i] = 0; this.NG[i] = this.rng() < WALL.nage ? 1 : 0; this.PH[i] = this.rng() * 6.283; this.SP[i] = T.spd * F.spd * this.pace * (.88 + this.rng() * .24);
    this.FL[i] = this.BU[i] = this.BD[i] = this.SL[i] = this.AC[i] = this.AD[i] = this.ST[i] = this.MK[i] = 0; this.SRC[i] = -1; this.UID[i] = this.uid++;
    return i;
  }

  // ---------- Pas de simulation ----------
  // deux moitiés, que l'affichage peut jouer sur deux images : la foule, puis tout le reste
  step() { do this.half(); while (this.mid); }
  half() { if ((this.mid = !this.mid)) this.stepA(); else this.stepB(); }
  stepA() {
    const dt = DT; this.time += dt; this.tick++;
    this.budget = Math.min(24, this.budget + 2);   // plafond de déclenchements : jamais de réaction en chaîne infinie
    if (this.state === 'wave') {
      this.waveT += dt; this.spawnAcc += this.cur.rate * dt * (1 + .65 * Math.sin(this.waveT * .95 - 1));   // la grotte pulse : la marée arrive par vagues
      let guard = 260;
      while (this.spawnAcc >= 1 && this.queue.length && guard--) {
        const Q = this.queue, e = Q.length - 1, cv = Q[e] >> 8, c = CAVES[cv];
        const x = c.x + (this.rng() - .5) * 104, y = c.y + (this.rng() - .5) * 104;
        if (bil(SDF, x, y) < 5 || bil(this.rho, x, y) > .8) { this.spawnAcc -= .12; const k = Math.floor(this.rng() * Q.length), o = Q[e]; Q[e] = Q[k]; Q[k] = o; continue; }   // grotte bouchée : on passe à un autre
        let g = 0, r = this.rng(); while (g < GATES.length - 1 && (r -= this.cur.gates[g]) > 0) g++;
        this.left[cv][LAY[(Q[e] & 255) >> 3]]--; this.spawn(Q.pop(), x, y, g, this.cur.hp); this.spawnAcc--;
      }
    }
    this.spawnAcc = Math.min(this.spawnAcc, 240);
    // les traînards s'énervent : le vent et le givre ne peuvent pas les bloquer pour toujours
    if (this.state === 'wave' && !this.queue.length) this.lateT += dt; else this.lateT = 0;
    this.rage = Math.max(0, Math.min(1, (this.lateT - this.travel * .8 - 6 - Math.min(14, this.walls.length * 3)) / 20));
    if (this.lateT > this.travel * 3 + 100) for (let i = 0; i < this.n; i++) if (this.HP[i] > 0 && (this.TY[i] !== 6 || this.lateT > this.travel * 5 + 200)) this.leak(i, this.GA[i]);   // garde-fou : une vague finit toujours
    this.grid(); if (this.tick % 40 === 0) this.tidy(); if (this.dirty > 0) this.solve(9000);
    this.flowStep(dt);
  }
  stepB() {
    const dt = DT; this.bodies(); this.status(dt);
    this.wallsStep(dt); this.skyStep(dt);
    for (const t of this.towers) { const a = this.allure(t); if (a < .75 && this.tick % 14 === t.id % 14) this.fx.push({ k: 'chaud', x: t.x, y: t.y - 34, a }); this.towerStep(t, dt * a); } this.unitsStep(dt);
    this.shotsStep(dt); this.zonesStep(dt);
    for (const s of this.sq) this.spawn(...s); this.sq.length = 0;
    this.compact();
    if (this.hp <= 0 && this.state !== 'over') { this.hp = 0; this.state = 'over'; }
    if (this.state === 'wave' && !this.queue.length && !this.n) {
      this.state = 'build'; const bonus = Math.round((BAL.end0 + this.wave * BAL.end1) * this.H.gold * this.eco); this.gold += bonus; this.skyEnd(); this.goldFx = 0; this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * REGEN)); this.shots.length = 0;
      this.fx.push({ k: 'wave', bonus });
      this.evo = 1; this.tries = 0;    // une évolution offerte : le joueur choisit le canon, puis la carte
      this.pause();
    }
  }

  grid() {
    const { X, Y, cell, cs, ord, fill, n, rho, r0, gvx, gvy, cnt, VX, VY, R, FM } = this;
    const used = this.used || (this.used = new Int32Array(MAXN)); let nu = 0;
    cs.fill(0); r0.fill(0); rho.fill(0); gvx.fill(0); gvy.fill(0); cnt.fill(0);
    for (let i = 0; i < n; i++) {
      let cx = (X[i] / C) | 0, cy = (Y[i] / C) | 0; cx = cx < 0 ? 0 : cx >= GW ? GW - 1 : cx; cy = cy < 0 ? 0 : cy >= GH ? GH - 1 : cy;
      const c = cy * GW + cx; cell[i] = c; cs[c + 1]++;
      if (cnt[c] === 0) used[nu++] = c;
      if (LAY[FM[i]]) continue; if (R[i] < 10) r0[c] += R[i] * R[i] * .0491; else for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const q = c + a * GW + b; if (q > GW && q < NC - GW - 1) rho[q] += .6; }
      gvx[c] += VX[i]; gvy[c] += VY[i]; cnt[c]++;
    }
    for (let c = 0; c < NC; c++) { cs[c + 1] += cs[c]; fill[c] = cs[c]; }
    for (let i = 0; i < n; i++) ord[fill[cell[i]]++] = i;
    // la densité est étalée autour des seules cases occupées : le coût suit la foule, pas la taille de la carte
    for (let k = 0; k < nu; k++) {
      const c = used[k], v = r0[c]; if (!v || c <= GW || c >= NC - GW - 1) continue; const h = v * .125, q = v * .0625;
      rho[c] += v * .25; rho[c - 1] += h; rho[c + 1] += h; rho[c - GW] += h; rho[c + GW] += h; rho[c - GW - 1] += q; rho[c - GW + 1] += q; rho[c + GW - 1] += q; rho[c + GW + 1] += q;
    }
    const { svx, svy, scn } = this; for (let k = 0; k < nu; k++) { const c = used[k]; if (c <= GW || c >= NC - GW - 1) { scn[c] = 0; continue; } let x = 0, y = 0, m = 0; for (let j = c - GW; j <= c + GW; j += GW) for (let q = j - 1; q <= j + 1; q++) { x += gvx[q]; y += gvy[q]; m += cnt[q]; } svx[c] = x; svy[c] = y; scn[c] = m; }
  }

  flowStep(dt) {
    const { UP } = this, { X, Y, VX, VY, R, TY, GA, AGE, SL, ST, SP, PH, FE, PE, EG, NG, FM, cell, cs, ord, rho, gvx, gvy, cnt, n } = this;
    const L0 = this.libre, eau = this.walls.length > 0, riv = this.riv, t = this.time, { svx, svy, scn } = this, P = v => v * .3 + (v > .5 ? v - .5 : 0);   // même clairsemée, la foule s'étale ; serrée, elle pousse
    // remous : ils dépendent du lieu et de l'heure, des voisins tournent donc ensemble ; calculés par carreaux de 40 px
    const EW = (GW >> 2) + 2, EH = (GH >> 2) + 2, ed = this.ed || (this.ed = new Float32Array(EW * EH)); for (let y = 0; y < EH; y++) for (let x = 0; x < EW; x++) { const X = x * 4 * C, Y = y * 4 * C; ed[y * EW + x] = .34 * Math.sin(X * .0105 + t * .55 + 1.6 * Math.sin(Y * .0125 - t * .33)); }
    for (let i = 0; i < n; i++) {
      const x = X[i], y = Y[i], c = cell[i], g = GA[i], big = TY[i] === 6, lay = LAY[FM[i]], fly = lay > 0; AGE[i] += dt;
      let gx = x / C, gy = y / C; gx = gx < 0 ? 0 : gx > GW - 1.001 ? GW - 1.001 : gx; gy = gy < 0 ? 0 : gy > GH - 1.001 ? GH - 1.001 : gy;
      const ix = gx | 0, iy = gy | 0, ux = gx - ix, uy = gy - iy, k = iy * GW + ix, w0 = (1 - ux) * (1 - uy), w1 = ux * (1 - uy), w2 = (1 - ux) * uy, w3 = ux * uy, V = eau && NG[i] ? L0 : this, A = V.FX[g], B = V.FY[g];
      let fx = A[k] * w0 + A[k + 1] * w1 + A[k + GW] * w2 + A[k + GW + 1] * w3, fy = B[k] * w0 + B[k + 1] * w1 + B[k + GW] * w2 + B[k + GW + 1] * w3;
      const qx = gx * .25, qy = gy * .25, jx = qx | 0, jy = qy | 0, hx = qx - jx, hy = qy - jy, e = jy * EW + jx, a = (ed[e] * (1 - hx) + ed[e + 1] * hx) * (1 - hy) + (ed[e + EW] * (1 - hx) + ed[e + EW + 1] * hx) * hy + (fly ? .22 * Math.sin(t * .7 + PH[i]) : 0), ca = 1 - a * a * .5, sa = a - a * a * a / 6; const tx = fx * ca - fy * sa; fy = fx * sa + fy * ca; fx = tx;
      // un isolé arrêté dans une eau morte reprend quelques secondes le chemin le plus court
      if (EG[i] < 0) {
        EG[i] = Math.min(0, EG[i] + dt); const D = V.D[g]; let b = D[c], q = -1;
        for (let j = 0; j < 8; j++) { const e = c + NBY[j] * GW + NBX[j]; if (e >= 0 && e < NC && D[e] < b) { b = D[e]; q = j; } }
        if (q >= 0) { const l = q > 3 ? DIAG : 1; fx = NBX[q] / l; fy = NBY[q] / l; }
      } else if (ST[i] > 0 || VX[i] * VX[i] + VY[i] * VY[i] > 36) EG[i] = 0; else if ((EG[i] += dt) > 1.2) EG[i] = -3;
      if (FE[i] > 0) { FE[i] -= dt; if (this.rage < .6 && (!big || FE[i] < .4)) { fx *= -1; fy *= -1; } } let s = SP[i] * this.ws[lay] * V.FS[g][c]; if (eau && riv[c]) s *= .45; if (SL[i] > 0) s *= big ? .75 : .42 + .58 * this.rage; if (ST[i] > 0) s *= this.rage * .8; s *= 1 + this.rage;
      let ax = (fx * s - VX[i]) * 2.6, ay = (fy * s - VY[i]) * 2.6;
      // pression : la foule s'écoule des zones denses vers les zones vides
      if (!big && !fly && c > GW && c < NC - GW) {
        const p = P(rho[c]);
        ax -= ((SDF[c + 1] < -2 ? p : P(rho[c + 1])) - (SDF[c - 1] < -2 ? p : P(rho[c - 1]))) * 330; ay -= ((SDF[c + GW] < -2 ? p : P(rho[c + GW])) - (SDF[c - GW] < -2 ? p : P(rho[c - GW]))) * 330;
        // viscosité : on suit le courant local
        if (scn[c] > 1) { ax += (svx[c] / scn[c] - VX[i]) * 4.2; ay += (svy[c] / scn[c] - VY[i]) * 4.2; }
      }
      let vx = VX[i] + ax * dt, vy = VY[i] + ay * dt; const v = vx * vx + vy * vy; if (v > 108900) { const l = 330 / Math.sqrt(v); vx *= l; vy *= l; }
      VX[i] = vx; VY[i] = vy; X[i] = x + vx * dt; Y[i] = y + vy * dt;
    }
  }
  bodies() {
    const { X, Y, VX, VY, R, PE, FM, cell, cs, ord, n } = this;
    // séparation des corps : copies triées par case (mémoire contiguë), chaque paire vue une seule fois
    if (!this.so) this.so = [0, 1, 2, 3, 4, 5, 6].map(() => new Float32Array(MAXN));
    const [sx, sy, su, sv, sr, sm, sf] = this.so;
    for (let k = 0; k < n; k++) { const i = ord[k]; sx[k] = X[i]; sy[k] = Y[i]; su[k] = VX[i]; sv[k] = VY[i]; sr[k] = R[i]; sm[k] = R[i] * R[i] * (PE[i] > 0 ? 9 : 1); sf[k] = LAY[FM[i]]; }
    const row = (a, k, e, big) => {
      const ri = sr[a], mi = sm[a], fl = sf[a]; let x = sx[a], y = sy[a], u = su[a], v = sv[a];
      for (; k < e; k++) {
        if (sf[k] !== fl) continue; const rj = sr[k]; if (big ? rj > ri || (rj === ri && k <= a) : rj > 2.52) continue;
        const dx = sx[k] - x, dy = sy[k] - y, m = ri + rj, d2 = dx * dx + dy * dy;
        if (d2 >= m * m || d2 < 1e-6) continue;
        const d = Math.sqrt(d2), o = (m - d) * .42 / d, w = sm[k] / (mi + sm[k]), b = 1 - w, q = o * 9;
        x -= dx * o * w; y -= dy * o * w; sx[k] += dx * o * b; sy[k] += dy * o * b;
        u -= dx * q * w; v -= dy * q * w; su[k] += dx * q * b; sv[k] += dy * q * b;
      }
      sx[a] = x; sy[a] = y; su[a] = u; sv[a] = v;
    };
    for (let a = 0; a < n; a++) {
      const c = cell[ord[a]], ri = sr[a], cx = c % GW, cy = (c / GW) | 0;
      if (ri <= 2.52) {
        const x1 = cx < GW - 1 ? 1 : 0; row(a, a + 1, cs[c + x1 + 1], false);
        if (cy < GH - 1) row(a, cs[c + GW - (cx > 0 ? 1 : 0)], cs[c + GW + x1 + 1], false);
      } else {
        const rg = Math.ceil((ri + 3.4) / C), y0 = Math.max(0, cy - rg), y1 = Math.min(GH - 1, cy + rg), x0 = Math.max(0, cx - rg), x1 = Math.min(GW - 1, cx + rg);
        for (let yy = y0; yy <= y1; yy++) row(a, cs[yy * GW + x0], cs[yy * GW + x1 + 1], true);
      }
    }
    for (let k = 0; k < n; k++) { const i = ord[k]; X[i] = sx[k]; Y[i] = sy[k]; VX[i] = su[k]; VY[i] = sv[k]; }
    // murs + portes
    for (let i = 0; i < n; i++) {
      const x = X[i], y = Y[i], m = Math.min(R[i], 7), s = SDF[cell[i]] > 40 ? 99 : bil(SDF, x, y); if (this.wallAt[cell[i]] && !this.NG[i]) this.wallPush(i);
      if (s < m) {
        let nx = bil(SDF, x + 4, y) - bil(SDF, x - 4, y), ny = bil(SDF, x, y + 4) - bil(SDF, x, y - 4); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
        const p = Math.min(m - s, 6); X[i] += nx * p; Y[i] += ny * p;
        const vn = VX[i] * nx + VY[i] * ny; if (vn < 0) { VX[i] -= vn * nx * 1.2; VY[i] -= vn * ny * 1.2; }
      }
      if (GNEAR[cell[i]]) for (let g = 0; g < GATES.length; g++) { const dx = GATES[g].x - x, dy = GATES[g].y - y; if (dx * dx + dy * dy < LEAK_R * LEAK_R + R[i] * R[i] && this.HP[i] > 0) { this.leak(i, g); break; } }
    }
  }

  leak(i, g) {
    this.HP[i] = -1; this.leaks++;
    this.hp -= this.TY[i] === 6 ? BOSS_PV : 1;
    this.fx.push({ k: 'leak', x: GATES[g].x, y: GATES[g].y, g });
    if (this.budget > 0) for (const t of this.towers) this.fire(t, 'leak', t.x, t.y, 0, true);
  }

  status(dt) {
    const { BU, BD, SL, AC, AD, ST, MK, PE, FL, HP, TY, X, Y, SRC, n } = this, tk = this.tick % 6, UID = this.UID, ns = this.nsh || 0; let sh = 0;
    for (let i = 0; i < n; i++) {
      if (FL[i] > 0) FL[i] -= dt; if (MK[i] > 0) MK[i] -= dt; if (ST[i] > 0) ST[i] -= dt; if (PE[i] > 0) PE[i] -= dt; if (SL[i] > 0) SL[i] -= dt;
      if (HP[i] > 0 && (BU[i] > 0 || AC[i] > 0) && UID[i] % 6 === tk) {
        if (BU[i] > 0) this.hurt(i, BD[i] * .2, this.byId(SRC[i]), 9, 1);
        if (AC[i] > 0 && HP[i] > 0) this.hurt(i, AD[i] * .2, this.byId(SRC[i]), 9, 1);
      }
      if (BU[i] > 0) BU[i] -= dt; if (AC[i] > 0) AC[i] -= dt;
    }
    if (this.tick % 15 === 0) { for (let i = 0; i < n; i++) if (TY[i] === 5 && HP[i] > 0 && ST[i] <= 0 && ++sh && this.rng() * ns < 24) {
      this.fx.push({ k: 'ring', x: X[i], y: Y[i], r: 44, c: '#8dff7a', a: .35 });
      this.near(X[i], Y[i], 44, j => { HP[j] = Math.min(this.MH[j], HP[j] + this.MH[j] * .05); });
    } this.nsh = sh; }
  }

  nearGate(i) { return this.dist(i) < 650; }
  // chemin restant jusqu'à sa porte ; un volant va tout droit, un peu en priorité
  dist(i) { return this.D[this.GA[i]][this.cell[i]]; }
  byId(id) { if (id < 0) return null; const l = this.lastT; if (l && l.id === id && this.towers[this.lastK] === l) return l; for (let k = 0; k < this.towers.length; k++) if (this.towers[k].id === id) { this.lastK = k; return this.lastT = this.towers[k]; } return null; }
  near(x, y, r, fn) {
    const { cs, ord, X, Y, R, HP } = this, r2 = r + 6;
    const x0 = Math.max(0, ((x - r2) / C) | 0), x1 = Math.min(GW - 1, ((x + r2) / C) | 0), y0 = Math.max(0, ((y - r2) / C) | 0), y1 = Math.min(GH - 1, ((y + r2) / C) | 0);
    let c = 0;
    for (let yy = y0; yy <= y1; yy++) for (let k = cs[yy * GW + x0], e = cs[yy * GW + x1 + 1]; k < e; k++) {
      const i = ord[k]; if (HP[i] <= 0) continue; const dx = X[i] - x, dy = Y[i] - y, q = r + R[i] * .6;
      if (dx * dx + dy * dy <= q * q) { c++; if (fn(i, dx, dy) === false) return c; }
    }
    return c;
  }
  push(i, dx, dy, f) { const d = Math.hypot(dx, dy) || 1, m = this.TY[i] === 6 ? .08 * (1 - this.rage) : (this.R[i] > 4 ? .45 : 1) * (this.PE[i] > 0 ? .1 : 1) * (1 - this.rage); this.VX[i] += dx / d * f * m; this.VY[i] += dy / d * f * m; }

  // depth : 0 = tir direct, 1+ = effet déclenché, 9 = dégâts sur la durée. raw = ignore l'armure
  // solo : le coup visait un seul monstre. Dans une horde `1 / m` fois plus nombreuse il en emporte d'autant plus, du plus proche au plus loin ;
  // un effet de zone touche déjà plus de monde et ne gagne que `kn`.
  hurt(i, amt, t, depth, raw, solo) {
    const HP = this.HP; if (HP[i] <= 0) return false; const boss = this.TY[i] === 6, m = this.mass(); if (!boss) amt *= solo ? 1 / m : this.zk;
    if (t) for (const cd of t.tcond) if (CONDS[cd.id].h(i, this)) amt *= 1 + cd.v;
    if (depth < 2 && this.UP[i] <= 0 && this.FM[i] === TAUPE) amt *= .35;   // enterré : seuls les explosions, les flaques et les effets le touchent vraiment
    if (this.MK[i] > 0) amt *= 1.35; if (this.SL[i] > 0 && this.FM[i] === DEMON) amt *= 1.35;
    if (depth > 0 && depth < 9 && !solo && ++this.aoe > 14 / m) amt *= .4;
    if ((this.AGE[i] < 1.3 && this.lateT === 0 || ABRI[this.cell[i]]) && this.TY[i] !== 6 && depth < 9) amt *= .12;   // à l'abri de la grotte   // un sort s'essouffle dans une foule trop dense
    if (this.TY[i] === 2 && !raw && this.AC[i] <= 0) amt = Math.max(amt * .35, amt - TYPES[2].armor * this.armorScale());
    const h0 = HP[i]; if (t) { t.dealt += Math.min(amt, h0) * (boss ? 1 : m); this.SRC[i] = t.id; }
    HP[i] -= amt; this.FL[i] = .09;
    if (HP[i] > 0) { if (t && depth < 2 && (boss || this.TY[i] === 4)) this.fire(t, 'big', this.X[i], this.Y[i], depth, 0, boss ? 1 : m); return false; }
    const x = this.X[i], y = this.Y[i]; this.die(i, t, depth); if (solo && !boss && amt > h0) this.spill(x, y, amt - h0, t); return true;
  }
  // le reste du coup creuse un trou dans la foule autour du point touché
  spill(x, y, rest, t) {
    const { HP } = this, m = this.mass(); let r0 = -1;
    for (const r of [7, 13, 20, 28, 38, 50]) {
      this.near(x, y, r, (j, dx, dy) => {
        if (rest <= 0) return false; if (this.TY[j] === 6 || dx * dx + dy * dy <= r0 || ABRI[this.cell[j]] || this.AGE[j] < 1.3 && this.lateT === 0) return;
        const h = HP[j], d = Math.min(h, rest); rest -= d; HP[j] -= d; this.FL[j] = .09; if (t) { t.dealt += d * m; this.SRC[j] = t.id; } if (HP[j] <= 1e-4) { HP[j] = 0; this.die(j, t, 2); }
      });
      if (rest <= 0) return; r0 = r * r;
    }
  }
  // poids d'un monstre de la vague en cours : une vague vaut toujours `ref` monstres d'autrefois, quel que soit leur nombre
  mass() { return this.cur ? this.cur.m : 1; }
  // toute la vague tuée rapporte kill0 + kill1 par vague, quel que soit le nombre de monstres
  goldMul() { return (BAL.kill0 + BAL.kill1 * this.wave) * this.H.gold * this.eco / Math.max(1, this.cur ? this.cur.pay : 1) * (this.wx && WEATHER[this.wx.k].gold || 1); }
  armorScale() { return Math.pow(1.1, Math.max(0, this.wave - 1)); }
  die(i, t, depth) {
    const x = this.X[i], y = this.Y[i], ty = this.TY[i], T = TYPES[ty]; this.kills++;
    this.gold += T.gold * (ty === 6 ? 1 : this.mass()) * this.goldMul() * (t ? Math.min(2, t.st.gold) : 1);
    this.fx.push({ k: 'die', x, y, ty, fm: this.FM[i], vx: this.VX[i], vy: this.VY[i], fz: this.SL[i] > 0, bu: this.BU[i] > 0, ug: this.UP[i] <= 0 });
    const fm = this.FM[i]; const rise = (fm === MORT ? .2 : 0) + (this.wx && WEATHER[this.wx.k].rise || 0); if (rise && this.AGE[i] > 1 && ty < 5 && this.PE[i] <= 0 && this.rng() < rise) { this.sq.push([ty === 3 ? fm * 8 : ty + fm * 8, x, y, this.GA[i], this.cur ? this.cur.hp * .5 : 1, .5]); this.fx.push({ k: 'rise', x, y }); }
    if (ty === 3) for (let k = 0; k < 4; k++) this.sq.push([fm * 8, x + (this.rng() - .5) * 7, y + (this.rng() - .5) * 7, this.GA[i], this.cur ? this.cur.hp * .8 : 1, 1]);
    if (this.units.length && this.graves.length < 6) this.graves.push([x, y]);
    const m = ty === 6 ? 1 : this.mass(); if (!t) return; t.kills++; t.kw += m; t.part += m / (this.cur ? this.cur.ref : 1); if (t.kw >= t.goal) { t.goal = t.goal * 3 + 100; t.medals++; this.fx.push({ k: 'medal', x: t.x, y: t.y }); }
    const d = depth === 9 ? 0 : depth;
    if (d > 1) return;
    this.fire(t, 'kill', x, y, d, 0, m);
    if (this.BU[i] > 0) this.fire(t, 'killBurn', x, y, d, 0, m);
    if (this.SL[i] > 0) this.fire(t, 'killSlow', x, y, d, 0, m);
    if (this.AC[i] > 0) this.fire(t, 'killAcid', x, y, d, 0, m);
    if (this.ST[i] > 0) this.fire(t, 'killStun', x, y, d, 0, m);
    if (this.rho[this.cell[i]] > .5) this.fire(t, 'crowd', x, y, d, 0, m);
    if (this.nearGate(i)) this.fire(t, 'last', x, y, d, 0, m);
  }

  // états + réactions entre éléments
  burn(i, dps, s, t) { if (this.wx) dps *= WEATHER[this.wx.k].burn || 1; if (this.FM[i] === DEMON) dps *= .3; if (this.SL[i] > 0) { this.SL[i] = 0; this.hurt(i, dps * 1.6, t, 9, 1); this.fx.push({ k: 'steam', x: this.X[i], y: this.Y[i] }); if (this.HP[i] <= 0) return; }
    this.BD[i] = Math.max(this.BU[i] > 0 ? this.BD[i] : 0, dps); this.BU[i] = Math.max(this.BU[i], s); if (t) this.SRC[i] = t.id; }
  slow(i, s) { if (this.BU[i] > 0) this.BU[i] *= .5; this.SL[i] = Math.max(this.SL[i], s); }
  acid(i, dps, s, t) { this.AD[i] = Math.max(this.AC[i] > 0 ? this.AD[i] : 0, dps); this.AC[i] = Math.max(this.AC[i], s); if (t) this.SRC[i] = t.id; }
  stun(i, s) { if (this.FM[i] === TAUPE && s > .3) this.UP[i] = Math.max(this.UP[i], 2.5); this.ST[i] = Math.max(this.ST[i], (this.TY[i] === 6 ? .25 : 1) * s); }

  // range les monstres en mémoire comme sur la carte : les voisins se suivent, la foule se calcule bien plus vite
  tidy() {
    const { ord, cell, n } = this, F = this.fields; if (!F || n < 3000) return; if (!this.tmp4) { this.tmp4 = new ArrayBuffer(MAXN * 4); }
    for (const a of [...F, cell]) { const t = new a.constructor(this.tmp4, 0, n); for (let k = 0; k < n; k++) t[k] = a[ord[k]]; a.set(t); }
    for (let k = 0; k < n; k++) ord[k] = k;
  }
  compact() {
    const F = this.fields || (this.fields = [this.X, this.Y, this.VX, this.VY, this.HP, this.MH, this.R, this.AGE, this.FL, this.BU, this.BD, this.SL, this.AC, this.AD, this.ST, this.MK, this.PH, this.SP, this.FE, this.PE, this.UP, this.RX, this.RY, this.RG, this.RF, this.EG, this.NG, this.FM, this.TY, this.GA, this.SRC, this.UID]);
    for (let i = 0; i < this.n;) if (this.HP[i] <= 0) { const l = --this.n; if (l !== i) for (const a of F) a[i] = a[l]; } else i++;
  }

  // ---------- Tourelles ----------
  full() { return !!this.L.cap && this.towers.length >= this.L.cap; }
  canPlace(x, y) { return !this.full() && canBuildAt(x, y) && !this.walls.some(w => this.wallDist(w, x, y)[0] < 48) && !this.towers.some(t => (t.x - x) ** 2 + (t.y - y) ** 2 < cannonZone(t) ** 2); }
  // La place d'une tour : exactement sous le pointeur si c'est permis, sinon la place permise la plus proche. Rien d'autre ne la déplace : elle suit le pointeur sans sauter.
  // avant : la place montrée juste avant. Entre deux places aussi proches (deux terrasses, les deux côtés d'un mur), on garde le même côté.
  snap(x, y, avant) {
    if (this.full()) return null; if (this.canPlace(x, y)) return { x, y }; if (this.towers.some(t => Math.hypot(t.x - x, t.y - y) < 42)) return null;   // pointeur sur une tour : rien à proposer
    const roc = bil(SDF, x, y) < 0, far = (roc ? 110 : 50) + (avant ? 16 : 0), pas = (X, Y) => { let v = roc; for (let i = 1; i <= 8; i++) { const s = bil(SDF, x + (X - x) * i / 8, y + (Y - y) * i / 8) < 0; if (v && !s) return false; v = s; } return true; };
    const L = [], ajoute = (X, Y) => { const d = Math.hypot(X - x, Y - y); if (d <= far) L.push([d - (avant && Math.hypot(X - avant.x, Y - avant.y) < 45 ? 16 : 0), X, Y]); };
    for (let j = Math.max(2, Math.floor((y - far) / C)); j <= Math.min(MAP.gh - 3, (y + far) / C); j++) for (let i = Math.max(2, Math.floor((x - far) / C)); i <= Math.min(GW - 3, (x + far) / C); i++) if (roomAt(i * C + 5, j * C + 5) > 0) { const X = Math.max(i * C, Math.min(i * C + C - .01, x)), Y = Math.max(j * C, Math.min(j * C + C - .01, y)); ajoute(X, Y); if (this.towers.length || this.walls.length) ajoute(i * C + 5, j * C + 5); }
    // le long d'une tour déjà posée, on glisse sur le cercle de sa place
    for (const t of this.towers) { const z = cannonZone(t) + .5, d = Math.hypot(t.x - x, t.y - y); if (d < z + far) { const a = Math.atan2(y - t.y, x - t.x); for (let k = -30; k <= 30; k++) { const q = a + k * .05; ajoute(t.x + Math.cos(q) * z, t.y + Math.sin(q) * z); } } }
    L.sort((a, b) => a[0] - b[0]); for (const [, X, Y] of L) if (this.canPlace(X, Y) && pas(X, Y)) return { x: X, y: Y }; return null;
  }
  cost(arme) { return Math.round(BASE.cost * (arme ? ARMES[arme].k : 1) * Math.pow(1 + BAL.cost / this.eco, this.towers.length) / 5) * 5; }
  // direction par défaut d'une arme orientée : droit vers le couloir le plus proche
  face(x, y, avant) { let b = 0, bd = 1e9; if (avant !== undefined) for (let d = 0; d < 170; d += 5) if (bil(SDF, x + Math.cos(avant) * d, y + Math.sin(avant) * d) > 6) { b = avant; bd = d - 12; break; }   // la direction déjà montrée est gardée tant qu'une autre n'est pas nettement plus courte
    for (let i = 0; i < 48; i++) { const a = i / 48 * 6.2832; for (let d = 0; d < 170; d += 5) if (bil(SDF, x + Math.cos(a) * d, y + Math.sin(a) * d) > 6) { if (d < bd - 2) { bd = d; b = a; } break; } } return b; }
  // les rayons d'un laser : un seul, ou un éventail avec les tirs en plus
  beams(t) { const S = t.st, F = FORMS[t.form], n = Math.round(S.count), l = []; for (let k = 0; k < n; k++) { const p = rayon(MAP, t.x, t.y, t.dir + (k ? (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .13 : 0), S.range, F.reb); if (p) l.push(p); } return l; }
  aimOk(x, y, arme, dir) { return !ARMES[arme] || !ARMES[arme].form || FORMS[ARMES[arme].form].kind !== 'laser' || !!rayon(MAP, x, y, dir, 900, 0); }
  turn(t, dir) { if (!this.aimOk(t.x, t.y, t.arme, dir)) return false; t.dir = dir; this.calc(t); return true; }
  place(x, y, free, arme, dir) {
    if (!this.L.cap || !ARMES[arme] || !ARMES[arme].form) arme = null; const A = arme && ARMES[arme], c = this.cost(arme); if (A && dir === undefined) dir = this.face(x, y); if (!free && A && !this.aimOk(x, y, arme, dir)) return null; if (!free && (this.gold < c || !this.canPlace(x, y))) return null;
    if (!free) { this.gold -= c; this.frais += c; }
    const t = { id: this.tid++, arme, dir: dir || 0, sty: A ? A.sty : null, skins: [], pal: 0, dna: Math.floor(this.rng() * 1e9), x, y, room: roomAt(x, y), form: 'boulet', high: highAt(x, y), lvl: 1, ups: [], ess: [], made: [], goal: 200, kw: 0, part: 0, medals: 0, bought: 0, hands: {}, inv: c, ang: 0, cd: .2, mode: 'first', kills: 0, dealt: 0, shotN: 0, frz: 0, timers: {}, anim: 0, neigh: 0, tcond: [], dcond: [], procs: {} };
    this.towers.push(t); this.refresh(); return t;
  }
  sell(t) { const v = Math.round(t.inv * .7); this.gold += v; this.frais -= v; this.towers.splice(this.towers.indexOf(t), 1); this.refresh(); }
  // ---------- Évolutions : uniquement entre deux vagues, toujours par choix d'une carte ----------
  // why : 'vague' (offerte, au canon de son choix), 'victimes' (palier atteint par ce canon), 'or' 'or' (autant qu'on peut payer)
  upCost(t) { return Math.round(BAL.up * Math.pow(BAL.up1, t.lvl - 1) * Math.pow(BAL.upAll, this.towers.reduce((a, o) => a + o.bought, 0)) / 5) * 5; }
  can(t, why) { return this.state === 'build' && (why === 'vague' ? this.evo > 0 : why === 'victimes' ? t.medals > 0 : this.gold >= this.upCost(t)); }
  // la main reste la même jusqu'à la vague suivante : inutile de rouvrir pour retirer
  hand(t, why) { const h = t.hands[why] || (t.hands[why] = rollHand(this.rng, t, CARD_N[why], this.wave, this.seen)); if (!t.sty) this.dress(h); return h; }
  // canon encore de base : chaque carte propose un style différent, qui va avec elle et qu'aucun autre canon ne porte
  dress(h) {
    const worn = new Set(this.towers.map(t => t.sty)), used = new Set(), ok = s => s && !worn.has(s) && !used.has(s);
    for (const c of h) { if (!ok(c.sty)) { const l = STYLE_FOR[c.inv || c.el] || STYLE_LIST, m = this.deck.find(d => l.includes(d.sty) && ok(d.sty)) || this.deck.find(d => ok(d.sty)) || this.deck.find(d => !used.has(d.sty)); c.sty = m.sty; c.pal = m.pal; c.arm = CORPS.includes(c.sty) && this.rng() < .4 ? this.freeArm(c.sty, this.rng()) : undefined; } used.add(c.sty); }
  }
  // une arme d'un autre style, de préférence une qu'aucune autre tour ne porte
  freeArm(sty, r) { const on = new Set(this.towers.map(armOf)), l = ARM_LIST.filter(a => a !== sty), f = l.filter(a => !on.has(a)), p = f.length ? f : l; return p[Math.floor(r * p.length)]; }
  choose(t, why, i) {
    if (!this.can(t, why)) return null; const c = this.hand(t, why)[i]; if (!c) return null;
    if (why === 'vague') this.evo--; else if (why === 'victimes') t.medals--; else { const p = this.upCost(t); this.gold -= p; t.inv += p; t.bought++; }
    const was = t.sty; this.seen.add(c.key); this.apply(t, c); if (t.sty !== was) { const q = this.deck.findIndex(d => d.sty === t.sty), m = q < 0 ? { sty: t.sty, pal: 0 } : this.deck.splice(q, 1)[0]; this.deck.push({ sty: m.sty, pal: (m.pal + 1) % 4 }); }   // vu : il repart au fond de la pioche
    t.hands = {}; this.refresh(); this.fx.push({ k: 'level', lvl: t.lvl, x: t.x, y: t.y, mut: !!c.mix, col: ESS[c.mix ? c.mix.to : c.el || this.dom(t) || 'metal'].col }); return c;
  }
  apply(t, c) {
    const s0 = STAGE(t.lvl); if (!t.sty && c.sty) { t.sty = c.sty; t.pal = c.pal; t.arm = c.arm; } t.lvl++; t.ups.push(c); if (c.mix) { t.ess.splice(t.ess.indexOf(c.mix.with), 1); t.ess.push(c.mix.to); t.made.push(c.mix.to); } else if (c.fam === 'elem') t.ess.push(c.el); if (s0 && STAGE(t.lvl) > s0 && !t.arme) this.morph(t);
  }
  // À chaque grande étape, la tour prend un nouveau corps qui va avec ses éléments, le moins vu ces derniers temps ; l'ancien corps reste accolé, en plus petit.
  // Si ce corps a une plate-forme (CORPS), il porte l'arme d'avant. Tout dépend de t.dna : l'aperçu d'une carte montre ce qu'on aura.
  morph(t) {
    const go = k => ESS[k].from ? ESS[k].from.flatMap(go) : [k], l = [...new Set([...t.ess].reverse().flatMap(go))]; if (!l.length) return;
    const own = new Set([t.sty, ...t.skins.map(q => q[0])]), worn = new Set(this.towers.filter(o => o.id !== t.id).map(o => o.sty)), d = [...new Set(l.flatMap(k => STYLE_FOR[k]))].filter(q => !own.has(q)), c = d.filter(q => !worn.has(q)), rk = new Map(this.deck.map((q, i) => [q.sty, i])), by = (a, b) => (rk.get(a) ?? 99) - (rk.get(b) ?? 99);
    const r = seeded(t.dna + STAGE(t.lvl) * 7919); r(); const mine = armOf(t) || (ARMS[t.sty] ? t.sty : ARMS[t.arm] ? t.arm : null), mod = q => CORPS.includes(q); let p = c.length ? c : d;
    if (r() < .3) { const m = p.filter(mod); p = m.length ? m : CORPS.filter(q => !own.has(q) && !worn.has(q)); if (!p.length) p = c.length ? c : d; } if (!p.length) return;
    p = [...p].sort(by); const old = t.sty; t.skins = [...t.skins, [old, t.pal]].slice(-3); t.sty = p[Math.floor(r() * Math.min(p.length, 3))]; t.pal = Math.floor(r() * 4); t.arm = mine && mine !== t.sty ? mine : this.freeArm(t.sty, r());
  }
  // le même canon avec la carte en plus, sans toucher à la partie
  preview(t, c) { const q = { ...t, ups: [...t.ups], ess: [...t.ess], made: [...t.made], skins: [...t.skins] }; this.apply(q, c); this.calc(q); return q; }
  // Essence dominante : la fusion la plus haute, puis la plus récente
  dom(t) { let b = null; for (const k of t.ess) if (!b || ESS[k].tier >= ESS[b].tier) b = k; return b; }
  title(t) { const l = [...t.ess].sort((a, b) => ESS[b].tier - ESS[a].tier), d = this.dom(t); const N = t.arme ? ARMES[t.arme].nm : 'Canon'; if (!d) return N; const o = l.filter(k => k !== d)[0]; return N + ' ' + ESS[d].de + (o ? ' · ' + ESS[o].nm : ''); }
  lvlMul(t) { return (1 + BAL.lvl * (t.lvl - 1)) * (1 + .1 * t.made.length); }
  // Estimation des dégâts par seconde, brûlure et poison compris : sur un orc seul, et sur une foule serrée
  dps(t) {
    const s = t.st, F = FORMS[t.form], one = s.dmg * s.rate * (1 + Math.min(1, s.crit) * (s.critM - 1)), dot = this.power(t) * (t.hs.burn + t.hs.acid);
    const n = { bolt: 1 + s.pierce * .6, chain: 1 + s.pierce * .7, beam: 2 + Math.min(16, s.pierce) * .4, cone: 7, fan: 8, nova: 14, bomb: s.splash * s.splash / 260, mortar: s.splash * s.splash / 260, hole: 14, laser: 12 + F.reb * 2 }[F.kind];
    let u1 = 0, un = 0; for (const k in t.sum) { const U = SUMMONS[k], v = t.sum[k].n * this.unitDmg(t, k) / U.cd * .8; u1 += v; un += v * U.hits; }   // créatures invoquées, un peu de trajet déduit
    return { one: one * s.count + dot + u1, crowd: one * s.count * n + dot * Math.min(25, n * s.rate * s.count * 2) + un };
  }
  power(t) { return PW * this.lvlMul(t) * (t.st ? t.st.pdmg : 1); }
  refresh() {
    this.kinds = new Set(this.towers.map(t => this.dom(t) || '')).size;
    for (const t of this.towers) this.calc(t);
  }
  calc(t) {
    const d = this.dom(t); const A = t.arme && ARMES[t.arme]; t.form = A ? A.form : d ? ESS[d].form : 'boulet'; t.col = d ? ESS[d].col : A ? A.col : '#e2574c'; t.min = FORMS[t.form].min || 0; const B = FORMS[t.form];
    if (t.lastForm !== t.form) { t.lastForm = t.form; if (!t.userMode) t.mode = B.kind === 'bomb' || B.kind === 'mortar' || B.kind === 'hole' ? 'dense' : 'first'; }
    const S = { dmg: 1, rate: 1, range: 1, area: 1, crit: .04, critM: 2, knock: 1, dur: 1, luck: 1, pierce: 0, count: 0, gold: 1, splash: 0 }, H = t.hs = { burn: 0, acid: 0, slow: 0, stun: 0, fear: 0, mark: 0, push: 0 };
    { const s = new Set(), go = k => { const e = ESS[k]; if (NAT_OF[k]) s.add(NAT_OF[k]); if (e.from) e.from.forEach(go); }; t.ess.forEach(go); if (B.burn) { s.add('feu'); H.burn = B.burn; } t.nat = [...s]; }   // ce que ses tirs déclenchent au sol
    t.tcond = []; t.dcond = []; t.procs = {}; const add = p => (t.procs[p.trig] = t.procs[p.trig] || []).push(p);
    for (const a of t.ups) { for (const [k, v] of a.riders) S[k] += v; if (a.cond) (CONDS[a.cond.id].h ? t.tcond : t.dcond).push(a.cond); if (a.pr) add(a.pr); }
    { const a = fused(t); if (a) S[ARMS[a][1]] += ARMS[a][2]; }   // fusion de deux styles
    for (const k of t.ess) { const e = ESS[k]; for (const p of e.procs) add(p); for (const h in e.hit) { const v = e.hit[h]; if (h === 'knock') H.push += v; else if (h === 'burn' || h === 'acid' || h === 'mark') H[h] += v; else if (h in H) H[h] = Math.max(H[h], v); else S[h] += v; } }
    const sum = t.sum = {}, inv = (k, n, pow) => { const o = sum[k] = sum[k] || { n: 0, pow: 1 }; o.n = Math.min(9, o.n + (o.n ? Math.max(1, Math.round(n / 2)) : n)); o.pow = Math.max(o.pow, pow); };
    for (const a of t.ups) if (a.inv) inv(a.inv, SUMMONS[a.inv].n + (a.rar > 1 ? 1 : 0), Math.pow(RARITIES[a.rar].pow, .6));
    S.count = Math.min(6, S.count); t.neigh = this.towers.filter(o => o.id !== t.id && (o.x - t.x) ** 2 + (o.y - t.y) ** 2 < 75 * 75).length;
    const st = t.st = {
      pdmg: Math.max(.2, S.dmg), dmg: B.dmg * this.lvlMul(t) * Math.max(.2, S.dmg), rate: B.rate * (S.rate > 2.2 ? 2.2 + (S.rate - 2.2) * .4 : Math.max(.25, S.rate)), range: B.range * Math.min(2.2, Math.max(.4, S.range)) * (t.high ? 1.18 : 1) * this.wg,
      area: Math.min(3, S.area), crit: S.crit, critM: S.critM, knock: (B.knock || 0) * S.knock, kmul: S.knock, dur: S.dur, luck: S.luck > 2 ? 2 + (S.luck - 2) * .35 : S.luck, pierce: (B.pierce || 0) + S.pierce, count: 1 + S.count, gold: Math.max(.2, S.gold),
    };
    st.splash = (B.splash || 30) * (1 + S.splash) * Math.sqrt(st.area); t.rays = B.kind === 'laser' ? this.beams(t) : null;
  }
  // Surchauffe : une tour a une part de la vague qu'elle peut abattre à pleine cadence (large au début, `BAL.part` ensuite). Au-delà, elle ralentit jusqu'à `BAL.froid`.
  quota() { return Math.max(this.L.cap ? BAL.gou / this.L.cap : BAL.part, 1 / (1 + .5 * Math.max(1, this.wave))); }
  allure(t) { const s = t.part / this.quota(); return s <= 1 || this.state !== 'wave' ? 1 : Math.max(BAL.froid, 1 - (s - 1) * 1.6); }
  dyn(t, stat) { let m = 1; for (const c of t.dcond) if (c.stat === stat) m += CONDS[c.id].f(t, this) * c.v; return m > 2.2 ? 2.2 + (m - 2.2) * .35 : m; }

  target(t, range, not) {
    const { cs, ord, X, Y, HP, GA, FM, rho } = this, x0 = Math.max(0, ((t.x - range) / C) | 0), x1 = Math.min(GW - 1, ((t.x + range) / C) | 0), y0 = Math.max(0, ((t.y - range) / C) | 0), y1 = Math.min(GH - 1, ((t.y + range) / C) | 0), r2 = range * range;
    let best = -1, bs = -1e18;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const c = y * GW + x, a = cs[c], b = cs[c + 1]; if (a === b || ABRI[c]) continue;
      for (let k = a; k < b; k++) {
        const i = ord[k]; if (HP[i] <= 0 || this.AGE[i] < .35 || (not && not.has(this.UID[i]))) continue;
        const dx = X[i] - t.x, dy = Y[i] - t.y, d = dx * dx + dy * dy; if (d > r2 || d < t.min * t.min) continue;
        const s = t.mode === 'first' ? -this.D[GA[i]][c] : t.mode === 'dense' ? rho[c] * 1000 - this.D[GA[i]][c] * .02 : t.mode === 'strong' ? HP[i] : -d;
        if (s > bs) { bs = s; best = i; }
        if (t.mode === 'dense') break;
      }
    }
    return best;
  }

  roll(t) { const c = this.rng() < t.st.crit; return c ? t.st.critM : 1; }

  towerStep(t, dt) {
    const B = FORMS[t.form], S = t.st; t.anim = Math.max(0, t.anim - dt * 6);
    if (t.frz > 0) t.frz -= dt; if (t.jam > 0) { t.jam -= dt; return; }
    if (!this.n) { return; }
    // déclencheurs périodiques
    if (t.procs.timer) for (let k = 0; k < t.procs.timer.length; k++) {
      const p = t.procs.timer[k]; t.timers[k] = (t.timers[k] === undefined ? p.per : t.timers[k]) - dt * (.5 + S.luck * .5);
      if (t.timers[k] <= 0) { const j = this.aim(t); if (j >= 0) { t.timers[k] = p.per; this.effect(t, p, this.X[j], this.Y[j], 1, 1); } else t.timers[k] = .3; }
    }
    t.cd -= dt * this.dyn(t, 'rate') * (t.frz > 0 ? 1.6 : 1) * this.wr;
    if (t.cd > 0) return;
    if (B.fix) return this.steady(t, B, S, dt); const i = this.target(t, S.range); if (i < 0) { t.cd = .1; return; }
    t.cd += 1 / S.rate; if (t.cd < 0) t.cd = 0;
    const tx = this.X[i], ty = this.Y[i], dmg = S.dmg * this.dyn(t, 'dmg'); t.anim = 1;
    const ang = Math.atan2(ty - t.y, tx - t.x); t.ang = ang; t.shotN++;
    const hitf = (j, m, o) => this.strike(t, j, dmg * m, o);
    let hits = 0;
    const cone = (arc, fn) => this.near(t.x, t.y, S.range, (j, dx, dy) => { let a = Math.atan2(dy, dx) - ang; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) < arc || dx * dx + dy * dy < 200) fn(j, dx, dy); });
    switch (B.kind) {
      case 'bolt': case 'bomb':
        for (let k = 0; k < S.count; k++) this.shoot(t, ang + (k - (S.count - 1) / 2) * .13, dmg, B.kind); break;
      case 'mortar':
        for (let k = 0; k < S.count; k++) { const a = this.rng() * 6.28, r = k ? 30 : 0, x = tx + this.VX[i] * .5 + Math.cos(a) * r, y = ty + this.VY[i] * .5 + Math.sin(a) * r; const far = t.arme ? Math.hypot(x - t.x, y - t.y) : 0; this.shots.push({ k: 'shell', x0: t.x, y0: t.y - 8, x1: x, y1: y, x: t.x, y: t.y, z: 0, u: 0, T: .75 + Math.max(0, far - 330) / 900, hz: 90 + Math.max(0, far - 330) * .22, t: t.id, dmg, c: t.col }); } break;
      case 'nova': {
        const r = S.range * (1 + (S.count - 1) * .1);
        hits = this.near(t.x, t.y, r, j => { hitf(j, 1); });
        this.fx.push({ k: 'ring', x: t.x, y: t.y, r, c: t.col, a: .8, frost: this.dom(t) && t.hs.slow > 0 }); break;
      }
      case 'cone':
        cone(B.arc + (S.count - 1) * .16, j => { hits++; hitf(j, 1); });
        this.fx.push({ k: 'flame', w: t, c: t.col, x: t.x, y: t.y, a: ang, r: S.range, arc: B.arc + (S.count - 1) * .16 }); break;
      case 'fan':
        cone(B.arc + (S.count - 1) * .16, (j, dx, dy) => { hits++; const d = Math.hypot(dx, dy); this.push(j, Math.cos(ang) + dx / d, Math.sin(ang) + dy / d, S.knock * (1.25 - d / S.range * .7)); hitf(j, 1); });
        this.fx.push({ k: 'wind', w: t, c: t.col, x: t.x, y: t.y, a: ang, r: S.range, arc: B.arc }); break;
      case 'chain': for (let k = 0; k < S.count; k++) hits += 1 / this.mass() * this.chain(t, t.x, t.y - 12, k ? -1 : i, S.pierce, dmg, 0, .05, S.range, t.col); break;
      case 'beam':
        for (let k = 0; k < S.count; k++) {
          const a = ang + (k ? (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .16 : 0), L = S.range * 1.1, cx = Math.cos(a), cy = Math.sin(a), w = 5 * Math.sqrt(S.area), hit = [];
          this.near(t.x + cx * L / 2, t.y + cy * L / 2, L / 2, j => { const dx = this.X[j] - t.x, dy = this.Y[j] - t.y, u = dx * cx + dy * cy; if (u > 0 && u < L && Math.abs(dx * cy - dy * cx) < w + this.R[j]) hit.push([u, j]); });
          hit.sort((p, q) => p[0] - q[0]); for (const h of hit.slice(0, S.pierce)) { hits += 1 / this.mass(); this.strike(t, h[1], dmg, 1); }
          this.fx.push({ k: 'beam', t, x: t.x + cx * 16, y: t.y + cy * 16 - 4, x2: t.x + cx * L, y2: t.y + cy * L, c: t.col, w: w * 1.6 });
        } break;
      case 'hole':
        for (let k = 0; k < S.count; k++) this.zone('vortex', tx + (k ? (this.rng() - .5) * 90 : 0), ty + (k ? (this.rng() - .5) * 90 : 0), S.splash, B.dur * S.dur, dmg, t, 0, t.col); break;
    }
    if (hits) this.multi(t, hits, tx, ty);
    if (t.procs.nth) for (const p of t.procs.nth) { const every = Math.max(1, Math.round(p.n * Math.max(1, B.rate / 2.2) / (.5 + S.luck * .5))); if (t.shotN % every === 0) this.effect(t, p, tx, ty, 1, 1); }
    this.fx.push({ k: 'shot', w: t, x: t.x, y: t.y, ch: t.form, a: ang, c: t.col });
  }
  // Arme orientée : elle ne s'arrête jamais et ne vise personne, tout dépend de l'endroit où elle est posée
  steady(t, B, S, dt) {
    t.cd += 1 / S.rate; if (t.cd < 0) t.cd = 0; const dmg = S.dmg * this.dyn(t, 'dmg'); t.ang = t.dir; t.shotN++; let hits = 0, hx = t.x, hy = t.y, hj = -1;
    const seen = this.seenAt || (this.seenAt = new Uint32Array(MAXN)), hit = j => { const f = B.feu && this.BU[j] > 0 ? 1 + B.feu : 1; if (this.rng() * ++hits < 1) { hj = this.UID[j]; t.hi = j; hx = this.X[j]; hy = this.Y[j]; } this.strike(t, j, dmg * f); };
    if (B.kind === 'laser') { const w = B.w * Math.sqrt(S.area); for (const p of t.rays || []) { const no = this.stampN = (this.stampN || 0) + 1; for (let k = 1; k < p.length; k++) { const [ax, ay] = p[k - 1], dx = p[k][0] - ax, dy = p[k][1] - ay, L = Math.hypot(dx, dy) || 1; for (let s = 0; s <= L; s += 20) this.near(ax + dx * s / L, ay + dy * s / L, 14 + w, j => { if (seen[j] === no) return; if (Math.abs((this.X[j] - ax) * dy - (this.Y[j] - ay) * dx) / L > w + this.R[j]) return; seen[j] = no; hit(j); }); } } }
    else {
      const arc = B.arc * Math.sqrt(S.area) + (S.count - 1) * .13, c = Math.cos(t.dir), s = Math.sin(t.dir); this.near(t.x, t.y, S.range, (j, dx, dy) => { const u = dx * c + dy * s; if (u > 0 && Math.abs(dy * c - dx * s) < u * Math.tan(arc) + 6 && this.clearTo(t, this.X[j], this.Y[j])) hit(j); });
      if (this.fx.length < 260) this.fx.push({ k: 'flame', w: t, c: t.col, x: t.x, y: t.y, a: t.dir, r: S.range, arc, fix: 1 });
    }
    if (!hits) { t.hj = -1; return; } t.hj = hj; t.anim = Math.max(t.anim, .3); this.multi(t, hits, hx, hy);
    if (t.procs.nth) for (const p of t.procs.nth) { const every = Math.max(1, Math.round(p.n * B.rate / 2.2 / (.5 + S.luck * .5))); if (t.shotN % every === 0) this.effect(t, p, hx, hy, 1, 1); }
  }
  // les flammes ne passent pas à travers la roche : une fois sorties, elles s'arrêtent à la première paroi
  clearTo(t, x, y) { const d = Math.hypot(x - t.x, y - t.y), n = Math.ceil(d / 14); let open = false; for (let k = 1; k < n; k++) { const v = bil(SDF, t.x + (x - t.x) * k / n, t.y + (y - t.y) * k / n); if (v > 4) open = true; else if (open && v < -8) return false; } return true; }
  // la cible d'un pouvoir : pour une arme orientée, un monstre qu'elle vient de toucher
  aim(t) { if (!FORMS[t.form].fix) return this.target(t, t.st.range); if (!(t.hj >= 0)) return -1; const i = t.hi; return i < this.n && this.UID[i] === t.hj && this.HP[i] > 0 ? i : -1; }
  leash(t) { return t.arme ? Math.min(240, t.st.range) : t.st.range; }   // ses créatures restent près d'elle
  multi(t, hits, x, y) {
    const l = t.procs.multi; if (!l) return; if (t.multiT > this.time) return;
    for (const p of l) if (hits * this.mass() * BAL.mult >= p.n) { t.multiT = this.time + .7 / t.st.luck; this.effect(t, p, x, y, 1, 1); }
  }
  // touche directe d'une tourelle (critique + déclencheurs)
  strike(t, j, dmg, solo) {
    const w = solo ? 1 : this.mass();
    const m = this.roll(t), x = this.X[j], y = this.Y[j];
    if (m > 1) { if (this.fx.length < 300) this.fx.push({ k: 'crit', x, y }); this.fire(t, 'crit', x, y, 0, 0, w); }
    if (t.nat.length && this.zones.length && !(t.rxT > this.tick)) { t.rxT = this.tick + 5; this.spark(t.nat, x, y, 10, t); }
    this.touch(t, j); this.fire(t, 'hit', x, y, 0, 0, w); this.hurt(j, dmg * m, t, 0, 0, solo);
  }
  // altérations dues aux essences du canon
  touch(t, j) {
    const H = t.hs, D = t.st.dur, q = FORMS[t.form].proc;
    if (H.burn) this.burn(j, H.burn * this.power(t), 2 * D, t); if (H.acid) this.acid(j, H.acid * this.power(t), 2.5 * D, t); if (H.slow) this.slow(j, H.slow * D);
    if (H.stun && this.rng() < .35 * q + .05) this.stun(j, H.stun * D * 2); if (H.fear && this.rng() < .3 * q + .03) this.FE[j] = Math.max(this.FE[j], H.fear * D * 2.5); if (H.mark && this.rng() < H.mark * q) this.MK[j] = Math.max(this.MK[j], 3 * D);
    if (H.push) this.push(j, this.X[j] - t.x, this.Y[j] - t.y, H.push * t.st.kmul * (q < .2 ? .12 : .5));
  }

  chain(t, x, y, first, n, dmg, depth, stun, range, col) {
    const seen = new Set(); let c = 0, px = x, py = y; const pts = [[x, y]];
    for (let k = 0; k <= n; k++) {
      let b = -1, bd = 1e9;
      if (k === 0 && first >= 0 && this.HP[first] > 0) b = first;
      else this.near(px, py, k ? 46 : range, (j, dx, dy) => { const d = Math.abs(dx * dx + dy * dy - 500) + this.rng() * 500; if (d < bd && !seen.has(j)) { bd = d; b = j; } });
      if (b < 0) break; seen.add(b); px = this.X[b]; py = this.Y[b]; pts.push([px, py]); c++;
      const wet = this.SL[b] > 0; if (wet && n < 24) n += .5;                 // le givre conduit la foudre
      if (stun) this.stun(b, stun);
      if (depth) this.hurt(b, dmg * (wet ? 1.3 : 1), t, depth, 0, 1); else this.strike(t, b, dmg * (wet ? 1.3 : 1), 1);
    }
    if (c) this.fx.push({ k: 'bolt', pts, c: col, t: depth ? null : t }); return c;
  }
  shoot(t, a, dmg, kind) {
    const B = FORMS[t.form]; if (this.shots.length > 900) return;
    this.shots.push({ k: kind, x: t.x + Math.cos(a) * 18, y: t.y + Math.sin(a) * 18 - 3, vx: Math.cos(a) * B.spd, vy: Math.sin(a) * B.spd, a, life: t.st.range * 1.2 / B.spd, dmg, pierce: t.st.pierce, t: t.id, hit: [], depth: 0, c: t.col, sh: t.shape });
  }

  explode(x, y, r, dmg, t, depth, knock, col) {
    r = Math.min(r, depth ? 130 : 170); if (r > 20) this.near(x, y, r, j => { if (this.FM[j] === TAUPE) this.UP[j] = Math.max(this.UP[j], 2.5); });   // une explosion déterre
    if (!depth && t && t.nat.length) this.spark(t.nat, x, y, r * .6, t); let h = 0; const m = t && !depth ? this.roll(t) : 1;
    this.near(x, y, r, (j, dx, dy) => {
      h++; const d = Math.hypot(dx, dy); if (knock) this.push(j, dx, dy, knock * (1.3 - d / r));
      let k = 1 - .35 * d / r; if (this.AC[j] > 0 && this.BU[j] > 0) { k *= 1.8; }   // acide + feu : mélange explosif
      if (depth) this.hurt(j, dmg * k * m, t, depth); else { if (t) { this.touch(t, j); this.fire(t, 'hit', this.X[j], this.Y[j], 0, 0, this.mass()); } this.hurt(j, dmg * k * m, t, 0); }
    });
    if (m > 1) this.fire(t, 'crit', x, y, 0);
    this.fx.push({ k: 'boom', x, y, r, c: col || '#ff9a3c' }); return h;
  }

  shotsStep(dt) {
    const S = this.shots; let w = 0;
    for (let q = 0; q < S.length; q++) {
      const s = S[q], t = this.byId(s.t); let alive = !!t;
      if (t && s.k === 'shell') {
        s.u += dt / s.T; s.x = s.x0 + (s.x1 - s.x0) * s.u; s.y = s.y0 + (s.y1 - s.y0) * s.u; s.z = Math.sin(Math.min(1, s.u) * Math.PI) * (s.hz || 90);
        if (s.u >= 1) { alive = false; const h = this.explode(s.x1, s.y1, t.st.splash, s.dmg, t, 0, t.st.knock, t.col); if (h) this.multi(t, h, s.x1, s.y1); }
      } else if (t) {
        s.life -= dt; if (s.life <= 0) alive = false;
        if (s.k === 'missile') {
          const j = this.HP[s.j] > 0 && this.UID[s.j] === s.ju && s.j < this.n ? s.j : (s.j = this.target({ x: s.x, y: s.y, mode: 'near' }, 220)); if (j >= 0) s.ju = this.UID[j];
          if (j >= 0) { const a = Math.atan2(this.Y[j] - s.y, this.X[j] - s.x), d = Math.atan2(Math.sin(a - s.a), Math.cos(a - s.a)); s.a += Math.max(-9 * dt, Math.min(9 * dt, d)); s.vx = Math.cos(s.a) * 300; s.vy = Math.sin(s.a) * 300; }
        }
        s.x += s.vx * dt; s.y += s.vy * dt;
        const hl = Math.hypot(s.vx, s.vy) * dt * .5; if (alive) this.near(s.x - s.vx * dt * .5, s.y - s.vy * dt * .5, hl + 5, j => {   // tout le trajet du pas, pas seulement son arrivée
          if (s.hit.includes(this.UID[j])) return;
          if (s.k === 'bomb') { alive = false; const h = this.explode(s.x, s.y, t.st.splash, s.dmg, t, 0, t.st.knock, t.col); this.multi(t, h, s.x, s.y); return false; }
          if (s.k === 'missile') { alive = false; this.hurt(j, s.dmg, t, Math.max(1, s.depth), 0, 1); this.fx.push({ k: 'boom', x: s.x, y: s.y, r: 24, c: s.c || '#ff9a3c' }); return false; }
          s.hit.push(this.UID[j]); this.push(j, s.vx, s.vy, 22 * t.st.kmul);
          if (s.depth) this.hurt(j, s.dmg, t, s.depth, 0, 1); else { this.strike(t, j, s.dmg, 1); if (s.hit.length > 4) this.multi(t, s.hit.length / this.mass(), s.x, s.y); }
          if (--s.pierce < 0) { alive = false; return false; }
        });
      }
      if (alive) S[w++] = s;
    }
    S.length = w;
  }

  zone(k, x, y, r, s, dps, t, depth, col, vx = 0, vy = 0) { r = Math.min(r, 98); if (this.zones.length > 44) this.zones.shift(); this.zones.push({ k, x, y, r, life: s, T: s, dps, t: t ? t.id : -1, depth, c: col, vx, vy, tk: Math.floor(this.rng() * 6) }); }
  zonesStep(dt) {
    let w = 0; const Z = this.zones.slice(); this.zones.length = 0; const out = this.zones;
    for (const z of Z) {
      this.aoe = 0; let lit = 0; z.life -= dt; z.tk++; const t = this.byId(z.t), pulse = z.tk % 6 === 0, dps = z.dps;
      if (z.rx > 0) z.rx -= dt; if (z.vx || z.vy) { z.x += z.vx * dt; z.y += z.vy * dt; }
      const pull = z.k === 'vortex' ? 1 : z.k === 'tornado' || z.k === 'firenado' ? .75 : 0;
      if (pull) {
        let h = 0; this.near(z.x, z.y, z.r * 1.35, (j, dx, dy) => { const d = Math.hypot(dx, dy) + 1, f = -13 * pull * (d > 10 ? 1 : d / 10), sw = pull < 1 ? 13 : 6, m = (this.TY[j] === 6 ? .06 : 1) * (1 - this.rage), dm = .95 + .05 * this.rage; this.VX[j] = this.VX[j] * dm + (dx / d * f - dy / d * sw + z.vx * .06) * m; this.VY[j] = this.VY[j] * dm + (dy / d * f + dx / d * sw + z.vy * .06) * m; if (pulse && d < z.r) { h++; if (z.k === 'firenado') this.burn(j, dps, 1.5, t); if (z.depth || !t) this.hurt(j, dps * .8, t, 2); else this.strike(t, j, dps * .8); } });
        if (h && t && !z.depth) this.multi(t, h, z.x, z.y);
      } else if (z.k === 'wave') {
        const l = Math.hypot(z.vx, z.vy) || 1, nx = z.vx / l, ny = z.vy / l;
        this.near(z.x, z.y, z.r * 1.25, (j, dx, dy) => { if (Math.abs(dx * nx + dy * ny) > z.r * .5) return; const m = (this.TY[j] === 6 ? .05 : .16) * (1 - this.rage); this.VX[j] += (z.vx * 1.25 - this.VX[j]) * m; this.VY[j] += (z.vy * 1.25 - this.VY[j]) * m; if (pulse) { this.slow(j, .8); this.hurt(j, dps, t, 2); } });
      } else if (z.k === 'meteor') { if (z.life <= 0) this.explode(z.x, z.y, z.r, dps, t, 2, 260, z.c); }
      else if (pulse) this.near(z.x, z.y, z.r, j => {
        if (this.FM[j] === DRAGON && z.k !== 'spore' && z.k !== 'rad') return;   // les volants passent au-dessus des flaques
        switch (z.k) {
          case 'fire': this.burn(j, dps, 1.2, t); this.hurt(j, dps * .2, t, 2); break;
          case 'lava': this.burn(j, dps, 1.5, t); this.slow(j, .3); this.hurt(j, dps * .35, t, 2, 1); break;
          case 'acid': this.acid(j, dps, 1.2, t); break;
          case 'oil': this.slow(j, .5); if (dps) this.hurt(j, dps * .2, t, 2); if (this.BU[j] > 0) lit = 1; break;
          case 'ice': this.slow(j, 1); if (z.tk % 24 < 6) this.stun(j, .3); if (dps) this.hurt(j, dps * .2, t, 2); break;
          case 'water': { const c = this.cell[j], g = this.GA[j]; this.slow(j, .5); this.push(j, -this.FX[g][c], -this.FY[g][c], 26); this.hurt(j, dps * .2, t, 2); break; }
          case 'mud': this.slow(j, .7); this.VX[j] *= .6 + .4 * this.rage; this.VY[j] *= .6 + .4 * this.rage; this.hurt(j, dps * .2, t, 2); break;
          case 'thorn': this.slow(j, .3); this.hurt(j, dps * .3, t, 2); break;
          case 'spore': this.acid(j, dps, 1.5, t); if (this.rng() < .05) this.FE[j] = Math.max(this.FE[j], .8); break;
          case 'rad': this.acid(j, dps, 1.5, t); this.MK[j] = Math.max(this.MK[j], .6); break;
        }
      });
      if (lit) this.react(z, 'feu', t);   // un monstre en feu met le feu à l'huile
      if (z.life > 0) out.push(z);
    }
    // deux flaques qui se touchent réagissent
    if (this.tick % 6 === 0) for (let i = 0; i < out.length; i++) { const a = out[i], na = NAT_ZONE[a.k] || a.k === 'oil' && 'huile'; if (!na) continue; for (let j = 0; j < out.length; j++) { const b = out[j]; if (i === j || a.life <= 0 || b.life <= 0) continue; const q = (a.r + b.r) * .72; if ((a.x - b.x) ** 2 + (a.y - b.y) ** 2 < q * q) this.react(b, na, this.byId(a.t) || this.byId(b.t)); } }
  }

  // ---------- Réactions au sol (reactions.js) ----------
  // un élément touche le sol en x, y : chaque flaque à portée peut réagir
  spark(nat, x, y, r, t) { for (const z of this.zones) if (z.life > 0 && (z.x - x) ** 2 + (z.y - y) ** 2 < (z.r + r) ** 2) for (const n of nat) if (this.react(z, n, t)) break; }
  react(z, nat, t) {
    const key = z.k + '+' + nat, X = REACT[key]; if (!X || z.rx > 0 || z.T - z.life < .35 || this.rxAt[key] > this.time) return false;
    const o = this.byId(z.t), P = Math.max(o ? this.power(o) : 0, t ? this.power(t) : 0, 22 * (this.cur ? this.cur.hp : 1)); this.rxAt[key] = this.time + .3; z.rx = .6; this.aoe = 0;
    this.combos[key] = (this.combos[key] || 0) + 1; const x = z.x, y = z.y; X.do(this, z, t || o, P); this.fx.push({ k: 'combo', key, x, y, txt: X.nm, c: X.c }); return true;
  }
  // réactions possibles entre deux canons : ce que l'un pose au sol, ce que l'autre tire
  leaves(t) { const s = new Set(FORMS[t.form].kind === 'hole' ? ['vortex'] : []); for (const k in t.procs) for (const p of t.procs[k]) s.add(p.eff); return s; }
  combosOf(t, l = this.towers) { const r = new Set(), a = this.leaves(t); for (const o of l) if (o.id !== t.id) { for (const z of a) for (const n of o.nat) if (REACT[z + '+' + n]) r.add(z + '+' + n); for (const z of this.leaves(o)) for (const n of t.nat) if (REACT[z + '+' + n]) r.add(z + '+' + n); } return [...r]; }
  back(x, y) { const c = Math.min(GH - 2, Math.max(1, y / C | 0)) * GW + Math.min(GW - 2, Math.max(1, x / C | 0)); return [-this.FX[0][c], -this.FY[0][c]]; }   // direction d'où vient la horde
  blast(x, y, r, d, t, f, stun) { const [bx, by] = this.back(x, y); this.near(x, y, r, (j, dx, dy) => { this.push(j, dx + bx * 20, dy + by * 20, f); this.stun(j, stun); this.hurt(j, d, t, 2, 1); }); }
  slide(z, f, d, t) { const [bx, by] = this.back(z.x, z.y); this.near(z.x, z.y, z.r * 1.3, j => { this.push(j, bx, by, f); this.stun(j, .5); this.hurt(j, d, t, 2); }); }
  arcs(z, t, d, stun, k = 1.15) {   // la foudre court d'un bord à l'autre de la flaque
    this.near(z.x, z.y, z.r * k, j => { this.stun(j, stun); this.hurt(j, d, t, 2, 1); });
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + this.rng(), pts = [[z.x, z.y]]; for (let q = 1; q < 4; q++) pts.push([z.x + Math.cos(a + (this.rng() - .5) * .9) * z.r * k * q / 3, z.y + Math.sin(a + (this.rng() - .5) * .9) * z.r * k * .85 * q / 3]); this.fx.push({ k: 'bolt', pts, c: '#fff08a', t: null }); }
  }
  shardsAt(x, y, n, d, t, c) { if (t) for (let q = 0; q < n; q++) { const a = q / n * 6.283 + x; this.shots.push({ k: 'shard', x, y, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, a, life: .35, dmg: d, pierce: 3, t: t.id, hit: [], depth: 2, c }); } }


  // ---------- Moteur de déclenchement ----------
  fire(t, trig, x, y, depth, rare, w = 1) {
    const l = t.procs[trig]; if (!l || depth > 1 || this.budget <= 0) return;
    const pc = depth ? .35 : trig === 'hit' || trig === 'crit' || trig === 'big' ? FORMS[t.form].proc : rare ? 1 / Math.max(1, this.towers.length * .5) : .75;
    const luck = t.st.luck * this.dyn(t, 'luck');
    for (const p of l) if (this.rng() < p.p * pc * luck * w) { let px = x, py = y; if (rare) { const j = this.aim(t); if (j < 0) continue; px = this.X[j]; py = this.Y[j]; } this.effect(t, p, px, py, depth + 1, 1); }
  }
  effect(t, p, x, y, depth, k) {
    if (this.budget-- <= 0) return; this.aoe = 0;
    const P = this.power(t) * k * this.dyn(t, 'dmg'), d = (p.d || 0) * P, ar = Math.sqrt(t.st.area), r = (p.r || 0) * ar, s = (p.s || 0) * t.st.dur, E = EFFECTS[p.eff], col = p.col || E.col;
    const ci = Math.min(GH - 2, Math.max(1, y / C | 0)) * GW + Math.min(GW - 2, Math.max(1, x / C | 0)), bx = -this.FX[0][ci], by = -this.FY[0][ci];
    switch (p.eff) {
      case 'boom': this.explode(x, y, r, d, t, depth, 110 * t.st.kmul, col); break;
      case 'chain': this.chain(t, x, y, -1, p.cnt - 1, d, depth, .15, 60, col); break;
      case 'nova': this.near(x, y, r, j => { this.slow(j, s); this.hurt(j, d, t, depth); }); this.fx.push({ k: 'ring', x, y, r, c: col, a: .8, frost: 1 }); break;
      case 'fire': case 'acid': case 'lava': case 'water': case 'mud': case 'thorn': case 'spore': case 'rad': case 'ice': case 'meteor': this.zone(p.eff, x, y, r, p.eff === 'meteor' ? .8 : s, d, t, depth, col); break;
      case 'tornado': case 'firenado': this.zone(p.eff, x, y, r, s, d, t, depth, col, bx * 55, by * 55); break;
      case 'wave': this.zone('wave', x - bx * 30, y - by * 30, r, s, d, t, depth, col, bx * 150, by * 150); break;
      case 'steam': this.near(x, y, r, (j, dx, dy) => { this.push(j, dx + bx * 20, dy + by * 20, 240 * t.st.kmul); this.stun(j, .4); this.hurt(j, d, t, depth, 1); }); this.fx.push({ k: 'geyser', x, y, r, c: col }); break;
      case 'petrify': this.near(x, y, r, j => { this.stun(j, s); if (this.TY[j] !== 6) this.PE[j] = Math.max(this.PE[j], s); this.hurt(j, d, t, depth); }); this.fx.push({ k: 'ring', x, y, r, c: '#d8d0c4', a: .9 }); break;
      case 'fear': this.near(x, y, r, j => { if (this.TY[j] !== 6) this.FE[j] = Math.max(this.FE[j], s); }); this.fx.push({ k: 'ring', x, y, r, c: col, a: .8 }); break;
      case 'banish': { let q = Math.min(400, p.cnt / this.mass()); this.near(x, y, r, j => { if (this.TY[j] === 6 || this.rage > .5 || this.BN > this.time) return; if (q-- <= 0) return false; this.fx.push({ k: 'puff', x: this.X[j], y: this.Y[j], c: col }); const c = CAVES[Math.floor(this.rng() * CAVES.length)]; this.X[j] = c.x + (this.rng() - .5) * 50; this.Y[j] = c.y + (this.rng() - .5) * 50; this.VX[j] = this.VY[j] = 0; this.AGE[j] = 0; }); this.fx.push({ k: 'ring', x, y, r, c: col, a: .9 }); break; }
      case 'vortex': this.zone('vortex', x, y, r, s, d, t, depth, col); break;
      case 'oil': this.zone('oil', x, y, r, s, 0, t, depth, col); break;
      case 'repel': this.near(x, y, r, (j, dx, dy) => { this.push(j, dx + bx * 14, dy + by * 14, p.f * t.st.kmul); this.hurt(j, d, t, depth); }); this.fx.push({ k: 'ring', x, y, r, c: col, a: 1 }); break;
      case 'shards': for (let q = 0; q < p.cnt; q++) { const a = q / p.cnt * 6.283 + x; this.shots.push({ k: 'shard', x, y, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, a, life: .3 * ar, dmg: d, pierce: 2 + (t.st.pierce >> 2), t: t.id, hit: [], depth, c: col }); } break;
      case 'missile': for (let q = 0; q < p.cnt; q++) { const a = -1.57 + (q - p.cnt / 2) * .5; this.shots.push({ k: 'missile', x: t.x, y: t.y - 10, vx: 0, vy: 0, a, life: 2.2, dmg: d, pierce: 0, t: t.id, hit: [], depth, c: col, j: 0, ju: -1 }); } break;
      case 'orbital': this.near(x, y, r, j => { this.hurt(j, d, t, depth); this.burn(j, d * .1, 2, t); }); this.fx.push({ k: 'orbital', x, y, r, c: col }); break;
      case 'gold': if ((this.goldFx = (this.goldFx || 0) + p.g) > 30 + this.wave * 4) break; this.gold += p.g; this.fx.push({ k: 'gold', x, y, g: p.g }); break;
      case 'heal': this.hp = Math.min(this.maxHp, this.hp + p.h); break;
      case 'plague': { let bu = 0, sl = 0, ac = 0; this.near(x, y, r, j => { bu = Math.max(bu, this.BU[j] > 0 ? this.BD[j] : 0); sl = Math.max(sl, this.SL[j]); ac = Math.max(ac, this.AC[j] > 0 ? this.AD[j] : 0); }); this.near(x, y, r, j => { if (ac) this.acid(j, ac, 2, t); if (sl) this.SL[j] = Math.max(this.SL[j], sl); if (bu) { this.BU[j] = Math.max(this.BU[j], 1.6); this.BD[j] = Math.max(this.BD[j], bu); } this.hurt(j, d, t, depth); }); this.fx.push({ k: 'ring', x, y, r, c: col, a: .7 }); break; }
      case 'mark': this.near(x, y, r, j => { this.MK[j] = Math.max(this.MK[j], s); }); this.fx.push({ k: 'ring', x, y, r, c: col, a: .8 }); break;
      case 'frenzy': t.frz = Math.max(t.frz, s); this.fx.push({ k: 'ring', x: t.x, y: t.y, r: 22, c: col, a: .8 }); break;
      case 'stun': this.near(x, y, r, j => { this.stun(j, s); this.hurt(j, d, t, depth); }); this.fx.push({ k: 'ring', x, y, r, c: col, a: .9 }); break;
      case 'exec': this.near(x, y, r, j => { if (this.TY[j] !== 6 && this.HP[j] < this.MH[j] * p.x) this.hurt(j, this.HP[j] * 9, t, 2, 1); }); this.fx.push({ k: 'slash', x, y, r }); break;
    }
  }

  // ---------- Créatures invoquées ----------
  unitDmg(t, k) { return SUMMONS[k].d * BAL.inv * t.sum[k].pow * this.power(t); }
  addUnit(t, k, x, y, raised) {
    const U = SUMMONS[k]; if (this.units.length > 110) return; this.units.push({ k, t: t.id, x, y, vx: 0, vy: 0, dir: 1, cd: this.rng() * U.cd, look: 0, j: -1, ju: -1, an: 0, born: 0, raised, life: raised ? 9 : U.life * (.8 + this.rng() * .4), a: this.rng() * 6.28 });
    this.fx.push({ k: 'summon', x, y, c: U.col });
  }
  unitsStep(dt) {
    const L = this.units, have = {}; let w = 0;
    for (const u of L) if (!u.raised) have[u.t + u.k] = (have[u.t + u.k] || 0) + 1;
    for (const t of this.towers) for (const k in t.sum) if ((have[t.id + k] || 0) < t.sum[k].n) {
      t.sumT = t.sumT || {}; t.sumT[k] = (t.sumT[k] === undefined ? .3 : t.sumT[k]) - dt; if (t.sumT[k] > 0) continue; t.sumT[k] = .7;
      const a = this.rng() * 6.28, r = cannonFoot(t) + 10; this.addUnit(t, k, t.x + Math.cos(a) * r, t.y + Math.sin(a) * r);
    }
    // un orc tué près d'un nécromancien peut se relever en squelette, dans son camp
    if (this.graves.length) { for (const u of L) if (u.k === 'necromancien') { const t = this.byId(u.t); let n = 0; for (const o of L) if (o.raised && o.t === u.t) n++; for (const [x, y] of this.graves) if (t && n < 6 && (x - u.x) ** 2 + (y - u.y) ** 2 < 130 * 130 && this.rng() < .3) { t.sum.squelette = t.sum.squelette || { n: 0, pow: t.sum.necromancien.pow }; this.addUnit(t, 'squelette', x, y, 1); n++; } } this.graves.length = 0; }
    for (let q = 0; q < L.length; q++) {
      const u = L[q], t = this.byId(u.t), U = SUMMONS[u.k]; if (!t || !t.sum[u.k]) continue; u.born += dt; u.an = Math.max(0, u.an - dt * 4);
      if (this.state === 'wave') u.life -= dt; else if (u.raised) u.life = 0;
      if (u.life <= 0) { this.fx.push({ k: 'puff', x: u.x, y: u.y, c: U.col }); continue; }
      let j = u.j >= 0 && u.j < this.n && this.HP[u.j] > 0 && this.UID[u.j] === u.ju ? u.j : -1; u.look -= dt;
      if (this.n && (u.look <= 0 || j < 0 && u.look < .2)) {   // au plus près de lui, sans trop s'éloigner de son canon
        u.look = .35 + this.rng() * .2; const R = this.leash(t) * 1.1 + 30; j = this.target({ x: u.x, y: u.y, mode: 'near' }, 90); if (j >= 0 && (this.X[j] - t.x) ** 2 + (this.Y[j] - t.y) ** 2 > R * R) j = -1; if (j < 0) j = this.target(t.arme ? { x: t.x, y: t.y, mode: 'near' } : t, this.leash(t)); u.j = j; u.ju = j >= 0 ? this.UID[j] : -1;
      }
      let gx, gy, stop; if (j >= 0) { gx = this.X[j]; gy = this.Y[j]; stop = U.at * .8 + this.R[j]; } else { u.a += dt * .5; const r = cannonFoot(t) + 18; gx = t.x + Math.cos(u.a) * r; gy = t.y + Math.sin(u.a) * r * .8; stop = 2; }
      const dx = gx - u.x, dy = gy - u.y, d = Math.hypot(dx, dy) || 1, v = d > stop ? U.spd * (j < 0 ? .6 : 1) : 0, e = Math.min(1, dt * 7); u.vx += (dx / d * v - u.vx) * e; u.vy += (dy / d * v - u.vy) * e;
      for (const o of L) if (o !== u && Math.abs(o.x - u.x) < 13 && Math.abs(o.y - u.y) < 13) { const a = u.x - o.x || .1, b = u.y - o.y || (q % 2 ? .1 : -.1), m = Math.hypot(a, b); u.vx += a / m * 90 * dt; u.vy += b / m * 90 * dt; }
      u.x += u.vx * dt; u.y += u.vy * dt; if (Math.abs(dx) > 2) u.dir = dx < 0 ? -1 : 1;
      u.cd -= dt; if (j >= 0 && d < U.at + this.R[j] + 4 && u.cd <= 0) { u.cd = U.cd; u.an = 1; this.unitHit(u, t, U, j); }
      L[w++] = u;
    }
    L.length = w;
  }
  unitHit(u, t, U, j) {
    const x = this.X[j], y = this.Y[j], d = this.unitDmg(t, u.k), area = fn => this.near(x, y, U.r, (i, dx, dy) => { if (fn) fn(i, dx, dy); this.hurt(i, d, t, 1, 0, i === j); }); this.aoe = 0;
    switch (u.k) {
      case 'dragonnet': area(i => this.burn(i, d * .25, 1.5, t)); this.fx.push({ k: 'flame', c: U.col, x: u.x, y: u.y - 14, a: Math.atan2(y - u.y + 14, x - u.x), r: 62, arc: .4 }); break;
      case 'mage': this.chain(t, u.x + u.dir * 7, u.y - 16, j, 3, d, 1, 0, 120, U.col); if (this.HP[j] > 0) this.slow(j, 1.2); break;
      case 'drone': this.fx.push({ k: 'beam', x: u.x, y: u.y - 14, x2: x, y2: y, c: U.col, w: 5 }); this.hurt(j, d, t, 1, 0, 1); break;
      case 'necromancien': area(i => { this.MK[i] = Math.max(this.MK[i], 1.5); }); this.fx.push({ k: 'ring', x, y, r: U.r, c: U.col, a: .8 }); break;
      case 'outremonde': area(i => { if (this.TY[i] !== 6) this.FE[i] = Math.max(this.FE[i], .7); }); this.fx.push({ k: 'ring', x, y, r: U.r, c: U.col, a: .8 }); break;
      case 'golem': area((i, a, b) => { this.push(i, a, b, 150); this.stun(i, .35); }); this.fx.push({ k: 'ring', x, y, r: U.r, c: '#fff0c8', a: .9 }); break;
      case 'fantome': area(i => { if (this.TY[i] !== 6) this.FE[i] = Math.max(this.FE[i], .6); }); break;
      default: area(); this.fx.push({ k: 'slash', x, y, r: 11 });
    }
  }

  // ---------- Obstacle : une rivière maudite, qui arrête les trois couches ----------
  // Elle se trace d'un point à un autre ; trop longue, elle s'arrête à la longueur maximale.
  wallCap() { return (this.L.cap ? 1 : WALL.max) + (this.wave >= 9 ? 1 : 0) + (MAP.w * MAP.h > 7e6 ? 1 : 0); }
  wallIsFull() { return this.walls.length >= this.wallCap(); }
  wallNear(x1, y1, x2, y2) { const W = { x1, y1, x2, y2, L: Math.hypot(x2 - x1, y2 - y1) || 1 }; return GATES.some(g => this.wallDist(W, g.x, g.y)[0] < 95) || CAVES.some(c => this.wallDist(W, c.x, c.y)[0] < 260) ? 'Trop près d’une grotte ou d’une porte' : ''; }
  wallStart(x, y) { return this.wallIsFull() ? this.wallFull() : x < 40 || y < 40 || x > MAP.w - 40 || y > MAP.h - 40 ? 'Trop près du bord' : this.wallNear(x, y, x, y); }
  wallFull() { return `Limite atteinte : ${this.wallCap()} rivières`; }
  wallLine(ax, ay, bx, by) {
    let dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1; const long = l > WALL.len; dx /= l; dy /= l; l = Math.min(l, WALL.len); let x1 = ax, y1 = ay, x2 = ax + dx * l, y2 = ay + dy * l;
    if (l > 30) {   // un petit trou entre l'eau et l'îlot laisserait passer la horde sans que ça se voie
      const grip = (x, y, u, v) => { for (let k = 0; k <= 30; k += 3) if (bil(SDF, x + u * k, y + v * k) < -3) return k; return 0; };
      if (bil(SDF, x1, y1) > -3) { const k = grip(x1, y1, -dx, -dy); x1 -= dx * k; y1 -= dy * k; } if (bil(SDF, x2, y2) > -3) { const k = grip(x2, y2, dx, dy); x2 += dx * k; y2 += dy * k; }
    }
    return this.wallCheck({ x: (x1 + x2) / 2, y: (y1 + y2) / 2, x1, y1, x2, y2, long });
  }
  wallCheck(p) {
    const { x1, y1, x2, y2 } = p, L = Math.hypot(x2 - x1, y2 - y1) || 1, no = why => ({ ...p, L, ok: false, why }); p.cost = this.wallCost(L);
    if (this.wallIsFull()) return no(this.wallFull());
    if (L < 50) return no('Trop court'); if (Math.min(x1, x2) < 30 || Math.min(y1, y2) < 30 || Math.max(x1, x2) > MAP.w - 30 || Math.max(y1, y2) > MAP.h - 30) return no('Trop près du bord');
    const n = this.wallNear(x1, y1, x2, y2); if (n) return no(n); const w0 = { x1, y1, x2, y2, L };
    let k = 0; for (let d = 0; d <= L; d += 6) if (bil(SDF, x1 + (x2 - x1) * d / L, y1 + (y2 - y1) * d / L) > 3) k++; if (k < 4) return no('La rivière doit traverser un passage');
    if (this.towers.some(t => this.wallDist(w0, t.x, t.y)[0] < cannonFoot(t) * .8 + RIVER)) return no('Une tour est sur le tracé'); if (!this.wallOpen(w0)) return no('Il faut laisser au moins un passage à la horde');
    if (this.walls.some(w => Math.hypot(w.x - p.x, w.y - p.y) < 60 && Math.abs((w.x2 - w.x1) * (y2 - y1) - (w.y2 - w.y1) * (x2 - x1)) < .5 * w.L * L)) return no('Il y en a déjà une ici');
    return { ...p, L, ok: this.gold >= p.cost, why: this.gold < p.cost ? 'Pas assez d’or' : '' };
  }
  wallCost(L) { return Math.round(WALL.cost * Math.max(.5, L / WALL.ref) * (1 + .2 * this.walls.length) / 5) * 5; }
  // cases sous l'eau d'un segment
  wallCells(w, fn, m = RIVER + 3) { const x0 = Math.max(1, (Math.min(w.x1, w.x2) - m) / C | 0), x1 = Math.min(GW - 2, (Math.max(w.x1, w.x2) + m) / C + 1 | 0), y0 = Math.max(1, (Math.min(w.y1, w.y2) - m) / C | 0), y1 = Math.min(GH - 2, (Math.max(w.y1, w.y2) + m) / C + 1 | 0); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const d = this.wallDist(w, x * C, y * C)[0]; if (d < m) fn(y * GW + x, d); } }
  // toutes les grottes et toutes les portes restent-elles reliées ?
  wallOpen(w) {
    const key = [w.x1, w.y1, w.x2, w.y2].map(Math.round).join() + this.walls.length; if (this.openK === key) return this.openV; this.openK = key;
    const F = Uint8Array.from(this.riv); this.wallCells(w, c => { F[c] = 1; }); const at = q => Math.round(q.y / C) * GW + Math.round(q.x / C), st = [at(CAVES[0])]; F[st[0]] = 2;
    while (st.length) { const c = st.pop(); for (const o of [1, -1, GW, -GW, GW + 1, GW - 1, 1 - GW, -1 - GW]) { const n = c + o; if (n >= 0 && n < NC && !F[n] && SDF[n] >= 8) { F[n] = 2; st.push(n); } } }
    const ok = q => { const c = at(q); for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (F[c + y * GW + x] === 2) return true; return false; }; return this.openV = [...CAVES, ...GATES].every(ok);
  }
  dig(p) { if (!p.ok) return null; this.gold -= p.cost; this.frais += p.cost; return this.addWall(p, { inv: p.cost }); }
  // Tracé automatique, pour le joueur simulé : ferme le passage par le plus court.
  wallPlan(x, y) {
    const no = why => ({ x, y, ok: false, why, x1: x - 40, y1: y, x2: x + 40, y2: y, cost: 0 }); if (bil(SDF, x, y) < 8) return no('La rivière doit traverser un passage'); let best = null;
    const ray = (a, m) => { let d = 0; const c = Math.cos(a), s = Math.sin(a); while (d < m && bil(SDF, x + c * d, y + s * d) > 1) d += 4; return d; };
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI, p = ray(a, 320), q = ray(a + Math.PI, 320), L = p + q; if (!best || L < best[0]) best = [L, a, p, q]; }
    const [L, a, p, q] = best; if (L > WALL.len) return no('Passage trop large'); return this.wallCheck({ x, y, x1: x + Math.cos(a) * (p + 5), y1: y + Math.sin(a) * (p + 5), x2: x - Math.cos(a) * (q + 5), y2: y - Math.sin(a) * (q + 5) });
  }
  placeWall(x, y) { return this.dig(this.wallPlan(x, y)); }
  addWall(p, o = {}) {
    const w = { id: this.tid++, x1: p.x1, y1: p.y1, x2: p.x2, y2: p.y2, L: Math.hypot(p.x2 - p.x1, p.y2 - p.y1) || 1, lvl: o.lvl || 1, inv: o.inv || 0, x: (p.x1 + p.x2) / 2, y: (p.y1 + p.y2) / 2, cd: 1, fd: 1, bd: 1, kills: o.kills || 0 };
    this.walls.push(w); this.wallMap(); return w;
  }
  wallUp(w) { return w.lvl > 2 ? 0 : Math.round(WALL.cost * [0, 2, 4][w.lvl] / 5) * 5; }
  upWall(w) { const c = this.wallUp(w); if (!c || this.gold < c) return false; this.gold -= c; this.frais += c; w.inv += c; w.lvl++; return true; }
  sellWall(w) { const v = Math.round(w.inv * .5); this.gold += v; this.frais -= v; this.walls.splice(this.walls.indexOf(w), 1); this.wallMap(); }
  wallMap() { this.wallAt.fill(0); this.riv.fill(0); this.openK = ''; for (const w of this.walls) { this.wallCells(w, c => { this.riv[c] = 1; }); this.wallCells(w, c => { this.wallAt[c] = 1; }, RIVER + 30); } this.dirty = GATES.length; this.solver.n = this.solver.fin = -1; }
  wallDist(w, x, y) { const dx = w.x2 - w.x1, dy = w.y2 - w.y1, u = Math.max(0, Math.min(1, ((x - w.x1) * dx + (y - w.y1) * dy) / (w.L * w.L))), nx = x - w.x1 - dx * u, ny = y - w.y1 - dy * u; return [Math.sqrt(nx * nx + ny * ny), nx, ny]; }
  // personne ne traverse : on est repoussé sur la rive
  wallPush(i) {
    for (const w of this.walls) { const [d, nx, ny] = this.wallDist(w, this.X[i], this.Y[i]), m = RIVER - 2 + Math.min(this.R[i], 12); if (d < m) { const l = d || 1, p = Math.min(m - d, 5); this.X[i] += nx / l * p; this.Y[i] += ny / l * p; const vn = (this.VX[i] * nx + this.VY[i] * ny) / l; if (vn < 0) { this.VX[i] -= vn * nx / l; this.VY[i] -= vn * ny / l; } } }
  }
  // niveau 2 : boue et foudre ; niveau 3 : le ver en plus
  wallsStep(dt) {
    const hp = this.cur ? this.cur.hp : 1;
    for (const w of this.walls) {
      if (w.lvl < 2 || !this.n) continue; const near = (R, fn) => this.near(w.x, w.y, w.L / 2 + R, j => this.HP[j] > 0 && this.wallDist(w, this.X[j], this.Y[j])[0] < R ? fn(j) : undefined);
      if ((w.cd -= dt) <= 0) { w.cd = .5; let k = 0; near(50, j => { this.slow(j, .7); k++; }); if (k) { const u = this.rng(); this.fx.push({ k: 'jaillit', x: w.x1 + (w.x2 - w.x1) * u, y: w.y1 + (w.y2 - w.y1) * u }); } }
      if ((w.fd -= dt) <= 0) { let b = -1; near(120, j => { if (b < 0 || this.HP[j] > this.HP[b]) b = j; }); w.fd = b < 0 ? .3 : WALL.bolt[w.lvl]; if (b >= 0) { const d = this.wallDist(w, this.X[b], this.Y[b]); this.fx.push({ k: 'bolt', pts: [[this.X[b] - d[1], this.Y[b] - d[2] - 95], [this.X[b], this.Y[b] - (LAY[this.FM[b]] === 1 ? 40 : 6)]], c: '#cfe4ff', t: null }); this.hurt(b, 34 * hp, null, 2, 1, 1); if (this.HP[b] <= 0) w.kills += Math.ceil(1 / this.mass()); } }
      if (w.lvl > 2 && (w.bd -= dt) <= 0) {   // le ver mord le plus proche, et tout fouisseur à portée sort de terre
        let b = -1, bd = 1e9; near(110, j => { if (this.FM[j] === TAUPE) this.UP[j] = Math.max(this.UP[j], WALL.bite + .4); const d = this.wallDist(w, this.X[j], this.Y[j])[0]; if (d < bd) { bd = d; b = j; } }); w.bd = b < 0 ? .3 : WALL.bite;
        if (b >= 0) { w.eat = { x: this.X[b], y: this.Y[b], t: this.time }; this.fx.push({ k: 'croque', x: this.X[b], y: this.Y[b], w }); this.hurt(b, 120 * hp, null, 2, 1, 1); if (this.HP[b] <= 0) w.kills += Math.ceil(1 / this.mass()); }
      }
    }
    for (let i = 0; i < this.n; i++) if (this.FM[i] === TAUPE) { if (this.UP[i] > 0) this.UP[i] -= dt; else if (this.dist(i) < 190) this.UP[i] = 1; }
  }

  // ---------- Météo ----------
  skyStep(dt) {
    const v = this.cur; if (this.state !== 'wave' || !v) return;
    if (v.wx && !v.wxDone && this.waveT > v.wxT) { const W = WEATHER[v.wx]; v.wxDone = 1; this.wx = { k: v.wx, t: 0, T: W.s * (this.hard > 2 ? 1.3 : 1), n: 1 }; this.wg = W.range || 1; this.wr = W.rate || 1; this.ws = W.spd || [1, 1, 1]; this.refresh(); this.fx.push({ k: 'sky', wx: v.wx }); }
    const S = this.wx; if (!S) return; S.t += dt; S.n -= dt; if (S.t > S.T) return this.skyEnd(); const W = WEATHER[S.k]; if (!W.per || S.n > 0) return; S.n = W.per * (.7 + this.rng() * .6) * (this.hard > 2 ? .75 : 1);
    const T = this.towers, any = l => l[Math.floor(this.rng() * l.length)], hp = 26 * v.hp, mob = this.n ? Math.floor(this.rng() * this.n) : -1;
    const jam = (t, s) => { t.jam = Math.max(t.jam || 0, s); this.fx.push({ k: 'jam', x: t.x, y: t.y }); };
    if (S.k === 'orage') { const t = T.length && this.rng() < .4 ? any(T) : null, x = t ? t.x : mob >= 0 ? this.X[mob] : 0, y = t ? t.y : mob >= 0 ? this.Y[mob] : 0; if (!t && mob < 0) return; this.fx.push({ k: 'eclair', x, y }); if (t) jam(t, 4); else { this.explode(x, y, 48, hp, null, 2, 120, '#fff0a0'); this.spark(['foudre'], x, y, 40, null); } }
    else if (S.k === 'crue') { if (mob >= 0) this.zone('water', this.X[mob], this.Y[mob], 60 + this.rng() * 30, 8, 0, null, 2, '#7ab8e8'); }
    else if (S.k === 'seisme') { this.fx.push({ k: 'quake' }); for (const t of T) if (this.rng() < .22) jam(t, 1.8); }
    else if (S.k === 'meteores') { const u = this.rng(), o = u < .3 && T.length ? any(T) : mob >= 0 ? { x: this.X[mob], y: this.Y[mob] } : null; if (!o) return; const x = o.x + (this.rng() - .5) * 60, y = o.y + (this.rng() - .5) * 60; this.zone('meteor', x, y, 62, .9, hp, null, 2, '#ff8a3a'); this.spark(['feu'], x, y, 40, null); for (const t of T) if ((t.x - x) ** 2 + (t.y - y) ** 2 < 60 * 60) jam(t, 3); }
  }
  skyEnd() { if (!this.wx) return; this.wx = null; this.wg = this.wr = 1; this.ws = [1, 1, 1]; this.refresh(); }

  // Relancer une manche perdue : `depart` est l'état au lancement de la vague, `avant` celui du début de la pause, avant les achats, `pauses` les trois derniers
  pause() { this.avant = this.photo(); this.pauses = [...this.pauses, this.avant].slice(-3); }
  photo() { return JSON.parse(JSON.stringify(this.save())); }
  // le château repart avec au moins la moitié de ses PV, puis les trois quarts, puis tous : une manche n'est jamais perdue d'avance
  // l'état au lancement, avec ce qui a été posé, creusé ou vendu pendant la vague. L'or gagné pendant la vague ratée est perdu :
  // une tour payée avec cet or reste, et son prix est retenu sur l'or suivant (or négatif)
  reprise() {
    const o = JSON.parse(JSON.stringify(this.depart)), p = this.photo(), old = new Map(o.towers.map(t => [t.x + ',' + t.y, t])), K = ['x1', 'y1', 'x2', 'y2'];
    o.towers = p.towers.map(t => { const a = old.get(t.x + ',' + t.y); return a && a.dna === t.dna ? { ...a, mode: t.mode, userMode: t.userMode } : { ...t, kills: 0, kw: 0, dealt: 0, medals: 0, goal: 200, wk: 0 }; });
    o.walls = p.walls.map(w => { const a = o.walls.find(b => K.every(k => b[k] === w[k])); return { ...w, kills: a ? a.kills : 0 }; }); o.gold = this.depart.gold - this.frais; return o;
  }
  relance(s) { const o = JSON.parse(JSON.stringify(s)); o.tries = this.tries + 1; o.relances = this.relances + 1; o.hp = Math.max(s.hp, Math.round(this.maxHp * Math.min(1, .25 + .25 * o.tries))); return o; }
  save() { return { v: 14, tries: this.tries, relances: this.relances, hard: this.hard, horde: this.horde, walls: this.walls.map(({ x1, y1, x2, y2, lvl, inv, kills }) => ({ x1, y1, x2, y2, lvl, inv, kills })), combos: this.combos, deck: this.deck, evo: this.evo, level: this.L.id, gold: this.gold, hp: this.hp, maxHp: this.maxHp, wave: this.wave, kills: this.kills, leaks: this.leaks, winWave: this.winWave, ordC: this.ordC, ordG: this.ordG, towers: this.towers.map(({ arme, dir, x, y, lvl, ups, ess, made, goal, medals, fresh, hands, wk, bought, inv, mode, userMode, kills, kw, dealt, sty, arm, pal, dna, skins }) => ({ arme, dir, sty, arm, pal, dna, skins, x, y, lvl, ups, ess, made, goal, medals, fresh, hands, wk, bought, inv, mode, userMode, kills, kw, dealt })) }; }
  load(s) {
    if (!(s.v > 3)) { s.deck = null; for (const o of s.towers) o.hands = {}; }   // partie d'avant les nouveaux styles
    for (const k of ['evo', 'gold', 'hp', 'maxHp', 'wave', 'kills', 'leaks', 'winWave', 'ordC', 'ordG']) this[k] = s[k]; this.tries = s.tries || 0; this.relances = s.relances || 0; if (!(s.v > 10)) { this.hp = Math.max(1, Math.round(s.hp / s.maxHp * this.H.pv)); this.maxHp = this.H.pv; } this.next = null; this.combos = s.combos || {}; if (!(s.v > 4)) { this.gold = Math.min(this.gold, 700); this.next = null; } for (const w of s.walls || []) if (s.v > 13 || (s.v > 7 && s.v !== 12 && this.L.cap)) this.addWall(w, w); else this.gold += w.inv || 0; if (!this.next) this.next = this.genWave(this.wave + 1);
    if (!(s.v > 13)) for (const [i, o] of s.towers.entries()) {   // les cartes ont changé de forme : chaque tour va sur la place libre la plus proche, sinon elle est remboursée
      const old = this.towers; this.towers = s.towers.slice(0, i).filter(q => q.x !== null); let p = null; for (let d = 0; d < 2400 && !p; d += 20) for (let a = 0, n = 1 + d / 12 | 0; a < n && !p; a++) { const x = o.x + Math.cos(a / n * 6.283) * d, y = o.y + Math.sin(a / n * 6.283) * d; if (this.canPlace(x, y) && (!o.arme || this.aimOk(x, y, o.arme, o.dir))) p = [x, y]; } this.towers = old; if (p) [o.x, o.y] = p; else { o.x = null; this.gold += o.inv || 0; }
    }
    s.towers = s.towers.filter(o => o.x !== null);
    for (const o of s.towers) Object.assign(this.place(o.x, o.y, true, o.arme, o.dir), o, o.sty && !STYLE_LIST.includes(o.sty) ? { sty: STYLE_OLD[o.sty] || STYLE_LIST[0] } : 0); if (s.deck) this.deck = [...makeDeck(this.rng).filter(d => !s.deck.some(o => o.sty === d.sty)), ...s.deck]; this.refresh(); for (const o of s.towers) { const t = this.towers.find(q => q.x === o.x && q.y === o.y); t.mode = o.mode; if (o.kw === undefined) t.kw = o.kills; }
    this.pauses = []; this.pause();
  }
}

if (typeof module !== 'undefined') module.exports = { Sim, BAL, BOSS_PV, makeDeck, TYPES, MODES, setMap, map: () => MAP };

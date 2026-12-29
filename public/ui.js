// Interface, caméra, saisie, son, sauvegarde et boucle de jeu.
'use strict';
{
const $ = id => document.getElementById(id), fr = v => Math.floor(v).toLocaleString('fr-FR'), dec = v => (v >= 100 ? Math.round(v) : Math.round(v * 10) / 10).toLocaleString('fr-FR');
const store = { get(k, d) { try { return JSON.parse(TASSE.ouvrir(localStorage.getItem('orcs.' + k))) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('orcs.' + k, TASSE.serrer(JSON.stringify(v))); } catch { } }, del(k) { try { localStorage.removeItem('orcs.' + k); } catch { } } };

let sim = null, R = null, speed = 1, paused = false, modal = null, buy = false, wallK = null, wallA = null, arme = 'canon', vise = null, mouse = null, won = false, level = store.get('level', 0);
const ui = { sel: null, wall: null, paths: null, ghost: null, placing: false };
const seen = new Set(store.get('seen3', []));                       // améliorations déjà obtenues, toutes parties confondues
const codex = new Set([...store.get('codex', [])].filter(k => ESS[k]));   // éléments et combos déjà obtenus
const found = new Set(store.get('react', []).filter(k => REACT[k])), met = new Set(store.get('fams', []));   // réactions déjà vues, familles déjà croisées
const learn = k => { if (codex.has(k)) return false; codex.add(k); store.set('codex', [...codex]); return true; };

// ---------- Son (son.js) ----------
let muted = store.get('mute', false); Son.muted = muted; { const o = store.get('vol', {}); for (const k in o) if (k in Son.vol) Son.vol[k] = Math.min(o[k], Son.vol[k]); Object.assign(Son.vol, store.get('vols', {})); }   // les anciens réglages ne servent que s'ils étaient plus bas
const snd = k => Son.ui(k);
function sounds() { for (const e of sim.fx) { Son.event(e); if (e.k === 'combo') combo(e); else if (e.k === 'sky') toast(WEATHER[e.wx].nm, WEATHER[e.wx].tx); } }
const VOLS = [['gen', 'Général', 'Tout le son'], ['mus', 'Musique', 'Luth, flûte et tambours'], ['fx', 'Effets', 'Tirs, explosions, pièces'], ['mob', 'Monstres', 'Pas, grognements, chefs'], ['amb', 'Ambiance', 'Vent, eau, oiseaux, pluie']];
const volRow = () => `<div class="vol">${VOLS.map(([k, n, x]) => `<label title="${x}"><b>${n}</b><input type="range" min="0" max="1" step=".05" value="${Son.vol[k]}" data-v="${k}" aria-label="Volume : ${n}"><i>${Math.round(Son.vol[k] * 100)}</i></label>`).join('')}</div>`;
const volOn = box => box.querySelectorAll('.vol input').forEach(e => { e.oninput = () => { audio(); Son.volume(e.dataset.v, +e.value); store.set('vols', Son.vol); document.querySelectorAll(`.vol input[data-v="${e.dataset.v}"]`).forEach(q => { q.value = e.value; q.nextElementSibling.textContent = Math.round(e.value * 100); }); }; e.onchange = () => { const t = { fx: 'canon', mob: 'mort', gen: 'or' }[e.dataset.v]; if (t) Son.play(t); }; });

// ---------- Icônes ----------
const copy = src => { const k = document.createElement('canvas'); k.width = src.width; k.height = src.height; k.getContext('2d').drawImage(src, 0, 0); return k; };
const mobC = {}, mobs = c => copy(mobC[c] || (mobC[c] = mobIcon(c, 72)));
const essC = {}, ess = k => copy(essC[k] || (essC[k] = essIcon(k, 96)));
const plain = () => cannonIcon({ id: 0, ups: [], ess: [], made: [], lvl: 1, sty: null, form: 'boulet', col: '#e2574c' }, 200);
// Cartes à goulots : l'arme choisie, et celle qu'on est en train d'orienter ({ x, y, dir } avant la pose, plus t pour une tour déjà posée)
const AK = Object.keys(ARMES), price = () => sim.cost(sim.L.cap ? arme : null), oriented = k => sim.L.cap && ARMES[k].form && FORMS[ARMES[k].form].fix;
const armeIcon = k => ARMES[k].form ? cannonIcon({ arme: k, dna: 0, ups: [], ess: [], made: [], lvl: 1, sty: ARMES[k].sty, form: ARMES[k].form, col: ARMES[k].col }, 200) : plain();
const unitC = {}, uIcon = k => { const c = copy(unitC[k] || (unitC[k] = unitIcon(k, 160))); c.className = 'un'; return c; };
// remplace chaque <i data-ess="..."> par sa pastille
const icons = root => { root.querySelectorAll('i[data-ess]').forEach(e => e.replaceWith(ess(e.dataset.ess))); root.querySelectorAll('i[data-unit]').forEach(e => e.replaceWith(uIcon(e.dataset.unit))); };
const I = k => `<i data-ess="${k}"></i>`;
// petits dessins des cartes de réglage
const STAT_SVG = {
  dmg: '<circle cx="24" cy="26" r="15" fill="#4a4f5a"/><path d="M24 6v8M15 20q4-6 9-6" stroke="#fff" fill="none"/>', rate: '<path d="M8 14l12 10L8 34zM24 14l12 10-12 10z" fill="#ff8a2a"/>', range: '<circle cx="24" cy="24" r="16" fill="#fff"/><circle cx="24" cy="24" r="9" fill="#e8483b"/><path d="M24 2v12M24 34v12M2 24h12M34 24h12"/>',
  area: '<path d="M24 4l5 11 12-4-5 11 9 7-12 2 1 12-10-7-10 7 1-12-12-2 9-7-5-11 12 4z" fill="#ffc928"/>', crit: '<path d="M4 24q20-24 40 0-20 24-40 0z" fill="#fff"/><circle cx="24" cy="24" r="8" fill="#37a34a"/><circle cx="24" cy="24" r="3" fill="#2b1d14"/>', critM: '<path d="M12 22a12 12 0 1 1 24 0c0 6-4 7-4 12H16c0-5-4-6-4-12z" fill="#fff"/><circle cx="19" cy="23" r="3" fill="#2b1d14"/><circle cx="29" cy="23" r="3" fill="#2b1d14"/><path d="M21 34v6M27 34v6"/>',
  knock: '<path d="M6 18h20v-9l16 15-16 15v-9H6z" fill="#5ec92b"/>', dur: '<path d="M12 6h24v6L27 24l9 12v6H12v-6l9-12-9-12z" fill="#8fe3ff"/>', luck: '<circle cx="17" cy="17" r="8" fill="#4fae35"/><circle cx="31" cy="17" r="8" fill="#4fae35"/><circle cx="17" cy="31" r="8" fill="#4fae35"/><circle cx="31" cy="31" r="8" fill="#4fae35"/><path d="M24 24l8 20"/>',
  pierce: '<path d="M4 20h24v-8l16 12-16 12v-8H4z" fill="#b8c4d0"/>', count: '<circle cx="15" cy="30" r="10" fill="#4a4f5a"/><circle cx="33" cy="18" r="10" fill="#4a4f5a"/>', gold: '<circle cx="24" cy="24" r="17" fill="#ffc928"/><circle cx="24" cy="24" r="10" fill="#ffe27a"/>',
};
const statIcon = k => `<svg class="si" viewBox="0 0 48 48" stroke="#2b1d14" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${STAT_SVG[k]}</svg>`;

// ---------- Caméra ----------
const gl = $('gl'), stage = $('stage'), cam = { x: 0, y: 0, z: 1 }; let dpr = 1, VW = 1, VH = 1;   // z = pixels CSS par unité monde
const zMin = () => Math.min(VW / MAP.w, VH / MAP.h), zMax = 2.4;
function clampCam() { const z = cam.z = Math.max(zMin(), Math.min(zMax, cam.z)), hw = VW / 2 / z, hh = VH / 2 / z; cam.x = hw * 2 >= MAP.w ? MAP.w / 2 : Math.max(hw, Math.min(MAP.w - hw, cam.x)); cam.y = hh * 2 >= MAP.h ? MAP.h / 2 : Math.max(hh, Math.min(MAP.h - hh, cam.y)); }
const toWorld = (x, y) => ({ x: (x - VW / 2) / cam.z + cam.x, y: (y - VH / 2) / cam.z + cam.y });
function zoomAt(f, x, y) { const p = toWorld(x, y); cam.z = Math.max(zMin(), Math.min(zMax, cam.z * f)); cam.x = p.x - (x - VW / 2) / cam.z; cam.y = p.y - (y - VH / 2) / cam.z; clampCam(); }
function startCam() {
  if (MAP.L.cap) { cam.z = zMin(); cam.x = MAP.w / 2; cam.y = MAP.h / 2; clampCam(); return; }   // carte à goulots : toute la carte à l'écran
  cam.z = Math.max(zMin(), Math.min(1, Math.max(VW / 1750, VH / 1150))); const a = MAP.ring ? { x: MAP.cx, y: MAP.cy } : { x: GATES[0].x, y: GATES.reduce((s, g) => s + g.y, 0) / GATES.length }; cam.x = a.x; cam.y = a.y; clampCam(); }
// Graphismes : 'auto' part de Ultra 4K et descend d'un cran tant que la machine ne suit pas ; un choix fait à la main est respecté
const GFX = [['auto', 'Auto'], ['ultra', 'Ultra 4K'], ['haute', 'Élevé'], ['moyenne', 'Moyen'], ['legere', 'Léger']], GL_ = ['ultra', 'haute', 'moyenne', 'legere']; let gfx = GFX.some(g => g[0] === store.get('gfx', '')) ? store.get('gfx', 'auto') : 'auto', gfxA = Math.max(0, Math.min(3, store.get('gfxA', 0) | 0));
const gfxNow = () => gfx === 'auto' ? GL_[gfxA] : gfx, setGfx = k => { gfx = k; store.set('gfx', k); if (k === 'auto') { gfxA = 0; store.set('gfxA', 0); } fine = 1; mt = mp = 0; mc = false; resize(); };
const gfxRow = () => `<div class="gfx"><b>Graphismes</b>${GFX.map(([k, n]) => `<button class="sm${k === gfx ? ' on' : ''}" data-g="${k}" title="${k === 'auto' ? 'Le plus beau que ta machine tient, en ce moment : ' + GFX.find(g => g[0] === gfxNow())[1] : n}">${n}</button>`).join('')}</div>`, gfxOn = () => $('dlg').querySelectorAll('.gfx .sm').forEach(b => b.onclick = () => { setGfx(b.dataset.g); $('dlg').querySelectorAll('.gfx .sm').forEach(x => x.classList.toggle('on', x === b)); });
let fine = 1, mt = 0, mn = 0, mp = 0, mc = false;   // machine lente : on dessine un peu moins fin plutôt que de saccader, la vue ne bouge pas
function resize() { const r = stage.getBoundingClientRect(); const Q = QUAL[gfxNow()], P = devicePixelRatio || 1, full = Q.px / (innerWidth || 1); dpr = (!Q.px ? Math.min(1, P) : Q === QUAL.ultra ? Math.min(2.6, Math.max(P, full)) : Math.min(P, full)) * fine; if (dpr * innerWidth > 4100) dpr = 4100 / innerWidth; if (R) R.qual = gfxNow(); VW = r.width || 1; VH = r.height || 1; gl.width = Math.round(VW * dpr); gl.height = Math.round(VH * dpr); if (MAP) clampCam(); }
new ResizeObserver(resize).observe(stage);

// ---------- Mini-carte ----------
const mini = document.createElement('div'); mini.id = 'mini'; mini.title = 'Mini-carte : touche pour t’y rendre'; const mBg = document.createElement('canvas'), mFg = document.createElement('canvas'); mini.append(mBg, mFg);
async function miniBase() { mBg.width = mFg.width = 440; mBg.height = mFg.height = Math.round(440 * MAP.h / MAP.w); const m = MAP, cv = await R.shot(m, 440); if (m === MAP) mBg.getContext('2d').drawImage(cv, 0, 0, mBg.width, mBg.height); }
function miniDraw() {
  const c = mFg.getContext('2d'), k = mFg.width / MAP.w; c.clearRect(0, 0, mFg.width, mFg.height);
  c.fillStyle = '#ff3a24'; const st = Math.max(1, sim.n / 5000 | 0); for (let i = 0; i < sim.n; i += st) { const s = sim.TY[i] === 6 ? 13 : 3.4; c.fillRect(sim.X[i] * k - s / 2, sim.Y[i] * k - s / 2, s, s); }
  c.lineWidth = 2; c.strokeStyle = '#2b1d14'; const dot = (x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x * k, y * k, r, 0, 7); c.fill(); c.stroke(); };
  const w = sim.state === 'build' ? sim.next.out : sim.left; if (sim.H.info) CAVES.forEach((q, i) => { const k0 = w[i][0] + w[i][1] + w[i][2]; if (k0) dot(q.x, q.y, 9 + 3 * Math.sin(performance.now() / 220), '#ff5a2a'); });
  c.lineWidth = 5; c.strokeStyle = WALL.c; for (const w of sim.walls) { c.beginPath(); c.moveTo(w.x1 * k, w.y1 * k); c.lineTo(w.x2 * k, w.y2 * k); c.stroke(); } c.lineWidth = 2; c.strokeStyle = '#2b1d14';
  for (const g of GATES) dot(g.x, g.y, 8, '#3f9be0'); for (const t of sim.towers) dot(t.x, t.y, t === ui.sel ? 8 : 5.5, t === ui.sel ? '#ffffff' : t.col || '#ffd23e');
  c.lineWidth = 4; c.strokeStyle = '#fff'; c.strokeRect((cam.x - VW / 2 / cam.z) * k, (cam.y - VH / 2 / cam.z) * k, VW / cam.z * k, VH / cam.z * k);
}
const miniGo = e => { const r = mini.getBoundingClientRect(); cam.x = (e.clientX - r.left) / r.width * MAP.w; cam.y = (e.clientY - r.top) / r.height * MAP.h; clampCam(); };
mini.addEventListener('pointerdown', e => { mini.setPointerCapture(e.pointerId); miniGo(e); }); mini.addEventListener('pointermove', e => { if (e.buttons) miniGo(e); });

// ---------- Panneau latéral ----------
const side = $('side'), body = document.createElement('div'); body.style.cssText = 'display:flex;flex-direction:column;gap:10px'; side.append(mini, body);
let sideKey = '';
function panel(force) {
  if (!sim) return; if (ui.wall && !sim.walls.includes(ui.wall)) ui.wall = null; const t = ui.sel, W = ui.wall, b = sim.state === 'build', key = W ? ['w', W.id, W.lvl].join() : t ? ['t', t.id, t.lvl, t.mode, t.medals, b, sim.evo].join() : ['s', buy, arme, vise ? 1 : 0, wallK, sim.towers.map(t => t.id + '.' + t.lvl + (t.medals ? 'm' : '')).join('_'), b, sim.evo, b ? buyable().length : 0, codex.size, found.size].join();
  if (key !== sideKey || force) { sideKey = key; W ? wallPanel(W) : t ? cannonPanel(t) : shopPanel(); }
  if (W) return wallLive(W);
  if (t) { if ($('up')) $('up').disabled = !sim.can(t, 'or'); $('kills').textContent = `${fr(t.kills)} victimes, palier à ${Math.floor(Math.min(1, t.kw / t.goal) * 100)} %`; $('kbar').style.width = Math.min(100, t.kw / t.goal * 100) + '%'; }
  else if (sim.L.cap) body.querySelectorAll('.ar').forEach(e => e.classList.toggle('no', sim.full() || sim.gold < sim.cost(e.dataset.a)));
  else $('buy').classList.toggle('no', sim.gold < sim.cost());
}
// Arsenal des cartes à goulots : cinq armes, peu de places
function arsenal() {
  const n = sim.towers.length, m = sim.L.cap, A = ARMES[arme];
  return `<div class="box cap"><h3>Tourelles : ${n} / ${m}</h3><div class="pips">${Array.from({ length: m }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</div>${sim.full() ? '<p>Limite atteinte. Vends une tour pour en poser une autre.</p>' : ''}</div>
  <div id="ars">${AK.map((k, i) => `<button class="ar${buy && arme === k ? ' on' : ''}" data-a="${k}" title="Touche ${i + 1}"><span><b>${ARMES[k].nm}</b><span class="cost">${fr(sim.cost(k))} pièces</span></span><kbd>${i + 1}</kbd></button>`).join('')}</div>
  <div class="box"><p style="margin:0">${vise ? '<b>Oriente-la</b> avec la souris, puis clique pour valider. Échap pour annuler.' : buy ? `${A.tx} ${oriented(arme) ? 'Clique la roche au bord d’un couloir, puis choisis sa direction.' : 'Clique la roche au bord d’un couloir pour la poser.'}` : wallK !== null ? WALL.tx + ' Clique le départ, puis l’arrivée.' : 'Peu de tourelles, donc tout est dans le placement : vise les goulots, aligne les lasers sur les couloirs, et fais passer la horde en feu dans les rayons.'}</p></div>`;
}
function pick(k) { if (!sim.L.cap || vise && vise.t) return; ui.sel = ui.wall = null; wallK = wallA = vise = null; if (buy && arme === k) buy = false; else if (sim.full()) { snd('no'); toast(`Limite atteinte : ${sim.L.cap} tourelles`); buy = false; } else if (sim.gold < sim.cost(k)) { snd('no'); toast('Pas assez d’or'); buy = false; } else { arme = k; buy = true; } panel(true); }
// pose l'arme choisie, ou tourne une tour déjà posée ; vrai si c'est fait
function aimAt(p) { if (Math.hypot(p.x - vise.x, p.y - vise.y) > 6) vise.dir = Math.atan2(p.y - vise.y, p.x - vise.x); }
function aimDone(more) {
  const v = vise, k = v.t ? v.t.arme : arme; if (!sim.aimOk(v.x, v.y, k, v.dir)) { snd('no'); toast('Trop de roche dans cette direction'); return; }
  if (v.t) sim.turn(v.t, v.dir); else if (!sim.place(v.x, v.y, false, k, v.dir)) { snd('no'); vise = null; panel(true); return; }
  vise = null; snd('buy'); if (v.t || !more || sim.full() || sim.gold < price()) buy = false; panel(true); autosave();
}
function shopPanel() {
  body.innerHTML = (sim.L.cap ? arsenal() : `<button id="buy" class="${buy ? 'on' : ''}" title="Touche C"><span><b>Canon</b><span class="cost">${fr(sim.cost())} pièces</span></span></button>
  <div class="box"><p style="margin:0">${buy ? 'Touche une terrasse pour le poser, hors des cercles rouges autour des grottes. L’anneau doré montre la place qu’il prendra au dernier niveau. Les plateaux donnent +18 % de portée. Échap pour annuler, Maj pour en poser plusieurs.' : wallK !== null ? WALL.tx + ' Clique le départ, puis l’arrivée.' : 'Une tour a besoin de place, et chacune coûte plus cher que la précédente : répartis-les sur les chemins de la horde. Une tour qui fait tout le travail surchauffe et ralentit.'}</p></div>`) + `
  ${towersHTML()}
  ${reactHTML(liveCombos())}
  <button class="sm" id="codex">Carnet des combos (${[...codex].filter(k => ESS[k].tier > 1).length + found.size} / ${ESS_KEYS.length - BASES.length + REACT_KEYS.length})</button>`;
  if (sim.L.cap) body.querySelectorAll('.ar').forEach(e => { e.prepend(armeIcon(e.dataset.a)); e.onclick = () => pick(e.dataset.a); }); else { $('buy').prepend(plain()); $('buy').onclick = toggleBuy; } $('codex').onclick = grimoire; towersOn();
}
// Toutes les tours au même endroit : on les fait évoluer sans aller les chercher sur la carte
const ranked = () => [...sim.towers].sort((a, b) => b.kills - a.kills || a.id - b.id);
const buyable = () => ranked().filter(t => sim.can(t, 'or')).sort((a, b) => sim.upCost(a) - sim.upCost(b));
// a tué plus que sa part pendant la vague en cours ou la dernière
const chaude = t => t.part > sim.quota() * 1.05;
function towersHTML() {
  if (!sim.towers.length) return ''; const b = sim.state === 'build', n = buyable().length;
  return `<div class="box"><h3>Tes tours (${sim.towers.length})</h3>${b ? `<button class="big evb" id="chain" style="margin-top:8px" title="Touche T"${n ? '' : ' disabled'}>Améliorer à la suite<small>${n ? 'De la moins chère à la plus chère, tant qu’il reste de l’or' : 'Pas assez d’or'}</small></button>` : '<p>Les améliorations se font entre deux vagues.</p>'}
  <div class="tl">${ranked().map(t => { const free = b && (sim.evo ? 'vague' : t.medals ? 'victimes' : ''), c = sim.upCost(t); return `<div class="tr" data-t="${t.id}" title="Voir cette tour"><span></span><div><b>${sim.title(t)}</b><small>Niv. ${t.lvl}, ${fr(t.kills)} tués${chaude(t) ? '<br><em style="color:#ff8a4a;font-style:normal">En surchauffe</em>' : ''}</small></div>${b ? free ? `<button class="ub g" data-u="${free}">Offerte</button>` : `<button class="ub" data-u="or"${sim.can(t, 'or') ? '' : ' disabled'}>${fr(c)}</button>` : ''}</div>`; }).join('')}</div></div>`;
}
function towersOn() {
  body.querySelectorAll('.tr').forEach(e => { const t = sim.byId(+e.dataset.t); e.firstElementChild.replaceWith(cannonIcon(t, 130)); e.onpointerenter = () => ui.hot = t; e.onpointerleave = () => ui.hot = null; e.onclick = ev => { const u = ev.target.closest('.ub'); if (u) { if (!u.disabled) cards(t, u.dataset.u, true); return; } goTo(t); }; });
  if ($('chain')) $('chain').onclick = startChain;
}
const show = t => { if (Math.abs(t.x - cam.x) * cam.z > VW / 2 - 40 || Math.abs(t.y - cam.y) * cam.z > VH / 2 - 60) { cam.x = t.x; cam.y = t.y; clampCam(); } };   // le zoom du joueur ne bouge pas ; on glisse seulement vers une tour hors champ
function goTo(t) { ui.sel = t; ui.wall = null; ui.hot = null; show(t); panel(true); side.scrollTop = 0; }
function step(d) { const l = ranked(), i = l.indexOf(ui.sel); if (l.length) goTo(l[(i + d + l.length) % l.length]); }
// à la suite : toujours l'amélioration la moins chère, tant qu'il reste de l'or ; « Passer » écarte une tour
let chain = null;
function startChain() { if (!sim || modal || sim.state !== 'build') return; if (sim.evo && sim.towers.length) toast('Pense aussi à ton évolution offerte'); chain = new Set(); nextChain(); }
function nextChain() { const t = chain && buyable().find(t => !chain.has(t.id)); if (!t) { chain = null; panel(true); return; } cards(t, 'or', true); }
// Réactions entre tourelles : celles que les tours posées peuvent déclencher
const liveCombos = () => { const r = new Set(); for (const t of sim.towers) for (const k of sim.combosOf(t)) r.add(k); return [...r]; };
const reactNm = k => { const [z, n] = k.split('+'); return `${ZONE_NM[z]} + ${NAT_NM[n]}`; };
function reactHTML(l, h = 'Tes tours se combinent') { return l.length ? `<div class="box"><h3>${h}</h3>${l.slice(0, 6).map(k => `<div class="rx" style="--c:${REACT[k].c}"><b>${reactNm(k)}</b>${REACT[k].nm.replace(/ !$/, '')} : ${REACT[k].tx}.</div>`).join('')}</div>` : ''; }
const unitNm = (t, k) => { const n = t.sum[k].n, U = SUMMONS[k]; return n > 1 ? `${n} ${U.un}${/s$/.test(U.un) ? '' : 's'}` : `1 ${U.un}`; };
const unitTx = (t, k) => t.sum[k].n > 1 && SUMMONS[k].txp || SUMMONS[k].tx;
const unitLine = (t, k) => `${cap1(unitTx(t, k))}. ${dec(sim.unitDmg(t, k))} dégâts par coup.`;
// Les pouvoirs du canon : une ligne par élément ou combo, puis ses pouvoirs en plus
function powersHTML(t) {
  const pw = sim.power(t), l = [...t.ess].sort((a, b) => ESS[b].tier - ESS[a].tier).map(k => `<div class="ess">${I(k)}<div><b>${ESS[k].nm}</b>${ESS[k].from ? `<small>Combo ${ESS[ESS[k].from[0]].nm} + ${ESS[ESS[k].from[1]].nm}</small>` : ''}${essLine(k, pw)}</div></div>`);
  for (const k in t.sum) if (t.sum[k].n) l.unshift(`<div class="ess"><i data-unit="${k}"></i><div><b>${unitNm(t, k)}</b>${unitLine(t, k)}</div></div>`);
  for (const a of t.ups) if (a.pr) l.push(`<div class="ess">${I(a.el)}<div><b>${a.name}</b>${procLine(a.pr, pw)}</div></div>`);
  const bonus = t.ups.filter(a => a.cond).map(a => condLine(a)); if (bonus.length) l.push(`<div class="ess solo"><b>Bonus</b>${bonus.join('<br>')}</div>`);
  const fu = fused(t); if (fu) l.unshift(`<div class="ess solo"><b>Fusion ${STYLES[t.sty].nm} × ${STYLES[fu].nm}</b>${ARMS[fu][0]} : ${RIDERS[ARMS[fu][1]].txt(ARMS[fu][2])}</div>`);
  return l.join('');
}
// « Style romain », ou la fusion de deux styles
const styleNm = t => fused(t) ? `Fusion ${STYLES[t.sty].nm.toLowerCase()} × ${STYLES[fused(t)].nm.toLowerCase()}` : `Style ${STYLES[t.sty].nm.toLowerCase()}`;
function cannonPanel(t) {
  const S = t.st, F = FORMS[t.form], b = sim.state === 'build', top = side.scrollTop;
  body.innerHTML = `<div class="nav"><button class="sm" id="prv" aria-label="Tour précédente">‹</button><button class="sm" id="all">Toutes les tours</button><button class="sm" id="nxt" aria-label="Tour suivante">›</button></div><div class="box"><div class="head" id="hd"><div><h3>${sim.title(t)}</h3>Niveau ${t.lvl}<br>${t.sty ? `${styleNm(t)}<br>` : ''}${cap1(F.tag)}</div></div>
  <dl><dt>Dégâts/s sur un monstre</dt><dd>${dec(sim.dps(t).one)}</dd><dt>Dégâts/s sur la foule</dt><dd>${dec(sim.dps(t).crowd)}</dd><dt>Portée</dt><dd>${dec(S.range)}</dd><dt>Coups critiques</dt><dd>${Math.round(S.crit * 100)} %</dd></dl></div>
  ${b && sim.evo ? '<button class="big alt evb" data-w="vague">Évolution offerte<small>5 cartes au choix</small></button>' : ''}${b && t.medals ? `<button class="big alt evb star" data-w="victimes">Palier atteint !${t.medals > 1 ? ` (x${t.medals})` : ''}<small>4 cartes au choix</small></button>` : ''}
  ${b ? `<button class="big evb" id="up" data-w="or" title="Touche U">Améliorer<small>${fr(sim.upCost(t))} pièces, autant de fois que tu peux payer</small></button>` : '<div class="box"><p style="margin:0">Les améliorations se choisissent entre deux vagues.</p></div>'}
  <div class="box"><b>Prochain palier de victimes</b><div class="bar"><i id="kbar"></i></div><span id="kills"></span></div>
  ${t.ess.length || t.ups.length || Object.keys(t.sum).length ? `<div class="box"><h3>Ses pouvoirs</h3>${powersHTML(t) || '<p>Tir renforcé.</p>'}</div>` : ''}
  ${reactHTML(sim.combosOf(t), 'Réagit avec tes autres tours')}
  ${F.fix ? b ? '<button class="sm" id="turn" title="Touche O">Réorienter</button>' : '' : `<div class="modes" title="Cible préférée">${Object.entries(MODES).map(([k, v]) => `<button class="sm${t.mode === k ? ' on' : ''}" data-m="${k}">${v}</button>`).join('')}</div>`}
  <div class="row"><button class="sm" id="sell">Vendre : +${fr(t.inv * .7)}</button><button class="sm" id="shut">Fermer</button></div>`;
  $('hd').prepend(cannonIcon(t, 420)); icons(body); side.scrollTop = top;
  body.querySelectorAll('[data-w]').forEach(e => e.onclick = () => cards(t, e.dataset.w)); $('prv').onclick = () => step(-1); $('nxt').onclick = () => step(1); $('all').onclick = () => { ui.sel = null; panel(); side.scrollTop = 0; }; $('sell').onclick = sell; if ($('turn')) $('turn').onclick = turnSel; $('shut').onclick = () => { ui.sel = null; panel(); };
  body.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { t.mode = b.dataset.m; t.userMode = true; panel(); });
}
function turnSel() { const t = ui.sel; if (!t || !FORMS[t.form].fix || sim.state !== 'build') return; vise = { t, x: t.x, y: t.y, dir: t.dir }; ui.sel = null; panel(true); toast('Choisis la direction'); }
function toggleBuy() { if (sim.L.cap) return pick(arme); ui.sel = ui.wall = null; wallK = wallA = null; if (!buy && sim.gold < sim.cost()) { snd('no'); toast('Pas assez d’or'); } else buy = !buy; panel(true); }
function up() { const t = ui.sel; if (!t || !sim.can(t, 'or')) return snd('no'); cards(t, 'or'); }
function sell() { if (!ui.sel) return; sim.sell(ui.sel); ui.sel = null; snd('buy'); panel(true); autosave(); }

// ---------- Évolutions ----------
// Fin de vague : une barre en bas propose les canons ; on peut aussi cliquer le canon sur la carte.
let evoKey = '';
function evoBar() {
  const on = started && sim.state === 'build' && !buy && !vise && wallK === null && sim.towers.length && !modal, med = on ? sim.towers.filter(t => t.medals) : [], show = on && (sim.evo > 0 || med.length > 0), key = show ? [sim.evo, ...(sim.evo ? sim.towers : med).map(t => t.id + ':' + t.lvl + ':' + t.medals)].join() : '';
  if (key === evoKey) return; evoKey = key; $('evo').hidden = !show; $('marks').replaceChildren(); if (!show) return;
  const l = (sim.evo ? [...sim.towers] : med).sort((a, b) => (b.kills - (b.wk || 0)) - (a.kills - (a.wk || 0)));
  $('evo').innerHTML = `<div class="et"><b>${sim.evo ? `Vague ${sim.wave} repoussée ! Choisis un canon à faire évoluer` : 'Palier de victimes atteint : évolution offerte'}</b></div><div class="el"></div>`;
  for (const t of l) {
    const b = document.createElement('button'); b.className = 'ec' + (t.medals ? ' star' : ''); b.title = sim.title(t); b.append(cannonIcon(t, 200)); b.insertAdjacentHTML('beforeend', `<span>Niv. ${t.lvl}</span><small>${fr(t.kills - (t.wk || 0))} tués</small>`);
    b.onclick = () => cards(t, sim.evo ? 'vague' : 'victimes', true); b.onpointerenter = () => ui.hot = t; b.onpointerleave = () => ui.hot = null; $('evo').lastElementChild.append(b);
    const m = document.createElement('span'); m.className = 'mk' + (t.medals ? ' star' : ''); m.t = t; $('marks').append(m);
  }
}
function markStep() { for (const m of $('marks').children) { m.classList.toggle('hot', ui.hot === m.t); m.style.transform = `translate(${(m.t.x - cam.x) * cam.z + VW / 2}px,${(m.t.y - cam.y) * cam.z + VH / 2 - (towerSize(m.t).h * cannonGrow(m.t) + 6) * cam.z - 8}px) translate(-50%,-100%)`; } }
const WHY = { vague: 'Évolution offerte de fin de vague', victimes: 'Palier de victimes atteint', or: 'Amélioration' };
const RIDER_SHOW = { crit: [S => S.crit * 100, 'Coups critiques', ' %'], critM: [S => S.critM * 100, 'Dégâts critiques', ' %'], range: [S => S.range, 'Portée', ''], pierce: [S => S.pierce, 'Monstres traversés', ''], count: [S => S.count, 'Tirs à la fois', ''], area: [S => S.area * 100, 'Taille des zones', ' %'], knock: [S => S.kmul * 100, 'Recul', ' %'], dur: [S => S.dur * 100, 'Durée des effets', ' %'], luck: [S => S.luck * 100, 'Fréquence des pouvoirs', ' %'], gold: [S => S.gold * 100, 'Or par monstre tué', ' %'] };
function cardHTML(t, c, i) {
  const q = sim.preview(t, c), A = t.st, B = q.st, pw = sim.power(q), r = RARITIES[c.rar], a0 = sim.dps(t), b0 = sim.dps(q), rows = [['Dégâts/s, un monstre', a0.one, b0.one, ''], ['Dégâts/s, foule', a0.crowd, b0.crowd, '']];
  // la portée, puis ce que la carte promet ; le reste n'a de sens que si le tir ne change pas
  for (const k in RIDER_SHOW) { const [f, nm, u] = RIDER_SHOW[k], a = f(A), b = f(B), own = c.riders.some(x => x[0] === k) && !(q.form !== t.form && k === 'pierce'); if (Math.abs(b - a) > .4 && (own || k === 'range')) rows.push([nm, a, b, u]); }
  const top = rows.slice(0, 5);
  const el = c.mix ? c.mix.to : c.el, what = c.fam === 'stat' ? (c.cond ? condLine(c) + '.' : STAT_TX[c.riders[0][0]]) : c.fam === 'summon' ? `Invoque ${unitNm(q, c.inv)} qui ${unitTx(q, c.inv)}.` : c.fam === 'power' ? procLine(c.pr, pw) : essLine(el, pw);
  const syn = c.mix ? `<div class="cb"><b>COMBO !</b><div class="rec">${I(c.mix.with)}+${I(c.el)}=${I(c.mix.to)}</div><small>${ESS[c.mix.with].nm} + ${ESS[c.el].nm} = ${ESS[c.mix.to].nm}</small></div>` : c.syn ? `<div class="cb li"><b>COMBO avec ${I(c.syn)} ${ESS[c.syn].nm}</b></div>` : '';
  const had = new Set(sim.combosOf(t)), rx = sim.combosOf(q).filter(k => !had.has(k)).slice(0, 2), team = rx.length ? `<div class="tm"><b>Avec tes autres tours</b>${rx.map(k => `<span style="--c:${REACT[k].c}">${reactNm(k)} : ${REACT[k].nm}</span>`).join('')}</div>` : '';
  const kind = c.mix ? 'Combo' : { elem: 'Nouvel élément', power: 'Nouveau pouvoir', stat: 'Réglage', summon: 'Invocation' }[c.fam];
  return `<button class="ca${c.mix ? ' mix' : ''}" data-i="${i}" style="--c:${r.col}"><span class="rr">${r.name}</span><span class="ic" data-pv="${i}">${c.fam === 'stat' ? statIcon(c.riders[0][0]) : c.inv ? `<i data-unit="${c.inv}"></i>` : I(el)}</span><b class="nm">${c.name}</b><span class="kd">${kind}</span>${q.sty !== t.sty || fused(q) !== fused(t) ? `<span class="nf">${styleNm(q)}${fused(q) ? ` : ${RIDERS[ARMS[fused(q)][1]].txt(ARMS[fused(q)][2])}` : ''}</span>` : ''}
  <span class="tx">${what}</span>${q.form !== t.form ? `<span class="nf">Nouveau tir : ${FORMS[q.form].tag}</span>` : ''}
  <span class="sts">${top.map(([n, a, b, u]) => `<span>${n}</span><span class="${b < a ? 'dn' : 'gr'}">${dec(a)} → ${dec(b)}${u}</span>`).join('')}</span>${syn}${team}<span class="kn">${i + 1}</span></button>`;
}
let deal = null;
function cards(t, why, list, again) {
  if (!sim.can(t, why)) return snd('no'); const h = sim.hand(t, why); deal = { t, why, list }; ui.hot = null; autosave(); const cost = why === 'or' ? ` : ${fr(sim.upCost(t))} pièces` : '';
  open('cards', `<div class="ch" id="chd"><div><h2>${sim.title(t)}, niveau ${t.lvl}</h2><p>${WHY[why]}${cost}. Choisis une carte.</p><div class="has">${t.ess.length ? 'Il a déjà : ' + t.ess.map(k => `<span>${I(k)}${ESS[k].nm}</span>`).join('') : t.arme ? ARMES[t.arme].tx : 'Canon de base : la carte choisie lui donne son style et sa façon de tirer.'}</div></div></div>
  <div id="cards" class="n${h.length}">${h.map((c, i) => cardHTML(t, c, i)).join('')}</div><div class="act"><button class="big alt" id="nope">${chain ? 'Passer cette tour' : again ? 'Arrêter là' : why === 'vague' ? 'Choisir un autre canon' : 'Plus tard'}</button>${chain ? `<button class="big alt" id="stopc">Arrêter là</button>` : ''}</div>`);
  $('dlg').classList.add('wide'); $('chd').prepend(cannonIcon(t, 300)); icons($('dlg')); $('dlg').querySelectorAll('[data-pv]').forEach(e => { const q = cannonIcon(sim.preview(t, h[+e.dataset.pv]), 330); q.className = 'pv'; e.prepend(q); }); $('nope').onclick = () => { close(); if (chain) { chain.add(t.id); nextChain(); } }; if ($('stopc')) $('stopc').onclick = () => { chain = null; close(); panel(true); }; $('cards').querySelectorAll('.ca').forEach(b => b.onclick = () => take(+b.dataset.i));
}
function take(i) {
  if (!deal) return; const { t, why, list } = deal, was = t.sty, c = sim.choose(t, why, i); if (!c) return snd('no'); if (t.sty !== was) usedStyle(t.sty); deal = null; let news = false; if (c.fam !== 'stat' && c.el) learn(c.el); if (c.mix) news = learn(c.mix.to);
  store.set('seen3', [...seen].slice(-3000)); close(); snd(c.mix ? 'win' : 'up'); toast(c.mix ? `${ESS[c.mix.to].nm} !${news ? ' Nouveau combo' : ''}` : c.name); if (!list) { ui.sel = t; show(t); } panel(true); autosave(); if (chain) nextChain(); else if (why === 'or' && sim.can(t, 'or')) cards(t, 'or', list, true);   // tant qu'il y a de l'or, la main suivante s'ouvre
}

// ---------- Fenêtres ----------
function open(kind, html) { modal = kind; noTip(); $('dlg').classList.remove('wide'); $('dlg').innerHTML = html; $('ov').hidden = false; $('ov').scrollTop = 0; }
function close() { modal = null; $('ov').hidden = true; $('dlg').classList.remove('wide'); }
const DCOL = ['', '#4fae35', '#3f9be0', '#e08a1a', '#d8432f', '#7a2fa0'];
const thumbs = {}; let thumbJob = 0;
function lazyThumbs() {   // une vignette par image, pour garder la page fluide
  const job = ++thumbJob, todo = LEVELS.filter(L => !thumbs[L.id]).sort((a, b) => !!b.cap - !!a.cap);
  const next = () => { if (job !== thumbJob || modal !== 'title' || !todo.length) return; const L = todo.shift(); R.shot(buildLevel(L), 330).then(cv => { thumbs[L.id] = cv.toDataURL('image/jpeg', .85); paint(L.id); setTimeout(next, 30); }); };
  const paint = id => { const e = $('dlg').querySelector(`[data-l="${id}"] .im`); if (e) e.style.backgroundImage = `url(${thumbs[id]})`; }; for (const id in thumbs) paint(id); setTimeout(next, 60);
}
let hard = store.get('hard', 1);
const bests = () => { const b = store.get('best4', null); if (b) return b; const o = store.get('best3', {}), n = {}; for (const k in o) n[k] = [o[k], 0, 0, 0]; store.set('best4', n); return n; };
function gameMenu() {
  open('info', `<h1>${sim.L.name}</h1><p>Difficulté ${sim.H.nm.toLowerCase()}, vague ${Math.max(1, sim.wave)} sur ${sim.winWave}, horde n° ${sim.horde}. La partie est en pause.</p><div class="men"><button class="big" id="ok">Reprendre</button>${sim.state === 'wave' ? `<button class="big alt" id="redo">Relancer la vague ${sim.wave}</button>` : ''}<button class="big alt" id="maps">Changer de carte ou de difficulté</button><button class="big alt" id="again">Recommencer : mêmes vagues</button><button class="big alt" id="other">Recommencer : autre horde</button><button class="big alt" id="mhelp">Aide</button><button class="big alt" id="mcodex">Carnet</button></div>${gfxRow()}${volRow()}`); gfxOn(); volOn($('dlg'));
  $('ok').onclick = close; if ($('redo')) $('redo').onclick = () => { const n = { relances: sim.relances + 1 }; rejoue({ ...sim.reprise(), ...n }, sim.pauses.map(q => ({ ...q, ...n }))); }; $('maps').onclick = () => { autosave(); leave(); }; $('again').onclick = () => fresh(level, sim.hard); $('other').onclick = () => newHorde(level, sim.hard); $('mhelp').onclick = help; $('mcodex').onclick = grimoire;
}
function title() {
  const sv = store.get('save3', null), best = bests(), L = sv && LEVELS.find(l => l.id === sv.sim.level);
  open('title', `<h1>Marée d'orcs</h1><p>Pose tes tours, fais-les évoluer, et marie leurs pouvoirs : l’huile prend feu, la glace fond, l’eau conduit la foudre. Choisis une difficulté, puis une carte.</p>
  <div id="hard">${HARD.map((h, i) => `<button class="hd${i === hard ? ' on' : ''}" data-h="${i}" style="--c:${h.c}"><b>${h.nm}</b>${h.tx}</button>`).join('')}</div>
  ${[['Goulots d’étranglement', 'Peu de tourelles, cinq armes au choix : lasers, lance-flammes, mortiers. Tout est dans le placement.', 1], ['Grandes marées', 'Autant de tours que tu peux en payer, et des rivières pour guider la horde.', 0]].map(([h, x, c]) => `<h3 class="sec">${h}<small>${x}</small></h3><div class="lvs${c ? ' six' : ''}">${LEVELS.map((l, i) => !l.cap === !c ? `<button class="lv" data-l="${l.id}" data-i="${i}" style="--d:${DCOL[l.diff]}"><div class="im"></div><span><b>${l.name}</b><i class="df" style="font-style:normal" title="${DIFFS[l.diff]}">${'★'.repeat(l.diff)}</i> ${l.waves} vagues${l.cap ? `, ${l.cap} tourelles` : ''}<br><em class="rt" style="font-style:normal"></em><span class="rec" style="padding:0">${HARD.map((h, k) => `<i title="${h.nm} : ${(best[l.id] || [])[k] ? 'vague ' + best[l.id][k] : 'jamais jouée'}" style="--c:${h.c};--w:${Math.min(100, ((best[l.id] || [])[k] || 0) / l.waves * 100)}%"></i>`).join('')}</span></span></button>` : '').join('')}</div>`).join('')}
  <div class="act">${sv && L ? `<button class="big" id="res">Reprendre : ${L.name}, ${HARD[sv.sim.hard ?? 1].nm.toLowerCase()}, vague ${sv.sim.wave + 1}</button>` : ''}${canFull ? '<button class="big alt" id="tfull">Plein écran</button>' : ''}<button class="big alt" id="tcodex">Carnet</button><button class="big alt" id="thelp">Aide</button></div>${gfxRow()}${volRow()}`); gfxOn(); volOn($('dlg'));
  $('dlg').querySelectorAll('.lv').forEach(b => b.onclick = () => { audio(); fresh(+b.dataset.i, hard); });
  const showH = () => { $('dlg').querySelectorAll('.hd').forEach((b, i) => b.classList.toggle('on', i === hard)); $('dlg').querySelectorAll('.lv').forEach(b => { const v = (best[b.dataset.l] || [])[hard], W = LEVELS[+b.dataset.i].waves; b.querySelector('.rt').textContent = v ? v >= W ? 'Château sauvé !' : `Record : vague ${v}` : 'Jamais jouée'; }); }; showH();
  $('dlg').querySelectorAll('.hd').forEach(b => b.onclick = () => { hard = +b.dataset.h; store.set('hard', hard); showH(); });
  if ($('res')) $('res').onclick = () => { audio(); resume(sv); }; if ($('tfull')) $('tfull').onclick = () => full(); $('tcodex').onclick = grimoire; $('thelp').onclick = help; lazyThumbs();
}
// ---------- Rivières maudites ----------
const LSVG = ['<svg viewBox="0 0 16 16"><path d="M1 13h14M5 13c0-4 0-9 3-9s3 5 3 9" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>', '<svg viewBox="0 0 16 16"><path d="M8 11C6 5 3 4 1 5c2 1 2 4 4 5M8 11c2-6 5-7 7-6-2 1-2 4-4 5" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>', '<svg viewBox="0 0 16 16"><path d="M1 5h14M4 9l4 5 4-5" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'];
const layHTML = a => a.map((n, l) => n ? `<span class="ly" style="--c:${LAYERS[l].c}" title="${LAYERS[l].nm}">${LSVG[l]}${fr(n)}</span>` : '').join('');
// Image de l'obstacle : la rivière sous sa brume, puis l'orage, puis le ver
function wallIcon(lvl, px) {
  const k = mkCv(px), c = k.getContext('2d'), u = px / 100; c.scale(u, u); c.imageSmoothingQuality = 'high';
  const bed = (w, f) => { c.lineWidth = w; c.strokeStyle = f; c.lineCap = 'butt'; c.beginPath(); c.moveTo(18, 104); c.bezierCurveTo(26, 62, 78, 62, 80, -4); c.stroke(); }; c.save(); c.beginPath(); c.ellipse(50, 52, 46, 42, 0, 0, TAU); c.clip(); c.drawImage(IMG.grass, 0, 0, 360, 360, 0, 0, 100, 100); bed(50, 'rgba(38,24,12,.55)'); bed(43, lvl > 1 ? '#4a3420' : '#6e5232'); bed(31, '#17323c'); bed(27, '#3f8aa4'); bed(13, '#74bcd0');
  c.lineWidth = 1.6; c.strokeStyle = 'rgba(255,255,255,.65)'; for (const [x, y] of [[28, 78], [40, 66], [52, 58], [64, 44], [72, 28], [75, 14]]) { c.beginPath(); c.moveTo(x - 5, y + 3); c.quadraticCurveTo(x, y - 3, x + 6, y - 2); c.stroke(); } c.restore();
  for (const [n, x, y, h] of [['roc_c', 25, 58, 17], ['touffe_1', 34, 50, 15], ['roc_e', 84, 66, 20], ['touffe_2', 72, 78, 17], ['mar_b', 20, 40, 11], ['roc_a', 52, 88, 14]]) drawSprite(c, 'deco', n, x, y, h);
  if (lvl > 2) { c.filter = 'hue-rotate(-60deg) saturate(1.8)'; drawSprite(c, 'mobs', 'taupe_boss', 48, 92, 62); c.filter = 'none'; }
  const S = R.A.S, W = R.A.cv.width, H = R.A.cv.height, puff = (n, x, y, w, h) => { const s = S[n]; c.drawImage(R.A.cv, s[0] * W, s[1] * H, (s[2] - s[0]) * W, (s[3] - s[1]) * H, x, y, w, h); };
  if (lvl > 1) { c.save(); c.translate(lvl > 2 ? 26 : 0, -8); c.fillStyle = '#ffe98a'; c.shadowColor = '#fff6c0'; c.shadowBlur = 9 * u; c.beginPath(); for (const [x, y] of [[54, 42], [38, 66], [49, 65], [42, 87], [64, 59], [53, 60], [63, 43]]) c.lineTo(x, y); c.fill(); c.restore(); }
  c.filter = lvl > 1 ? 'brightness(.6)' : 'brightness(.85)'; if (lvl < 2) c.globalAlpha = .85; puff('nuage1', 20, -8, 60, 44); puff('nuage0', -4, 0, 60, 44); puff('nuage2', 40, 0, 62, 44); c.filter = 'none'; c.globalAlpha = 1;
  return k;
}
$('walls').innerHTML = `<button class="wb" id="dig" style="--c:${WALL.c}"><kbd>R</kbd><em></em><span>${WALL.nm}</span><small></small></button>`;
{ const b = $('dig'); b.onclick = () => { noTip(); toggleWall(); }; b.onpointerenter = e => { if (sim) tip(wallTip(), e.clientX, e.clientY); }; b.onpointerleave = noTip; }
// wallK : null, ou 1 pendant le tracé
function toggleWall() {
  if (modal || !sim) return; ui.sel = ui.wall = null; buy = false; wallA = null; if (wallK !== null) wallK = null; else if (sim.wallIsFull()) { snd('no'); toast(sim.wallFull(), 'Retire l’ancienne pour en creuser une ailleurs.'); } else { wallK = 1; toast(WALL.nm, 'Clique le départ, puis l’arrivée.'); } panel(true);
}
// rivière sous un point de la carte, au clic comme au survol
function wallUnder(p) { let b = null, q = Math.max(24, 18 / cam.z); for (const w of sim.walls) { const d = Math.min(sim.wallDist(w, p.x, p.y)[0], sim.wallDist(w, p.x, p.y + 18)[0]); if (d < q) { q = d; b = w; } } return b; }
const wallMin = () => sim.wallCost(60);
function setWall(plan, keep) { const w = sim.dig(plan); wallA = null; if (!w) { snd('no'); toast(plan.why); return; } snd('boom'); if (!keep || sim.wallIsFull()) { wallK = null; ui.wall = w; } panel(true); autosave(); }
// L'étiquette qui suit le tracé : prix, longueur, ou ce qui empêche de creuser
function traceTag(g) {
  const T = $('trace'), p = g && g.plan; let h = ''; if (p) h = p.ok ? `<b>${fr(p.cost)} pièces</b><small>${p.long ? 'Longueur maximale' : `${Math.round(p.L)} sur ${WALL.len}`}</small>` : `<b class="no">${p.why}</b>`; else if (g && g.start !== undefined) h = g.ok ? '<b>Départ</b><small>Clique ici, puis choisis l’arrivée</small>' : `<b class="no">${g.why}</b>`;
  T.hidden = !h; if (!h) return; if (T.dataset.h !== h) { T.dataset.h = h; T.innerHTML = h; } T.style.transform = `translate(${Math.max(90, Math.min(VW - 90, mouse.x))}px,${mouse.y < 90 ? mouse.y + 34 : mouse.y - 26}px) translate(-50%,${mouse.y < 90 ? 0 : -100}%)`;
}
function wallPanel(w) {
  const K = WALL, up = sim.wallUp(w);
  body.innerHTML = `<div class="box"><div class="head" id="hd"><div><h3>${K.lv[w.lvl - 1]}</h3>Niveau ${w.lvl} sur 3</div></div><p>${K.tx}</p>${K.up.slice(1, w.lvl).map(u => `<p>${u}</p>`).join('')}${w.lvl > 1 ? '<p><b id="wk"></b> monstres tués</p>' : ''}</div>
  ${up ? `<button class="big alt evb" id="wup">${K.lv[w.lvl]}<small>${fr(up)} pièces. ${K.up[w.lvl]}</small></button>` : ''}
  <div class="row"><button class="sm" id="wsell">Retirer (+${fr(Math.round(w.inv * .5))})</button><button class="sm" id="shut">Fermer</button></div>`;
  $('hd').prepend(wallIcon(w.lvl, 300)); $('shut').onclick = () => { ui.wall = null; panel(); };
  if ($('wup')) $('wup').onclick = () => { snd(sim.upWall(w) ? 'up' : 'no'); panel(true); autosave(); }; $('wsell').onclick = () => { sim.sellWall(w); ui.wall = null; snd('buy'); panel(true); autosave(); };
}
function wallLive(w) { if ($('wk')) $('wk').textContent = fr(w.kills); if ($('wup')) $('wup').disabled = sim.gold < sim.wallUp(w); }
// Trajets annoncés avant la vague : toute la horde suit les mêmes chemins
function findPaths() {
  const out = sim.next.out, L = []; CAVES.forEach((c, i) => GATES.forEach((g, j) => { if (sim.next.gates[j] < .05 || !(out[i][0] + out[i][1] + out[i][2])) return; for (let v = -2; v < 3; v++) { let x = c.x + (c.dx || 0) * 90 - (c.dy || 0) * v * 24, y = c.y + (c.dy || 0) * 90 + (c.dx || 0) * v * 24; const pts = [[x, y]];
    for (let k = 0; k < 900; k++) { const q = Math.round(y / MAP.c) * MAP.gw + Math.round(x / MAP.c); if (sim.D[j][q] < 24) break; x += sim.FX[j][q] * 12; y += sim.FY[j][q] * 12; pts.push([x, y]); }
    if (pts.length > 2) L.push({ pts, step: 12, len: (pts.length - 1) * 12, c: LAYERS[0].c }); } })); return L;
}
const back = () => sim && started ? close() : title();
function help() {
  open('info', `<h1>Comment jouer</h1><div class="box" id="list"><h3>La horde</h3><p>Les monstres sortent des grottes et coulent vers les portes du château comme un liquide : ils remplissent les bassins, se partagent autour des îlots et accélèrent dans les goulets. Une rivière maudite détourne le courant. Dès la dixième vague, ils sont 30 000. Un tir ne s’arrête pas au premier touché : sa force restante emporte ses voisins, du plus proche au plus loin. Chaque monstre qui touche le château lui enlève 1 PV, un chef de guerre ${BOSS_PV}. Une vague repoussée en rend 10 %. À zéro, le château tombe, mais tu peux relancer la vague avec tes tours et ton or.</p>
  <h3 style="margin-top:12px">Les canons</h3><p>Pose-les sur les îlots, au milieu du chemin des monstres. Les bords de la carte, les abords des portes et le bassin devant chaque grotte ne sont pas constructibles : la horde a toujours le temps de se répandre avant tes premiers tirs.</p>
  <h3 style="margin-top:12px">Les cartes à goulots</h3><p>Le nombre de tourelles est limité, alors chaque place compte. Tu choisis l’arme avant de la poser sur la roche : ${AK.map(k => `<b>${ARMES[k].nm}</b> : ${ARMES[k].tx.charAt(0).toLowerCase() + ARMES[k].tx.slice(1)}`).join(' ')} Un laser et un lance-flammes ne visent pas : tu choisis leur direction, et tu peux la changer entre deux vagues. Devant les grottes, la horde est à l’abri : attends-la plus loin.</p>
  <h3 style="margin-top:12px">Au sol, en l’air, sous terre</h3><p>Toute la horde suit les mêmes chemins entre les îlots. Les volants passent au-dessus de la foule et ignorent les flaques au sol. Les fouisseurs passent dessous : tant qu’ils sont enterrés, seuls les explosions, les flaques et les effets leur font vraiment mal.</p>
  <h3 style="margin-top:12px">Ce que tu sais avant la vague</h3><p>En facile, tout : quantités par grotte et trajets. En normal, les grottes et les quantités ; passe la souris dessus pour le détail. En difficile et en cauchemar, rien. Mais sur une même carte et une même difficulté, les vagues reviennent à l'identique à chaque essai : apprends-les, anticipe, va plus loin. Le menu permet de changer de horde.</p>
  <h3 style="margin-top:12px">Une seule tour ne suffit pas</h3><p>À chaque vague, une tour peut abattre une certaine part de la horde à pleine cadence : la moitié ou plus au début, puis ${Math.round(BAL.part * 100)} % (davantage sur les cartes à goulots). Ensuite elle surchauffe, fume et tire de moins en moins vite. Répartis tes tours sur toute la carte.</p>
  <h3 style="margin-top:12px">La rivière maudite</h3><p>Trace-la d’un point à un autre, en travers d’un passage. L’eau arrête ceux qui marchent, la brume ceux qui volent, le ver ceux qui creusent : la plupart changent de route, mais un tiers de la horde traverse à la nage, au ralenti. Au niveau 2, l’orage foudroie et ralentit. Au niveau 3, le ver géant dévore. Tu en as peu : deux au départ (une sur les cartes à goulots), une de plus à la vague 10. Il faut toujours laisser un passage, alors fais-le passer devant tes tours.</p>
  <h3 style="margin-top:12px">La météo</h3><p>${Object.values(WEATHER).map(w => `<b>${w.nm}</b> : ${w.tx.charAt(0).toLowerCase() + w.tx.slice(1)}`).join(' ')} Plus la difficulté est haute, plus elle est fréquente.</p>
  <h3 style="margin-top:12px">Les évolutions</h3><p>Elles se font seulement entre deux vagues, et tu choisis toujours ta carte. Chaque vague repoussée en offre une au canon de ton choix (5 cartes). Un canon qui atteint un palier de victimes en gagne une (4 cartes). Avec des pièces, tu en achètes autant que tu veux tant que tu peux payer (3 cartes à chaque fois). Le prix monte à chaque niveau.</p>
  <h3 style="margin-top:12px">Les combos</h3><p>Une carte dorée se mélange avec ce que le canon a déjà : Feu + Roche donne Lave. La carte montre le résultat avant que tu la prennes.</p>
  <h3 style="margin-top:12px">Les réactions entre tours</h3><p>Certaines tours laissent des flaques : huile, eau, glace, boue, acide, ronces… Quand une autre tour tire dessus avec le bon élément, ça réagit : huile + feu explose, glace + feu fond, eau + foudre électrocute tout le monde.</p>
  <h3 style="margin-top:12px">Les familles de monstres</h3><p>${FAMS.map(f => `<b>${f.nm}</b> : ${f.tx.charAt(0).toLowerCase() + f.tx.slice(1)}`).join(' ')}</p>
  <h3 style="margin-top:12px">Commandes</h3><p>Glisse pour te déplacer, molette ou pincement pour zoomer, flèches aussi. C : canon, U : améliorer la tour choisie, T : améliorer les tours à la suite, Tab : tour suivante, 1 à 5 : choisir une carte, ou une arme sur les cartes à goulots, O : réorienter une arme, R : creuser une rivière, M : menu, F : plein écran, Espace : vague ou pause, Échap : annuler.</p></div>
  <div class="act"><button class="big" id="ok">${started ? 'Retour au jeu' : 'Retour'}</button></div>`);
  $('ok').onclick = back;
}
function grimoire() {
  const T = ['', 'Éléments de base', 'Combos de cartes', 'Grands combos de cartes'];
  open('info', `<h1>Carnet</h1><p>Les réactions entre tours et les combos de cartes que tu as déjà vus, et comment les refaire.</p><div class="box" id="list"><div id="gr"><h3>Réactions entre tours (${found.size} / ${REACT_KEYS.length})</h3>${REACT_KEYS.map(k => found.has(k) ? `<div class="gi rxg" style="--c:${REACT[k].c}"><div><b>${reactNm(k)}</b>${REACT[k].nm.replace(/ !$/, '')} : ${REACT[k].tx}.</div></div>` : `<div class="gi un rxg"><div><b>${ZONE_NM[k.split('+')[0]]} + ?</b>Réaction à découvrir</div></div>`).join('')}${[1, 2, 3].map(n => { const l = ESS_KEYS.filter(k => ESS[k].tier === n); return `<h3>${T[n]} (${l.filter(k => codex.has(k)).length} / ${l.length})</h3>` + l.map(k => { const e = ESS[k]; return codex.has(k) ? `<div class="gi">${I(k)}<div><b>${e.nm}</b>${e.from ? `${ESS[e.from[0]].nm} + ${ESS[e.from[1]].nm}<br>` : ''}${cap1(FORMS[e.form].tag)}. ${essLine(k, PW)}</div></div>` : `<div class="gi un">${I(k)}<div><b>?</b>${n === 1 ? 'Pas encore choisi' : 'Combo à découvrir'}</div></div>`; }).join(''); }).join('')}</div></div><div class="act"><button class="big" id="ok">Retour</button></div>`);
  icons($('gr')); $('ok').onclick = back;
}
function record() { const b = bests(), id = sim.L.id, a = b[id] = b[id] || [0, 0, 0, 0]; a[sim.hard] = Math.max(a[sim.hard] || 0, sim.wave); store.set('best4', b); return `${fr(sim.kills)} monstres abattus, ${fr(sim.leaks)} passés. Record en ${sim.H.nm.toLowerCase()} : vague ${a[sim.hard]}.`; }
function victory() { won = true; autosave(); snd('win'); open('end', `<h1>Château sauvé !</h1><p>${sim.L.name}, difficulté ${sim.H.nm.toLowerCase()}. ${record()}${sim.relances ? ` Vagues relancées : ${sim.relances}.` : ''}</p><div class="act"><button class="big" id="ok">Continuer sans fin</button><button class="big alt" id="other">Affronter une autre horde</button><button class="big alt" id="maps">Autre carte</button></div>`); $('ok').onclick = close; $('other').onclick = () => newHorde(level, sim.hard); $('maps').onclick = leave; }
function defeat() {   // la partie n'est pas perdue : la manche peut être rejouée, même après avoir fermé la page
  const s = sim, d = s.relance(s.reprise()), p = s.pauses.map(q => s.relance(q)), a = p[p.length - 1], loin = p.length > 2 ? p[0] : null, w = s.wave, achats = JSON.stringify([d.towers, d.walls, d.gold]) !== JSON.stringify([s.avant.towers, s.avant.walls, s.avant.gold]); store.set('save3', { sim: d, won, pauses: p });
  open('end', `<h1>Le château est tombé</h1><p>${s.L.name}, vague ${w} : ${s.cur.name.toLowerCase()}. ${record()}</p><p>Tu peux rejouer la vague ${w} : mêmes monstres, mêmes grottes, et le château repart avec ${fr(d.hp)} PV. ${d.towers.length ? 'Tes tours restent en place, même celles posées pendant la vague.' : ''}${d.gold < 0 ? ` Leur prix dépasse l’or que tu avais au lancement : tu repars à ${fr(d.gold)} pièces.` : ''}</p><div class="men"><button class="big" id="redo">Relancer la vague ${w}</button>${achats ? '<button class="big alt" id="undo">Annuler mes derniers achats</button>' : ''}${loin ? `<button class="big alt" id="loin">Reculer à la vague ${loin.wave + 1}</button>` : ''}<button class="big alt" id="again">Recommencer depuis le début</button><button class="big alt" id="maps">Autre carte</button></div>`);
  $('redo').onclick = () => rejoue(d, p); if (achats) $('undo').onclick = () => rejoue(a, p); if (loin) $('loin').onclick = () => rejoue({ ...loin, tries: 0 }, [loin]); $('again').onclick = () => fresh(level, s.hard); $('maps').onclick = leave;
}
function rejoue(s, pauses) { const v = { ...cam }; resume({ sim: s, won, pauses }, () => Object.assign(cam, v)); }
let toastT = 0; function toast(m, sub) { $('toast').textContent = m; if (sub) { const s = document.createElement('small'); s.textContent = sub; $('toast').append(s); } $('toast').style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => $('toast').style.opacity = 0, sub ? 4200 : 1600); }
// Nom de la réaction, affiché à l'endroit où elle se produit
const floats = [];
function combo(e) {
  const neuf = !found.has(e.key); if (neuf) { found.add(e.key); store.set('react', [...found]); }
  if (!neuf && (floats.length > 4 || floats.some(f => f.key === e.key && f.t < 1.4))) return;
  const s = document.createElement('div'); s.className = 'fl' + (neuf ? ' new' : ''); s.style.setProperty('--c', e.c); s.innerHTML = `<b>${e.txt}</b><small>${reactNm(e.key)}${neuf ? ' · nouveau dans ton carnet' : ''}</small>`; $('floats').append(s); floats.push({ e: s, key: e.key, x: e.x, y: e.y, t: 0, T: neuf ? 3 : 1.7, n: floats.filter(f => f.t < 1.2 && Math.hypot(f.x - e.x, f.y - e.y) < 160).length });
}
function floatStep(dt) { for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t += dt; if (f.t > f.T) { f.e.remove(); floats.splice(i, 1); continue; } const x = (f.x - cam.x) * cam.z + VW / 2, y = (f.y - cam.y) * cam.z + VH / 2 - 40 - f.t * 26, k = f.t < .14 ? .5 + f.t * 4.6 : f.t < .26 ? 1.14 - (f.t - .14) * 1.2 : 1; f.e.style.visibility = x < -60 || y < -60 || x > VW + 60 || y > VH + 60 ? 'hidden' : 'visible'; f.w = f.w || f.e.offsetWidth / 2 + 8; f.e.style.transform = `translate(${Math.max(f.w, Math.min(VW - f.w, x))}px,${Math.max(110, Math.min(VH - 90, y)) + f.n * 34}px) translate(-50%,-100%) scale(${k})`; f.e.style.opacity = Math.min(1, (f.T - f.t) * 2.5); } }

// ---------- Infobulles ----------
const T_ = $('tip'); let tipMob = false;
function tip(node, x, y) { tipMob = false; T_.replaceChildren(...node); T_.hidden = false; const r = T_.getBoundingClientRect(); T_.style.transform = `translate(${Math.max(8, Math.min(innerWidth - r.width - 8, x + 16))}px,${Math.max(8, y - r.height - 14 < 8 ? Math.min(innerHeight - r.height - 8, y + 18) : y - r.height - 14)}px)`; }
function noTip() { T_.hidden = true; tipMob = false; }
const nodes = h => { const d = document.createElement('div'); d.innerHTML = h; return [...d.childNodes]; };
const speedNm = v => v < 50 ? 'lent' : v < 75 ? 'moyen' : v < 110 ? 'rapide' : 'très rapide';
const roleTx = { shield: 'Son armure réduit chaque petit coup.', split: 'Éclate en petits quand il meurt.', shaman: 'Soigne les monstres autour de lui.', boss: 'Le chef de la vague.' };
function mobTip(c, w, n, i = -1) {
  const F = FAMS[c >> 3], T = TYPES[c & 7], hp = T.hp * F.hp * w.hp, v = T.spd * F.spd * sim.pace, l = LAYERS[LAY[c >> 3]];
  return nodes(`<h4>${F.un[c & 7]}</h4><span class="ly" style="--c:${l.c};margin:0">${LSVG[LAY[c >> 3]]}${F.nm}, ${l.nm.replace('volants', 'volant')}</span><dl><dt>Points de vie</dt><dd>${i < 0 ? dec(hp) : `${dec(Math.max(0, sim.HP[i]))} / ${dec(sim.MH[i])}`}</dd><dt>PV perdus s’il passe</dt><dd>${T.id === 'boss' ? BOSS_PV : 1}</dd><dt>Vitesse</dt><dd>${Math.round(v)} (${speedNm(v)})</dd>${T.armor ? `<dt>Armure</dt><dd>${T.armor}</dd>` : ''}${n ? `<dt>Dans cette vague</dt><dd>${fr(n)}</dd>` : ''}</dl><p>${roleTx[T.id] ? roleTx[T.id] + ' ' : ''}${F.tx}</p>`);
}
// rivière : w si elle est creusée, sinon ce que propose le bouton
function wallTip(w) {
  const K = WALL, v = w ? w.lvl : 1, f = sim.state === 'build' ? sim.next : sim.cur, hp = f ? f.hp : 1, up = w && sim.wallUp(w), row = (a, b) => `<dt>${a}</dt><dd>${b}</dd>`;
  return nodes(`<h4>${K.lv[v - 1]}</h4><span class="ly" style="--c:${K.c};margin:0">${LSVG.join('')}Détourne deux monstres sur trois</span><dl>${w ? row('Niveau', `${v} / 3`) + row('Longueur', Math.round(w.L)) : row('Prix', `${fr(wallMin())} à ${fr(sim.wallCost(K.len))}`) + row('Déjà creusées', `${sim.walls.length} / ${sim.wallCap()}`) + row('Longueur maximale', K.len)}${v > 1 ? row('Ralentit la horde', `${Math.round(58 * (1 - sim.rage))} %`) + row('Dégâts de la foudre', dec(34 * hp)) + row('Un éclair toutes les', `${dec(K.bolt[v])} s`) : ''}${v > 2 ? row('Dévore un monstre toutes les', `${dec(K.bite)} s`) : ''}${v > 1 ? row('Monstres tués', fr(w.kills)) : ''}${up ? row(`Prix du niveau ${v + 1}`, fr(up)) : ''}</dl><p>${w && v > 1 ? K.up[v - 1] : K.tx}</p>${w ? '' : `<p>Niveau 2 : ${K.up[1]}<br>Niveau 3 : ${K.up[2]}</p>`}`);
}
function caveTip(i) {   // ce qui va sortir de cette grotte, ou ce qui reste à en sortir
  const b = sim.state === 'build', m = {}; for (const c of b ? sim.next.q : sim.queue) if (c >> 8 === i) m[c & 255] = (m[c & 255] || 0) + 1;
  const l = Object.entries(m).sort((a, b) => b[1] - a[1]), out = nodes(`<h4>${b ? 'Va sortir ici' : 'Reste à sortir ici'}</h4>`); for (const [c, k] of l) { const d = document.createElement('div'); d.className = 'q'; d.append(mobs(+c), ...nodes(`<span>${FAMS[c >> 3].un[c & 7]}</span><b>${fr(k)}</b>`)); out.push(d); } return out;
}
// souris immobile sur un monstre ou un obstacle de la carte
let hovT = 0, hovX = -1, hovY = -1;
function hoverMob(dt) {
  if (!mouse || modal || buy || wallK !== null || ptr.size) { if (tipMob) noTip(); hovT = 0; return; } if (Math.hypot(mouse.x - hovX, mouse.y - hovY) > 5) { hovX = mouse.x; hovY = mouse.y; hovT = 0; if (tipMob) noTip(); return; }
  hovT += dt; if (hovT < .3 || !T_.hidden && !tipMob) return; const p = toWorld(mouse.x, mouse.y); let b = -1, bd = 1; for (let i = 0; i < sim.n; i++) { const r = Math.max(9 / cam.z, sim.R[i] * 2.4), y = sim.Y[i] - (LAY[sim.FM[i]] === 1 ? 40 + sim.R[i] * 4 : sim.R[i] * 2), d = ((sim.X[i] - p.x) ** 2 + (y - p.y) ** 2) / (r * r); if (d < bd) { bd = d; b = i; } }
  const w = b < 0 ? wallUnder(p) : null; if (b < 0 && !w) { if (tipMob) noTip(); return; } const r = gl.getBoundingClientRect(); tip(w ? wallTip(w) : mobTip(sim.TY[b] + 8 * sim.FM[b], sim.cur, 0, b), mouse.x + r.left, mouse.y + r.top); tipMob = true;
}

// ---------- Partie ----------
// Numéro de la horde par carte et difficulté : elle ne change que si le joueur en demande une autre
const hordeOf = (id, h) => (store.get('hordes', {})[id] || [])[h] || 1;
function newHorde(i, h) { const s = store.get('hordes', {}), id = LEVELS[i].id, a = s[id] = s[id] || [1, 1, 1, 1]; a[h] = (a[h] || 1) + 1; store.set('hordes', s); fresh(i, h); }
let started = false;
function leave() { started = false; title(); }
function load(i, h, then, hd) {   // la carte est dessinée après l'affichage du message d'attente
  level = i; store.set('level', i); open('load', `<h1>${LEVELS[i].name}</h1><p>On dessine la carte…</p>`);
  setTimeout(() => {
    sim = new Sim({ level: LEVELS[i], hard: h, horde: hd || hordeOf(LEVELS[i].id, h), seen, deck: makeDeck(Math.random, store.get('styles', {})) }); R.setMap(MAP); R.forget(); miniBase(); for (const f of floats) f.e.remove(); floats.length = 0; bossC = -1;
    ui.sel = ui.ghost = ui.wall = ui.paths = wallK = wallA = vise = null; arme = 'canon'; buy = false; won = false; paused = false; $('pause').classList.remove('on'); ui.hot = null; deal = null; evoKey = '?'; chain = null; sideKey = hudKey = '';
    $('caves').innerHTML = CAVES.map(() => '<span class="cave"></span>').join(''); [...$('caves').children].forEach((e, i) => { e.onpointerenter = v => tip(caveTip(i), v.clientX, v.clientY); e.onpointerleave = noTip; }); $('gates').innerHTML = GATES.map(() => '<span class="gate"></span>').join(''); started = true; document.body.classList.add('play'); resize(); startCam(); close(); if (then) then(); hud(); panel(true);
  }, 40);
}
// on retient la partie où chaque style a servi : la suivante propose les autres d'abord, puis les mêmes dans d'autres couleurs
function usedStyle(sty) { const h = store.get('styles', {}); h[sty] = [store.get('partie', 1), ((h[sty] || [0, 0])[1] || 0) + 1]; store.set('styles', h); }
function fresh(i, h = hard) { store.set('partie', store.get('partie', 0) + 1); store.del('save3'); load(i, h); }
function resume(s, then) { load(Math.max(0, LEVELS.findIndex(l => l.id === s.sim.level)), s.sim.hard ?? 1, () => { sim.load(JSON.parse(JSON.stringify(s.sim))); if (s.pauses) { sim.pauses = s.pauses; sim.avant = s.pauses[s.pauses.length - 1]; } won = !!s.won; R.forget(); if (then) then(); }, s.sim.horde); }
function autosave() { if (started && sim && sim.state !== 'over') store.set('save3', { sim: sim.state === 'build' ? sim.save() : sim.reprise(), won, pauses: sim.pauses }); }
function startWave() { if (modal || !sim) return; if (sim.state === 'build' && sim.evo && sim.towers.length) { buy = false; wallK = wallA = vise = null; snd('no'); $('evo').classList.remove('bump'); void $('evo').offsetWidth; $('evo').classList.add('bump'); return toast('Choisis d’abord un canon à faire évoluer'); } if (!sim.startWave()) return; ui.paths = null; noTip(); snd('wave'); { const neuf = sim.cur.fams.filter(f => !met.has(f)); if (neuf.length) { for (const f of neuf) met.add(f); store.set('fams', [...met]); } toast(`Vague ${sim.wave} : ${sim.cur.name}`, neuf.length ? neuf.slice(0, 2).map(f => `${FAMS[f].nm} : ${FAMS[f].tx}`).join(' ') : ''); } buy = false; vise = null; panel(); }
function audio() { Son.start(); }

// ---------- Saisie ----------
const loc = e => { const r = gl.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const ptr = new Map(); let moved = 0, pinch = 0;
gl.addEventListener('pointerdown', e => {
  if (!sim) return; audio(); if (e.button === 2) { if (wallA) wallA = null; else if (vise) { if (vise.t) ui.sel = vise.t; vise = null; } else { buy = false; wallK = null; } panel(true); return; }
  gl.setPointerCapture(e.pointerId); const [x, y] = loc(e); ptr.set(e.pointerId, { x, y }); mouse = { x, y }; if (ptr.size === 1) { moved = 0; if (wallK !== null && !wallA) { const q = toWorld(x, y); if (!sim.wallStart(q.x, q.y)) wallA = { x: q.x, y: q.y, sx: x, sy: y, neuf: true }; } } else { moved = 99; pinch = 0; if (wallA && wallA.neuf) wallA = null; }
});
gl.addEventListener('pointermove', e => {
  if (!sim) return; const [x, y] = loc(e), p = ptr.get(e.pointerId); mouse = { x, y }; if (vise && ptr.size < 2) aimAt(toWorld(x, y)); if (!p) return;
  if (ptr.size === 1) { moved += Math.hypot(x - p.x, y - p.y); if (moved > 6 && !(wallA && wallA.neuf) && !vise) { gl.classList.add('drag'); cam.x -= (x - p.x) / cam.z; cam.y -= (y - p.y) / cam.z; clampCam(); } }
  p.x = x; p.y = y;
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; if (pinch) { cam.x -= (mx - pinch.x) / cam.z; cam.y -= (my - pinch.y) / cam.z; zoomAt(d / pinch.d, mx, my); } pinch = { d, x: mx, y: my }; }
});
const lift = e => { const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); pinch = 0; gl.classList.remove('drag'); if (e.pointerType !== 'mouse') mouse = null; return p; };
gl.addEventListener('pointercancel', lift); gl.addEventListener('pointerleave', e => { if (!ptr.size) mouse = null; }); gl.addEventListener('contextmenu', e => e.preventDefault());
gl.addEventListener('pointerup', e => {
  const had = lift(e); if (!had || modal || e.button) return; const p = toWorld(...loc(e));
  // rivière et nuage : on clique le départ puis l'arrivée, ou on glisse de l'un à l'autre
  if (wallA) { const [x, y] = loc(e), a = wallA; if (a.neuf && Math.hypot(x - a.sx, y - a.sy) < 14) { a.neuf = false; snd('shot'); return; } if (a.neuf || moved <= 6) setWall(sim.wallLine(a.x, a.y, p.x, p.y), e.shiftKey); return; }
  if (vise) { if (moved < 90) { aimAt(p); aimDone(e.shiftKey); } return; }
  if (moved > 6) return;
  if (wallK !== null) { snd('no'); toast(sim.wallStart(p.x, p.y)); return; }
  const pose = buy && sim.snap(p.x, p.y, tenu && tenu.pose); if (pose) { p.x = pose.x; p.y = pose.y; }   // aimantée à la place libre la plus proche
  if (buy && sim.L.cap) {
    const no = sim.gold < price() ? 'Pas assez d’or' : sim.canPlace(p.x, p.y) ? '' : sim.full() ? `Limite atteinte : ${sim.L.cap} tourelles` : CAVES.some(c => Math.hypot(c.x - p.x, c.y - p.y) < MAP.safe) ? 'Trop près d’une grotte' : bil(SDF, p.x, p.y) > -6 ? 'Pose-la en hauteur, sur la roche' : 'Impossible de construire ici'; if (no) { snd('no'); toast(no); return; }
    vise = { x: p.x, y: p.y, dir: sim.face(p.x, p.y, tenu ? tenu.dir : undefined) }; if (oriented(arme)) { snd('shot'); panel(true); } else aimDone(e.shiftKey); return;
  }
  if (buy) { const t = sim.place(p.x, p.y); if (!t) { snd('no'); toast(sim.gold < sim.cost() ? 'Pas assez d’or' : CAVES.some(c => Math.hypot(c.x - p.x, c.y - p.y) < MAP.safe) ? 'Trop près d’une grotte' : bil(SDF, p.x, p.y) > 0 ? 'Pose-la en hauteur, sur une terrasse' : 'Pas assez de place ici'); return; } snd('buy'); if (!e.shiftKey || sim.gold < sim.cost()) buy = false; panel(true); autosave(); return; }
  let b = null, bd = 1; for (const t of sim.towers) { const d0 = ((t.x - p.x) ** 2 + (t.y - p.y) ** 2) / Math.max(30, 24 / cam.z, cannonFoot(t) * 1.4) ** 2, z = towerSize(t), g = cannonGrow(t), on = Math.abs(t.x - p.x) < z.w * g * .36 && p.y < t.y && p.y > t.y - z.h * g * .92 ? .9 : 2; for (const d of [d0, on]) if (d < bd) { bd = d; b = t; } } ui.sel = b; ui.wall = null; if (!b) ui.wall = wallUnder(p); panel(); if (b) { side.scrollTop = 0; if (sim.can(b, 'vague')) cards(b, 'vague'); else if (sim.can(b, 'victimes')) cards(b, 'victimes'); }
});
gl.addEventListener('wheel', e => { e.preventDefault(); if (sim) zoomAt(Math.exp(-Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode ? 30 : 1))) * .0016), ...loc(e)); }, { passive: false });
const held = new Set();
addEventListener('keyup', e => held.delete(e.key)); addEventListener('blur', () => held.clear());
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (k === 'escape' && !$('mix').hidden) return mixer(false); if (k === 'f') return void full(); if (modal === 'info' && k === 'escape') return back(); if (modal === 'cards') { const n = /^(Digit|Numpad)([1-5])$/.exec(e.code); if (k === 'escape') { chain = null; close(); } else if (n) take(n[2] - 1); return; } if (modal || !sim) return;
  if (k.startsWith('arrow')) { e.preventDefault(); held.add(e.key); }
  else if (k === 'c') toggleBuy(); else if (k === 'm') gameMenu(); else if (k === 't') startChain(); else if (k === 'tab') { e.preventDefault(); step(e.shiftKey ? -1 : 1); } else if (k === 'o') turnSel(); else if (sim.L.cap && /^(Digit|Numpad)[1-5]$/.test(e.code)) pick(AK[e.code.slice(-1) - 1]); else if (k === 'r' || /^(Digit|Numpad)1$/.test(e.code)) { vise = null; toggleWall(); } else if (k === 'escape') { if (wallA) wallA = null; else if (vise) { if (vise.t) ui.sel = vise.t; vise = null; } else buy = false, wallK = ui.sel = ui.wall = null; panel(true); } else if (k === ' ') { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); sim.state === 'build' ? startWave() : togglePause(); }
  else if (k === 'u') up(); else if (k === 'delete') sell(); else if (k === '+' || k === '=') zoomAt(1.2, VW / 2, VH / 2); else if (k === '-') zoomAt(1 / 1.2, VW / 2, VH / 2);
});
function togglePause() { paused = !paused; $('pause').classList.toggle('on', paused); if (paused) toast('Pause'); }
$('pause').onclick = togglePause; $('spd').onclick = () => { speed = speed % 3 + 1; $('spd').textContent = 'x' + speed; $('spd').classList.toggle('on', speed > 1); };
// le bouton Son ouvre la table de mixage, sans arrêter la partie
const mute = () => { $('snd').style.opacity = muted ? .55 : 1; $('snd').style.textDecoration = muted ? 'line-through' : 'none'; const c = $('mix').querySelector('.cut'); if (c) { c.textContent = muted ? 'Remettre le son' : 'Couper tout le son'; c.classList.toggle('on', muted); } }; $('snd').style.fontSize = '14px';
const mixer = on => { const m = $('mix'); m.hidden = !on; $('snd').setAttribute('aria-expanded', on); $('snd').classList.toggle('on', on); if (on) { audio(); m.innerHTML = `${volRow()}<button class="sm cut"></button>`; volOn(m); m.querySelector('.cut').onclick = () => { muted = !muted; store.set('mute', muted); audio(); Son.mute(muted); mute(); }; mute(); } };
$('snd').onclick = () => mixer($('mix').hidden); mute(); addEventListener('pointerdown', e => { if (!$('mix').hidden && !e.target.closest('#mix,#snd')) mixer(false); }, true);
// Plein écran : seulement le jeu, sans rien autour
const canFull = !!document.documentElement.requestFullscreen;
async function full() { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch { toast('Plein écran bloqué ici : ouvre le lien dans ton navigateur, puis F11'); } }
$('full').onclick = full; document.addEventListener('fullscreenchange', () => $('full').classList.toggle('on', !!document.fullscreenElement));
$('menu').onclick = () => { if (!modal && sim) gameMenu(); }; $('start').onclick = startWave;

// ---------- Affichage ----------
let hudKey = '', bossC = -1;
function hud() {
  if (!sim) return;
  $('hp').textContent = fr(Math.ceil(sim.hp)) + ' / ' + sim.maxHp; $('gold').textContent = fr(sim.gold);
  $('cnt').textContent = fr(sim.n + (sim.state === 'wave' && sim.H.info ? sim.queue.length : 0)) + ' monstres'; $('cnt').hidden = sim.state !== 'wave';
  { const b = $('dig'), c = wallMin(), n = sim.walls.length, m = sim.wallCap(); b.querySelector('small').textContent = n >= m ? 'Complet' : 'dès ' + fr(c); b.querySelector('em').textContent = `${n}/${m}`; b.classList.toggle('no', sim.gold < c || n >= m); b.classList.toggle('on', wallK !== null); }
  const sk = sim.wx, X = $('wx'); X.hidden = !sk; if (sk) { const W = WEATHER[sk.k]; if (X.dataset.k !== sk.k) { X.dataset.k = sk.k; X.style.setProperty('--c', W.c); X.innerHTML = `<div>${W.nm} <span></span><small>${W.tx}</small></div>`; } X.querySelector('span').textContent = Math.max(0, Math.ceil(sk.T - sk.t)) + ' s'; }
  { const l = sim.state === 'build' ? sim.next.out : sim.left; [...$('caves').children].forEach((e, i) => { const a = l[i], n = a[0] + a[1] + a[2], h = n ? `<b>${fr(n)}</b>${layHTML(a)}` : ''; e.hidden = !n || !sim.H.info; if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; } }); }
  let bi = -1; for (let i = 0; i < sim.n; i++) if (sim.TY[i] === 6 && (bi < 0 || sim.HP[i] > sim.HP[bi])) bi = i; $('boss').hidden = bi < 0; if (bi >= 0) { $('boss').firstElementChild.style.width = sim.HP[bi] / sim.MH[bi] * 100 + '%'; if (bossC !== sim.FM[bi]) { bossC = sim.FM[bi]; $('boss').lastElementChild.textContent = FAMS[bossC].un[6]; } }
  const key = sim.state + sim.wave; if (key !== hudKey) {
    hudKey = key; const b = sim.state === 'build', n = sim.next, w = b ? n : sim.cur; $('wave').textContent = `Vague ${Math.max(1, b ? sim.wave + 1 : sim.wave)}` + (won ? '' : ` / ${sim.winWave}`); $('start').hidden = !b; $('next').hidden = !b && !sim.H.info;
    $('gates').hidden = sim.H.info < 2; [...$('gates').children].forEach((g, i) => { g.textContent = Math.round(w.gates[i] * 100) + ' %'; });
    if (b && !sim.H.info) $('next').innerHTML = `<b class="t">Vague ${n.w} : inconnue</b><span class="tot">Horde n° ${sim.horde}, la même à chaque essai</span>`;
    else { const n = w, T = [0, 1, 2].map(l => n.out.reduce((a, o) => a + o[l], 0)); $('next').innerHTML = `<b class="t">${n.name}</b><span class="tot"><b>${fr(T[0] + T[1] + T[2])}</b> monstres ${layHTML(T)}</span>${n.wx ? `<span class="fc" style="--c:${WEATHER[n.wx].c}">Météo annoncée : ${WEATHER[n.wx].nm.toLowerCase()}</span>` : ''}`; const l = Object.entries(n.mix).sort((a, b) => ((b[0] & 7) === 6) - ((a[0] & 7) === 6) || b[1] - a[1]); for (const [c, k] of l.slice(0, 8)) { const s = document.createElement('span'); s.dataset.c = c; s.onpointerenter = e => tip(mobTip(+c, w, k), e.clientX, e.clientY); s.onpointerleave = noTip; if ((c & 7) === 6) s.className = 'bs'; s.append(mobs(+c), fr(k)); $('next').append(s); } if (l.length > 8) { const s = document.createElement('span'); s.textContent = `+ ${l.length - 8} autres`; $('next').append(s); } }
  }
}
// le cadran du jour : le soleil puis la lune traversent le ciel
function dial() { const S = R.sun, J = $('jour'); if (!S) return; const p = S.p, day = p < .64, u = day ? p / .64 : (p - .64) / .36, a = Math.PI * (1 - u), k = J.firstElementChild; k.style.transform = `translate(${23 + Math.cos(a) * 17}px,${24 - Math.sin(a) * 18}px)`; J.classList.toggle('nuit', !day); J.style.setProperty('--h', S.gold.toFixed(2)); J.title = !day ? 'Nuit' : p < .1 ? 'Aube' : p < .28 ? 'Matin' : p < .4 ? 'Midi' : p < .54 ? 'Après-midi' : 'Soir'; }
function badges() {   // les pourcentages suivent leur porte ; hors champ, ils restent collés au bord
  const l = $('gates').children; for (let i = 0; i < l.length; i++) { const g = GATES[i], ox = MAP.ring ? Math.cos(g.a) * 62 : -72, oy = MAP.ring ? Math.sin(g.a) * 46 : 0, x = (g.x + ox - cam.x) * cam.z + VW / 2, y = (g.y + oy - cam.y) * cam.z + VH / 2, cx = Math.max(30, Math.min(VW - 30, x)), cy = Math.max(76, Math.min(VH - 96, y)); l[i].style.opacity = x === cx && y === cy ? 1 : .6; l[i].style.transform = `translate(${cx}px,${cy}px) translate(-50%,-50%)`; }
  const k = $('caves').children; for (let i = 0; i < k.length; i++) { const c = CAVES[i], x = (c.x + c.dx * 95 - cam.x) * cam.z + VW / 2, y = (c.y + (c.dy ? c.dy * 110 : -92) - cam.y) * cam.z + VH / 2, cx = Math.max(88, Math.min(VW - 88, x)), cy = Math.max(100, Math.min(VH - 150, y)); k[i].style.opacity = x === cx && y === cy ? 1 : .72; k[i].style.transform = `translate(${cx}px,${cy}px) translate(-50%,-50%)`; }
}
// L'aperçu suit le pointeur. Quand la place permise est à côté, il s'y décale en douceur : c'est l'écart avec le pointeur qui glisse, donc aucun retard en terrain libre.
let tenu = null;
function apercu(m, rd) {
  const pose = sim.snap(m.x, m.y, tenu && tenu.pose), q = pose || m, k = tenu ? 1 - Math.exp(-rd * 16) : 1, t = tenu || (tenu = { ex: 0, ey: 0, room: 0 }), room = pose ? roomDoux(q.x, q.y) : t.room || 60;
  t.pose = pose; t.ex += (q.x - m.x - t.ex) * k; t.ey += (q.y - m.y - t.ey) * k; t.room = t.room ? t.room + (room - t.room) * k * .5 : room; return { x: m.x + t.ex, y: m.y + t.ey, ok: !!pose, room: t.room, pose };
}
// aperçu d'une arme : sa portée, ou tout ce que son rayon et ses flammes vont balayer
function armeGhost(m) {
  const v = vise, t = v && v.t, k = t ? t.arme : arme, A = ARMES[k], F = FORMS[A.form || 'boulet'], S = t ? t.st : null, x = v ? v.x : m.x, y = v ? v.y : m.y, r = S ? S.range : F.range, g = { cannon: !t, arme: k, x, y, r, min: F.min, ok: v ? sim.aimOk(x, y, k, v.dir) : !!m.ok, room: v ? 0 : m.room }; if (!F.fix || !v && !g.ok) return g;
  g.dir = v ? v.dir : sim.face(x, y, tenu ? tenu.dir : undefined); if (!v && tenu) tenu.dir = g.dir; if (S) g.st = S; if (F.kind === 'laser') g.rays = S ? sim.beams({ ...t, dir: g.dir }) : [rayon(MAP, x, y, g.dir, r, F.reb)].filter(Boolean); return g;
}
let lt = performance.now(), acc = 0, hb = 0;
// Mesure la durée moyenne d'une image par tranches d'une seconde et demie (au moins 2 images), et baisse la qualité si ça rame.
// Si baisser ne change rien autour de 30 images par seconde, c'est l'écran qui est limité (économie d'énergie) : on remonte et on n'y touche plus.
function cadence(now) {
  if (document.hidden || hb < 2 || !mt || now - mt > 20000) { mt = now; mn = 0; return; }
  const d = now - mt; if (++mn < 2 || d < 1500) return; const m = d / mn; mt = now; mn = 0; if (mc || m < 27) return;
  if (gfx === 'auto' && mp && m < 36 && m > mp * .92 && gfxA > 0) { mc = true; gfxA--; } else if (gfx === 'auto' && gfxA < 3) { mp = m; gfxA = m > 150 ? 3 : gfxA + 1; } else if (gfxNow() === 'legere' && fine > .6) { fine -= .13; resize(); return; } else return;
  store.set('gfxA', gfxA); resize();
}
function frame(now) {
  requestAnimationFrame(frame); const rd = Math.min(.05, Math.max(0, (now - lt) / 1000)); lt = now; if (!sim || !started) return;
  const run = !modal && !paused; cadence(now);
  if (run) {
    acc += rd * speed; const t0 = performance.now(), was = sim.state; while (acc >= DT / 2) { sim.half(); acc -= DT / 2; if (sim.state !== was) break; if (performance.now() - t0 > 12) { acc = 0; break; } }
    if (was === 'wave' && sim.state === 'build') { record(); autosave(); panel(true); if (sim.wave >= sim.winWave && !won) victory(); } if (sim.state === 'over' && modal !== 'end') defeat();
  }
  if (held.size && !modal) { const v = 900 * rd / cam.z; cam.x += (held.has('ArrowRight') - held.has('ArrowLeft')) * v; cam.y += (held.has('ArrowDown') - held.has('ArrowUp')) * v; clampCam(); }
  evoBar(); markStep(); floatStep(run ? rd : 0);
  let m = mouse && toWorld(mouse.x, mouse.y); if (m && buy && !vise) m = apercu(m, rd); else tenu = null; ui.placing = buy && !vise;
  ui.ghost = vise || m && buy && sim.L.cap ? armeGhost(m) : m && buy ? { cannon: true, x: m.x, y: m.y, r: FORMS.boulet.range * (canBuildAt(m.x, m.y) && highAt(m.x, m.y) ? 1.18 : 1), ok: m.ok, room: m.room } : m && wallK !== null ? wallA && !(wallA.neuf && Math.hypot(mouse.x - wallA.sx, mouse.y - wallA.sy) < 14) ? { start: 1, plan: sim.wallLine(wallA.x, wallA.y, m.x, m.y) } : { start: 0, x: m.x, y: m.y, why: sim.wallStart(m.x, m.y) } : null; if (ui.ghost && ui.ghost.why !== undefined) ui.ghost.ok = !ui.ghost.why; traceTag(ui.ghost); ui.sdt = run ? rd * speed : 0;
  stage.classList.toggle('placing', buy || !!vise || wallK !== null); sounds(); R.cam = { x: cam.x, y: cam.y, z: cam.z * gl.width / VW }; Son.frame(sim, cam, VW, VH, R.sun, R.ground.look, run); R.consume(sim); R.draw(sim, run ? rd * Math.min(speed, 2) : 0, ui); badges();
  if (hb % 30 === 0) ui.paths = sim.state === 'build' && sim.H.info > 1 ? findPaths() : null;
  if (++hb % 6 === 0) { hud(); panel(); hoverMob(rd * 6); } if (hb % 8 === 0) { miniDraw(); dial(); }
}
window.__orcs = { get sim() { return sim; }, get R() { return R; }, cam, fresh, startWave, close, cards, take, toWorld, clamp: clampCam, gfx: setGfx, codex };
const oops = e => { console.error(e); open('end', '<h1>Impossible de lancer le jeu</h1><p></p>'); $('dlg').querySelector('p').textContent = /^image /.test(e.message) ? 'Une image n’a pas pu être chargée. Recharge la page pour réessayer.' : 'Ce navigateur ne propose pas WebGL2. Essaie une version récente de Chrome, Edge, Firefox ou Safari.'; };
(async () => {
  open('load', '<h1>Marée d\'orcs</h1><p>Les armées se rassemblent…</p><div class="bar ld"><i></i></div>');
  try { resize(); await loadAll(['monstres', 'decor', 'grass', 'dirt', 'dirt_n', 'gravier', 'gravier_n', 'falaise', 'vigne', 't_base_1', 'nature', 'nature_n'], u => { const b = $('dlg').querySelector('.ld i'); if (b) b.style.width = u * 100 + '%'; }); R = new Renderer(gl); resize(); $('dig').prepend(wallIcon(1, 112)); title(); requestAnimationFrame(frame); }
  catch (e) { oops(e); }
})();
}

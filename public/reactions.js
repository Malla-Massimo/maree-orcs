// Réactions entre tourelles : une flaque au sol rencontre un élément (tir, autre flaque, sort du joueur) et il se passe quelque chose.
// Clé : flaque + élément. nm = texte affiché, tx = explication pour le carnet, do = effet. P = puissance, z = la flaque.
'use strict';
const NAT_OF = { feu: 'feu', foudre: 'foudre', glace: 'glace', eau: 'eau', vent: 'vent', roche: 'roche', metal: 'roche', huile: 'huile' };
// ce qu'une flaque ou un sort apporte à la flaque voisine
const NAT_ZONE = { fire: 'feu', lava: 'feu', firenado: 'feu', ice: 'glace', water: 'eau', wave: 'eau', tornado: 'vent' };
const NAT_NM = { feu: 'feu', foudre: 'foudre', glace: 'glace', eau: 'eau', vent: 'vent', roche: 'choc', huile: 'huile' };
const ZONE_NM = { oil: 'Huile', ice: 'Glace', water: 'Eau', mud: 'Boue', acid: 'Acide', spore: 'Spores', thorn: 'Ronces', fire: 'Flammes', lava: 'Lave', vortex: 'Vortex', tornado: 'Tornade', rad: 'Radiations' };
const boomR = (nm, tx, c, k, m, after) => ({ nm, tx, c, do(G, z, t, P) { G.explode(z.x, z.y, z.r * m, P * k, t, 2, 260, c); G.fx.push({ k: 'geyser', x: z.x, y: z.y, r: z.r * .8, c }); z.life = 0; if (after) G.zone(after, z.x, z.y, Math.min(62, z.r * 1.05), 3.5, P * .3, t, 2, c); } });
const steamR = { nm: 'Vapeur brûlante !', tx: 'un geyser projette et assomme tout le monde', c: '#eaf6fb', do(G, z, t, P) { G.blast(z.x, z.y, z.r * 1.35, P * 1.3, t, 230, .7); G.fx.push({ k: 'geyser', x: z.x, y: z.y, r: z.r * 1.2, c: '#eaf6fb' }); z.life = 0; } };
const statueR = (nm, tx, c) => ({ nm, tx, c, do(G, z, t, P) { G.near(z.x, z.y, z.r * 1.2, j => { G.stun(j, 2.4); if (G.TY[j] !== 6 && G.FM[j] !== DRAGON) G.PE[j] = Math.max(G.PE[j], 2.4); G.hurt(j, P * .8, t, 2); }); G.fx.push({ k: 'ring', x: z.x, y: z.y, r: z.r * 1.2, c, a: 1 }); z.life = 0; } });
const REACT = {
  'oil+feu': boomR('Explosion d’huile !', 'l’huile s’embrase et explose, puis le sol brûle', '#ff8a1f', 3.6, 1.55, 'fire'),
  'oil+foudre': boomR('Court-circuit !', 'l’étincelle fait exploser l’huile', '#ffd23a', 3.4, 1.5, 'fire'),
  'oil+vent': { nm: 'Huile vaporisée', tx: 'le vent étale la flaque', c: '#8a7a5a', do(G, z) { z.r = Math.min(95, z.r * 1.5); z.life = Math.min(z.T, z.life + 3); z.rx = 9; } },
  'oil+glace': { nm: 'Verglas noir', tx: 'l’huile gèle : tout le monde glisse en arrière', c: '#9ab8d8', do(G, z, t, P) { G.slide(z, 190, P * .5, t); z.k = 'ice'; z.c = '#8fa8c8'; z.life = z.T = 4; } },
  'ice+feu': { nm: 'Dégel brutal !', tx: 'la glace fond, la vapeur assomme et il reste une mare', c: '#ffc0a0', do(G, z, t, P) { steamR.do(G, z, t, P * 1.25); G.zone('water', z.x, z.y, Math.min(85, z.r * 1.25), 4.5, P * .15, t, 2, '#5ab4ff'); } },
  'ice+foudre': { nm: 'Glace conductrice !', tx: 'l’éclair court dans toute la glace', c: '#c8f0ff', do(G, z, t, P) { G.arcs(z, t, P * 1.7, .8); z.rx = 1.5; } },
  'ice+roche': { nm: 'Banquise brisée !', tx: 'la glace vole en éclats tranchants', c: '#d8f6ff', do(G, z, t, P) { G.shardsAt(z.x, z.y, 14, P * 1.1, t, '#d8f6ff'); G.explode(z.x, z.y, z.r, P * 1.6, t, 2, 60, '#bfeaff'); z.life = 0; } },
  'water+foudre': { nm: 'Électrocution !', tx: 'tout ce qui a les pieds dans l’eau est foudroyé', c: '#ffee6a', do(G, z, t, P) { G.arcs(z, t, P * 2.2, 1.1); z.rx = 1.6; } },
  'water+glace': { nm: 'Patinoire !', tx: 'la mare gèle avec ceux qui sont dedans', c: '#bfeeff', do(G, z, t, P) { G.near(z.x, z.y, z.r * 1.15, j => { G.slow(j, 3); G.stun(j, 1.3); G.hurt(j, P * .6, t, 2); }); G.fx.push({ k: 'ring', x: z.x, y: z.y, r: z.r * 1.3, c: '#c9f3ff', a: 1, frost: 1 }); z.k = 'ice'; z.c = '#c9f3ff'; z.r = Math.min(90, z.r * 1.2); z.life = z.T = 4.5; z.rx = 1; } },
  'water+feu': steamR,
  'mud+feu': statueR('Terre cuite !', 'la boue cuit et change la foule en statues', '#d88a4a'),
  'mud+foudre': { nm: 'Boue électrique', tx: 'la boue conduit la foudre', c: '#ffe27a', do(G, z, t, P) { G.arcs(z, t, P * 1.5, 1); z.rx = 1.8; } },
  'mud+glace': statueR('Boue gelée !', 'la boue fige la foule sur place', '#a8c0d0'),
  'acid+feu': boomR('Nuage toxique !', 'l’acide s’enflamme et laisse un gaz mortel', '#b8f03a', 2.6, 1.4, 'spore'),
  'acid+eau': { nm: 'Pluie acide', tx: 'l’eau étale l’acide', c: '#c6ee5a', do(G, z) { z.r = Math.min(95, z.r * 1.5); z.dps *= 1.3; z.life = Math.min(z.T + 2, z.life + 3); z.rx = 3; } },
  'acid+foudre': boomR('Pile géante !', 'l’acide chargé éclate', '#e6ff5a', 2.6, 1.35),
  'spore+feu': boomR('Coup de poussière !', 'les spores explosent en l’air', '#ffb03a', 3, 1.6, 'fire'),
  'spore+vent': { nm: 'Vent de peste', tx: 'le nuage grossit et part avec le vent', c: '#b4c94a', do(G, z) { z.r = Math.min(90, z.r * 1.45); z.life = z.T; z.dps *= 1.3; const [x, y] = G.back(z.x, z.y); z.vx = x * 38; z.vy = y * 38; z.rx = 9; } },
  'thorn+feu': { nm: 'Feu de broussailles !', tx: 'les ronces brûlent longtemps et fort', c: '#ff7a2a', do(G, z, t, P) { z.k = 'fire'; z.c = '#ff7a1f'; z.r = Math.min(80, z.r * 1.35); z.life = z.T = 5; z.dps = P * .55; z.rx = 1; G.explode(z.x, z.y, z.r, P * 1.2, t, 2, 80, '#ff9a3c'); } },
  'thorn+eau': { nm: 'Jungle folle', tx: 'arrosées, les ronces poussent d’un coup', c: '#6fd04a', do(G, z) { z.r = Math.min(90, z.r * 1.45); z.dps *= 1.6; z.life = z.T = 6; z.rx = 9; } },
  'fire+vent': { nm: 'Tornade de feu !', tx: 'le vent soulève les flammes', c: '#ff9a3c', do(G, z, t, P) { const [x, y] = G.back(z.x, z.y); z.k = 'firenado'; z.c = '#ff8f2a'; z.vx = x * 55; z.vy = y * 55; z.dps = Math.max(z.dps, P * .4); z.r = Math.max(46, z.r); z.life = z.T = 3.6; } },
  'fire+eau': steamR,
  'fire+huile': boomR('Retour de flamme !', 'l’huile versée sur le feu explose', '#ff8a1f', 3.2, 1.5, 'fire'),
  'lava+eau': statueR('Obsidienne !', 'la lave durcit d’un coup et emprisonne la foule', '#6a5a8a'),
  'lava+glace': statueR('Obsidienne !', 'la lave durcit d’un coup et emprisonne la foule', '#6a5a8a'),
  'vortex+feu': boomR('Trou noir ardent !', 'le vortex avale le feu puis éclate', '#c05aff', 3, 1.5),
  'vortex+foudre': boomR('Implosion !', 'le vortex surchargé éclate', '#9a7aff', 2.8, 1.5),
  'tornado+feu': { nm: 'Tornade de feu !', tx: 'le vent soulève les flammes', c: '#ff9a3c', do(G, z, t, P) { z.k = 'firenado'; z.c = '#ff8f2a'; z.dps = Math.max(z.dps, P * .4); z.life = z.T = 3.6; } },
  'tornado+foudre': { nm: 'Orage !', tx: 'la tornade crache des éclairs', c: '#fff08a', do(G, z, t, P) { G.arcs(z, t, P * 1.6, .5, 1.8); z.rx = .8; } },
  'tornado+glace': { nm: 'Blizzard !', tx: 'la tornade gèle tout sur son passage', c: '#dff6ff', do(G, z, t, P) { G.near(z.x, z.y, z.r * 2, j => { G.slow(j, 2.5); G.hurt(j, P * .7, t, 2); }); G.fx.push({ k: 'ring', x: z.x, y: z.y, r: z.r * 2, c: '#dff6ff', a: 1, frost: 1 }); z.rx = 1; } },
  'rad+feu': boomR('Réaction en chaîne !', 'la zone radioactive saute', '#a8ff4a', 4, 1.7),
  'rad+foudre': boomR('Réaction en chaîne !', 'la zone radioactive saute', '#a8ff4a', 4, 1.7),
};
const REACT_KEYS = Object.keys(REACT);
if (typeof module !== 'undefined') module.exports = { NAT_OF, NAT_ZONE, NAT_NM, ZONE_NM, REACT, REACT_KEYS };

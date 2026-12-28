// Éléments, combos et cartes d'évolution des canons.
// Entre deux vagues, le joueur choisit une carte. Deux éléments compatibles se mélangent, et le combo remplace ses ingrédients.
'use strict';

// Formes de tir : la forme vient de l'essence la plus puissante du canon.
const FORMS = {
  boulet:  { nm: 'Boulet',      kind: 'bolt',   dmg: 19,  rate: 1.7,  range: 175, pierce: 1, proc: 1, spd: 520, tag: 'boulets' },
  rafale:  { nm: 'Rafale',      kind: 'bolt',   dmg: 14,  rate: 3.6,  range: 175, pierce: 3, proc: .8, spd: 640, tag: 'tir en rafale' },
  obus:    { nm: 'Obus',        kind: 'bomb',   dmg: 15,  rate: .95,  range: 175, pierce: 0, splash: 38, knock: 120, proc: .6, spd: 380, tag: 'obus explosifs' },
  mortier: { nm: 'Mortier',     kind: 'mortar', dmg: 16,  rate: .45,  range: 330, splash: 44, knock: 60, proc: .55, tag: 'tir en cloche à longue portée' },
  jet:     { nm: 'Jet',         kind: 'cone',   dmg: 2.2, rate: 8,    range: 125, proc: .11, arc: .42, tag: 'jet continu à courte portée' },
  souffle: { nm: 'Souffle',     kind: 'fan',    dmg: 1.5, rate: 9,    range: 145, knock: 34, proc: .1, arc: .38, tag: 'souffle qui repousse' },
  arc:     { nm: 'Arc',         kind: 'chain',  dmg: 15,  rate: 1.4,  range: 155, pierce: 6, proc: .5, tag: 'éclair qui rebondit' },
  rayon:   { nm: 'Rayon',       kind: 'beam',   dmg: 10,  rate: 1.7,  range: 255, pierce: 30, proc: .3, tag: 'rayon qui traverse tout' },
  onde:    { nm: 'Onde',        kind: 'nova',   dmg: 6, rate: 1,    range: 125, proc: .3, tag: 'onde tout autour' },
  faille:  { nm: 'Faille',      kind: 'hole',   dmg: 1.1, rate: .24,  range: 190, splash: 56, dur: 2.4, proc: .15, tag: 'faille qui aspire' },
  // armes des cartes à goulots. fix : orientée par le joueur, elle ne vise pas ; long : longueur du rayon ; reb : rebonds ; min : trop près, elle ne touche pas ; feu : bonus contre les monstres en feu
  laser:   { nm: 'Laser',       kind: 'laser',  dmg: 3.4, rate: 8,    range: 900, reb: 0, feu: .6, w: 7, proc: .05, fix: 1, tag: 'rayon continu qui traverse toute la horde' },
  miroir:  { nm: 'Rebond',      kind: 'laser',  dmg: 1.7, rate: 8,    range: 1300, reb: 6, feu: .6, w: 5, proc: .04, fix: 1, tag: 'rayon continu qui rebondit sur les parois' },
  brule:   { nm: 'Flammes',     kind: 'cone',   dmg: 1.5, rate: 8,    range: 215, proc: .08, arc: .27, burn: .3, fix: 1, tag: 'flammes en continu, tout droit' },
  lourd:   { nm: 'Obus lourd',  kind: 'mortar', dmg: 17,  rate: .3,   range: 820, min: 190, splash: 62, knock: 110, proc: .55, tag: 'obus lourds, d’un bout à l’autre de la carte' },
};
// Le choix de départ sur les cartes à goulots. k : prix par rapport au canon ; sty : corps de la tour ; non : bonus de cartes sans effet sur elle
const ARMES = {
  canon:   { nm: 'Canon', k: 1, tx: 'Vise tout seul. Ses cartes changent sa façon de tirer.' },
  flammes: { nm: 'Lance-flammes', form: 'brule', sty: 'enfer', col: '#ff7a2a', k: 1.1, non: ['pierce', 'knock'], tx: 'Crache sans arrêt là où tu l’orientes et met la horde en feu.' },
  laser:   { nm: 'Laser', form: 'laser', sty: 'ion', col: '#ff4a5a', k: 1.4, non: ['pierce', 'knock'], tx: 'Un rayon droit qui traverse tout le monde. +60 % sur les monstres en feu.' },
  miroir:  { nm: 'Laser à rebonds', form: 'miroir', sty: 'prisme', col: '#ff6ad8', k: 1.6, non: ['pierce', 'knock'], tx: 'Son rayon rebondit six fois sur les parois. +60 % sur les monstres en feu.' },
  mortier: { nm: 'Mortier lourd', form: 'lourd', sty: 'mortier', col: '#ffc04a', k: 1.7, non: ['pierce'], tx: 'Énorme portée, grosse explosion dans la foule. Aveugle de près.' },
};
const PW = 20, BASE = { name: 'Canon', cost: 110 };

// Effets touche : burn/acid (part de la puissance par seconde), slow/stun/fear (s), knock, pierce, count, splash, crit, dmg, rate, range, mark, gold
// Sorts : [déclencheur, effet, force]
const ESS = {}, FUSE = {};
const E0 = (k, nm, de, col, mo, form, hit, ...pr) => { ESS[k] = { k, nm, de, col, mo, form, hit, pr, tier: 1 }; };
const E2 = (tier, ab, k, nm, de, col, mo, form, hit, ...pr) => { const [a, b] = ab.split('+'); ESS[k] = { k, nm, de, col, mo, form, hit, pr, tier, from: [a, b] }; FUSE[[a, b].sort().join('+')] = k; };

E0('feu', 'Feu', 'de feu', '#ff6a1f', 'flamme', 'jet', { burn: .28 }, ['killBurn', 'boom', .7]);
E0('eau', 'Eau', 'd’eau', '#3a9bf0', 'goutte', 'souffle', { slow: .5 }, ['nth', 'wave', .8], ['timer', 'water', .7]);
E0('roche', 'Roche', 'de roche', '#a08363', 'rocher', 'obus', { knock: 45 }, ['nth', 'shards', .9]);
E0('vent', 'Vent', 'de vent', '#a9ecd6', 'spirale', 'souffle', { knock: 30, rate: .1 }, ['timer', 'tornado', .8]);
E0('foudre', 'Foudre', 'de foudre', '#ffe14a', 'eclair', 'arc', { stun: .12 }, ['crit', 'chain', .8]);
E0('glace', 'Glace', 'de glace', '#8fe3ff', 'flocon', 'onde', { slow: 1.8 }, ['killSlow', 'nova', .8], ['timer', 'ice', .8]);
E0('plante', 'Plante', 'végétal', '#4fb83a', 'feuille', 'rafale', { slow: .3 }, ['nth', 'thorn', .9]);
E0('peste', 'Peste', 'pestiféré', '#a4b93a', 'crane', 'mortier', { acid: .16 }, ['kill', 'plague', .7], ['timer', 'spore', .7]);
E0('lumiere', 'Lumière', 'de lumière', '#ffe98a', 'soleil', 'rayon', { crit: .07 }, ['crit', 'orbital', .6]);
E0('ombre', 'Ombre', 'd’ombre', '#6b4bb0', 'lune', 'faille', { fear: .15 }, ['kill', 'fear', .8]);
E0('metal', 'Métal', 'de métal', '#b8c4d0', 'engrenage', 'rafale', { pierce: 2, dmg: .1 }, ['hit', 'shards', .6]);
E0('arcane', 'Magie', 'magique', '#d05bff', 'rune', 'boulet', { luck: .2 }, ['nth', 'missile', 1]);
E0('acide', 'Acide', 'd’acide', '#c6ee2a', 'bulle', 'mortier', { acid: .24 }, ['multi', 'acid', .8]);
E0('huile', 'Huile', 'à huile', '#c98a3a', 'goutte', 'mortier', { slow: .8 }, ['nth', 'oil', 1.3], ['timer', 'oil', 1]);
const BASES = Object.keys(ESS);

// --- Deux fois le même élément : la forme pure ---
E2(2, 'feu+feu', 'plasma', 'Plasma', 'à plasma', '#ff3fd0', 'atome', 'rayon', { burn: .6, pierce: 4 }, ['multi', 'boom', 1.3]);
E2(2, 'eau+eau', 'abysse', 'Abysse', 'des abysses', '#1450b8', 'tentacule', 'faille', { slow: 1 }, ['timer', 'water', 1.6]);
E2(2, 'roche+roche', 'montagne', 'Montagne', 'de montagne', '#7d6a58', 'rocher', 'mortier', { knock: 90, splash: .25 }, ['nth', 'petrify', 1.4]);
E2(2, 'vent+vent', 'ouragan', 'Ouragan', 'd’ouragan', '#7fe0c8', 'spirale', 'souffle', { knock: 70 }, ['timer', 'tornado', 2]);
E2(2, 'foudre+foudre', 'tempete', 'Tempête', 'de tempête', '#ffd000', 'eclair', 'arc', { stun: .25, pierce: 4 }, ['hit', 'chain', 1.4]);
E2(2, 'glace+glace', 'zero', 'Zéro absolu', 'du zéro absolu', '#c4f6ff', 'flocon', 'onde', { slow: 3, stun: .3 }, ['nth', 'ice', 1.5]);
E2(2, 'plante+plante', 'jungle', 'Jungle', 'de la jungle', '#2f8f2a', 'epine', 'rafale', { slow: .5, count: 1 }, ['kill', 'thorn', 1.5]);
E2(2, 'peste+peste', 'pandemie', 'Pandémie', 'de pandémie', '#8a9a20', 'crane', 'mortier', { acid: .4 }, ['kill', 'plague', 1.8]);
E2(2, 'lumiere+lumiere', 'soleil', 'Soleil', 'solaire', '#ffc21a', 'soleil', 'rayon', { burn: .35, crit: .1 }, ['timer', 'orbital', 1.5]);
E2(2, 'ombre+ombre', 'neant', 'Néant', 'du néant', '#2c1a55', 'lune', 'faille', { fear: .3 }, ['multi', 'banish', 1.3]);
E2(2, 'metal+metal', 'acier', 'Acier', 'd’acier', '#8fa3b8', 'engrenage', 'rafale', { pierce: 5, dmg: .25 }, ['crit', 'shards', 1.4]);
E2(2, 'arcane+arcane', 'archimage', 'Archimage', 'd’archimage', '#b02bff', 'rune', 'boulet', { count: 1, luck: .4 }, ['nth', 'missile', 2]);
E2(2, 'acide+acide', 'eauregale', 'Eau régale', 'd’eau régale', '#e6ff3a', 'bulle', 'jet', { acid: .5 }, ['killAcid', 'acid', 1.4]);
// --- Feu ---
E2(2, 'feu+eau', 'vapeur', 'Vapeur', 'à vapeur', '#dfe9ee', 'nuage', 'jet', { burn: .2, slow: .5, knock: 10 }, ['timer', 'steam', 1.5]);
E2(2, 'feu+roche', 'lave', 'Lave', 'de lave', '#ff4a12', 'flamme', 'mortier', { burn: .5 }, ['nth', 'lava', 1.5]);
E2(2, 'feu+vent', 'brasier', 'Tornade de feu', 'à tornades de feu', '#ff8f2a', 'spirale', 'jet', { burn: .4, knock: 8 }, ['timer', 'firenado', 1.6]);
E2(2, 'feu+foudre', 'fulgur', 'Fulguration', 'de fulguration', '#ffb52a', 'eclair', 'arc', { burn: .4, stun: .1 }, ['crit', 'boom', 1.4]);
E2(2, 'feu+glace', 'choc', 'Choc thermique', 'à choc thermique', '#ff9fc8', 'flocon', 'obus', { burn: .25, slow: .6, dmg: .2 }, ['killSlow', 'boom', 1.6]);
E2(2, 'feu+plante', 'foret', 'Feu de forêt', 'de feu de forêt', '#e0601a', 'feuille', 'jet', { burn: .45 }, ['killBurn', 'fire', 1.5]);
E2(2, 'feu+peste', 'fievre', 'Fièvre', 'de fièvre', '#e84a5a', 'crane', 'jet', { burn: .3, acid: .2 }, ['killBurn', 'plague', 1.5]);
E2(2, 'feu+lumiere', 'phenix', 'Phénix', 'du phénix', '#ffb020', 'plume', 'rafale', { burn: .4 }, ['killBurn', 'heal', 1.4], ['nth', 'fire', 1]);
E2(2, 'feu+ombre', 'enfer', 'Enfer', 'infernal', '#a3142c', 'flamme', 'faille', { burn: .5, fear: .2 }, ['kill', 'fire', 1.3]);
E2(2, 'feu+metal', 'forge', 'Forge', 'de la forge', '#ff8240', 'engrenage', 'obus', { burn: .3, dmg: .3 }, ['nth', 'shards', 1.7]);
E2(2, 'feu+arcane', 'follet', 'Feu follet', 'de feux follets', '#7a7bff', 'flamme', 'boulet', { burn: .35 }, ['kill', 'missile', 1.3]);
E2(2, 'feu+acide', 'napalm', 'Napalm', 'au napalm', '#ff7a00', 'bulle', 'mortier', { burn: .6 }, ['multi', 'fire', 1.8]);
// --- Huile ---
E2(2, 'huile+huile', 'mareenoire', 'Marée noire', 'de marée noire', '#5a4636', 'vague', 'mortier', { slow: 1.6 }, ['timer', 'oil', 2.4], ['nth', 'oil', 1.6]);
E2(2, 'feu+huile', 'gregeois', 'Feu grégeois', 'à feu grégeois', '#ff9a1a', 'flamme', 'jet', { burn: .5, slow: .4 }, ['nth', 'oil', 1.6], ['killBurn', 'boom', 1.4]);
E2(2, 'foudre+huile', 'moteur', 'Moteur', 'à moteur', '#d8a83a', 'engrenage', 'arc', { stun: .15, rate: .35 }, ['timer', 'oil', 1.5], ['crit', 'boom', 1.2]);
E2(2, 'eau+huile', 'nappe', 'Nappe d’huile', 'à nappe d’huile', '#6a8aa0', 'vague', 'souffle', { slow: 1, knock: 15 }, ['timer', 'oil', 2]);
E2(2, 'huile+roche', 'goudron', 'Goudron', 'de goudron', '#4a4048', 'rocher', 'mortier', { slow: 2, splash: .25 }, ['nth', 'mud', 1.8]);
E2(2, 'huile+metal', 'pistons', 'Pistons', 'à pistons', '#b89a6a', 'engrenage', 'rafale', { rate: .4, pierce: 2 }, ['nth', 'oil', 1.5]);
E2(2, 'huile+vent', 'aerosol', 'Aérosol', 'à aérosol', '#d8c08a', 'nuage', 'jet', { slow: .8, knock: 6 }, ['timer', 'oil', 1.8], ['timer', 'tornado', 1]);
E2(2, 'acide+huile', 'solvant', 'Solvant', 'à solvant', '#c8c03a', 'fiole', 'mortier', { acid: .35, slow: .8 }, ['multi', 'acid', 1.5], ['nth', 'oil', 1.2]);
E2(3, 'gregeois+roche', 'petrole', 'Puits de pétrole', 'à pétrole', '#e8701a', 'flamme', 'mortier', { burn: .8, slow: 1, area: .3 }, ['timer', 'oil', 3], ['timer', 'meteor', 2.4]);
E2(3, 'fulgur+huile', 'reacteur', 'Réacteur', 'à réacteur', '#ffb84a', 'atome', 'rayon', { burn: .7, pierce: 10, rate: .4 }, ['multi', 'boom', 2.6], ['timer', 'oil', 2]);
// --- Eau ---
E2(2, 'eau+roche', 'boue', 'Boue', 'de boue', '#7a5a3a', 'goutte', 'obus', { slow: 1.2 }, ['nth', 'mud', 1.6]);
E2(2, 'eau+vent', 'tsunami', 'Tsunami', 'à tsunamis', '#1f8fe0', 'vague', 'souffle', { slow: .5, knock: 25 }, ['timer', 'wave', 2.2]);
E2(2, 'eau+foudre', 'electrolyse', 'Électrolyse', 'à électrolyse', '#5fd0ff', 'atome', 'arc', { slow: .8, stun: .2 }, ['killSlow', 'chain', 1.6]);
E2(2, 'eau+glace', 'banquise', 'Banquise', 'de banquise', '#a8dcff', 'cristal', 'onde', { slow: 2.4 }, ['timer', 'ice', 1.6]);
E2(2, 'eau+plante', 'algues', 'Algues', 'd’algues', '#1f9a78', 'tentacule', 'rafale', { slow: .9 }, ['nth', 'thorn', 1.5]);
E2(2, 'eau+peste', 'cholera', 'Choléra', 'du choléra', '#6fae8a', 'crane', 'souffle', { acid: .3, slow: .4 }, ['timer', 'spore', 1.6]);
E2(2, 'eau+lumiere', 'arcenciel', 'Arc-en-ciel', 'arc-en-ciel', '#ff7fd0', 'arcenciel', 'rayon', { slow: .6, crit: .12, range: .1 }, ['crit', 'mark', 1.4]);
E2(2, 'eau+ombre', 'kraken', 'Kraken', 'du kraken', '#2a3f8f', 'tentacule', 'faille', { slow: .8, dmg: .2 }, ['multi', 'vortex', 1.6]);
E2(2, 'eau+metal', 'rouille', 'Rouille', 'de rouille', '#b5602e', 'engrenage', 'rafale', { acid: .35, pierce: 1 }, ['hit', 'mark', 1.2]);
E2(2, 'eau+arcane', 'potion', 'Potion', 'à potions', '#ff5fc0', 'fiole', 'mortier', { slow: .5, luck: .35 }, ['nth', 'frenzy', 1.6], ['multi', 'acid', 1]);
E2(2, 'eau+acide', 'pluieacide', 'Pluie acide', 'à pluie acide', '#8fd84a', 'nuage', 'mortier', { acid: .4, area: .2 }, ['timer', 'acid', 1.8]);
// --- Roche ---
E2(2, 'roche+vent', 'sable', 'Tempête de sable', 'de sable', '#e0bf7a', 'spirale', 'souffle', { slow: .4, knock: 20 }, ['timer', 'tornado', 1.6], ['hit', 'stun', .7]);
E2(2, 'roche+foudre', 'aimant', 'Aimant', 'magnétique', '#d8434f', 'aimant', 'faille', { stun: .1, dmg: .15 }, ['nth', 'vortex', 1.5]);
E2(2, 'roche+glace', 'glacier', 'Glacier', 'de glacier', '#9cc4dc', 'cristal', 'obus', { slow: 1.8, knock: 40 }, ['multi', 'shards', 1.6]);
E2(2, 'roche+plante', 'racines', 'Racines', 'de racines', '#8a6a2e', 'epine', 'onde', { slow: 1.2, dmg: .25 }, ['timer', 'thorn', 1.9]);
E2(2, 'roche+lumiere', 'diamant', 'Diamant', 'de diamant', '#b8fbff', 'cristal', 'rayon', { crit: .18, pierce: 6 }, ['crit', 'shards', 1.5]);
E2(2, 'roche+ombre', 'gargouille', 'Gargouille', 'de gargouille', '#6f6f7d', 'oeil', 'boulet', { stun: .2, dmg: .3 }, ['nth', 'petrify', 1.6]);
E2(2, 'roche+metal', 'or', 'Or', 'en or', '#ffcf2e', 'piece', 'boulet', { gold: .35, dmg: .2 }, ['kill', 'gold', 1.6]);
E2(2, 'roche+arcane', 'golem', 'Golem', 'de golem', '#a58bc0', 'rune', 'obus', { knock: 60, splash: .2 }, ['nth', 'meteor', 1.5]);
E2(2, 'roche+acide', 'soufre', 'Soufre', 'au soufre', '#e8d62a', 'bulle', 'mortier', { acid: .3, burn: .2 }, ['multi', 'boom', 1.7]);
// --- Vent ---
E2(2, 'vent+foudre', 'orage', 'Orage', 'd’orage', '#8f9dff', 'nuage', 'arc', { stun: .15, range: .15 }, ['timer', 'orbital', 1.5]);
E2(2, 'vent+glace', 'blizzard', 'Blizzard', 'de blizzard', '#d6f3ff', 'flocon', 'souffle', { slow: 1.6, knock: 15 }, ['timer', 'nova', 1.9]);
E2(2, 'vent+plante', 'pollen', 'Pollen', 'à pollen', '#ffe27a', 'fleur', 'souffle', { acid: .2, slow: .3 }, ['nth', 'spore', 1.6]);
E2(2, 'vent+peste', 'miasme', 'Miasme', 'à miasmes', '#9fb04a', 'nuage', 'jet', { acid: .4 }, ['kill', 'spore', 1.3]);
E2(2, 'vent+lumiere', 'mirage', 'Mirage', 'à mirages', '#ffe9c0', 'oeil', 'rayon', { fear: .25, count: 1 }, ['nth', 'fear', 1.5]);
E2(2, 'vent+ombre', 'spectre', 'Spectre', 'spectral', '#a9b4e8', 'fantome', 'boulet', { pierce: 8, fear: .2 }, ['kill', 'fear', 1.5]);
E2(2, 'vent+metal', 'lames', 'Lames', 'à lames', '#dfe9f2', 'lame', 'rafale', { pierce: 3, rate: .3 }, ['kill', 'shards', 1.3]);
// --- Foudre ---
E2(2, 'foudre+glace', 'supra', 'Supraconducteur', 'supraconducteur', '#7fe6ff', 'atome', 'arc', { slow: 1.2, rate: .3 }, ['killStun', 'nova', 1.7]);
E2(2, 'foudre+lumiere', 'jugement', 'Jugement', 'du jugement', '#fff2a0', 'soleil', 'rayon', { stun: .2, crit: .1 }, ['big', 'orbital', 1.7]);
E2(2, 'foudre+ombre', 'foudrenoire', 'Foudre noire', 'de foudre noire', '#7a35c8', 'eclair', 'arc', { fear: .3, dmg: .25 }, ['crit', 'exec', 1.5]);
E2(2, 'foudre+metal', 'railgun', 'Railgun', 'railgun', '#4fd8e8', 'aimant', 'rayon', { pierce: 20, dmg: .4, range: .25, rate: -.15 }, ['nth', 'chain', 1.5]);
E2(2, 'foudre+arcane', 'surcharge', 'Surcharge', 'en surcharge', '#c77bff', 'atome', 'arc', { rate: .35 }, ['kill', 'frenzy', 1.5]);
// --- Glace ---
E2(2, 'glace+peste', 'gangrene', 'Gangrène', 'de gangrène', '#7fa8a0', 'crane', 'onde', { slow: 1.2, acid: .4 }, ['killSlow', 'plague', 1.6]);
E2(2, 'glace+lumiere', 'aurore', 'Aurore boréale', 'd’aurore boréale', '#7fffc8', 'arcenciel', 'rayon', { slow: 1.4, range: .15 }, ['timer', 'nova', 1.5], ['crit', 'heal', .6]);
E2(2, 'glace+ombre', 'hivernoir', 'Hiver noir', 'de l’hiver noir', '#4a5f9f', 'flocon', 'faille', { slow: 2, fear: .2 }, ['killSlow', 'exec', 1.5]);
E2(2, 'glace+metal', 'harpon', 'Harpon de givre', 'à harpons de givre', '#a8c8e8', 'lame', 'boulet', { slow: 1.5, pierce: 10, dmg: .4 }, ['big', 'nova', 1.5]);
E2(2, 'glace+arcane', 'miroir', 'Miroir', 'à miroirs', '#e3e9ff', 'cristal', 'rayon', { slow: .8, count: 1 }, ['nth', 'missile', 1.4]);
// --- Plante, peste ---
E2(2, 'plante+peste', 'champignon', 'Champignon', 'à champignons', '#e0533a', 'champignon', 'mortier', { acid: .3, slow: .4 }, ['kill', 'spore', 1.5]);
E2(2, 'plante+lumiere', 'floraison', 'Floraison', 'fleuri', '#ff8fc0', 'fleur', 'rafale', { crit: .1, gold: .1 }, ['nth', 'heal', 1.4], ['crit', 'thorn', 1]);
E2(2, 'plante+ombre', 'belladone', 'Belladone', 'de belladone', '#8a2f8f', 'fleur', 'boulet', { acid: .5, fear: .2 }, ['killAcid', 'fear', 1.6]);
E2(2, 'plante+metal', 'barbeles', 'Barbelés', 'de barbelés', '#7f8f6a', 'epine', 'rafale', { slow: .8, pierce: 3 }, ['timer', 'thorn', 1.7]);
E2(2, 'plante+arcane', 'dryade', 'Dryade', 'de dryade', '#6fe08a', 'feuille', 'boulet', { count: 1, slow: .5 }, ['kill', 'missile', 1.3]);
E2(2, 'plante+acide', 'carnivore', 'Plante carnivore', 'carnivore', '#5fae1a', 'fleur', 'onde', { acid: .3, dmg: .3 }, ['hit', 'exec', 1.3]);
E2(2, 'peste+ombre', 'necrose', 'Nécrose', 'de nécrose', '#4f3a4a', 'crane', 'faille', { acid: .4 }, ['kill', 'exec', 1.4]);
E2(2, 'peste+metal', 'tetanos', 'Tétanos', 'du tétanos', '#b58a5a', 'lame', 'rafale', { acid: .3, stun: .12 }, ['hit', 'stun', 1.3]);
E2(2, 'peste+arcane', 'malediction', 'Malédiction', 'maudit', '#9a2fa8', 'rune', 'boulet', { mark: .3, acid: .3 }, ['kill', 'mark', 1.7]);
E2(2, 'peste+acide', 'venin', 'Venin', 'de venin', '#7fd02a', 'goutte', 'rafale', { acid: .6 }, ['killAcid', 'plague', 1.6]);
E2(2, 'peste+lumiere', 'fluo', 'Radiation', 'à radiations', '#7dff3a', 'atome', 'rayon', { acid: .35, mark: .2 }, ['multi', 'rad', 1.6]);
// --- Lumière, ombre, métal, magie ---
E2(2, 'lumiere+ombre', 'eclipse', 'Éclipse', 'd’éclipse', '#ff9a3a', 'lune', 'rayon', { fear: .3, crit: .15 }, ['timer', 'vortex', 1.6]);
E2(2, 'lumiere+metal', 'radium', 'Radium', 'au radium', '#6dffb0', 'atome', 'rayon', { burn: .2, acid: .3 }, ['hit', 'rad', 1.3]);
E2(2, 'lumiere+arcane', 'miracle', 'Miracle', 'miraculeux', '#fff6d0', 'etoile', 'onde', { luck: .5, crit: .1 }, ['kill', 'heal', 1.4], ['nth', 'orbital', 1]);
E2(2, 'ombre+metal', 'faucheuse', 'Faucheuse', 'de la faucheuse', '#3f3f55', 'lame', 'onde', { crit: .12, dmg: .3 }, ['kill', 'exec', 1.6]);
E2(2, 'ombre+arcane', 'demon', 'Démon', 'démoniaque', '#c21f4f', 'oeil', 'faille', { fear: .4, dmg: .25 }, ['nth', 'banish', 1.6]);
E2(2, 'ombre+acide', 'bitume', 'Bitume', 'à bitume', '#33283a', 'goutte', 'mortier', { slow: 1.5 }, ['multi', 'oil', 1.8]);
E2(2, 'metal+arcane', 'alchimie', 'Alchimie', 'd’alchimie', '#ffb84a', 'fiole', 'obus', { gold: .25, luck: .3 }, ['crit', 'gold', 1.7]);
E2(2, 'metal+acide', 'mercure', 'Mercure', 'au mercure', '#cfd6dd', 'goutte', 'arc', { acid: .4, pierce: 4 }, ['multi', 'acid', 1.5]);
E2(2, 'arcane+acide', 'elixir', 'Élixir', 'd’élixir', '#5fffd0', 'fiole', 'mortier', { acid: .2, rate: .25 }, ['killAcid', 'frenzy', 1.6]);

// --- Les derniers mélanges de deux éléments ---
E2(2, 'peste+roche', 'fossile', 'Fossile', 'fossile', '#b8a888', 'crane', 'obus', { acid: .25, knock: 40 }, ['kill', 'petrify', 1.2]);
E2(2, 'arcane+vent', 'sylphe', 'Sylphe', 'de sylphe', '#c8f0ff', 'plume', 'boulet', { rate: .2, luck: .25 }, ['nth', 'tornado', 1.4], ['kill', 'missile', 1]);
E2(2, 'acide+vent', 'smog', 'Smog', 'à smog', '#a8b86a', 'nuage', 'souffle', { acid: .35, slow: .4 }, ['timer', 'spore', 1.7]);
E2(2, 'foudre+plante', 'bioelec', 'Anguille-liane', 'à lianes électriques', '#b8ff5a', 'epine', 'arc', { stun: .15, slow: .5 }, ['nth', 'thorn', 1.5], ['crit', 'chain', 1]);
E2(2, 'foudre+peste', 'reanime', 'Réanimation', 'de réanimation', '#9aff9a', 'crane', 'arc', { acid: .25, stun: .12 }, ['kill', 'chain', 1.5]);
E2(2, 'acide+foudre', 'pile', 'Pile géante', 'à pile géante', '#e8f03a', 'atome', 'arc', { acid: .25, rate: .2 }, ['timer', 'stun', 1.6]);
E2(2, 'glace+plante', 'rosegivre', 'Rose de givre', 'à roses de givre', '#c8a8ff', 'fleur', 'rafale', { slow: 1.4, crit: .06 }, ['killSlow', 'thorn', 1.5]);
E2(2, 'acide+glace', 'cryo', 'Cryogénie', 'cryogénique', '#8ff0d0', 'fiole', 'onde', { slow: 1.5, acid: .3 }, ['multi', 'nova', 1.6]);
E2(2, 'glace+huile', 'verglas', 'Verglas', 'à verglas', '#8aa8c0', 'flocon', 'mortier', { slow: 2.2 }, ['timer', 'ice', 1.6], ['nth', 'oil', 1.2]);
E2(2, 'huile+plante', 'resine', 'Résine', 'à résine', '#e0a02a', 'goutte', 'mortier', { slow: 1.4, dmg: .15 }, ['nth', 'thorn', 1.4], ['timer', 'oil', 1.3]);
E2(2, 'huile+peste', 'cloaque', 'Cloaque', 'à cloaque', '#6a7030', 'bulle', 'mortier', { acid: .3, slow: .8 }, ['timer', 'spore', 1.5], ['multi', 'oil', 1.3]);
E2(2, 'acide+lumiere', 'laserx', 'Rayon X', 'à rayons X', '#d0ff8a', 'oeil', 'rayon', { acid: .3, pierce: 6 }, ['crit', 'mark', 1.6]);
E2(2, 'huile+lumiere', 'phare', 'Phare', 'à phare', '#ffd86a', 'soleil', 'rayon', { range: .25, burn: .2 }, ['timer', 'mark', 1.5], ['crit', 'fire', 1]);
E2(2, 'huile+ombre', 'encre', 'Encre', 'à encre', '#3a3a5a', 'tentacule', 'faille', { slow: 1.2, fear: .2 }, ['multi', 'oil', 1.6]);
E2(2, 'arcane+huile', 'lampe', 'Lampe du génie', 'du génie', '#5ab0ff', 'fiole', 'boulet', { luck: .45, burn: .15 }, ['nth', 'missile', 1.3], ['kill', 'gold', 1]);

// --- Fusions de fusions ---
E2(3, 'eau+lave', 'obsidienne', 'Obsidienne', 'd’obsidienne', '#3a2f4a', 'cristal', 'rafale', { crit: .2, pierce: 6, dmg: .5 }, ['crit', 'shards', 2.6]);
E2(3, 'lave+roche', 'volcan', 'Volcan', 'volcanique', '#ff3300', 'flamme', 'mortier', { burn: .9, area: .3 }, ['timer', 'meteor', 2.8], ['multi', 'lava', 2]);
E2(3, 'lave+vent', 'nuee', 'Nuée ardente', 'à nuées ardentes', '#ff7040', 'nuage', 'jet', { burn: 1, knock: 12 }, ['timer', 'firenado', 3]);
E2(3, 'metal+vapeur', 'locomotive', 'Locomotive', 'à vapeur blindé', '#c86a3a', 'engrenage', 'obus', { rate: .6, knock: 80, dmg: .4 }, ['nth', 'steam', 2.6]);
E2(3, 'foudre+vapeur', 'cumulo', 'Cumulonimbus', 'à cumulonimbus', '#b9c6e8', 'nuage', 'arc', { stun: .25, slow: .6, count: 1 }, ['timer', 'orbital', 2.6]);
E2(3, 'lumiere+plasma', 'supernova', 'Supernova', 'à supernova', '#fff0ff', 'etoile', 'rayon', { burn: 1, crit: .2 }, ['multi', 'boom', 3.4]);
E2(3, 'foudre+plasma', 'neutrons', 'Étoile à neutrons', 'à neutrons', '#7fb0ff', 'atome', 'faille', { stun: .3, dmg: .7 }, ['nth', 'vortex', 2.8]);
E2(3, 'feu+soleil', 'geante', 'Géante rouge', 'de géante rouge', '#ff5a3a', 'soleil', 'rayon', { burn: 1.2 }, ['timer', 'orbital', 3]);
E2(3, 'lumiere+neant', 'bigbang', 'Big Bang', 'du Big Bang', '#ffffff', 'etoile', 'obus', { area: .6, dmg: .6 }, ['nth', 'boom', 4]);
E2(3, 'arcane+neant', 'singularite', 'Singularité', 'de singularité', '#4a1fa8', 'spirale', 'faille', { area: .4, dmg: .5 }, ['multi', 'banish', 2.6], ['timer', 'vortex', 2]);
E2(3, 'eau+orage', 'cyclone', 'Cyclone', 'de cyclone', '#4aa8e0', 'spirale', 'souffle', { slow: .8, stun: .2, knock: 45 }, ['timer', 'tornado', 3.2]);
E2(3, 'blizzard+glace', 'glaciaire', 'Ère glaciaire', 'de l’ère glaciaire', '#eafcff', 'flocon', 'onde', { slow: 4, stun: .5, area: .3 }, ['timer', 'ice', 2.8]);
E2(3, 'blizzard+roche', 'avalanche', 'Avalanche', 'à avalanches', '#c8dcea', 'rocher', 'mortier', { slow: 1.5, knock: 120 }, ['timer', 'wave', 3.4]);
E2(3, 'feu+radium', 'atomique', 'Bombe atomique', 'atomique', '#ffe03a', 'champignon', 'mortier', { burn: .6, acid: .5, area: .5, rate: -.2 }, ['nth', 'boom', 4], ['multi', 'rad', 2]);
E2(3, 'peste+radium', 'mutation', 'Mutation', 'mutant', '#a8ff5a', 'oeil', 'rafale', { acid: .7, count: 1 }, ['kill', 'rad', 2.2]);
E2(3, 'napalm+vent', 'apocalypse', 'Apocalypse', 'de l’apocalypse', '#d82a00', 'flamme', 'jet', { burn: 1.4 }, ['killBurn', 'fire', 2.6]);
E2(3, 'champignon+peste', 'cordyceps', 'Cordyceps', 'à cordyceps', '#c8683a', 'champignon', 'mortier', { acid: .6, fear: .4 }, ['killAcid', 'spore', 2.6]);
E2(3, 'ombre+venin', 'basilic', 'Basilic', 'du basilic', '#4f8f3a', 'oeil', 'rayon', { acid: .8, stun: .25 }, ['nth', 'petrify', 2.6]);
E2(3, 'diamant+lumiere', 'prisme', 'Prisme', 'à prisme', '#ffd0ff', 'arcenciel', 'rayon', { count: 3, crit: .15 }, ['crit', 'orbital', 2]);
E2(3, 'forge+metal', 'excalibur', 'Excalibur', 'Excalibur', '#ffe9a0', 'lame', 'rafale', { crit: .3, dmg: .8, pierce: 4 }, ['big', 'exec', 2.4], ['crit', 'shards', 2]);
E2(3, 'arcane+or', 'midas', 'Midas', 'de Midas', '#ffdf4a', 'piece', 'boulet', { gold: 1, stun: .2 }, ['kill', 'gold', 3], ['nth', 'petrify', 1.6]);
E2(3, 'alchimie+roche', 'philosophale', 'Pierre philosophale', 'philosophal', '#ff4a6a', 'fiole', 'boulet', { gold: .5, luck: 1, crit: .15 }, ['nth', 'frenzy', 2.6], ['kill', 'heal', 1.6]);
E2(3, 'eau+tsunami', 'deluge', 'Déluge', 'du déluge', '#0f6fe0', 'vague', 'souffle', { slow: 1.2, knock: 55 }, ['timer', 'wave', 4]);
E2(3, 'boue+plante', 'mangrove', 'Mangrove', 'de mangrove', '#4a7a3f', 'epine', 'onde', { slow: 2, dmg: .5 }, ['nth', 'thorn', 2.8], ['timer', 'mud', 2]);
E2(3, 'enfer+ombre', 'cerbere', 'Cerbère', 'de Cerbère', '#7a0f1f', 'crane', 'jet', { burn: 1, fear: .4, count: 2 }, ['kill', 'fire', 2.2]);
E2(3, 'demon+feu', 'balrog', 'Balrog', 'du Balrog', '#ff2a2a', 'oeil', 'faille', { burn: 1, dmg: .5 }, ['nth', 'meteor', 3]);
E2(3, 'arcane+eclipse', 'findestemps', 'Fin des temps', 'de la fin des temps', '#d8a0ff', 'lune', 'onde', { stun: .5, dmg: .6 }, ['timer', 'stun', 3], ['nth', 'banish', 2]);
E2(3, 'foudre+railgun', 'teslax', 'Accélérateur', 'à particules', '#2af0ff', 'atome', 'rayon', { pierce: 60, dmg: .9, stun: .2 }, ['hit', 'chain', 2.4]);
E2(3, 'jugement+lumiere', 'maindivine', 'Main divine', 'divin', '#fffbe0', 'soleil', 'mortier', { crit: .3, dmg: .5 }, ['big', 'orbital', 3], ['timer', 'heal', 1.6]);
E2(3, 'necrose+peste', 'pestenoire', 'Peste noire', 'de la peste noire', '#2f2a2a', 'crane', 'mortier', { acid: 1, area: .3 }, ['kill', 'plague', 3]);
E2(3, 'sable+vent', 'simoun', 'Simoun', 'du simoun', '#f0c060', 'spirale', 'souffle', { slow: .8, knock: 60, dmg: .5 }, ['timer', 'tornado', 3.4]);
E2(3, 'eau+kraken', 'leviathan', 'Léviathan', 'du Léviathan', '#1a2f7f', 'tentacule', 'faille', { slow: 1.5, area: .4, dmg: .5 }, ['timer', 'wave', 3], ['multi', 'vortex', 2]);
E2(3, 'golem+roche', 'titan', 'Titan', 'de titan', '#b09a80', 'rocher', 'obus', { knock: 140, area: .5, dmg: .8 }, ['nth', 'meteor', 3]);
E2(3, 'archimage+ombre', 'necromant', 'Nécromancien', 'de nécromancien', '#5f2fa0', 'fantome', 'boulet', { count: 2, fear: .3 }, ['kill', 'missile', 2.4]);
E2(3, 'acier+foudre', 'mecha', 'Mécha', 'mécha', '#5fa8d8', 'engrenage', 'rafale', { rate: .6, count: 1, pierce: 4 }, ['nth', 'missile', 2.6]);
E2(3, 'jungle+peste', 'jurassique', 'Jurassique', 'jurassique', '#3a7f1a', 'feuille', 'rafale', { dmg: .7, acid: .5 }, ['hit', 'exec', 2]);
E2(3, 'feu+volcan', 'coeurterre', 'Cœur de la Terre', 'du cœur de la Terre', '#ffb000', 'atome', 'mortier', { burn: 2, area: .6 }, ['nth', 'lava', 4]);

// Suites pour les mélanges qui n'en avaient pas
E2(3, 'abysse+ombre', 'fosse', 'Fosse des Mariannes', 'des grands fonds', '#0a2a6a', 'tentacule', 'faille', { slow: 1.6, fear: .3, dmg: .4 }, ['multi', 'vortex', 2.6]);
E2(3, 'feu+montagne', 'caldeira', 'Caldeira', 'de caldeira', '#e0481a', 'rocher', 'mortier', { knock: 110, burn: .7 }, ['nth', 'lava', 2.8]);
E2(3, 'ouragan+roche', 'orogene', 'Tempête de roc', 'de roc et de vent', '#c0b090', 'spirale', 'souffle', { knock: 80, dmg: .5 }, ['timer', 'tornado', 2.6], ['nth', 'shards', 2]);
E2(3, 'foudre+tempete', 'zeus', 'Zeus', 'de Zeus', '#fff07a', 'eclair', 'arc', { stun: .35, crit: .15, pierce: 6 }, ['crit', 'orbital', 2.6], ['hit', 'chain', 1.6]);
E2(3, 'lumiere+zero', 'diamantpolaire', 'Étoile polaire', 'de l’étoile polaire', '#d8f8ff', 'etoile', 'rayon', { slow: 3, crit: .15, pierce: 8 }, ['crit', 'nova', 2.4]);
E2(3, 'acide+pandemie', 'patientzero', 'Patient zéro', 'du patient zéro', '#b0d030', 'crane', 'mortier', { acid: 1, area: .25 }, ['killAcid', 'plague', 2.8]);
E2(3, 'brasier+huile', 'derrick', 'Derrick en feu', 'de derrick', '#ff7a1a', 'flamme', 'jet', { burn: 1, slow: .5 }, ['timer', 'firenado', 2.6], ['nth', 'oil', 2]);
E2(3, 'foret+plante', 'renaissance', 'Forêt de cendres', 'de cendres', '#d88a3a', 'feuille', 'rafale', { burn: .7, count: 1 }, ['killBurn', 'thorn', 2.4]);
E2(3, 'arcane+phenix', 'solaris', 'Phénix éternel', 'du phénix éternel', '#ffd05a', 'plume', 'boulet', { burn: .8, count: 1, luck: .4 }, ['killBurn', 'missile', 2.2], ['kill', 'heal', 1.6]);
E2(3, 'huile+pistons', 'v12', 'Moteur V12', 'à moteur V12', '#d0803a', 'engrenage', 'rafale', { rate: .7, pierce: 3, slow: .5 }, ['nth', 'boom', 2.2]);
E2(3, 'glace+mareenoire', 'kerosene', 'Banquise noire', 'de banquise noire', '#6a7a90', 'vague', 'mortier', { slow: 3, area: .3 }, ['timer', 'ice', 2.6], ['timer', 'oil', 2]);
E2(3, 'electrolyse+metal', 'torpille', 'Torpille', 'à torpilles', '#4ac8e0', 'aimant', 'obus', { stun: .25, dmg: .7, splash: .3 }, ['nth', 'boom', 2.6]);
E2(3, 'arcenciel+arcane', 'licorne', 'Licorne', 'de licorne', '#ffa0e0', 'arcenciel', 'rayon', { crit: .25, luck: .6, count: 1 }, ['crit', 'missile', 2.2]);
E2(3, 'aimant+metal', 'polarite', 'Trou de ferraille', 'à trou de ferraille', '#e05a5a', 'aimant', 'faille', { dmg: .6, stun: .2 }, ['nth', 'vortex', 2.6], ['multi', 'shards', 2]);
E2(3, 'feu+gargouille', 'ifrit', 'Ifrit', 'd’Ifrit', '#ff5a3a', 'oeil', 'jet', { burn: 1, stun: .2 }, ['nth', 'petrify', 2.4], ['kill', 'fire', 2]);
E2(3, 'lumiere+mirage', 'fata', 'Fata Morgana', 'de Fata Morgana', '#ffe0a0', 'oeil', 'rayon', { fear: .4, count: 2, crit: .1 }, ['nth', 'fear', 2.4]);
E2(3, 'ombre+spectre', 'legion', 'Légion des morts', 'de la légion des morts', '#8a90e0', 'fantome', 'boulet', { pierce: 12, count: 2, fear: .3 }, ['kill', 'fear', 2.4], ['kill', 'exec', 1.6]);
E2(3, 'lames+metal', 'hachoir', 'Hachoir', 'à hachoir', '#e8f0f8', 'lame', 'rafale', { pierce: 8, rate: .5, dmg: .3 }, ['kill', 'shards', 2.4]);
E2(3, 'glace+supra', 'quantique', 'Froid quantique', 'quantique', '#5ae8ff', 'atome', 'arc', { slow: 2.4, rate: .5, stun: .2 }, ['killStun', 'nova', 2.8]);
E2(3, 'aurore+vent', 'valkyrie', 'Valkyrie', 'de Valkyrie', '#a0ffe0', 'plume', 'rayon', { slow: 1.6, range: .2, count: 1 }, ['timer', 'orbital', 2.6], ['crit', 'heal', 1]);
E2(3, 'harpon+glace', 'narval', 'Narval', 'du narval', '#b8e0ff', 'lame', 'boulet', { slow: 2.2, pierce: 20, dmg: .8 }, ['big', 'nova', 2.6]);
E2(3, 'carnivore+plante', 'hydre', 'Hydre végétale', 'd’hydre végétale', '#4fbe2a', 'fleur', 'onde', { acid: .6, dmg: .6, area: .2 }, ['hit', 'exec', 1.8], ['nth', 'thorn', 2.2]);
E2(3, 'malediction+ombre', 'anubis', 'Anubis', 'd’Anubis', '#c8a030', 'oeil', 'faille', { mark: .5, fear: .3, dmg: .4 }, ['kill', 'mark', 2.4], ['nth', 'banish', 2]);
E2(3, 'fluo+lumiere', 'kaiju', 'Kaiju', 'de kaiju', '#8aff5a', 'atome', 'rayon', { acid: .8, burn: .5, pierce: 10 }, ['multi', 'rad', 2.8]);
E2(3, 'faucheuse+peste', 'cavaliers', 'Quatre cavaliers', 'des quatre cavaliers', '#5a4a5a', 'lame', 'onde', { crit: .2, acid: .6, dmg: .5 }, ['kill', 'exec', 2.4]);
E2(3, 'arcane+lampe', 'aladin', 'Mille et une nuits', 'des mille et une nuits', '#8ac0ff', 'fiole', 'boulet', { luck: 1, count: 2 }, ['nth', 'missile', 2.4], ['kill', 'gold', 2]);
E2(3, 'metal+pile', 'centrale', 'Centrale électrique', 'à centrale électrique', '#f0e85a', 'atome', 'arc', { rate: .5, acid: .4, stun: .2 }, ['timer', 'chain', 2.8]);

const ESS_KEYS = Object.keys(ESS);
const fuseOf = (a, b) => FUSE[a < b ? a + '+' + b : b + '+' + a];

// Affinités : quel genre de sort peut donner chaque élément
const AFF = {
  feu: ['boom', 'fire', 'meteor', 'lava', 'frenzy'], eau: ['wave', 'water', 'mud', 'repel', 'steam'], roche: ['shards', 'petrify', 'meteor', 'mud', 'stun'], vent: ['tornado', 'repel', 'frenzy', 'shards', 'wave'],
  foudre: ['chain', 'stun', 'orbital', 'mark'], glace: ['nova', 'ice', 'shards', 'stun'], plante: ['thorn', 'heal', 'spore', 'missile'], peste: ['plague', 'spore', 'acid', 'fear'], lumiere: ['orbital', 'heal', 'mark', 'chain'],
  ombre: ['fear', 'banish', 'vortex', 'exec'], metal: ['shards', 'gold', 'exec', 'missile'], arcane: ['missile', 'banish', 'vortex', 'frenzy', 'mark'], acide: ['acid', 'plague', 'boom', 'oil'],
};

// ---------- Cartes d'évolution ----------
// Cinq familles : summon (créatures alliées), elem (nouvel élément), combo (élément qui se mélange à un ancien), power (nouveau pouvoir), stat (réglages du canon).
const CARD_N = { vague: 5, victimes: 4, or: 3 };
const STAT_NM = { dmg: 'Gros calibre', rate: 'Chargeur rapide', range: 'Longue-vue', area: 'Poudre large', crit: 'Œil de lynx', critM: 'Coup fatal', knock: 'Coup de bélier', dur: 'Effets tenaces', luck: 'Porte-bonheur', pierce: 'Pointe perçante', count: 'Canon double', gold: 'Chasse au trésor' };
const STAT_TX = { dmg: 'Des tirs plus puissants.', rate: 'Tire plus souvent.', range: 'Tire plus loin.', area: 'Explosions et zones plus larges.', crit: 'Plus de coups critiques.', critM: 'Les coups critiques font bien plus mal.', knock: 'Repousse les monstres plus loin.', dur: 'Feu, poison, froid et paralysie durent plus longtemps.', luck: 'Ses pouvoirs se déclenchent plus souvent.', pierce: 'Chaque tir traverse plus d’monstres.', count: 'Tire une fois de plus à chaque salve.', gold: 'Chaque monstre tué rapporte plus d’or.' };
// ce que le canon sait déjà faire subir aux monstres : base des combos entre améliorations
const STATES = { burn: ['hBurn', 'killBurn'], slow: ['hSlow', 'killSlow'], acid: ['hAcid', 'killAcid'], stun: [null, 'killStun'] };
const statesOf = t => Object.keys(STATES).filter(s => t.ess.some(k => ESS[k].hit[s]));
const sourceOf = (t, st) => [...t.ess].reverse().find(k => ESS[k].hit[st]);
function rarity(rng, wave) { const r = rng() * 100; return r < 2 + wave * .4 ? 3 : r < 13 + wave ? 2 : r < 45 ? 1 : 0; }
function rollRiders(rng, n, k, first, non) {
  const out = [], used = new Set();
  while (out.length < n) { const id = !out.length && first ? first : pickW(rng, RIDERS, (q, r) => used.has(q) || non && non.includes(q) ? 0 : r.w); used.add(id); const r = RIDERS[id]; let v = r.v[0] + rng() * (r.v[1] - r.v[0]); if (!r.flat) v *= k; out.push([id, r.int ? Math.max(1, Math.round(v)) : Math.max(.01, Math.round(v * 100) / 100)]); }
  return out;
}
// mélanges possibles tout de suite avec un élément de base
function mixes(t) { const l = []; for (const b of BASES) { let best = null; for (const h of t.ess) { const f = fuseOf(h, b); if (f && (ESS[f].tier < 3 || t.lvl >= 6) && (!best || ESS[f].tier > ESS[best.to].tier)) best = { el: b, with: h, to: f }; } if (best) l.push(best); } return l; }
function rollCard(rng, t, fam, wave, mix, el) {
  const rar = rarity(rng, wave), k = RARITIES[rar].pow, c = { fam, rar, el, riders: [], pr: null, cond: null, mix: null }, non = t.arme && ARMES[t.arme].non;
  if (fam === 'elem' || fam === 'combo') { c.riders = rollRiders(rng, rar > 1 ? 2 : 1, Math.pow(k, .7), null, non); c.name = ESS[mix ? mix.to : el].nm; if (mix) { c.el = mix.el; c.mix = { with: mix.with, to: mix.to }; } }
  const st = statesOf(t), s = st.length && rng() < .6 ? st[Math.floor(rng() * st.length)] : null;
  if (fam === 'power') {
    const trig = s ? STATES[s][1] : pickW(rng, TRIGGERS, (q, T) => T.need || q === 'leak' ? 0 : T.w);
    const src = t.ess[Math.floor(rng() * t.ess.length)], bases = ESS[src].tier === 1 ? [src] : BASES.filter(b => ESS[src].from.includes(b)); c.el = bases[Math.floor(rng() * bases.length)] || src;
    const pool = AFF[c.el] || ESS[src].pr.map(p => p[1]), eff = pool[Math.floor(rng() * pool.length)];
    c.pr = mkProc(rng, trig, eff, k * 1.25); c.pr.col = ESS[c.el].col; c.name = EFFECTS[eff].nm; if (s) c.syn = sourceOf(t, s);
  }
  if (fam === 'summon') { const l = Object.keys(SUMMONS); c.inv = l[Math.floor(rng() * l.length)]; c.riders = rollRiders(rng, 1, Math.pow(k, .7), null, non); c.name = SUMMONS[c.inv].card; }
  if (fam === 'stat') {
    c.riders = rollRiders(rng, rar > 0 ? 2 : 1, 1.9 * Math.pow(k, .75), null, non); c.name = STAT_NM[c.riders[0][0]];
    if (s && STATES[s][0]) { c.cond = { id: STATES[s][0], stat: 'dmg', v: Math.round(CONDS[STATES[s][0]].v * Math.pow(k, .6) * (.85 + rng() * .3) * 100) / 100 }; c.syn = sourceOf(t, s); }
    else if (rar > 1) { const id = pickW(rng, CONDS, (q, C) => ['hSlow', 'hBurn', 'hAcid', 'wound', 'kinds', 'high', 'low'].includes(q) ? (q === 'high' && t.high) || (q === 'low' && !t.high) ? 1 : 0 : 1), C = CONDS[id]; c.cond = { id, stat: 'dmg', v: Math.max(.01, Math.round(C.v * Math.pow(k, .5) * (.85 + rng() * .3) * 1000) / 1000) }; }
  }
  c.key = [fam, c.inv || '', c.el || '', c.mix ? c.mix.to : '', c.riders.map(r => r.join('')).sort().join('+'), c.pr ? c.pr.trig + c.pr.eff + Math.round((c.pr.d || c.pr.s || c.pr.cnt || 0) * 50) : '', c.cond ? c.cond.id + c.cond.v : ''].join('|');
  return c;
}
// Une main de n cartes, toutes différentes, jamais deux fois la même d'une partie à l'autre
function rollHand(rng, t, n, wave, seen) {
  const pick = l => l.splice(Math.floor(rng() * l.length), 1)[0], mx = mixes(t), mixEl = new Set(mx.map(m => m.el)), free = BASES.filter(b => !mixEl.has(b)), t3 = mx.filter(m => ESS[m.to].tier > 2), t2 = mx.filter(m => ESS[m.to].tier < 3);
  const fams = !t.ess.length ? Array(n).fill('elem') : n > 4 ? ['combo', 'combo', 'power', 'stat', 'elem'] : n > 3 ? ['combo', rng() < .5 ? 'combo' : 'power', 'stat', 'elem'] : ['combo', 'stat', rng() < .5 ? 'power' : 'elem'];
  if (!t.ess.length && n > 3) fams[n - 1] = 'stat';
  // une carte d'invocation : toujours tant que le canon n'a pas d'élément, une fois sur trois ensuite
  if (n > 3 && (!t.ess.length || rng() < .36)) fams[t.ess.length ? n > 4 ? 2 : 1 : n - 2] = 'summon';
  const hand = [], names = new Set(); let big = false;
  for (let fam of fams) {
    let mix = null, el = null;
    if (fam === 'combo') { if (t3.length && !big && rng() < .4) { mix = pick(t3); big = true; } else if (t2.length) mix = pick(t2); else fam = free.length ? 'elem' : 'power'; }
    if (fam === 'elem') { if (free.length) el = pick(free); else fam = rng() < .5 ? 'power' : 'stat'; }
    let c; for (let q = 0; q < 60; q++) { c = rollCard(rng, t, fam, wave, mix, el); if (!names.has(c.name) && !seen.has(c.key)) break; }
    names.add(c.name); hand.push(c);
  }
  return hand;
}
function essProcs(e) { return e.pr.map(([trig, eff, k]) => { const p = mkProc(null, trig, eff, k); p.col = e.col; return p; }); }
for (const k of ESS_KEYS) ESS[k].procs = essProcs(ESS[k]);

const fr1 = v => String(Math.round(v * 10) / 10).replace('.', ',');
// Phrases simples. pw = puissance du canon.
const HIT_TXT = {
  burn: (v, pw) => `met le feu (${frn(nf(v * pw))} dégâts/s)`, acid: (v, pw) => `empoisonne (${frn(nf(v * pw))} dégâts/s, traverse les armures)`, slow: v => `ralentit ${fr1(v)} s`, stun: v => `paralyse ${fr1(v)} s`, fear: v => `fait fuir ${fr1(v)} s`,
  mark: v => `${pc(v)} de chance de fragiliser le monstre`, knock: () => 'repousse les monstres', pierce: v => `traverse ${v} monstre${v > 1 ? 's' : ''} de plus`, count: v => `+${v} tir à la fois`, splash: v => `explosions +${pc(v)}`, area: v => `zones +${pc(v)}`, crit: v => `+${pc(v)} de coups critiques`, dmg: v => `+${pc(v)} de dégâts`,
  rate: v => `${v > 0 ? '+' : '−'}${pc(Math.abs(v))} de cadence`, range: v => `+${pc(v)} de portée`, luck: v => `pouvoirs +${pc(v)} plus fréquents`, gold: v => `+${pc(v)} d’or`,
};
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
const describeEss = (e, power) => ({ hit: Object.entries(e.hit).map(([k, v]) => HIT_TXT[k](v, power)), procs: e.procs.map(p => procText(p, power)) });
const procLine = (p, power) => { const q = procText(p, power); return `${q.when} : ${q.what}.`; };
// Une essence en une ou deux phrases
const essLine = (k, power) => { const d = describeEss(ESS[k], power); return `${cap1(d.hit.join(', '))}. ${d.procs.map(p => `${p.when} : ${p.what}.`).join(' ')}`; };

if (typeof module !== 'undefined') module.exports = { FORMS, ARMES, PW, BASE, ESS, FUSE, BASES, ESS_KEYS, fuseOf, rollHand, describeEss, essLine, procLine, CARD_N };

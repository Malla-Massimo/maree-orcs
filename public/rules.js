// Règles hors combat : difficultés, météo et obstacles. Sans dessin : la simulation s'en sert aussi sous Node.
'use strict';
// hp, n : résistance et nombre des monstres ; pv : points de vie du château, un de moins par monstre passé ; gold : pièces gagnées ; info : ce qu'on sait avant la vague (2 : tout, trajets compris ; 1 : grottes et quantités ; 0 : rien) ; wx : fréquence de la météo ; from : première vague touchée
const HARD = [
  { id: 'facile',    nm: 'Facile',    c: '#5da23c', hp: .7, n: .7, pv: 6000, gold: 1.3, info: 2, wx: 0,   from: 99, tx: 'Horde réduite, temps calme. Tu vois par où passe chaque vague.' },
  { id: 'normal',    nm: 'Normal',    c: '#3f8fd0', hp: 1,   n: 1,   pv: 5000,  gold: 1,    info: 1, wx: .35, from: 7,  tx: 'Tu sais d’où sort la horde et combien, pas par où elle passe. Un peu de météo.' },
  { id: 'difficile', nm: 'Difficile', c: '#dd8420', hp: 1.8, n: 1.25, pv: 4000, gold: .87, info: 0, wx: .7,  from: 4,  tx: 'Aucune annonce. Les vagues sont les mêmes à chaque essai : apprends-les par cœur.' },
  { id: 'cauchemar', nm: 'Cauchemar', c: '#c8351f', hp: 3.2, n: 1.5, pv: 3500, gold: .76,  info: 0, wx: 1,   from: 2,  tx: 'Aucune annonce, monstres très durs et une catastrophe à chaque vague.' },
];
// s : durée ; range, rate : portée et cadence des tours ; spd : vitesse des monstres au sol, volants, souterrains ; per : secondes entre deux coups du ciel
const WEATHER = {
  orage:    { nm: 'Orage',              c: '#ffe27a', s: 20, per: 1.7, tx: 'La foudre frappe la horde et bloque des tours 4 secondes.' },
  vent:     { nm: 'Tempête de vent',    c: '#d8e6e0', s: 20, range: .82, spd: [1, 1.3, 1], tx: 'Portée réduite, les volants sont plus rapides.' },
  sable:    { nm: 'Tempête de sable',   c: '#e8c27a', s: 22, range: .7, tx: 'Les tours voient beaucoup moins loin.' },
  crue:     { nm: 'Crue',               c: '#7ab8e8', s: 24, per: 2.4, spd: [.92, 1, 1.15], burn: .5, tx: 'Des mares apparaissent partout, le feu brûle deux fois moins.' },
  seisme:   { nm: 'Tremblement de terre', c: '#d89a5a', s: 16, per: 2.2, spd: [1, 1, 1.35], tx: 'Des tours se bloquent, les souterrains accélèrent.' },
  blizzard: { nm: 'Blizzard',           c: '#e6f4ff', s: 24, rate: .72, spd: [.86, .8, 1.1], tx: 'Les tours tirent moins vite, la horde avance moins vite.' },
  meteores: { nm: 'Pluie de feu',       c: '#ff8a3a', s: 18, per: 1.3, tx: 'Des météores tombent sur les monstres et sur les tours.' },
  brume:    { nm: 'Brume maudite',      c: '#a8d8b8', s: 22, range: .8, rise: .25, tx: 'On voit mal, et un monstre sur quatre se relève.' },
  lune:     { nm: 'Lune de sang',       c: '#ff5a4a', s: 22, spd: [1.22, 1.22, 1.22], gold: 1.5, tx: 'La horde enrage et court, mais rapporte moitié plus de pièces.' },
};
const WX_POOL = { vallon: ['orage', 'vent'], terrasses: ['vent', 'orage', 'brume'], dunes: ['sable', 'seisme'], marais: ['crue', 'brume'], citadelle: ['orage', 'seisme'], col: ['blizzard', 'vent'], tombes: ['lune', 'brume', 'seisme'], volcan: ['meteores', 'seisme'], cristal: ['orage', 'lune', 'vent'], siege: Object.keys(WEATHER), coude: ['orage', 'vent'], vannes: ['blizzard', 'vent'], boucle: ['sable', 'seisme'], losanges: ['vent', 'orage', 'brume'], colonnes: ['meteores', 'seisme'], coeur: ['lune', 'brume', 'orage'] };
// Trois couches : 0 au sol, 1 dans les airs, 2 sous terre. Chaque obstacle n'arrête que la sienne.
const LAYERS = [{ nm: 'au sol', c: '#ffa04a', key: '1' }, { nm: 'volants', c: '#7fdcff', key: '2' }, { nm: 'sous terre', c: '#d6a06a', key: '3' }];
// L'obstacle : un seul, qui arrête tout le monde. cost : prix pour la longueur ref ; len : longueur maximale ; max : nombre au départ (+1 à la vague 10, +1 sur les très grandes cartes) ; nage : part de la horde qui traverse quand même, au ralenti, par son chemin naturel
const WALL = { nm: 'Rivière maudite', c: '#5cc8d8', cost: 110, ref: 150, len: 200, max: 2, nage: .35, lv: ['Rivière maudite', 'Rivière d’orage', 'Repaire du ver'], tx: 'Creuse d’un point à un autre. L’eau arrête ceux qui marchent, la brume ceux qui volent, le ver ceux qui creusent : la plupart changent de route, mais un tiers de la horde traverse à la nage.', up: ['', 'Les berges boueuses ralentissent la horde et la foudre frappe le plus costaud.', 'Le ver géant sort de l’eau pour dévorer les monstres et déterrer les fouisseurs.'], bolt: [0, 0, 1.7, 1.1], bite: 2.6 };
if (typeof module !== 'undefined') module.exports = { HARD, WEATHER, WX_POOL, LAYERS, WALL };

// Liste des styles de canons et des créatures invoquées. Sans dessin : la simulation s'en sert aussi sous Node.
'use strict';
const STYLE_LIST = ['medieval', 'steampunk', 'futur', 'pirate', 'samourai', 'azteque', 'ferraille', 'nain', 'empire', 'rebelle', 'viking', 'dragon', 'necro', 'portail', 'elfe', 'abysses', 'insecte', 'alien', 'citrouille', 'celeste', 'volcan', 'glace', 'arcane', 'jungle', 'egypte', 'tempete', 'cristal', 'champi', 'jumele', 'ion', 'plasma', 'rail', 'bio', 'prisme', 'baliste', 'trebuchet', 'chaudron', 'arbalete', 'cloche', 'mortier', 'forge', 'gatling', 'tesla', 'scie', 'presse', 'gaz', 'ossuaire', 'enfer', 'vampire', 'vigie', 'serpent', 'pagode'];
// Le style arrive avec la première évolution et va avec la carte : le premier de la liste qui n'a pas encore servi
const STYLE_FOR = {
  feu: ['enfer', 'forge', 'dragon', 'volcan', 'ferraille', 'nain', 'pagode'], eau: ['abysses', 'pirate', 'vigie', 'viking', 'pagode'], roche: ['trebuchet', 'azteque', 'serpent', 'nain', 'egypte', 'medieval', 'presse'], vent: ['tempete', 'baliste', 'cloche', 'elfe', 'samourai', 'celeste', 'vigie'],
  foudre: ['tesla', 'tempete', 'ion', 'rail', 'futur', 'steampunk'], glace: ['glace', 'prisme', 'cristal', 'viking', 'futur'], plante: ['jungle', 'champi', 'elfe', 'bio', 'serpent'], peste: ['gaz', 'champi', 'insecte', 'citrouille', 'necro'],
  lumiere: ['egypte', 'celeste', 'cristal', 'rebelle', 'prisme', 'ion'], ombre: ['vampire', 'necro', 'portail', 'ossuaire', 'citrouille'], metal: ['gatling', 'mortier', 'jumele', 'arbalete', 'scie', 'empire', 'medieval', 'steampunk', 'presse'], arcane: ['arcane', 'portail', 'cristal', 'vampire', 'elfe'], acide: ['gaz', 'bio', 'plasma', 'alien', 'champi'], huile: ['chaudron', 'forge', 'ferraille', 'steampunk', 'baliste', 'mortier'],
  dragonnet: ['dragon', 'volcan'], squelette: ['ossuaire', 'necro', 'pirate'], necromancien: ['vampire', 'necro', 'ossuaire'], mage: ['arcane', 'cristal', 'elfe'], outremonde: ['portail', 'alien', 'bio'], drone: ['empire', 'futur', 'jumele', 'rail'], golem: ['forge', 'nain', 'azteque', 'presse'], loup: ['jungle', 'viking', 'samourai'], fantome: ['citrouille', 'ossuaire', 'cloche'],
};
// les canons des parties enregistrées avant le nouveau style
const STYLE_OLD = { bonbon: 'champi', cirque: 'cloche', magie: 'arcane', rock: 'tesla', pixel: 'plasma', western: 'gatling', briques: 'medieval' };
// n : combien à la fois ; d : dégâts d'un coup (part de la puissance du canon) ; cd : secondes entre deux coups ; r : rayon du coup ; at : distance d'attaque ; hits : monstres touchés en moyenne
const SUMMONS = {
  dragonnet:    { nm: 'Dragonnets', un: 'dragonnet', card: 'Nid de dragonnets', n: 2, d: .3, cd: 1.1, r: 24, at: 46, spd: 120, fly: 1, life: 40, size: 34, hits: 4, col: '#ff7a2a', tx: 'volent au-dessus de la horde et crachent du feu' },
  squelette:    { nm: 'Squelettes', un: 'squelette', card: 'Cimetière maudit', n: 4, d: .36, cd: .9, r: 13, at: 13, spd: 78, life: 16, size: 25, hits: 1.6, col: '#7dff7a', tx: 'chargent et découpent les monstres' },
  necromancien: { nm: 'Nécromancien', un: 'nécromancien', card: 'Pacte du nécromancien', n: 1, d: .5, cd: 1.6, r: 26, at: 90, spd: 52, life: 60, size: 34, hits: 4, col: '#c96bff', tx: 'maudit les monstres et relève les morts en squelettes', txp: 'maudissent les monstres et relèvent les morts en squelettes' },
  mage:         { nm: 'Mages', un: 'mage', card: 'Tour des mages', n: 2, d: .34, cd: 1.3, r: 0, at: 100, spd: 58, life: 40, size: 30, hits: 4, col: '#6fc8ff', tx: 'lancent des éclairs qui ralentissent' },
  outremonde:   { nm: 'Horreur d’un autre monde', un: 'horreur', card: 'Portail d’outre-monde', n: 1, d: .6, cd: 1.5, r: 38, at: 34, spd: 64, fly: 1, life: 40, size: 46, hits: 7, col: '#8a5cff', tx: 'fouette la foule de ses tentacules et sème la panique', txp: 'fouettent la foule de leurs tentacules et sèment la panique' },
  drone:        { nm: 'Drones', un: 'drone', card: 'Baie de drones', n: 3, d: .3, cd: .75, r: 0, at: 80, spd: 130, fly: 1, life: 40, size: 24, hits: 1, col: '#ff4a4a', tx: 'tournent en patrouille et tirent au laser' },
  golem:        { nm: 'Golem', un: 'golem', card: 'Golem de pierre', n: 1, d: .8, cd: 1.9, r: 36, at: 22, spd: 44, life: 60, size: 44, hits: 6, col: '#ffb52e', tx: 'écrase le sol, assomme et repousse la horde', txp: 'écrasent le sol, assomment et repoussent la horde' },
  loup:         { nm: 'Loups', un: 'loup', card: 'Meute de loups', n: 3, d: .42, cd: .8, r: 11, at: 13, spd: 140, life: 30, size: 28, hits: 1.3, col: '#8fffd0', tx: 'foncent sur les monstres et les mordent' },
  fantome:      { nm: 'Fantômes', un: 'fantôme', card: 'Bal des fantômes', n: 3, d: .24, cd: 1.1, r: 22, at: 16, spd: 72, fly: 1, life: 30, size: 28, hits: 3, col: '#cfe8ff', tx: 'traversent la foule et font fuir les monstres' },
};
if (typeof module !== 'undefined') module.exports = { STYLE_LIST, STYLE_FOR, STYLE_OLD, SUMMONS };

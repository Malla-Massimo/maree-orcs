// Familles de monstres : caractère, noms des sept rôles, et où on les croise. Sans dessin : la simulation s'en sert aussi sous Node.
'use strict';
const ROLES = ['grunt', 'runner', 'shield', 'split', 'brute', 'shaman', 'boss'];
// hp, spd : par rapport aux orques ; h : taille à l'écran ; tx : ce qui les rend différents
const FAMS = [
  { id: 'orque',   nm: 'Orques',        hp: 1,    spd: 1,    tx: 'La horde classique, nombreuse et têtue.', un: ['Orque', 'Gobelin', 'Orque cuirassé', 'Gelée violette', 'Troll', 'Chaman orque', 'Roi des orques'], c: ['#7cab3a', '#4c6b22'] },
  { id: 'nain',    nm: 'Nains',         hp: 1.35, spd: .84,  tx: 'Lents mais très solides.', un: ['Guerrier nain', 'Porteur de bombe', 'Garde de fer', 'Tavernier', 'Marteleur à vapeur', 'Maître des runes', 'Roi sous la montagne'], c: ['#c4763a', '#7a4420'] },
  { id: 'elfe',    nm: 'Elfes noirs',   hp: .74,  spd: 1.24, tx: 'Rapides et fragiles.', un: ['Elfe noir', 'Voleuse elfe', 'Garde-feuille', 'Esprit des bois', 'Homme-arbre', 'Prêtresse de lune', 'Reine des elfes noirs'], c: ['#a58ad8', '#5b3f8c'] },
  { id: 'taureau', nm: 'Minotaures',    hp: 1.5,  spd: .96,  tx: 'Peu nombreux, ils encaissent énormément.', un: ['Minotaure', 'Taurillon', 'Taureau de fer', 'Sanglier boucher', 'Grand taureau', 'Chèvre sorcière', 'Seigneur minotaure'], c: ['#a0623c', '#5e3420'] },
  { id: 'mort',    nm: 'Morts-vivants', hp: .85,  spd: .92,  tx: 'Un sur cinq se relève après sa mort.', un: ['Squelette', 'Goule', 'Chevalier mort', 'Zombie bouffi', 'Abomination', 'Liche', 'Roi des morts'], c: ['#d8d2b8', '#6f8a5a'] },
  { id: 'demon',   nm: 'Démons',        hp: 1.05, spd: 1.06, tx: 'Le feu ne leur fait presque rien, la glace les fragilise.', un: ['Diablotin', 'Chien de lave', 'Garde infernal', 'Magma vivant', 'Brute des enfers', 'Cultiste', 'Seigneur démon'], c: ['#d8402a', '#7a1a14'] },
  { id: 'bete',    nm: 'Bêtes',         hp: .82,  spd: 1.16, tx: 'Une meute qui court vite.', un: ['Loup', 'Araignée géante', 'Tortue blindée', 'Crapauds', 'Ours furieux', 'Chouette chamane', 'Chimère'], c: ['#8a7a6a', '#4a3a30'] },
  { id: 'dragon',  nm: 'Dragons',       hp: 1.25, spd: .7,   fly: 1, lay: 1, tx: 'Ils volent au-dessus de la foule, et les flaques au sol ne les touchent pas.', un: ['Dragonneau', 'Vouivre verte', 'Dragon cuirassé', 'Dragon dodu', 'Dragon noir', 'Dragon-plume', 'Dragon ancien'], c: ['#d8502a', '#7a2418'] },
  { id: 'taupe',   nm: 'Fouisseurs',    hp: 1.1,  spd: .74,  lay: 2, tx: 'Ils creusent sous la foule. Enterrés, les tirs directs leur font peu de mal : explosions, chocs et rivière au ver géant les font sortir.', un: ['Taupe mineuse', 'Ver mordeur', 'Taupe cuirassée', 'Grosse larve', 'Taupe éventreuse', 'Taupe sourcière', 'Ver dévoreur'], c: ['#8a6a4e', '#4a3422'] },
];
const FAM = {}; FAMS.forEach((f, i) => FAM[f.id] = i);
const DRAGON = FAM.dragon, MORT = FAM.mort, DEMON = FAM.demon, TAUPE = FAM.taupe, LAY = FAMS.map(f => f.lay || 0);   // LAY : 0 au sol, 1 volant, 2 souterrain
// Qui vit où. La première famille ouvre la partie, les autres arrivent ensuite.
const FAM_POOL = {
  vallon: ['orque', 'bete', 'nain', 'taureau', 'taupe', 'dragon'], terrasses: ['elfe', 'orque', 'bete', 'taureau', 'taupe', 'dragon'], dunes: ['mort', 'taureau', 'orque', 'demon', 'taupe', 'dragon'], marais: ['bete', 'orque', 'mort', 'elfe', 'taupe', 'dragon'],
  citadelle: ['nain', 'orque', 'taureau', 'elfe', 'taupe', 'dragon'], col: ['nain', 'bete', 'mort', 'orque', 'taupe', 'dragon'], tombes: ['mort', 'demon', 'orque', 'bete', 'taupe', 'dragon'], volcan: ['demon', 'taureau', 'orque', 'nain', 'taupe', 'dragon'],
  cristal: ['elfe', 'demon', 'nain', 'bete', 'taupe', 'dragon'], siege: ['orque', 'nain', 'elfe', 'taureau', 'mort', 'demon', 'bete', 'taupe', 'dragon'],
  coude: ['orque', 'bete', 'nain', 'elfe', 'taupe', 'dragon'], vannes: ['nain', 'orque', 'bete', 'mort', 'taupe', 'dragon'], boucle: ['orque', 'mort', 'taureau', 'demon', 'taupe', 'dragon'], losanges: ['elfe', 'orque', 'taureau', 'bete', 'taupe', 'dragon'], colonnes: ['demon', 'orque', 'nain', 'taureau', 'taupe', 'dragon'], coeur: ['mort', 'demon', 'orque', 'elfe', 'taupe', 'dragon'],
};
if (typeof module !== 'undefined') module.exports = { ROLES, FAMS, FAM, DRAGON, MORT, DEMON, TAUPE, LAY, FAM_POOL };

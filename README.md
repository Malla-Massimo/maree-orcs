# Marée d'orcs

Tower defense solo au navigateur, prêt pour [Le Hub](https://github.com/KevinJordil/hub). Quand un salon l'ouvre, chacun choisit sa carte et sa difficulté et joue sa propre partie.

## L'ajouter au hub

« Admin », coller l'adresse de ce dépôt, « Ajouter ce jeu ». La fiche est dans `hub/jeu.json`, l'image dans `hub/vignette.webp`.

## Le lancer seul

```sh
npm start      # http://localhost:8080
npm test
```

Pour l'essayer dans le hub sans Docker, depuis le dossier du hub : `npm run essayer -- ../maree-orcs http://localhost:3000` (jeu lancé avec `PORT=3000 npm start`).

## Comment c'est rangé

- `serveur.js` : donne les fichiers de `public/`, et rien d'autre. Aucune dépendance.
- `public/` : le jeu. `sim.js` (bataille), `maps.js` (cartes), `rules.js` (difficultés, météo), `render.js` et `ground.js` (rendu WebGL2), `ui.js` (interface).

Les parties, records et réglages restent dans le navigateur de chaque joueur (`localStorage`, que le hub limite à 300 Ko).

Polices : Alegreya Sans et Cinzel, licence SIL OFL (`public/polices/`).

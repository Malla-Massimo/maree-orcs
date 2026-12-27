# Marée d'orcs

Tower defense au navigateur, prêt pour [Le Hub](https://github.com/KevinJordil/hub). Tout le salon affronte la même horde (même carte, même difficulté, mêmes vagues), chacun devant son château. Celui qui repousse le plus de vagues gagne.

## L'ajouter au hub

« Admin », coller l'adresse de ce dépôt, « Ajouter ce jeu ». La fiche est dans `hub/jeu.json`, l'image dans `hub/vignette.webp`.

## Le lancer seul

```sh
npm ci
npm start      # http://localhost:8080 : le jeu en solo, sans salon
npm test       # le serveur : salles, places, classement
```

Pour l'essayer dans le hub sans Docker, depuis le dossier du hub : `npm run essayer -- ../maree-dorcs http://localhost:3000` (jeu lancé avec `PORT=3000 npm start`).

## Comment c'est rangé

- `serveur.js` : donne les fichiers de `public/` et tient une salle par partie du hub (réglages, horde, avancée de chacun, classement). Une place se retrouve avec une clé gardée par le hub.
- `public/salon.js` : le lien entre le jeu et le salon. Sans `window.hub`, il ne fait rien.
- `public/` : le jeu. `sim.js` (bataille), `maps.js` (cartes), `rules.js` (difficultés, météo), `render.js` et `ground.js` (rendu WebGL2), `ui.js` (interface).

La bataille est calculée dans le navigateur de chaque joueur. Le serveur refuse les avancées impossibles (vagues trop rapides, retours en arrière, valeurs hors limites), mais ne rejoue pas la partie : un joueur décidé à tricher le pourrait.

## Score

100 points par vague repoussée. À la fin s'ajoute la part des PV gardés, ou la part de la dernière horde arrêtée. Le classement tombe quand plus personne ne se bat ; quelqu'un d'inactif 3 minutes ou parti 90 secondes n'est plus attendu.

Polices : Alegreya Sans et Cinzel, licence SIL OFL (`public/polices/`).

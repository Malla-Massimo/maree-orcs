FROM node:24-alpine
WORKDIR /jeu
COPY package.json serveur.js ./
COPY public ./public
USER node
ENV PORT=8080
CMD ["node", "serveur.js"]

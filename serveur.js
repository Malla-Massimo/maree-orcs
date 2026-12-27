// Marée d'orcs : un jeu solo. Le serveur ne fait que donner les fichiers du jeu, tout se joue dans le navigateur.
// Rien n'est reçu ni gardé ici : parties et records restent dans le navigateur de chaque joueur.
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";

// ---------- Fichiers : tout est lu une fois au démarrage, seul ce qui est dans public/ peut être demandé
const TYPES = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", webp: "image/webp", woff2: "font/woff2", txt: "text/plain; charset=utf-8" };
const racine = new URL("public/", import.meta.url), fichiers = new Map();
for (const f of readdirSync(racine, { recursive: true, withFileTypes: true })) {
  if (!f.isFile()) continue;
  const chemin = `${f.parentPath}/${f.name}`.slice(racine.pathname.length).replace(/^\/+/, ""), ext = f.name.split(".").pop(); if (!TYPES[ext]) continue;
  const corps = readFileSync(new URL(chemin, racine)), texte = /html|js|css|txt/.test(ext);
  fichiers.set(`/${chemin}`, { type: TYPES[ext], corps, gz: texte ? gzipSync(corps) : null, etag: `"${createHash("sha256").update(corps).digest("hex").slice(0, 20)}"` });
}
fichiers.set("/", fichiers.get("/index.html"));

const http = createServer((req, res) => {
  const f = fichiers.get(req.url.split("?")[0]);
  if (!f || (req.method !== "GET" && req.method !== "HEAD")) return res.writeHead(f ? 405 : 404).end();
  const h = { "content-type": f.type, "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", etag: f.etag, "cache-control": "no-cache", vary: "accept-encoding" };   // toujours vérifié, jamais renvoyé pour rien
  if (req.headers["if-none-match"]?.includes(f.etag)) return res.writeHead(304, h).end();
  const gz = f.gz && /\bgzip\b/.test(req.headers["accept-encoding"] ?? ""), corps = gz ? f.gz : f.corps;
  if (gz) h["content-encoding"] = "gzip";
  res.writeHead(200, { ...h, "content-length": corps.length }).end(req.method === "HEAD" ? undefined : corps);
});

http.listen(Number(process.env.PORT ?? 8080), "0.0.0.0", () => console.log("Marée d'orcs est prêt"));
process.on("SIGTERM", () => process.exit(0));

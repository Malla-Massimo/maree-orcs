// Marée d'orcs dans le hub. Le serveur donne les fichiers du jeu et tient une salle par partie : mêmes réglages et même horde
// pour tous, l'avancée de chacun, et le classement. Chaque navigateur fait tourner sa propre bataille.
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { WebSocketServer } from "ws";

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
  const h = { "content-type": f.type, etag: f.etag, "cache-control": "no-cache", vary: "accept-encoding" };   // toujours vérifié, jamais renvoyé pour rien
  if (req.headers["if-none-match"]?.includes(f.etag)) return res.writeHead(304, h).end();
  const gz = f.gz && /\bgzip\b/.test(req.headers["accept-encoding"] ?? ""), corps = gz ? f.gz : f.corps;
  if (gz) h["content-encoding"] = "gzip";
  res.writeHead(200, { ...h, "content-length": corps.length }).end(req.method === "HEAD" ? undefined : corps);
});

// ---------- Salles
const VAGUES = { vallon: 15, terrasses: 15, dunes: 20, marais: 20, citadelle: 20, col: 20, tombes: 20, volcan: 25, cristal: 25, siege: 30 };
const SALLES = 200, PLACES = 16;
const DUREE = {
  vague: +process.env.MIN_VAGUE || 8_000,        // aucune vague ne peut être repoussée plus vite, même en x3
  inactif: +process.env.INACTIF || 180_000,      // connecté mais ne fait rien : on ne l'attend plus pour classer
  absent: +process.env.ABSENT || 90_000,         // page fermée : pareil
  menage: 16 * 60_000,                           // le hub garde les places un quart d'heure
};
const salles = new Map();
const entre = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

function ouvrir(nom, m) {
  const carte = Object.hasOwn(VAGUES, m.carte) ? m.carte : "vallon", h = createHash("sha256").update(nom).digest().readUInt32BE(0);
  const s = { nom, carte, difficulte: entre(+m.difficulte, 0, 3) ? +m.difficulte : 1, vagues: entre(+m.vagues, 1, 30) ? Math.min(+m.vagues, VAGUES[carte]) : VAGUES[carte], horde: entre(+m.horde, 1, 99) ? +m.horde : 100 + (h % 99_900), joueurs: new Map(), fini: false, prevu: null, vide: Date.now() };
  salles.set(nom, s); return s;
}
// 100 points par vague repoussée. À la fin s'ajoute ce qui départage : les PV gardés, ou la part de la dernière horde abattue.
const points = (s, j) => j.vagues * 100 + (j.vagues >= s.vagues ? j.pv : Math.min(99, j.part));
const arrive = (j) => j.phase === "tombe" || j.phase === "gagne";
const vue = (s) => ({ t: "etat", fini: s.fini, joueurs: [...s.joueurs.values()].map((j) => ({ id: j.id, nom: j.nom, couleur: j.couleur, vagues: j.vagues, pv: j.pv, part: j.part, phase: j.phase, points: points(s, j), la: !!j.ws })).sort((a, b) => b.points - a.points) });
const dire = (ws, m) => ws?.readyState === 1 && ws.send(JSON.stringify(m));
function raconter(s, vite) {   // plusieurs changements d'affilée ne partent qu'une fois
  const partir = () => { clearTimeout(s.prevu); s.prevu = null; const m = vue(s); for (const j of s.joueurs.values()) dire(j.ws, m); };
  if (vite) partir(); else s.prevu ??= setTimeout(partir, 400);
}
function battre(t = Date.now()) {
  for (const s of salles.values()) {
    const l = [...s.joueurs.values()];
    if (l.some((j) => j.ws)) s.vide = t; else if (t - s.vide > DUREE.menage) { clearTimeout(s.prevu); salles.delete(s.nom); continue; }
    // On classe quand plus personne ne se bat. Il faut au moins une bataille terminée, et quelqu'un pour l'entendre.
    if (s.fini || !l.some((j) => j.ws) || !l.some(arrive)) continue;
    if (l.every((j) => arrive(j) || t - (j.ws ? j.vu : j.parti) > (j.ws ? DUREE.inactif : DUREE.absent))) { s.fini = true; raconter(s, true); }
  }
}
setInterval(battre, 1000).unref();

function avancer(s, j, m, t = Date.now()) {
  if (s.fini || arrive(j)) return;
  if (!entre(m.vagues, 0, s.vagues) || !entre(m.pv, 0, 100) || !entre(m.part, 0, 100) || typeof m.bat !== "boolean" || typeof m.tombe !== "boolean") return;
  if (m.vagues < j.vagues) return;                                              // on ne recule pas
  if (m.vagues > j.vagues && m.vagues * DUREE.vague > t - j.debut) return;      // trop rapide pour être vrai
  const phase = m.vagues >= s.vagues ? "gagne" : m.tombe ? "tombe" : m.bat ? "bat" : "prepare", gestes = entre(m.gestes, 0, 1e9) ? m.gestes : j.gestes;
  if (gestes !== j.gestes || m.vagues !== j.vagues || m.part !== j.part) j.vu = t;
  const neuf = phase !== j.phase || m.vagues !== j.vagues, change = neuf || m.pv !== j.pv || m.part !== j.part;
  Object.assign(j, { vagues: m.vagues, pv: m.tombe ? 0 : m.pv, part: phase === "bat" || phase === "tombe" ? m.part : 0, phase, gestes });
  if (change) raconter(s, neuf);
}

const wss = new WebSocketServer({ server: http, maxPayload: 2048 });
wss.on("connection", (ws) => {
  let s = null, j = null, recus = 0, depuis = 0; ws.vivant = true; ws.on("pong", () => (ws.vivant = true)); ws.on("error", () => ws.terminate());
  ws.on("message", (brut) => {
    const t = Date.now(); if (t - depuis > 1000) { depuis = t; recus = 0; } if (++recus > 20) return;
    let m; try { m = JSON.parse(brut); } catch { return; }
    if (!m || typeof m !== "object" || Object.values(m).some((v) => v && typeof v === "object")) return;
    if (m.t === "etat" && j?.ws === ws) return avancer(s, j, m, t);
    if (m.t !== "entrer" || s) return;
    const nom = String(m.salle ?? "").slice(0, 60), id = String(m.id ?? "").slice(0, 40), cle = String(m.cle ?? "").slice(0, 60);
    if (!nom || !id || !cle || (!salles.has(nom) && salles.size >= SALLES)) return;
    const salle = salles.get(nom) ?? ouvrir(nom, m), deja = salle.joueurs.get(id);
    // Tout le salon connaît l'identifiant : c'est la clé, connue de lui seul, qui rend sa place à quelqu'un.
    if (deja ? deja.cle !== cle : salle.fini || salle.joueurs.size >= PLACES) return ws.close(4001);
    s = salle; j = deja ?? { id, cle, nom: String(m.nom ?? "Joueur").slice(0, 16), couleur: /^#[0-9a-f]{6}$/i.test(m.couleur) ? m.couleur : "#888888", vagues: 0, pv: 100, part: 0, phase: "prepare", gestes: 0, debut: t, vu: t, parti: 0, ws: null };
    const vieux = j.ws; j.ws = ws; j.vu = t; s.joueurs.set(id, j); vieux?.close(4002);
    dire(ws, { t: "place", carte: s.carte, difficulte: s.difficulte, vagues: s.vagues, horde: s.horde, fini: s.fini, moi: { vagues: j.vagues, pv: j.pv, phase: j.phase } });
    raconter(s, true);
  });
  ws.on("close", () => { if (j?.ws !== ws) return; j.ws = null; j.parti = Date.now(); raconter(s); });
});
// Un réseau coupé sans prévenir ne doit pas laisser quelqu'un « connecté » pour toujours.
setInterval(() => { for (const ws of wss.clients) { if (!ws.vivant) { ws.terminate(); continue; } ws.vivant = false; ws.ping(); } }, 20_000).unref();

http.listen(Number(process.env.PORT ?? 8080), "0.0.0.0", () => console.log("Marée d'orcs est prêt"));
process.on("SIGTERM", () => process.exit(0));

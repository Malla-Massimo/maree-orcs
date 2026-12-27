import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { WebSocket } from "ws";
const PORT = 18000 + (process.pid % 1000), ici = `127.0.0.1:${PORT}`, pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
const p = spawn(process.execPath, ["serveur.js"], { env: { ...process.env, PORT, MIN_VAGUE: "100", ABSENT: "1500", INACTIF: "60000", MUET: "1000" }, stdio: ["ignore", "pipe", "inherit"] });
await new Promise((ok) => p.stdout.once("data", ok)); test.after(() => p.kill());
async function client(salle, id, plus = {}) {
  const ws = new WebSocket(`ws://${ici}/ws`), c = { ws, recus: [], code: 0 }; ws.on("message", (b) => { const m = JSON.parse(b); c[m.t] = m; c.recus.push(m); }); ws.on("close", (k) => (c.code = k));
  await new Promise((ok) => ws.on("open", ok)); c.dire = (m) => ws.send(typeof m === "string" ? m : JSON.stringify(m));
  c.dire({ t: "entrer", salle, id, cle: `cle-${id}`, nom: id, couleur: "#112233", carte: "dunes", difficulte: "2", vagues: "5", horde: "nouvelle", ...plus }); await pause(80); return c;
}
const bat = (vagues, plus) => ({ t: "etat", vagues, pv: 80, part: 0, bat: false, tombe: false, gestes: 1, ...plus });

test("fichiers : page, compression, 304, rien hors de public/", async () => {
  const r = await fetch(`http://${ici}/`); assert.equal(r.status, 200); assert.match(await r.text(), /Marée d'orcs/); assert.equal(r.headers.get("content-encoding"), "gzip");
  assert.equal((await fetch(`http://${ici}/`, { headers: { "if-none-match": r.headers.get("etag") } })).status, 304);
  for (const x of ["/serveur.js", "/../serveur.js", "/%2e%2e/package.json", "/package.json"]) assert.equal((await fetch(`http://${ici}${x}`)).status, 404);
});
test("même partie : mêmes réglages et même horde ; autre partie : autre horde", async () => {
  const a = await client("p1", "a"), b = await client("p1", "b", { carte: "vallon" }), c = await client("p2", "c");
  assert.deepEqual([a.place.carte, a.place.difficulte, a.place.vagues], ["dunes", 2, 5]); assert.equal(b.place.carte, "dunes"); assert.equal(a.place.horde, b.place.horde); assert.notEqual(a.place.horde, c.place.horde); assert.equal(b.etat.joueurs.length, 2);
});
test("classement quand tout le monde a fini, puis porte fermée", async () => {
  const a = await client("p3", "a"), b = await client("p3", "b"); await pause(600);
  a.dire(bat(2, { bat: true, part: 40 })); await pause(50); a.dire(bat(2, { tombe: true, part: 55 })); await pause(1300); assert.equal(b.etat.fini, false);
  b.dire(bat(5)); await pause(1500); assert.equal(b.etat.fini, true); assert.deepEqual(b.etat.joueurs.map((j) => [j.id, j.points, j.phase]), [["b", 580, "gagne"], ["a", 255, "tombe"]]);
  a.dire(bat(5)); await pause(100); assert.equal(a.etat.joueurs[1].points, 255); assert.equal((await client("p3", "z")).code, 4001);
});
test("place rendue avec la clé, refusée sans", async () => {
  const a = await client("p4", "a"); await pause(400); a.dire(bat(2, { bat: true, pv: 33 })); await pause(80); a.ws.close(); await pause(50);
  assert.equal((await client("p4", "a", { cle: "voleur" })).code, 4001); const b = await client("p4", "a"); assert.deepEqual(b.place.moi, { vagues: 2, pv: 33, phase: "bat" });
});
test("un absent ne bloque pas le classement", async () => {
  const a = await client("p5", "a"), b = await client("p5", "b"); await pause(300); a.ws.close(); b.dire(bat(1, { tombe: true, part: 10 })); await pause(700); assert.equal(b.etat.fini, false); await pause(2200); assert.equal(b.etat.fini, true);
});
test("messages de travers et vagues impossibles : ignorés", async () => {
  const a = await client("p6", "a"); for (const m of ["{", "null", "[]", "3", '{"t":"etat"}', '{"t":{"a":1}}', JSON.stringify(bat(1e9)), JSON.stringify(bat(-1)), JSON.stringify(bat(1.5)), JSON.stringify(bat("1")), JSON.stringify(bat(0, { pv: 5000 }))]) a.dire(m);
  await pause(80); assert.equal(a.etat.joueurs[0].points, 0); const b = await client("p6", "b"); b.dire(bat(5)); await pause(80); assert.equal(b.etat.joueurs.find((j) => j.id === "b").vagues, 0);
  a.dire("x".repeat(5000)); await pause(80); assert.equal(a.code, 1009); assert.equal((await fetch(`http://${ici}/`)).status, 200);
});
test("une seule adresse ne peut pas prendre toutes les salles ni toutes les connexions", async () => {
  const ouvre = (ip, chemin = "/ws") => new Promise((ok) => { const ws = new WebSocket(`ws://${ici}${chemin}`, { headers: { "x-forwarded-for": ip } }); ws.on("error", () => ok(null)); ws.on("open", () => ok(ws)); ws.on("close", (c) => (ws.code = c)); });
  assert.equal(await ouvre("10.0.0.1", "/ailleurs"), null);
  const l = []; for (let k = 0; k < 60; k++) l.push(await ouvre("10.0.0.1")); assert.equal(l.filter(Boolean).length, 48);
  l.slice(0, 20).forEach((ws, k) => ws.send(JSON.stringify({ t: "entrer", salle: `s${k}`, id: "x", cle: "x" }))); await pause(200); assert.equal(l.slice(0, 20).filter((ws) => ws.code === 4003).length, 8);
  l[0].close(); await pause(100); const encore = await ouvre("10.0.0.1"); let place = false; encore.on("message", () => (place = true)); encore.send(JSON.stringify({ t: "entrer", salle: "neuve", id: "x", cle: "x" })); await pause(150); assert.equal(place, true);   // sa salle vide est libérée
  await pause(1200); assert.equal(l.slice(20, 48).filter((ws) => ws.readyState === 1).length, 0);   // muettes : raccrochées
});
test("les cartes du jeu, du serveur et de la fiche sont les mêmes", async () => {
  const { readFileSync } = await import("node:fs"), vm = await import("node:vm");
  const jeu = JSON.parse(vm.runInNewContext(`${readFileSync("public/maps.js", "utf8")};JSON.stringify(LEVELS.map((l) => [l.id, l.waves]))`)).sort(), serveur = /const VAGUES = (\{.*?\});/.exec(readFileSync("serveur.js", "utf8"))[1];
  assert.deepEqual(Object.entries(vm.runInNewContext(`(${serveur})`)).sort(), jeu);
  assert.deepEqual(JSON.parse(readFileSync("hub/jeu.json", "utf8")).options.find((o) => o.id === "carte").choix.map((c) => c.valeur).sort(), jeu.map(([id]) => id));
});

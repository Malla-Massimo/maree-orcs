import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { connect } from "node:net";
const PORT = 18000 + (process.pid % 1000), ici = `http://127.0.0.1:${PORT}`;
const p = spawn(process.execPath, ["serveur.js"], { env: { ...process.env, PORT }, stdio: ["ignore", "pipe", "inherit"] });
await new Promise((ok) => p.stdout.once("data", ok)); test.after(() => p.kill());
const brut = (t) => new Promise((ok) => { const s = connect(PORT, "127.0.0.1", () => s.write(t)); let r = ""; s.on("data", (d) => (r += d)); s.on("error", () => ok("")); s.on("close", () => ok(r.split("\r\n")[0])); setTimeout(() => s.destroy(), 300); });

test("page, compression, 304", async () => {
  const r = await fetch(`${ici}/`); assert.equal(r.status, 200); assert.equal(r.headers.get("content-encoding"), "gzip"); assert.match(await r.text(), /Marée d'orcs/);
  assert.equal((await fetch(`${ici}/`, { headers: { "if-none-match": r.headers.get("etag") } })).status, 304);
});
test("tout ce que la page demande existe, et rien ne vient d'ailleurs", async () => {
  const page = await (await fetch(`${ici}/`)).text(), liens = [...page.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]).filter((x) => !x.startsWith("data:")); assert.ok(liens.length > 10);
  for (const l of liens) { assert.doesNotMatch(l, /^(https?:)?\/\//); const r = await fetch(`${ici}/${l}`); assert.equal(r.status, 200, l); if (/\.(js|css)$/.test(l)) assert.doesNotMatch(await r.text(), /https?:\/\/(?!www\.w3\.org)/, l); }
});
test("rien hors de public/, et aucune demande ne fait tomber le serveur", async () => {
  for (const x of ["/serveur.js", "/package.json", "/%2e%2e/package.json", "/__proto__", "/%00", "/%"]) assert.equal((await fetch(ici + x)).status, 404, x);
  assert.equal((await fetch(ici, { method: "POST", body: "x" })).status, 405);
  assert.match(await brut("GET /../../etc/passwd HTTP/1.1\r\nHost: x\r\n\r\n"), /404/); assert.match(await brut("n'importe quoi\r\n\r\n"), /400/);
  await brut("GET /ws HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\n"); assert.equal((await fetch(ici)).status, 200);
});
test("les sauvegardes tassées se relisent à l'identique", async () => {
  const { readFileSync } = await import("node:fs"), vm = await import("node:vm"), T = vm.runInNewContext(`${readFileSync("public/tasse.js", "utf8")};TASSE`, { Error });
  const h = (n) => Math.abs(Math.sin(n) * 1e6), un = JSON.stringify([...Array(400)].map((_, i) => ({ i, nom: `Canon à résine · “${i % 7}”\n\\`, x: h(i), a: "aaaaaaaaaaaaaaaaaaaa" })));
  for (const t of ["", "court", un, un + un + un, "a".repeat(70000), [...Array(40000)].map((_, i) => String.fromCharCode(32 + (h(i) % 900))).join(""), un + "\u{1F409}"]) assert.equal(T.ouvrir(T.serrer(t)), t);
  assert.ok(T.serrer(un + un + un).length < un.length); assert.equal(T.ouvrir(null), null);
});

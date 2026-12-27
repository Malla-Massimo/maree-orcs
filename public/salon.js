// Le lien avec le hub. Chacun défend son château, tous contre la même horde (même carte, même difficulté, mêmes vagues) :
// celui qui repousse le plus de vagues gagne. Sans hub, ce fichier ne fait rien et le jeu reste celui d'avant.
'use strict';
if (window.hub) window.Salon = (() => {
  const $ = id => document.getElementById(id), moi = hub.moi, fr = v => Math.round(v).toLocaleString('fr-FR');
  const cle = sessionStorage.getItem('cle') || crypto.getRandomValues(new Uint32Array(4)).join('-'); sessionStorage.setItem('cle', cle);
  let ws = null, J = null, regles = null, place = null, etat = { fini: false, joueurs: [] }, gestes = 0, tombe = false, classe = 0, essai = 0, vus = {}, charge = false, vague = 0, fuites = 0;

  // ---------- Serveur
  function connecter() {
    const a = new URL('ws', location.href); a.protocol = a.protocol.replace('http', 'ws'); a.search = a.hash = '';
    ws = new WebSocket(a);
    ws.onopen = () => { essai = 0; ws.send(JSON.stringify({ t: 'entrer', salle: hub.partie, cle, id: moi.id, nom: moi.nom, couleur: moi.couleur, ...hub.options })); };
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.t === 'place') { place = m.moi; if (!regles) { regles = m; pret(); } dire(); } else if (m.t === 'etat') recevoir(m); };
    ws.onclose = e => { if (e.code === 4001) return refuse(); if (e.code !== 4002) setTimeout(connecter, Math.min(8000, 700 * ++essai)); };
  }
  // Le serveur garde le dernier état : on le redit toutes les 2 secondes, une coupure ne fait rien perdre.
  function dire() {
    const s = J && J.sim; if (!s || !regles || !J.started) return; if (s.wave !== vague) { vague = s.wave; fuites = s.leaks; } if (ws.readyState !== 1) return;
    const bat = s.state === 'wave', tot = bat || s.state === 'over' ? s.cur.count : 0, reste = tot ? Math.min(tot, s.queue.length + s.n + s.leaks - fuites) : 0, faites = s.state === 'build' ? s.wave : s.wave - 1;
    ws.send(JSON.stringify({ t: 'etat', vagues: Math.max(0, Math.min(regles.vagues, faites)), pv: Math.max(0, Math.min(100, Math.ceil(s.hp / s.maxHp * 100))), part: tot ? Math.floor((1 - reste / tot) * 100) : 0, bat, tombe: s.state === 'over', gestes }));
  }
  setInterval(dire, 2000);
  for (const k of ['pointerdown', 'keydown', 'wheel']) addEventListener(k, () => gestes++, { capture: true, passive: true });

  function recevoir(m) {
    const avant = etat; etat = m;
    for (const j of m.joueurs) { if (j.id !== moi.id && vus[j.id] && vus[j.id] !== j.phase && J) { if (j.phase === 'tombe') J.toast(`${j.nom} est tombé`, `Son château a cédé à la vague ${j.vagues + 1}.`); else if (j.phase === 'gagne') J.toast(`${j.nom} a sauvé son château !`); } vus[j.id] = j.phase; }
    peindre();
    if (m.fini && !avant.fini && avant.joueurs.length) { hub.fermer(); hub.fini(m.joueurs.map(j => ({ id: j.id, score: j.points }))); }
    if (m.fini && charge && regles) bilan();
  }

  // ---------- Classement en direct
  const OU = j => j.phase === 'gagne' ? 'Château sauvé' : j.phase === 'tombe' ? `Tombé, vague ${j.vagues + 1}` : !j.la ? 'Déconnecté' : j.phase === 'bat' ? `Vague ${j.vagues + 1}, ${j.part} %` : `Prépare la vague ${j.vagues + 1}`;
  function lignes(pts) {
    return etat.joueurs.map((j, i) => {
      const e = document.createElement('div'), n = document.createElement('b'), o = document.createElement('small'), p = document.createElement('span'), b = document.createElement('i');
      e.className = 'sj' + (j.id === moi.id ? ' moi' : '') + (j.phase === 'tombe' || !j.la ? ' out' : ''); e.style.setProperty('--c', j.couleur);
      n.textContent = `${1 + etat.joueurs.filter(x => x.points > j.points).length}. ${j.nom}`; o.textContent = OU(j); p.textContent = pts ? `${fr(j.points)} pts` : `${j.pv} % PV`; b.style.width = j.pv + '%'; e.append(n, p, o, b); return e;
    });
  }
  const boite = document.createElement('div'); boite.id = 'salon'; boite.className = 'box';
  function peindre() {
    if (etat.joueurs.length > 1) { const h = document.createElement('h3'); h.textContent = 'Le salon'; boite.replaceChildren(h, ...lignes()); } boite.hidden = etat.joueurs.length < 2;
    const c = $('sclasse'); if (c) c.replaceChildren(...lignes(true)); const a = $('sattend'); if (a) a.textContent = attente();
  }
  const attente = () => { const l = etat.joueurs.filter(j => j.la && j.id !== moi.id && j.phase !== 'tombe' && j.phase !== 'gagne'); return etat.fini ? 'La partie est terminée.' : l.length ? `Encore au combat : ${l.map(j => j.nom).join(', ')}.` : 'On compte les points…'; };

  // ---------- Écrans
  const partie = () => `${J.niveau(regles.carte).name}, ${HARD[regles.difficulte].nm.toLowerCase()}, ${regles.vagues} vagues`;
  function refuse() { const f = () => J ? J.open('end', '<h1>La partie est complète</h1><p>Elle est terminée, ou ta place est déjà prise. Attends la prochaine depuis le salon.</p>') : setTimeout(f, 300); f(); }
  async function pret() {   // la page et le serveur sont prêts tous les deux
    if (!charge || !regles) return;
    if (regles.fini || place.phase === 'tombe' || place.phase === 'gagne') return bilan();
    const s = await relire(), n = etat.joueurs.length;
    J.open('title', `<h1>Marée d'orcs</h1><p>${partie()}. ${n > 1 || hub.joueurs.length > 1 ? 'Vous affrontez tous la même horde, chacun devant son château. Celui qui repousse le plus de vagues gagne.' : 'Repousse toutes les vagues pour sauver ton château.'}</p>
    <div class="box" style="max-width:640px;margin:0 auto;text-align:left"><p><b>1.</b> ${J.niveau(regles.carte).cap ? `Choisis une arme et pose-la sur la roche, au bord d’un couloir. Tu as ${J.niveau(regles.carte).cap} tourelles au plus, alors choisis bien leur place.` : 'Achète un canon et pose-le sur un îlot, au bord du chemin des monstres.'}</p><p><b>2.</b> Lance la vague. Chaque monstre qui atteint une porte enlève des PV au château.</p><p><b>3.</b> Entre deux vagues, choisis des cartes pour améliorer tes canons et marier leurs pouvoirs.</p><p style="margin-bottom:0">100 points par vague repoussée. Chacun va à son rythme : le bouton x1 accélère, II met en pause.</p></div>
    <div class="act"><button class="big" id="sgo">${s ? `Reprendre, vague ${s.wave + 1}` : 'Commencer'}</button><button class="big alt" id="shelp">Aide</button></div>`);
    $('sgo').onclick = () => {
      J.audio();
      J.load(regles.carte, regles.difficulte, regles.horde, () => {
        // Recharger la page en pleine vague la fait recommencer, mais ne rend pas les PV perdus.
        if (s) { if (place.phase === 'bat' && place.vagues === s.wave) s.hp = Math.min(s.hp, Math.max(1, place.pv / 100 * s.maxHp)); J.sim.load(s); }
        J.sim.winWave = regles.vagues; dire();
      });
    };
    $('shelp').onclick = J.help;
  }
  function bilan() {
    const m = etat.joueurs.find(j => j.id === moi.id) || place, won = m.phase === 'gagne';
    if (!classe || etat.fini && classe !== 2) {
      classe = etat.fini ? 2 : 1;
      J.open('end', `<h1>${won ? 'Château sauvé !' : m.phase === 'tombe' || tombe ? 'Le château est tombé' : 'Partie terminée'}</h1><p>${partie()}.</p><div class="box" id="sclasse" style="max-width:560px;margin:0 auto;text-align:left"></div><p id="sattend" style="margin-top:14px"></p><div class="act">${etat.fini && moi.hote ? '<button class="big" id="squit">Retour au salon</button>' : ''}</div>`);
      if ($('squit')) $('squit').onclick = () => hub.quitter();
    }
    peindre();
  }

  // ---------- Sauvegarde : gardée par le hub avec la place du joueur (60 Ko au plus), donc compressée
  const flux = async (b, F) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(F)).arrayBuffer());
  let tour = 0;
  async function garder(s) {
    const n = ++tour; delete s.next;   // la vague suivante se recalcule à l'identique
    try { const z = await flux(new TextEncoder().encode(JSON.stringify(s)), new CompressionStream('gzip')); let t = ''; for (let i = 0; i < z.length; i += 8192) t += String.fromCharCode(...z.subarray(i, i + 8192)); if (n === tour && t.length < 40000) sessionStorage.setItem('bataille', btoa(t)); } catch (e) { console.warn('sauvegarde', e); }
  }
  async function relire() {
    const t = sessionStorage.getItem('bataille'); if (!t) return null;
    try { return JSON.parse(new TextDecoder().decode(await flux(Uint8Array.from(atob(t), c => c.charCodeAt(0)), new DecompressionStream('gzip')))); } catch { return null; }
  }

  connecter();
  return {
    brancher(jeu) { J = jeu; $('mini').after(boite); peindre(); },
    titre() { charge = true; pret(); }, garder, dire,
    fin(gagne) { tombe = !gagne; if (gagne) place.phase = 'gagne'; else place.phase = 'tombe'; dire(); bilan(); },
  };
})();

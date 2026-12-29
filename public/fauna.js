// Petits animaux du décor : lézards sur les murs, serpents et lapins sur les terrasses, papillons autour des fleurs. Ils ne jouent aucun rôle dans la partie.
'use strict';
// par thème : lézards, serpents, lapins, papillons (par terrasse), teintes [couleur, force] du lézard, du serpent et du lapin, couleurs des papillons
const BETES = {
  prairie: [.9, .22, .6, .9, null, null, null, ['#ffb030', '#6fb4ff', '#ffffff', '#ffe35a']], citadelle: [.9, .15, .6, .9, null, null, null, ['#ffb030', '#ffffff', '#ff8a5a']],
  automne: [.9, .25, .5, .6, ['#b8752e', .6], ['#a05a2a', .5], null, ['#ff9a30', '#ffd25a']], desert: [1.2, .45, 0, .3, ['#c9c04a', .4], ['#d8a868', .55], null, ['#ffd86a', '#ffffff']],
  marais: [1, .45, 0, .8, ['#7f9a3a', .5], ['#5c7a3a', .7], null, ['#b8e06a', '#d8a8ff']], neige: [0, 0, .7, 0, null, null, ['#dfe8f2', .95], []],
  tombes: [.8, .35, 0, .35, ['#8088a8', .8], ['#6a6480', .8], null, ['#b8c8ff', '#8a7ac0']], volcan: [1.1, .35, 0, 0, ['#e0582a', .8], ['#5a2a20', .85], null, []], cristal: [1, .25, 0, .7, ['#58c8e0', .8], ['#a070d8', .8], null, ['#7ae8f0', '#ff9af0']],
};

class Faune {
  set(map) {
    const r = this.r = seeded(map.w * 5 + map.h * 11), K = BETES[map.L.theme]; this.map = map; this.K = K; this.lez = []; this.ser = []; this.lap = []; this.pap = []; const at = (x, y) => map.rim[Math.max(0, Math.min(map.gh - 1, Math.round(y / map.c))) * map.gw + Math.max(0, Math.min(map.gw - 1, Math.round(x / map.c)))]; this.at = at;
    const nb = v => Math.floor(v + r()); let dessus = [];   // points bien à l'intérieur des terrasses
    for (let i = 0; i < 2600; i++) { const x = 40 + r() * (map.w - 80), y = 40 + r() * (map.h - 80); if (at(x, y) > 22) dessus.push([x, y]); }
    const n = Math.min(26, map.plein ? map.w * map.h / 3e5 : map.terr.length), un = () => dessus[r() * dessus.length | 0];
    for (const o of map.terr) { const ok = o.bas.map((p, i) => p[1] - o.haut[i][1] > o.H * .8), L = ok.map((v, i) => v ? i : -1).filter(i => i >= 0); if (L.length > 5) for (let q = nb(K[0] * Math.max(1, L.length / 40)); q > 0; q--) { const i = L[r() * L.length | 0]; this.lez.push({ o, ok, i, t: .3 + r() * .5, a: r() * 6, w: r() * 4, k: 16 + r() * 5, ph: 0, f: 0 }); } }
    if (dessus.length) {
      for (let q = nb(n * K[1]); q > 0; q--) { const [x, y] = un(), s = { x, y, d: r() * 6.28, s: r() * 50, w: 0, v: 11 + r() * 4, k: .85 + r() * .35, P: [] }; for (let i = 0; i < 32; i++) s.P.push([x - Math.cos(s.d) * i * 1.6, y - Math.sin(s.d) * i * 1.2]); this.ser.push(s); }
      for (let q = nb(n * K[2]); q > 0; q--) { const [x, y] = un(); this.lap.push({ x, y, x0: x, y0: y, d: 0, h: 0, w: r() * 5, k: 12 + r() * 3 }); }
      const F = map.fleurs || []; for (let q = nb(n * K[3]); q > 0 && F.length; q--) { const f = F[r() * F.length | 0]; this.pap.push({ x: f[1], y: f[2], z: 14, c: f, a: r() * 6, w: 0, col: K[7][r() * K[7].length | 0], ph: r() * 6, p: 0, F }); }
    }
  }
  loin(x, y, T, d) { for (const t of T) if (Math.abs(t.x - x) < d && Math.abs(t.y - y) < d * .7) return false; return true; }
  step(dt, T) {
    const R = Math.random, at = this.at;
    for (const l of this.lez) {   // un lézard file, s'arrête, repart
      if ((l.w -= dt) > 0) continue; const n = l.o.bas.length;
      if (!l.b) { const di = (R() - .5) * 11, m = Math.round(Math.abs(di)), s = Math.sign(di); let q = 0; while (q < m && l.ok[((Math.round(l.i) + s * (q + 1)) % n + n) % n]) q++; l.b = [l.i + s * Math.max(0, q - 1), .22 + R() * .62]; l.dep = this.mur(l); l.arr = this.mur(l, l.b[0], l.b[1]); l.lg = Math.hypot(l.arr[0] - l.dep[0], l.arr[1] - l.dep[1]); l.u = 0; if (l.lg < 4) { l.b = null; l.w = .6; continue; } l.i0 = l.i; l.t0 = l.t; l.va = 26 + R() * 26; }
      const p = this.mur(l); l.u = Math.min(1, l.u + dt * l.va / l.lg); l.i = l.i0 + (l.b[0] - l.i0) * l.u; l.t = l.t0 + (l.b[1] - l.t0) * l.u; const q = this.mur(l), a = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2; let e = (a - l.a) % TAU; if (e > Math.PI) e -= TAU; if (e < -Math.PI) e += TAU; l.a += e * Math.min(1, dt * 14); l.ph += dt * l.va * .32;
      if (l.u >= 1) { l.i = (l.i % n + n) % n; l.b = null; l.w = .8 + R() * R() * 9; }
    }
    for (const s of this.ser) {   // le corps suit exactement le chemin de la tête : il ondule sans jamais glisser de côté
      if ((s.w -= dt) > 0) continue; if (R() < dt * .06) { s.w = 2 + R() * 5; continue; } const v = s.v * dt; s.s += v; const cap = s.d + Math.sin(s.s * .27) * .85, X = s.x + Math.cos(cap) * 24, Y = s.y + Math.sin(cap) * 18, bad = at(X, Y) < 12 || !this.loin(X, Y, T, 42); s.d += bad ? dt * (s.tr = s.tr || (R() < .5 ? -2.6 : 2.6)) : (s.tr = 0, (R() - .5) * dt * 1.6); const nx = s.x + Math.cos(cap) * v, ny = s.y + Math.sin(cap) * v * .8;
      if (at(nx, ny) < 5) { s.d += dt * 5; continue; } s.x = nx; s.y = ny; s.cap = cap; const P = s.P; if (Math.hypot(nx - P[0][0], (ny - P[0][1]) * 1.25) > 1.6) { P.unshift([nx, ny]); P.pop(); }
    }
    for (const l of this.lap) {
      if (l.h > 0) { l.h = Math.max(0, l.h - dt / .42); const u = 1 - l.h; l.x = l.x0 + (l.x1 - l.x0) * u; l.y = l.y0 + (l.y1 - l.y0) * u; if (!l.h) { l.x0 = l.x; l.y0 = l.y; l.w = --l.n > 0 ? .05 : 1.5 + R() * 7; } continue; }
      const peur = !this.loin(l.x, l.y, T, 44); if ((l.w -= dt) > 0 && !peur) continue; if (!(l.n > 0)) { l.n = peur ? 5 : 1 + R() * 4 | 0; l.d = R() * 6.28; }
      let k = 0, x, y; do { const d = l.d + (R() - .5) * (.5 + k * .8); x = l.x + Math.cos(d) * 17; y = l.y + Math.sin(d) * 13; l.dd = d; } while ((at(x, y) < 11 || (!peur && !this.loin(x, y, T, 40))) && ++k < 9); if (k > 8) { l.w = 1 + R() * 2; l.n = 0; continue; } l.d = l.dd; l.x1 = x; l.y1 = y; l.x0 = l.x; l.y0 = l.y; l.h = 1;
    }
    for (const p of this.pap) { p.ph += dt * (p.w > 0 ? 3 : 17); if ((p.w -= dt) > 0) { p.z += (5 - p.z) * dt * 4; continue; } const X = p.c[1] - p.x, Y = p.c[2] - p.y, d = Math.hypot(X, Y); p.a += (Math.random() - .5) * dt * 16; const k = Math.min(1, dt * 1.4) / (d + 1); p.vx = (p.vx || 0) * (1 - dt * 1.5) + (X * k * 30 + Math.cos(p.a) * 60 * dt); p.vy = (p.vy || 0) * (1 - dt * 1.5) + (Y * k * 30 + Math.sin(p.a) * 45 * dt); p.x += p.vx * dt; p.y += p.vy * dt; p.z += (13 + Math.sin(p.ph * .21) * 5 - p.z) * dt * 2; if (d < 7) { if (R() < .6) p.w = 1.5 + R() * 4; let q = 0, f; do f = p.F[R() * p.F.length | 0]; while (Math.hypot(f[1] - p.x, f[2] - p.y) > 190 && ++q < 30); if (q < 30) p.c = f; } }
  }
  // point du mur : i le long du bord, t de 0 (pied) à 1 (haut)
  mur(l, i = l.i, t = l.t) { const B = l.o.bas, A = l.o.haut, n = B.length, j = Math.floor(i), f = i - j, a = (j % n + n) % n, b = (a + 1) % n, x = B[a][0] + (B[b][0] - B[a][0]) * f, y = B[a][1] + (B[b][1] - B[a][1]) * f, h = A[a][1] + (A[b][1] - A[a][1]) * f; return [x, y + (h - y) * t]; }
  img(R, n, x, y, h, rot, c, al = 1, w = 0) { const s = SPR.nat.s[n], q = c ? rgb(c[0]) : [0, 0, 0]; R.q(R.S[n], x, y, w || h * s[2] / s[3], h, rot, q[0], q[1], q[2], c ? c[1] : 0, al, 0, 0, 0, 0, c ? 8 : 0); }
  ombre(R, n, x, y, h, rot, al, w = 0) { const s = SPR.nat.s[n]; R.q(R.S[n], x, y, w || h * s[2] / s[3], h, rot, 0, 0, 0, 1, al, 0); }
  // sur les murs et dans l'herbe, sous la horde
  draw(R) {
    const K = this.K, vu = (x, y, m) => x > R.x0 - m && x < R.x1 + m && y > R.y0 - m && y < R.y1 + m;
    for (const l of this.lez) { const [x, y] = this.mur(l); if (!vu(x, y, 20)) continue; const n = 'Nlezard_' + (l.b ? (l.ph | 0) & 3 : 0); this.ombre(R, n, x + .9, y + 1.3, l.k, l.a, .5); this.img(R, n, x, y, l.k, l.a, K[4]); }
    for (const s of this.ser) { if (!vu(s.x, s.y, 60)) continue; const P = s.P, n = P.length, L = u => s.k * (u < .12 ? 2 + u * 9 : 3.1 * Math.pow(1 - (u - .12) / .88, .6)), S = i => { const a = P[i], b = P[Math.min(n - 1, i + 1)], c = P[Math.max(0, i - 1)]; return Math.atan2(c[1] - b[1], c[0] - b[0]) + Math.PI / 2; };
      for (let i = n - 1; i > 0; i--) { const w = L(i / n); this.ombre(R, 'Nserpent_b', P[i][0] + .5, P[i][1] + 1.2, 3.1, S(i), .45, w * 1.25); } for (let i = n - 1; i > 0; i--) this.img(R, i % 3 ? 'Nserpent_b' : 'Nserpent_a', P[i][0], P[i][1], 3.2, S(i), K[5], 1, L(i / n)); this.img(R, 'Nserpent_tete', s.x + Math.cos(s.cap || 0) * 1.2, s.y + Math.sin(s.cap || 0), 6.2 * s.k, (s.cap || 0) + Math.PI / 2, K[5]); }
  }
  // debout sur les terrasses : rangés avec les arbres et les tours, du fond vers l'avant
  file(R, T, nuit) {
    const K = this.K, vu = (x, y) => x > R.x0 - 20 && x < R.x1 + 20 && y > R.y0 - 20 && y < R.y1 + 40;
    for (const l of this.lap) if (vu(l.x, l.y)) T.push({ y: l.y, f: () => { const u = l.h ? 1 - l.h : 0, a = ((Math.atan2(Math.cos(l.d), Math.sin(l.d)) + TAU) % TAU) / (Math.PI / 4), o = Math.round(a) % 8, m = o > 4, n = 'Nlapin_' + (m ? 8 - o : o) + (l.h ? u > .2 && u < .75 ? 1 : 2 : 0), s = SPR.nat.s[n], h = s[6] * l.k, w = h * s[2] / s[3], z = l.h ? Math.sin(u * Math.PI) * 5 : 0, q = K[6] ? rgb(K[6][0]) : [0, 0, 0];
      R.sp('shadow', l.x, l.y + .5, l.k * 1.1, l.k * .42, 0, '#000000', .5); R.gy = l.y; R.gt = 5; R.q(R.S[n], l.x + (.5 - s[4]) * w * (m ? -1 : 1), l.y - z + (.5 - s[5]) * h, m ? -w : w, h, 0, q[0], q[1], q[2], K[6] ? K[6][1] : 0, 1, 0, 0, 0, 0, K[6] ? 8 : 0); R.gy = NaN; } });
    if (nuit < .5) for (const p of this.pap) if (vu(p.x, p.y)) T.push({ y: p.y + 12, f: () => { const w = 5.2 * (.22 + .78 * Math.abs(Math.cos(p.ph))), y = p.y - p.z, c = rgb(p.col); R.sp('shadow', p.x + 3, p.y, 5, 2, 0, '#000000', .3); for (const s of [-1, 1]) R.q(R.S.Npapillon, p.x + s * w * .5, y, s * w, 7, 0, c[0], c[1], c[2], .9, 1, 0, 0, 0, 0, 8); } });
  }
}

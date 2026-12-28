// Tasse les grosses sauvegardes. Le hub garde 300 Ko par jeu et n'enregistre plus rien au-delà, sans prévenir.
// Répétitions remplacées par des renvois (LZ77). Tout sort en caractères ordinaires, qui comptent pour un seul dans le stockage.
'use strict';
const TASSE = { marque: '\u0101tasse1:', base: 0x100, max: 0x7000,
  serrer(t) {
    if (t.length < 2000) return t; const { base, max } = this, vu = new Int32Array(65536).fill(-1), n = t.length, L = [], lit = []; let i = 0;
    const c = v => String.fromCharCode(base + v), vider = () => { const s = lit.join(''); L.push(c(lit.length), s); lit.length = 0; };
    while (i < n) {
      let l = 0, d = 0;
      if (i + 6 <= n) { let h = 0; for (let k = 0; k < 6; k++) h = Math.imul(h, 31) + t.charCodeAt(i + k) | 0; h = (h ^ h >>> 15) & 65535; const j = vu[h]; vu[h] = i; if (j >= 0) { while (l < max && i + l < n && t.charCodeAt(j + l) === t.charCodeAt(i + l)) l++; d = i - j; } }
      if (l >= 6) { vider(); L.push(c(l), c(d >> 14), c(d & 16383)); i += l; }
      else { const v = t.charCodeAt(i++); if (v >= 0xD000) return t; lit.push(c(v)); if (lit.length === max) { vider(); L.push(c(0)); } }
    }
    vider(); L.push(c(0)); return this.marque + L.join('');
  },
  ouvrir(s) {
    if (typeof s !== 'string' || !s.startsWith(this.marque)) return s; const b = this.base, abime = () => { throw new Error('sauvegarde abîmée'); };
    let o = new Uint16Array(1 << 18), m = 0, i = this.marque.length; const lire = () => { const v = s.charCodeAt(i++) - b; return v >= 0 ? v : abime(); };
    const place = n => { if (m + n > 1 << 25) abime(); if (m + n > o.length) { const g = new Uint16Array(Math.max(o.length * 2, m + n)); g.set(o); o = g; } };
    while (i < s.length) {
      const n = lire(); place(n); for (let k = 0; k < n; k++) o[m++] = lire();
      const l = lire(); if (!l) continue; let j = m - (lire() * 16384 + lire()); if (j < 0 || j >= m) abime(); place(l); for (let k = 0; k < l; k++) o[m++] = o[j++];
    }
    const r = []; for (let k = 0; k < m; k += 8192) r.push(String.fromCharCode.apply(null, o.subarray(k, Math.min(m, k + 8192)))); return r.join('');
  } };
if (typeof module !== 'undefined') module.exports = { TASSE };

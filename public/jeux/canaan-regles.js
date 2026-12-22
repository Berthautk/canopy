// Le voyage vers Canaan : les règles et la création des niveaux, sans aucun dessin.
// On trace un chemin, case par case, sans repasser au même endroit. Chaque pas boit une gorgée ; une source remplit la gourde.
// Chaque niveau est construit autour d'un chemin complet déjà trouvé : il a donc toujours une solution.
window.CR = (() => {
  const graine = (g) => { let s = 0; for (const c of String(g)) s = (s * 31 + c.charCodeAt(0)) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const PAR = 10, NC = 7, chap = (n) => Math.floor((n - 1) / PAR) % NC, voy = (n) => Math.floor((n - 1) / (PAR * NC));
  // les règles propres à une étape : g géants, j Jourdain, o trompettes dans l'ordre, r ronces, m montagne
  const REG = ['', '', 'g', 'j', 'o', 'r', 'm'];
  const regles = (n, a) => { const c = chap(n), k = (n - 1) % PAR + 1, V = voy(n), l = new Set(REG[c]); const dispo = REG.filter((x, i) => x && x !== REG[c] && (V || i < c)); const plus = V ? 1 + (k > 5) : k > 5 && k % 2 === 0 ? 1 : 0; for (let i = 0; i < plus && dispo.length; i++) l.add(dispo.splice(Math.floor(a() * dispo.length), 1)[0]); return l; };
  const vois = (N, i) => { const x = i % N.w, o = []; if (i >= N.w) o.push(i - N.w); if (x < N.w - 1) o.push(i + 1); if (i < N.w * (N.h - 1)) o.push(i + N.w); if (x) o.push(i - 1); return o; };
  const debut = (N) => ({ p: [N.dep], w: N.g, nb: 0, f: 0, ar: 0, eu: [] });
  const peur = (N, i) => N.l.g && vois(N, i).some((j) => N.t[j] === 'G');
  // un pas : le nouvel état, ou la raison du refus
  const pas = (N, s, j) => { const i = s.p[s.p.length - 1], t = N.t[j]; if (!vois(N, i).includes(j)) return 'loin'; if (s.p.includes(j)) return 'deja'; if (t === '#') return 'mur'; if (t === 'G') return 'geant'; if (Math.abs(N.z[j] - N.z[i]) > 1) return 'haut'; if (t === '~' && !s.ar) return 'fleuve'; if (t === 'R' && !s.f) return 'ronce'; if (t === 'D' && s.nb < N.nb) return 'manque'; if (t === 'I' && N.l.o && N.o[j] !== s.nb + 1) return 'ordre'; const c = peur(N, j) ? 2 : 1; if (s.w < c) return 'soif';
    return { p: [...s.p, j], w: t === 'S' ? N.g : s.w - c, nb: s.nb + (t === 'I'), f: s.f + (t === 'F') - (t === 'R'), ar: s.ar || +(t === 'A'), eu: s.eu }; };
  const fini = (N, s) => N.t[s.p[s.p.length - 1]] === 'D';
  const rejoue = (N, p) => { let s = debut(N); for (let k = 1; k < p.length; k++) { s = pas(N, s, p[k]); if (typeof s === 'string') return s; } return s; };
  // le chemin d'origine : au hasard, sans se croiser, du bas vers le haut
  const marche = (N, L, a) => { for (let e = 0; e < 400; e++) { const p = [N.w * (N.h - 1) + Math.floor(a() * N.w)], vu = new Set(p); while (p.length < N.w * N.h) { const i = p[p.length - 1]; if (p.length >= L && i < N.w) return p; const l = vois(N, i).filter((j) => !vu.has(j) && (j >= N.w || p.length >= L - 2)); if (!l.length) break; const q = l.map((j) => [vois(N, j).filter((k) => !vu.has(k)).length + a() * 2.6, j]).sort((x, y) => x[0] - y[0]); const j = q[0][1]; p.push(j); vu.add(j); } } return null; };
  function essai(n, a, cfg) { const { w, h, L, nb, mur } = cfg, N = { n, w, h, t: Array(w * h).fill('.'), z: Array(w * h).fill(0), o: {}, l: {}, nb }; const r = cfg.r; for (const x of r) N.l[x] = 1; const p = marche(N, L, a); if (!p) return null; const d = p.length - 1, de = (x, y) => x + Math.floor(a() * (y - x + 1)); N.dep = p[0]; N.but = p[d]; N.t[p[d]] = 'D';
    const sur = new Set(p), libre = (k) => k > 0 && k < d && N.t[p[k]] === '.';
    if (N.l.j) { const y = de(2, h - 3); const pr = p.findIndex((i) => Math.floor(i / w) === y); if (pr < 3) return null; for (let x = 0; x < w; x++) N.t[y * w + x] = '~'; if (p.some((i, k) => k === d && N.t[i] === '~')) return null; const l = []; for (let k = 1; k < pr; k++) if (libre(k)) l.push(k); if (!l.length) return null; N.t[p[l[Math.floor(a() * l.length)]]] = 'A'; }
    if (N.l.m) { let v = 0; const pq = p.map((i, k) => { if (k) { const but = Math.round(3 * k / d); v = Math.max(0, Math.min(3, v + (a() < .45 ? Math.sign(but - v) : a() < .3 ? (a() < .5 ? 1 : -1) : 0))); if (d - k < 3) v = Math.max(v, 3 - (d - k)); } return v; }); for (let k = 1; k < pq.length; k++) if (Math.abs(pq[k] - pq[k - 1]) > 1) return null; if (pq[d] !== 3) return null; p.forEach((i, k) => { N.z[i] = pq[k]; }); for (let i = 0; i < w * h; i++) if (!sur.has(i)) N.z[i] = de(0, 3); }
    if (N.l.r) { const q = cfg.ro; let ok = 0; for (let e = 0; e < 60 && ok < q; e++) { const k = de(3, d - 1), f = de(1, k - 1); if (libre(k) && libre(f)) { N.t[p[k]] = 'R'; N.t[p[f]] = 'F'; ok++; } } if (ok < q) return null; }
    // les familles (ou les grappes, ou les trompettes), bien réparties sur le chemin
    let pos = 0; for (let i = 0; i < nb; i++) { const c = Math.round((i + .5 + (a() - .5) * .8) * d / nb); let k = -1; for (let e = 0; e < d && k < 0; e++) for (const q of [c + e, c - e]) if (libre(q) && q > (N.l.o ? pos : 0)) { k = q; break; } if (k < 0) return null; N.t[p[k]] = 'I'; pos = Math.max(pos, k); } p.reduce((o, i) => (N.t[i] === 'I' ? (N.o[i] = o, o + 1) : o), 1);
    // hors du chemin : des obstacles, des géants, et des passages qui trompent
    for (let i = 0; i < w * h; i++) if (!sur.has(i) && N.t[i] !== '~') { const x = a(); if (N.l.g && x < cfg.ge) N.t[i] = 'G'; else if (x < cfg.ge * !!N.l.g + mur) N.t[i] = '#'; else if (N.l.r && a() < .35) N.t[i] = 'R'; }
    if (N.l.g && !N.t.includes('G')) return null;
    // les sources : juste assez pour arriver au bout
    N.g = cfg.g; let e = N.g; for (let k = 1; k <= d; k++) { const c = peur(N, p[k]) ? 2 : 1; e -= c; if (e < 0) return null; let reste = 0; for (let q = k + 1; q <= Math.min(d, k + 2); q++) reste += peur(N, p[q]) ? 2 : 1; if (e < reste + (a() < .5 ? 0 : 1) && k < d) { let q = k; while (q > 0 && !libre(q)) q--; if (q <= (N._s ?? 0)) return null; N.t[p[q]] = 'S'; N._s = q; e = N.g; for (let v = q + 1; v <= k; v++) e -= peur(N, p[v]) ? 2 : 1; } }
    if (!N.t.includes('S') && n > 3) return null; N.sol = p; const s = rejoue(N, p); return typeof s === 'string' || !fini(N, s) ? null : N; }
  // le robot : il va toujours au plus près, comme quelqu'un qui ne réfléchit pas ; sa réussite mesure la facilité
  function robot(N, a) { let s = debut(N); for (let tour = 0; tour < 60; tour++) { const vu = new Set([s.p[s.p.length - 1]]); let f = [s], but = null; while (f.length && !but) { const g = []; for (const q of J2(f, a)) for (const j of J2(vois(N, q.p[q.p.length - 1]), a)) { if (vu.has(j)) continue; const r = pas(N, q, j); if (typeof r === 'string') continue; vu.add(j); if (fini(N, r)) return true; const t = N.t[j]; if (t === 'I' || (t === 'A' && !s.ar) || (t === 'F' && !s.f) || (t === 'S' && s.w <= N.g * .5)) { but = r; break; } g.push(r); } f = g; } if (!but) return false; s = but; } return false; }
  const J2 = (l, a) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(a() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const facile = (N, a, q = 24) => { let k = 0; for (let i = 0; i < q; i++) k += robot(N, a); return k / q; };
  // la difficulté monte ; un niveau sur cinq est dur, et le suivant repose
  const cible = (n) => { const k = (n - 1) % PAR + 1; if (n < 3) return 1; if (n % 5 === 0) return 0; if (k === 1) return .6; return Math.max(.04, .55 - n * .012 + (k % 5 === 1 ? .2 : 0)); };
  function niveau(n) { const a = graine('canaan' + n), k = (n - 1) % PAR + 1, m = Math.min(1, n / 50), c0 = k === 1 ? .55 : k === 2 ? .8 : 1; const r = regles(n, a); const w = n < 3 ? 4 : n < 8 ? 5 : n < 25 ? 6 : 7, h = n < 3 ? 5 : n < 8 ? 6 : n < 25 ? 7 : 8, T = w * h;
    let mieux = null, em = 9; const but = cible(n); for (let e = 0; e < 260 && (e < 30 || !mieux); e++) { const cfg = { w, h, r, L: Math.round(T * (.34 + .24 * m * c0 + a() * .1)), nb: r.has('o') ? Math.min(7, 3 + Math.floor(k / 3) + (n > 60)) : Math.min(6, 1 + (n > 2) + Math.round(3 * m * c0 + a())), mur: .62 - .3 * m - (n % 5 === 0 ? .08 : 0), g: Math.round(6 + 4 * m + a() * 2 + (r.has('g') ? 2 : 0) + (n < 3 ? 4 : 0)), ge: .16 + .08 * c0, ro: 1 + (c0 === 1) + (n > 70 && a() < .5) }; const N = essai(n, a, cfg); if (!N) continue; const f = facile(N, a), er = Math.abs(f - but); if (er < em) { em = er; mieux = N; N.fa = f; } if (er < .05) break; }
    if (mieux) { mieux.c = chap(n); mieux.k = k; mieux.dur = n % 5 === 0; mieux.gde = k === PAR; } return mieux; }
  return { niveau, pas, debut, fini, rejoue, vois, peur, chap, voy, PAR, NC, cible, regles };
})();

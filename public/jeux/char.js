// Le char de l'Éthiopien (Actes 8.26-39) : conduis le char, rassemble les mots d'Ésaïe, fais monter Philippe, arrête-toi près de l'eau, repars dans la joie.
if (!window.CHAR3D) J.ecran(`<section class="v pied"><div></div><h2>Le char de l'Éthiopien</h2><p>Ce téléphone ne peut pas afficher ce jeu en 3D. Les autres jeux t'attendent.</p><button class="g" data-a="quitter">Voir les jeux</button></section>`);
else {
const { $, R, cl, esc, ecran, son, note, taire, parler, vibre } = J, M = CHAR3D, { X, P } = M, { cam } = X, PI = Math.PI, lerp = M.lerp;
// ce que l'Éthiopien lit : Ésaïe 53, d'abord tel que le cite Actes 8. « | » sépare les morceaux à ramasser.
const LU = [
  ['Actes 8.32', 'Il a été mené|comme une brebis|à la boucherie ;|Et, comme|un agneau muet|devant celui|qui le tond,|Il n’a point|ouvert la bouche'],
  ['Ésaïe 53.6', 'Nous étions tous errants|comme des brebis,|Chacun suivait|sa propre voie ;|Et l’Éternel|a fait retomber|sur lui|l’iniquité|de nous tous'],
  ['Ésaïe 53.4', 'ce sont|nos souffrances|qu’il a portées,|C’est de|nos douleurs|qu’il s’est chargé'],
  ['Ésaïe 53.3', 'Méprisé|et abandonné|des hommes,|Homme de douleur|et habitué|à la souffrance'],
  ['Ésaïe 53.7', 'Il a été maltraité|et opprimé,|Et il n’a point|ouvert la bouche,|Semblable|à un agneau|qu’on mène|à la boucherie'],
  ['Ésaïe 53.2', 'Il s’est élevé|devant lui|comme une|faible plante,|Comme un rejeton|qui sort|d’une terre|desséchée'],
  ['Ésaïe 53.11', 'Par sa connaissance|mon serviteur juste|justifiera|beaucoup d’hommes,|Et il se chargera|de leurs iniquités'],
  ['Ésaïe 53.12', 'il a porté|les péchés|de beaucoup d’hommes,|Et qu’il a|intercédé|pour les coupables']];
// la bonne nouvelle de Jésus
const BN = [
  ['Ésaïe 53.5', 'Mais il était blessé|pour nos péchés,|Brisé|pour nos iniquités ;|Le châtiment|qui nous donne la paix|est tombé sur lui,|Et c’est par|ses meurtrissures|que nous sommes guéris'],
  ['Jean 3.16', 'Car Dieu|a tant aimé|le monde|qu’il a donné|son Fils unique,|afin que quiconque|croit en lui|ne périsse point,|mais qu’il ait|la vie éternelle'],
  ['Romains 5.8', 'Mais Dieu prouve|son amour|envers nous,|en ce que,|lorsque nous étions|encore des pécheurs,|Christ est mort|pour nous'],
  ['Actes 10.43', 'Tous les prophètes|rendent de lui|le témoignage|que quiconque|croit en lui|reçoit par son nom|le pardon|des péchés'],
  ['Romains 10.9', 'Si tu confesses|de ta bouche|le Seigneur Jésus,|et si tu crois|dans ton cœur|que Dieu|l’a ressuscité|des morts,|tu seras sauvé'],
  ['Jean 14.6', 'Je suis|le chemin,|la vérité,|et la vie.|Nul ne vient|au Père|que par moi'],
  ['1 Jean 1.7', 'et le sang|de Jésus|son Fils|nous purifie|de tout péché'],
  ['1 Timothée 1.15', 'Jésus-Christ|est venu|dans le monde|pour sauver|les pécheurs']];
const ACTES = ['La route déserte', 'Philippe accourt', 'La bonne nouvelle', 'Voici de l\'eau', 'La joie'], HEURE = [.2, .29, .4, .6, .77];
const niv = () => J.lire('char', 1), V0 = (n) => 13.5 + Math.min(7, (n - 1) * .8);
let S = null, T = 0, fondu = 0;
const st = document.createElement('style'); st.textContent = `.cha{overflow:hidden;touch-action:none;background:linear-gradient(rgba(10,44,134,.7),transparent 26%);gap:9px}
#cb{top:36%}.cha .seg{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin-top:5px}.seg i{height:6px;border-radius:3px;background:rgba(255,255,255,.32);overflow:hidden}.seg b{display:block;height:100%;border-radius:3px;background:var(--o)}
.ver{background:rgba(10,44,134,.8);border-radius:18px;padding:10px 14px;font:600 clamp(15px,4.1vw,18px)/1.45 Poppins,sans-serif;text-align:center;text-wrap:pretty}.ver i{font-style:normal;color:rgba(255,255,255,.6);letter-spacing:.06em}.ver em{font-style:normal;color:var(--o)}.ver cite{font-size:13px;display:block}.ver .sui{box-shadow:inset 0 -2px var(--o);color:var(--c)}
.bas3{margin-top:auto;text-align:center;font-weight:600;font-size:17px;text-shadow:0 1px 8px #000,0 0 3px #000;padding-bottom:12px}
.fre{min-height:76px;border-radius:38px;background:var(--o);color:var(--n);font-size:20px;font-weight:700;touch-action:none}.fre.on{background:#fff}
.dia{background:linear-gradient(transparent 38%,rgba(10,44,134,.82) 66%,rgba(10,44,134,.95))}.fi{background:linear-gradient(transparent 22%,rgba(10,44,134,.78) 48%,rgba(10,44,134,.95))}.dia .qui{color:var(--o);font-weight:700;font-size:17px}
#noir{position:fixed;inset:0;background:#0A2C86;opacity:0;pointer-events:none;transition:opacity .35s}
@media(orientation:landscape) and (max-height:560px){.cha .ver{max-width:420px;padding:6px 12px;font-size:14px;line-height:1.35}.fre{min-height:54px;max-width:300px}.fre{margin:0 0 0 auto;order:9;align-self:flex-end}.dia,.dep{background:linear-gradient(90deg,transparent 34%,rgba(10,44,134,.82) 56%,rgba(10,44,134,.95));padding-left:52vw;justify-content:center;gap:7px}.dia>:first-child:not(.et){margin:0}.dia .h{position:fixed;left:max(18px,env(safe-area-inset-left));top:14px;width:auto}.dep>:first-child{margin-bottom:12px}.dep{background:linear-gradient(90deg,transparent 34%,rgba(10,44,134,.6) 60%,rgba(10,44,134,.8))!important}.dia h2{font-size:23px}.ch button{min-height:44px}.dia blockquote{font-size:17px;line-height:1.35}.dia .g{min-height:46px}.bas3{font-size:15px;padding-bottom:4px}}`; document.head.append(st);
const noir = document.createElement('div'); noir.id = 'noir'; document.body.append(noir);
const voile = (f) => { noir.style.opacity = 1; const s = S; setTimeout(() => { if (S === s) f(); noir.style.opacity = 0; }, J.essai ? 60 : 420); };
// ——— caméra : [recul, écart, hauteur, visée devant, visée écart, visée hauteur], en mètres autour du char
const VUES = { menu: [8, 6.4, 3, 1.4, .9, 2], suite: [-9.6, 0, 4.9, 11, 0, .9], depart: [-13, 5, 6.5, 8, 0, 1.4], cote: [5, 3.1, 3.3, -.2, .1, 2], face: [5.4, .5, 3.5, -.2, 0, 2.05], fin: [-7.5, -4.6, 3, 7, 0, 2.6] };
let C = [...VUES.menu], vue = 'menu', vs = null; const va = new M.T.Vector3(), vb = new M.T.Vector3();
const visee = (n, net) => { vue = n; if (net) C = [...VUES[n]]; };
// ——— remise à zéro et lancement
const vider = () => { if (!S) return; for (const e of S.tr || []) M.rendre(e.g); for (const m of S.mo || []) m.m.jeter(); for (const l of S.lu || []) l.m.visible = false; };
const decoupe = ([r, t]) => ({ r, m: t.split('|'), i: 0 });
function lancer(n) {
  taire(); vider(); M.zoneDebut(); M.poserEau(null); M.ville.visible = true; M.oi.forEach((o) => { o.visible = false; }); M.asseoir(M.E, M.SE); M.rou.visible = true; X.sc.add(M.Ph.g); M.Ph.g.visible = false; M.mer.visible = false;
  S = { n, ph: 'route', acte: 0, s: 0, u: 0, uc: 0, v: 0, V: V0(n), elan: 0, tr: [], mo: [], lu: [], pt: 70, pas: 0, heurts: 0, mots: 0, joie: 0, joies: 0, pass: decoupe(LU[(n - 1) % LU.length]), secousse: 0, h: HEURE[0], pou: 0, temps: 0 };
  M.refaire(0); visee('depart', true); setTimeout(() => vue === 'depart' && visee('suite'), 900); jouer(); bas(n === 1 ? 'Glisse le doigt à gauche ou à droite pour conduire. Ramasse les mots.' : 'Prends le mot qui suit dans le verset.');
  parler(n === 1 ? 'Un homme d\'Éthiopie rentre chez lui, assis sur son char. Il lit le prophète Ésaïe. Ramasse les mots qu\'il lit.' : 'Ramasse les mots, dans l\'ordre.');
}
const bas = (t, d = 6000) => { const b = $('ai'); if (!b) return; b.textContent = t; const s = S; clearTimeout(bas.t); if (d) bas.t = setTimeout(() => { if (S === s && $('ai')) $('ai').textContent = ''; }, d); };
function jouer() {
  ecran(`<section class="v cha" id="zo"><div class="h">${J.ret('pause')}<span><span id="ti"></span><div class="seg" id="sg">${'<i><b></b></i>'.repeat(5)}</div></span></div><div class="ver" id="ve" hidden></div><p class="bas3" id="ai" role="status"></p><button class="fre" id="fr" hidden></button></section>`, { pause });
  const z = $('zo'); let x0 = null, u0 = 0; z.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; x0 = e.clientX; u0 = S.uc; }); z.addEventListener('pointermove', (e) => { if (x0 == null) return; S.uc = cl(u0 + (e.clientX - x0) / Math.min(innerWidth, 520) * 9.5, -3.7, 3.7); if (S.uc === 3.7 || S.uc === -3.7) { x0 = e.clientX; u0 = S.uc; } }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) z.addEventListener(k, () => { x0 = null; });
  const f = $('fr'); f.addEventListener('pointerdown', (e) => { e.preventDefault(); S.frein = 1; f.classList.add('on'); try { f.setPointerCapture(e.pointerId); } catch { /* rien */ } }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) f.addEventListener(k, () => { if (S) S.frein = 0; f.classList.remove('on'); }); f.addEventListener('contextmenu', (e) => e.preventDefault());
  tableau();
}
const frein = (t) => { const f = $('fr'); f.hidden = !t; if (t) f.textContent = t; else S.frein = 0; };
const avance = () => { const s = S; return s.acte === 0 || s.acte === 2 ? s.pass.i / s.pass.m.length : s.acte === 4 ? cl((s.s - s.jo0) / s.joL, 0, 1) : .5; };
function tableau() { const s = S; if (!$('ti')) return; $('ti').textContent = ACTES[s.acte]; [...$('sg').children].forEach((e, i) => { e.firstChild.style.width = i < s.acte ? '100%' : i === s.acte ? avance() * 100 + '%' : 0; }); const v = $('ve'), l = s.acte === 0 || s.acte === 2; v.hidden = !l; if (l) v.innerHTML = s.pass.m.map((m, i) => (i < s.pass.i ? (i === s.pass.i - 1 ? `<em>${esc(m)}</em>` : esc(m)) : `<i class="${i === s.pass.i ? 'sui' : ''}">${m.replace(/[^\s]/g, '·')}</i>`)).join(' ') + `<cite>${esc(s.pass.r)}</cite>`; }
// ——— ce qui vient sur la route
const libreA = (s, u, r = 9) => S.tr.every((e) => { const t = (s - S.s) / Math.max(6, S.v), q = e.s + e.v * t; return Math.abs(q - s) > r || Math.abs(e.u - u) > 1.9; });
const rencontre = (cible, u, k) => { const v = k === 'rocher' ? 0 : k === 'chameau' ? 2.6 : 2.2, t = (cible - S.s) / Math.max(9, S.v), g = M.prendre(k); S.tr.push({ k, g, s: cible - v * t, u, v, a: R() * 6, x: 0, uv: u }); };
function peupler() {
  const s = S; if (s.acte === 1 || s.acte === 3) return; const d = Math.min(1, (s.n - 1) / 8), loin = s.s + 165; if (s.acte === 4 && loin > s.jo0 + s.joL) return;
  while (s.pt < loin) { const L = J.mel([-3, 0, 3]), nb = R() < .12 + d * .5 && s.acte !== 4 ? 2 : 1; for (let i = 0; i < nb; i++) rencontre(s.pt + i * 5, L[i], R() < .26 ? 'rocher' : R() < .4 ? 'chameau' : R() < .45 ? 'charrette' : R() < .5 ? 'ane' : 'ane2'); s.pt += (s.acte === 4 ? 74 : 50 - d * 17) + R() * 10; }
  // un mot à la fois : manqué, il revient plus loin. Dès le deuxième voyage, un mot placé trop tôt se présente à côté.
  if ((s.acte === 0 || s.acte === 2) && !s.mo.length && s.pass.i < s.pass.m.length && s.s > (s.pause || 0)) { const L = J.mel([-2.8, 0, 2.8]), c = s.s + 34 + s.v * 1.7; let q = c, u = L.find((x) => libreA(q, x)); if (u == null) { q += 9; u = L.find((x) => libreA(q, x)) ?? 0; } const m = s.pass.m; montre(m[s.pass.i], q, u, 1); if (s.n > 1 && s.pass.i < m.length - 1 && R() < .75) { const a = m.slice(s.pass.i + 1).filter((x) => x !== m[s.pass.i]), u2 = L.find((x) => Math.abs(x - u) > 4) ?? (u > 0 ? -2.8 : 2.8); if (a.length) montre(a[Math.floor(R() * Math.min(3, a.length))], q, u2, 0); } }
}
const montre = (t, s, u, bon) => { const m = M.mot(t.replace(/\s*[;,.]$/, ''), S.acte === 2); S.mo.push({ m, s, u, bon, t: 0 }); };
const elan = (d) => { S.elan = cl(S.elan + d, 0, 6); };
function conduire(dt) {
  const s = S; s.temps += dt; const kx = (K.ArrowRight || 0) - (K.ArrowLeft || 0); if (kx) s.uc = cl(s.uc + kx * dt * 8, -3.7, 3.7); const fr = s.frein || ((s.acte === 1 || s.acte === 3) && (K.ArrowDown || K[' '])) ? 1 : 0;
  let but = s.V * (1 + s.elan * .045); if (s.acte === 4) but = s.V * 1.32 + 2; if (s.acte === 1) but = fr || s.phi.co > 3 ? 4.4 : Math.min(but, 11.5); /* si personne ne freine, les chevaux finissent par ralentir */ if (s.acte === 3) but = fr ? (s.eau - s.s > 9 ? 3.8 : 0) : Math.min(but, 12); // freiné trop tôt, le char avance encore au pas jusqu'à l'eau
    if (s.boite > 0) { s.boite -= dt; but *= .4; }
  s.v += cl(but - s.v, -(fr ? 9 : 14) * dt, 5.5 * dt); if (s.v < .05) s.v = 0; s.s += s.v * dt; const du = (s.uc - s.u) * (1 - Math.exp(-dt * 7)) * Math.min(1, s.v / 5); s.u += du; s.vire = lerp(s.vire || 0, du / Math.max(dt, .001), .15);
  // rencontres
  for (const e of s.tr) { e.s += e.v * dt; e.a += dt * e.v * 1.9; const d = e.s - s.s, l = Math.abs(e.u - s.u); if (e.fuit) { e.u += (e.uv - e.u) * (1 - Math.exp(-dt * 3)); } else if (d > -1.9 && d < (e.k === 'charrette' ? 5.4 : 4.7) && l < (e.k === 'rocher' ? 1.75 : 1.65)) { e.fuit = 1; e.uv = e.k === 'rocher' ? e.u : e.u + (e.u >= s.u ? 1 : -1) * 3.4; s.heurts++; s.elan = 0; s.boite = 1; s.v *= .4; s.secousse = 1; son.faux(); vibre(60); J.dire('Doucement !'); for (let i = 0; i < 4; i++) M.poussiere(s.s + 2 + R() * 2, s.u + R() * 2 - 1, 1.6); } else if (d < -2.2 && !e.vu) { e.vu = 1; if (l < 3.6 && s.acte !== 1 && s.acte !== 3) { elan(.5); s.bien = (s.bien || 0) + 1; note(16, .25, .03); if (s.bien % 5 === 0) J.dire('Bien conduit'); } } }
  s.tr = s.tr.filter((e) => { if (e.s - s.s > -14) return true; M.rendre(e.g); return false; });
  for (const m of s.mo) { m.t += dt; const d = m.s - s.s; if (d < 2.6 && d > -1.5 && Math.abs(m.u - s.u) < 1.75 && !m.fin) { m.fin = 1; if (m.bon) prendreMot(m); else { note(2, .3, .07, 0, 'triangle'); bas(`Pas encore. Le mot qui suit : « ${s.pass.m[s.pass.i].replace(/\s*[;,.]$/, '')} ».`, 3500); } } }
  if (s.mo.length && (s.mo.some((m) => m.fin && m.bon) || s.mo.every((m) => m.fin || m.s < s.s - 3))) { s.mo.forEach((m) => m.m.jeter()); s.mo = []; }
  s.mo = s.mo.filter((m) => { if (!m.fin) return true; m.m.jeter(); return false; });
  for (const l of s.lu) { const d = l.s - s.s; if (!l.fin && d < 2.8 && d > -1 && Math.abs(l.u - s.u) < 1.6) { l.fin = 1; l.m.visible = false; s.joie++; s.suite = (s.suite || 0) + 1; const g = [0, 4, 7, 9, 12, 9, 7, 4, 2, 5, 9, 12, 14, 12, 9, 5]; note(g[s.joie % 16] + 5, .6, .06); P(l.s, l.u, 1.3, va); X.jet(va.x, va.y, va.z, 5, '#ffe9a0', 2, 2.5); } else if (!l.fin && d < -2) { l.fin = 1; l.m.visible = false; } }
  peupler(); ({ 1: rencontrePhilippe, 3: versEau, 4: joie })[s.acte]?.(dt);
  s.maj = (s.maj || 0) - dt; if (s.maj < 0 && s.acte === 4) { s.maj = .3; tableau(); }
}
function prendreMot(m) { const s = S; s.pass.i++; s.mots++; elan(1); son.juste(Math.min(9, s.pass.i + 1)); vibre(10); P(m.s, m.u, 1.8, va); X.jet(va.x, va.y, va.z, 16, '#ffe08a', 3, 3); tableau(); if (s.pass.i < s.pass.m.length) return; son.gagne(); parler(s.pass.m.join(' ')); s.pause = 1e9; const q = s; s.attend = 4.2; s.puis = () => { if (S !== q) return; q.acte === 0 ? acte1() : acte3(); }; }
// ——— 2. Philippe accourt
function acte1() { const s = S; s.acte = 1; s.elan = 0; M.zoneSuivante(1); s.phi = { s: s.s + 95, u: 6.4, v: 0, a: 0, t: 0 }; M.Ph.g.visible = true; tableau(); frein('Appuie ici pour ralentir'); bas('Philippe court vers ton char. Garde le bouton appuyé pour le laisser monter.', 0); parler('« Avance, et approche-toi de ce char. » Philippe accourt. Ralentis pour le laisser monter.'.replace(/[«»]/g, '')); }
function rencontrePhilippe(dt) {
  const s = S, p = s.phi, d = p.s - s.s; if (p.monte != null) { p.monte += dt; if (p.monte > 1.1 && !p.fini) { p.fini = 1; M.asseoir(M.Ph, M.SP); son.gagne(); dialogue2(); } return; }
  const but = d > 26 ? 2.4 : d > 1.5 ? 4 : Math.min(13, Math.max(5.4, s.v + (d < -1 ? 2.8 : .3))); p.v += cl(but - p.v, -6 * dt, 6 * dt); p.s += p.v * dt; p.a += dt * (4 + p.v * .95); p.u += ((Math.abs(d) < 14 ? s.u + 2.5 : 6.2) - p.u) * (1 - Math.exp(-dt * 1.8)); if (Math.abs(d) < 4) p.co = (p.co || 0) + dt; if (Math.abs(d) < 2.2 && s.v < 7.6) { p.t += dt; if (p.t > .5) { p.monte = 0; p.de = { s: p.s, u: p.u }; frein(''); bas(''); s.boite = 9; } } else p.t = 0;
}
// ——— dialogues : une phrase à la fois, on avance quand on veut
function dire(l, fin) { let i = 0; const pas = () => { if (i >= l.length) return fin(); const [q, t, r, v] = l[i++]; if (v) visee(v); S.parle = q; ecran(`<section class="v pied dia"><div class="h">${J.ret('pause')}<span></span></div><div class="qui">${esc(q || '')}</div><blockquote>${esc(t)}</blockquote>${r ? `<cite>${esc(r)}</cite>` : ''}<button class="g" data-a="s">Continuer</button></section>`, { s: pas, pause }); parler(t.replace(/[«»]/g, '')); }; pas(); }
const scene = () => { const s = S; s.ph = 'scene'; s.elan = 0; s.boite = 0; };
function dialogue2() {
  const s = S; scene(); s.mv = 3.2; visee('cote');
  dire([['Philippe', '« Comprends-tu ce que tu lis ? »', 'Actes 8.30'], ['L\'Éthiopien', '« Comment le pourrais-je, si quelqu\'un ne me guide ? »'.replace(/'/g, '’'), 'Actes 8.31', 'face'], ['L\'Éthiopien', '« Je te prie, de qui le prophète parle-t-il ainsi ? Est-ce de lui-même, ou de quelque autre ? »', 'Actes 8.34']], () => {
    const ch = J.mel([['De Jésus', 1], ['D\'Ésaïe lui-même', 0], ['Du roi David', 0]]); ecran(`<section class="v pied dia"><div class="h">${J.ret('pause')}<span></span></div><p class="q">De qui le prophète parle-t-il ?</p><div class="ch">${ch.map(([t, b]) => `<button data-a="c" data-x="${b}">${esc(t)}</button>`).join('')}</div><p id="su" role="status" style="min-height:24px;font-weight:600"></p></section>`, { pause, c: (b, e) => { if (s.rep) return; if (b === '1') { s.rep = 1; e.className = 'ok'; son.juste(6); J.eclatSur(e); setTimeout(() => S === s && suite2(), J.essai ? 60 : 800); } else { e.className = 'no non'; e.disabled = true; $('su').textContent = 'Non. Cherche celui qui a porté nos péchés.'; son.faux(); parler('Non. Cherche celui qui a porté nos péchés.'); } } }); parler('De qui le prophète parle-t-il ?');
  });
}
function suite2() { const s = S; dire([['Le récit', 'Alors Philippe, ouvrant la bouche et commençant par ce passage, lui annonça la bonne nouvelle de Jésus.', 'Actes 8.35', 'cote']], () => { s.acte = 2; s.ph = 'route'; s.parle = ''; s.pass = decoupe(BN[(s.n - 1) % BN.length]); s.pause = s.s + 20; s.pt = Math.max(s.pt, s.s + 90); M.zoneSuivante(2); visee('suite'); jouer(); bas(s.n === 1 ? 'Philippe est à bord. Rassemble la bonne nouvelle.' : 'Rassemble la bonne nouvelle, dans l\'ordre.'); }); }
// ——— 4. le point d'eau
function acte3() { const s = S; s.acte = 3; s.elan = 0; M.zoneSuivante(3); s.eau = M.bout + 55; M.poserEau(s.eau); tableau(); bas('Un point d\'eau approche, à droite de la route.', 5000); }
function versEau() { const s = S, d = s.eau - s.s; if (d < 95 && !s.vuEau) { s.vuEau = 1; frein('Appuie ici pour arrêter'); bas('Garde le bouton appuyé jusqu\'à l\'arrêt.', 0); parler('Voici de l\'eau. Arrête le char.'); s.uc = Math.min(s.uc, 1.5); }
  if (Math.abs(d) < 13 && s.v < .3 && !s.arret) { s.arret = 1; frein(''); bapteme(); } else if (d < -13 && !s.arret) { s.arret = 2; voile(() => { s.s = s.eau - 62; s.v = 5; s.arret = 0; M.refaire(s.s); bas('L\'eau est restée derrière. Voici un nouvel essai : arrête le char devant l\'eau.', 0); }); } }
function bapteme() {
  const s = S; scene(); s.mv = 0; s.v = 0; visee('cote'); s.bap = 0;
  dire([['L\'Éthiopien', '« Voici de l’eau ; qu’est-ce qui empêche que je sois baptisé ? »', 'Actes 8.36'], ['Philippe', '« Si tu crois de tout ton cœur, cela est possible. »', 'Actes 8.37', 'face'], ['L\'Éthiopien', '« Je crois que Jésus-Christ est le Fils de Dieu. »', 'Actes 8.37', 'cote']], () => voile(() => { s.bap = 1; s.bt = 0; s.parle = ''; M.rou.visible = false; X.sc.add(M.E.g, M.Ph.g); vs = 'eau'; ecran(`<section class="v pied dia"><div class="h">${J.ret('pause')}<span></span></div><blockquote>Philippe et l’Éthiopien descendent dans l’eau.</blockquote><button class="g" data-a="b">Baptiser l’Éthiopien</button></section>`, { pause, b: () => { if (s.bap !== 1) return; s.bap = 2; s.bt = 0; ecran(`<section class="v pied"><div class="h">${J.ret('pause')}<span></span></div></section>`, { pause }); } }); }));
}
function apresBapteme() { const s = S; s.bap = 4; s.bt = 0; dire([['Le récit', '« Philippe et l’eunuque descendirent tous deux dans l’eau, et Philippe baptisa l’eunuque. »', 'Actes 8.38'], ['Le récit', '« Quand ils furent sortis de l’eau, l’Esprit du Seigneur enleva Philippe, et l’eunuque ne le vit plus. »', 'Actes 8.39']], () => { s.bap = 5; s.bt = 0; vs = null; P(s.eau, M.LU - 4, 1.4, va); X.jet(va.x, va.y, va.z, 40, '#fff6d0', 3, 7); [12, 16, 19, 24].forEach((n, i) => note(n, 1.4, .06, i * .12)); M.Ph.g.visible = false; voile(() => { M.asseoir(M.E, M.SE); s.bap = 0; acte4(); }); }); }
// ——— 5. la joie
function acte4() { const s = S; s.acte = 4; s.ph = 'route'; s.parle = ''; M.zoneSuivante(4); s.jo0 = s.s; s.joL = 560 + Math.min(240, s.n * 30); s.pt = s.s + 120; let u = 0; for (let d = 55, i = 0; d < s.joL - 20; d += 10, i++) { u = 2.9 * Math.sin(d / 33) * Math.cos(d / 71); s.lu.push({ s: s.s + d, u, i }); } s.joies = s.lu.length; visee('suite'); jouer(); bas('Il poursuit sa route dans la joie. Suis les lumières.'); parler('Joyeux, il poursuivait sa route.'); M.oi.forEach((o) => { o.visible = true; }); M.mer.visible = true; }
function joie() { const s = S; for (const l of s.lu) if (!l.m && l.s - s.s < 150) { l.m = M.lumiere(); P(l.s, l.u, 1.15, l.m.position); } s.lu = s.lu.filter((l) => !l.fin); if (s.s > s.jo0 + s.joL) fin(); }
function fin() {
  const s = S; s.ph = 'fin'; s.mv = 8; visee('fin'); son.gagne(); J.fete(); const q = s.joie / s.joies, e = s.heurts <= 2 && q > .7 ? 3 : s.heurts <= 6 && q > .4 ? 2 : 1; J.ecr('char', Math.max(niv(), s.n + 1)); J.ecr('char-m', J.lire('char-m', 0) + s.mots); const b = BN[(s.n - 1) % BN.length];
  setTimeout(() => { if (S !== s) return; ecran(`<section class="v pied dia fi"><div></div>${J.etoiles(e)}<h2>Joyeux, il poursuivait sa route</h2><cite>Actes 8.39</cite><blockquote style="font-size:17px">« ${esc(b[1].replace(/\|/g, ' '))} »</blockquote><cite>${esc(b[0])}</cite><button class="g" data-a="s">Voyage ${s.n + 1}<small>${s.n < 8 ? 'De nouveaux versets' : 'Une route plus vive'}</small></button><div class="d"><button class="s" data-a="l">Lire Actes 8</button><button class="s" data-a="menu">Menu</button></div></section>`, { s: () => lancer(s.n + 1), l: () => { location.href = '/#/bible/lire/ACT/8/26'; }, menu }); parler('Joyeux, il poursuivait sa route. ' + b[1].replace(/\|/g, ' ')); }, J.essai ? 100 : 2200);
}
function pause() { const s = S; if (!s || s.ph === 'menu') return menu(); if (s.arretj) return; s.arretj = 1; taire(); s.frein = 0; const e = document.createElement('section'); e.className = 'v pied plein'; e.innerHTML = '<div></div><h2>Pause</h2><button class="g" data-p="c">Continuer</button><button class="s" data-p="r">Recommencer</button><button class="s" data-p="m">Menu</button>'; J.app.append(e); e.onclick = (q) => { const k = q.target.closest('[data-p]')?.dataset.p; if (!k) return; e.remove(); s.arretj = 0; k === 'r' ? lancer(s.n) : k === 'm' && menu(); }; }
document.addEventListener('visibilitychange', () => { if (document.hidden && S && (S.ph === 'route' || S.ph === 'scene')) pause(); });
function menu() {
  taire(); vider(); M.zoneDebut(); M.poserEau(null); M.ville.visible = true; M.mer.visible = false; M.oi.forEach((o) => { o.visible = false; }); M.asseoir(M.E, M.SE); M.rou.visible = true; X.sc.add(M.Ph.g); M.Ph.g.visible = false; vs = null; const n = niv(); S = { ph: 'menu', s: 0, u: 0, v: 0, tr: [], mo: [], lu: [], h: .3, pas: 0, n }; M.refaire(0); visee('menu', true);
  ecran(`<section class="v pied dep" style="background:linear-gradient(rgba(10,44,134,.66),transparent 34%,transparent 58%,rgba(10,44,134,.86))"><div class="tt"><h1>Le char de l'Éthiopien</h1><p>Il rentre chez lui et lit le prophète Ésaïe.</p></div><button class="g" data-a="go">${n > 1 ? `Voyage ${n}` : 'Prendre la route'}<small>${n > 1 ? esc(LU[(n - 1) % LU.length][0]) + ' et ' + esc(BN[(n - 1) % BN.length][0]) : 'Actes 8.26-39'}</small></button>${J.barre()}</section>`, { go: () => lancer(n) });
}
const K = {}; addEventListener('keydown', (e) => { K[e.key] = 1; }); addEventListener('keyup', (e) => { K[e.key] = 0; });
// ——— l'image
const main = (p, b, x, y, z, k) => GENS.main(p, b, x, y, z, k);
function gens(dt) {
  const s = S, k = 1 - Math.exp(-dt * 8), E = M.E, H = M.Ph, joie4 = s.acte === 4 && s.ph !== 'menu';
  if (!s.bap || s.bap > 5) { for (const p of [E, H]) { GENS.foulee(p, 0, 0, 1); p.jg.rotation.x = p.jd.rotation.x = 0; }
    if (joie4) { const w = Math.sin(T * 5) * .1; main(E, E.bg, .5 + w, 2.02, .16, k); main(E, E.bd, .5 + w, 2.02, .16, k); E.te.rotation.x = lerp(E.te.rotation.x, -.16, k); M.rou.visible = false; } else { main(E, E.bg, .25, 1.4, .48, k); main(E, E.bd, .25, 1.4, .48, k); const reg = s.parle || s.ph === 'menu'; E.te.rotation.x = lerp(E.te.rotation.x, reg ? .04 : .34, k); E.te.rotation.y = lerp(E.te.rotation.y, s.parle ? -.75 : s.ph === 'menu' ? Math.sin(T * .5) * .25 + .2 : 0, k); } }
  const p = s.phi; if (p && !p.fini) { const g = H.g; if (p.monte == null) { P(p.s, p.u, 0, g.position); M.oriente(g, p.s); g.rotation.x = 0; const c = Math.sin(p.a), f = cl(p.v / 7, .25, 1); H.jg.rotation.x = -c * .85 * f; H.jd.rotation.x = c * .85 * f; H.bg.rotation.x = c * .8 * f; H.bd.rotation.x = -c * .8 * f; GENS.foulee(H, p.a, f, 1); g.position.y += Math.abs(Math.cos(p.a)) * .09 * f; } else { const q = M.dx(p.monte / 1), c = M.char.localToWorld(va.set(...M.SP)); P(p.de.s + (s.s - p.de.s) * q, p.de.u, 0, g.position).lerp(c, q); g.position.y += Math.sin(q * PI) * .9; M.oriente(g, s.s); } }
  else if (p?.fini && s.acte < 4 && !s.bap) { const pa = s.parle === 'Philippe'; H.te.rotation.y = lerp(H.te.rotation.y, s.parle ? .75 : .2 + Math.sin(T * .7) * .3, k); H.te.rotation.x = Math.sin(T * 3) * .03; main(H, H.bg, .3, pa || s.acte === 2 && s.ph === 'route' ? 1.62 + Math.sin(T * 3) * .08 : 1.2, .42, k); main(H, H.bd, .22, 1.34, .46, k); }
  // le baptême : tous deux dans l'eau jusqu'à la taille, puis l'Éthiopien est plongé et relevé
  if (s.bap && s.bap < 5) { s.bt += dt; const yE = M.cy(s.eau) - .75 - 1.02, uE = M.LU - 4; P(s.eau - .55, uE, 0, va); E.g.position.set(va.x, yE, va.z); P(s.eau + .62, uE + .25, 0, va); H.g.position.set(va.x, yE, va.z); const f = Math.atan2(M.px(s.eau), -1); E.g.rotation.set(0, f + PI / 2 - .25, 0); H.g.rotation.set(0, f + PI / 2 + .85, 0); for (const p of [E, H]) { p.jg.rotation.x = p.jd.rotation.x = 0; }
    let q = 0; if (s.bap === 2) { const t = s.bt; q = M.dx(t / 1.3) * (1 - M.dx((t - 2) / 1.2)); if (t > .95 && !s.sp1) { s.sp1 = 1; gerbe(18); note(-8, .5, .1, 0, 'triangle'); } if (t > 2.35 && !s.sp2) { s.sp2 = 1; gerbe(44); son.gagne(); J.fete(); } if (t > 4) { s.bap = 3; apresBapteme(); } }
    E.g.rotation.order = 'YXZ'; E.g.rotation.x = -q * 1.32; E.g.position.y += q * .5; const l = E.g.rotation.y; E.g.position.x -= -Math.sin(l) * q * .9; E.g.position.z -= -Math.cos(l) * q * .9; const leve = s.bap >= 3 || s.bap === 2 && s.bt > 2.9; if (leve) { const w = Math.sin(T * 4) * .06; main(E, E.bg, .42 + w, 2.05, .15, k); main(E, E.bd, .42 + w, 2.05, .15, k); } else { main(E, E.bg, .02, 1.36, .34, k); main(E, E.bd, .02, 1.42, .36, k); } E.te.rotation.y = lerp(E.te.rotation.y, 0, k); E.te.rotation.x = lerp(E.te.rotation.x, leve ? -.2 : .1, k); main(H, H.bg, .5, 1.45 - q * .5, .45, k); if (s.bap === 1 || leve) main(H, H.bd, .3, 2.12, .22, k); else main(H, H.bd, .3, 1.4 - q * .45, .55, k); H.te.rotation.y = lerp(H.te.rotation.y, -.2, k); H.te.rotation.x = lerp(H.te.rotation.x, q * .35, k); }
}
const gerbe = (n) => { P(S.eau - .55, M.LU - 4, 0, va); X.jet(va.x, M.cy(S.eau) - .6, va.z, n, '#dff6fb', 3, 4.5); };
function image(dt) {
  T += dt; M.mesurer(dt); const s = S, k = 1 - Math.exp(-dt * 3.2); if (s.arretj) dt = 0;
  if (dt) { if (s.ph === 'route') { conduire(dt); if (s.attend > 0) { s.attend -= dt; if (s.attend <= 0) s.puis?.(); } } else if (s.ph === 'scene' || s.ph === 'fin') { s.v += cl(s.mv - s.v, -7 * dt, 4 * dt); s.s += s.v * dt; s.u = lerp(s.u, s.ph === 'fin' ? 0 : cl(s.u, -1.5, 1.5), k); s.uc = s.u; for (const e of s.tr) e.s += Math.max(e.v, s.ph === 'fin' ? e.v : s.mv + 1.4) * dt; } }
  M.avancer(s.s); s.h = lerp(s.h, s.ph === 'menu' ? .3 : HEURE[s.acte], 1 - Math.exp(-dt * .35)); M.heure(s.h); if (s.s > 190) M.ville.visible = false; if (M.mer.visible) M.mer.material.opacity = lerp(M.mer.material.opacity, .96, k * .4);
  // le char et ses chevaux
  const c = M.char, f = cl(s.v / 13, 0, 1); s.pas += dt * (s.v ? 3.2 + s.v * .62 : 0); P(s.s, s.u, 0, c.position); M.oriente(c, s.s); c.rotation.y -= cl((s.vire || 0) * .045, -.3, .3); s.secousse = Math.max(0, (s.secousse || 0) - dt * 1.8); const vib = Math.sin(s.pas * 2.1) * .012 * f; c.position.y += vib + Math.abs(Math.sin(s.secousse * 14)) * s.secousse * .22; c.rotation.z = cl((s.vire || 0) * .012, -.07, .07) + Math.sin(s.secousse * 17) * s.secousse * .09; for (const r of M.roues) r.rotation.x += s.v * dt / .8;
  M.CH.forEach((h, i) => { M.allure(h, s.pas, s.v < .1 ? 0 : .22 + f * .78, i * .55); if (s.v < .1) h.cou.rotation.x = .1 + Math.sin(T * .8 + i * 2) * .06; });
  if (s.v > 3) { s.pou -= dt; if (s.pou < 0) { s.pou = .55 / s.v; M.poussiere(s.s - .6, s.u + (R() < .5 ? -1.1 : 1.1), .5 + f * .6); } const q = Math.floor(s.pas / PI); if (q !== s.sab) { s.sab = q; if (s.ph === 'route' && !(q % 2)) note(-19 + (q % 4), .07, .028, 0, 'triangle'); } } M.souffle(dt);
  for (const e of s.tr) { P(e.s, e.u, 0, e.g.position); M.oriente(e.g, e.s); if (e.g.b) M.allure(e.g.b, e.a * (e.fuit ? 2 : 1), e.k === 'rocher' ? 0 : .3); if (e.k === 'rocher') e.g.rotation.y += e.s; }
  for (const m of s.mo) { const a = Math.min(1, m.t * 3), h = Math.min(1.35, 5.4 / m.m.r) * a * (1 + cl((m.s - s.s - 14) * .012, 0, .45)); P(m.s, m.u, 2.05 + Math.sin(T * 3 + m.s) * .1, m.m.position); m.m.scale.set(h * m.m.r, h, 1); } for (const l of s.lu) if (l.m && !l.fin) { P(l.s, l.u, 1.15 + Math.sin(T * 3 + l.i) * .12, l.m.position); }
  M.oi.forEach((o, i) => { if (!o.visible) return; const a = T * .5 + i; P(s.s + 26 + Math.sin(a) * 9 + (i % 3) * 6, (i - 4) * 2.7 + Math.sin(a * .7) * 3, 0, o.position); o.position.y = M.cy(s.s + 26) + 9 + Math.sin(a * 1.3) * 1.6 + (i % 3) * 1.4; o.rotation.y = Math.atan2(M.px(s.s), -1); const w = Math.sin(T * 9 + i * 2) * .6; o.a.rotation.z = w; o.b.rotation.z = -w; });
  gens(dt);
  // caméra
  const B = VUES[vue]; for (let i = 0; i < 6; i++) C[i] = lerp(C[i], B[i], s.ph === 'menu' ? 1 : k); const ha = innerHeight > innerWidth;
  if (vs === 'eau') { P(s.eau + .1, M.LU - (ha ? 10.4 : 9.2), 0, va); cam.position.set(va.x, M.cy(s.eau) + 1.5, va.z); P(s.eau + .1, M.LU - 4, 0, vb); cam.lookAt(vb.x, M.cy(s.eau) - (ha ? .55 : .1), vb.z); }
  else { const su = vue === 'suite' || vue === 'depart' ? .62 : 1, tour = s.ph === 'menu' ? Math.sin(T * .25) * .7 : 0; P(s.s + C[0], s.u * su + C[1] + tour, C[2], va); if (su < 1) va.y = Math.max(va.y, M.cy(s.s) + C[2] - .8); P(s.s + C[3], s.u * su + C[4], C[5], vb); if (s.secousse) va.y += Math.sin(s.secousse * 30) * s.secousse * .12; cam.position.copy(va); cam.lookAt(vb.x, vb.y - (s.ph === 'menu' ? .1 : 0), vb.z); }
  const fv = (ha ? 62 : 48) + (s.ph === 'route' ? cl((s.v - 12) * .9, 0, 9) : 0) - (s.ph === 'menu' || s.ph === 'scene' ? (ha ? 0 : 6) : 0); if (Math.abs(cam.fov - fv) > .05) { cam.fov = lerp(cam.fov, fv, k); cam.updateProjectionMatrix(); } if (!ha && (s.ph === 'menu' || s.ph === 'scene' || s.ph === 'fin')) cam.setViewOffset(innerWidth, innerHeight, innerWidth * .23, 0, innerWidth, innerHeight); else if (cam.view?.enabled) cam.clearViewOffset(); M.suivre(s.s, s.h, dt, !vs && ['menu', 'cote', 'face'].includes(vue));
}
menu(); X.marche(image);
if (J.essai) window.__jeu = { get S() { return S; }, lancer, image, X, M, LU, BN, visee, menu };
}

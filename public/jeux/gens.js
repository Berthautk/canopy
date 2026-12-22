// Personnages 3D communs aux jeux : visage sculpté, yeux vivants, cheveux, barbe, vêtements à plis, mains et pieds.
// GENS.perso({...}) rend { g, co, tr, te, bg, bd, jg, jd } : groupe, corps, tronc, tête, bras gauche et droit, jambes gauche et droite. Chaque bras et chaque jambe a son pli (.pli) : coude ou genou. dos : 1 = il nous tourne le dos.
window.GENS = (() => {
  const T = window.THREE, PI = Math.PI, mats = {}, geos = {};
  // matière douce avec un liseré de lumière sur les bords
  const mat = (c, r = .32) => mats[c + r] ??= (() => { const m = new T.MeshLambertMaterial({ color: c }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float bo=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),2.6);outgoingLight+=(diffuse*.75+vec3(.22,.17,.1))*bo*${r.toFixed(2)};\n#include <opaque_fragment>`); }; return m; })();
  const vif = (c) => mats['v' + c] ??= new T.MeshBasicMaterial({ color: c });
  const geo = (k, f) => geos[k] ??= f(), bruit = (x, y, z) => Math.sin(x * 9.1 + y * 5.3) * Math.sin(y * 8.7 - z * 6.1) * Math.sin(z * 9.7 + x * 4.9);
  const deforme = (g, f) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = f(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, v[0], v[1], v[2]); } g.computeVertexNormals(); return g; };
  const G = {
    boule: () => geo('b', () => new T.SphereGeometry(1, 20, 16)), capsule: () => geo('c', () => new T.CapsuleGeometry(.5, 1, 6, 16)), cyl: () => geo('y', () => new T.CylinderGeometry(1, 1, 1, 20)),
    // tête : front rond, joues pleines, menton plus fin
    tete: () => geo('t', () => deforme(new T.SphereGeometry(1, 32, 26), (x, y, z) => { const k = y < 0 ? 1 + y * .2 * (1 + Math.abs(y)) : 1, j = Math.exp(-((y + .28) ** 2) * 9) * .07; return [x * (k + j), y * (y < 0 ? 1.06 : 1), z * (y < 0 ? 1 + y * .08 : 1) + (z > .5 ? .03 : 0)]; })),
    // cheveux courts et crépus : une calotte au relief serré, plus basse derrière la tête
    crepu: () => geo('cr', () => deforme(new T.SphereGeometry(1, 56, 40), (x, y, z) => { const f = 1 + .045 * bruit(x * 2.3, y * 2.3, z * 2.3), bas = z > .1 ? .34 + z * .12 : -.42; const h = y < bas ? .9 : 1; return [x * f * h, y * f, z * f * h]; })),
    barbe: () => geo('ba', () => deforme(new T.SphereGeometry(1, 40, 30), (x, y, z) => { const f = 1 + .05 * bruit(x * 2.5, y * 2.5, z * 2.5) + (z > .2 ? .03 * Math.sin(x * 22) * (.6 - y) : 0); return [x * f * (y < 0 ? 1 + y * .35 : 1), y * f, z * f]; })),
    // robe : profil évasé et plis réguliers
    robe: (a, b, h, ouv = 0) => geo(`r${a}|${b}|${h}|${ouv}`, () => { const p = [], ta = ouv ? .99 : (1.03 - 1.56 + h) / h; for (let i = 0; i <= 26; i++) { const t = i / 26; p.push(new T.Vector2(t < ta ? b + (a - b) * Math.sin(t / ta * PI / 2) ** .9 : a + .035 * Math.sin((t - ta) / (1 - ta) * PI), h * t)); } p.push(new T.Vector2(a * .86, h * 1.03), new T.Vector2(a * .55, h * 1.055)); if (!ouv) p.push(new T.Vector2(.001, h * 1.06)); return deforme(new T.LatheGeometry(p, 72, PI + (ouv ? PI + ouv : 0), PI * 2 - ouv * 2), (x, y, z) => { const an = Math.atan2(z, x), t = Math.max(0, 1 - y / h) ** 1.2, f = 1 + .06 * t * Math.sin(an * 9 + 1.6) + .025 * t * Math.sin(an * 17 + 1); return [x * f, y + .015 * t * Math.sin(an * 9), z * f]; }); }),
    manche: () => geo('m', () => { const p = [[.6, 0], [.74, .3], [.86, .62], [1, 1], [.9, 1.02], [.7, .8]].map(([x, y]) => new T.Vector2(x, -y)); return new T.LatheGeometry(p.reverse(), 20); }),
    voile: () => geo('vo', () => deforme(new T.SphereGeometry(1, 40, 30), (x, y, z) => { const bas = z > .22 ? .3 + z * .1 : -2; const an = Math.atan2(z, x), t = Math.max(0, -y); if (y < bas) return [x * .86, y, z * .8 - .06]; return [x * (1 + t * .3 + .03 * t * Math.sin(an * 11)), y * (y < 0 ? 1.75 : 1), z * (1 + t * .16)]; })),
    anneau: () => geo('an', () => new T.TorusGeometry(1, .09, 10, 40)), sourire: () => geo('so', () => new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(-1, .25, -.1), new T.Vector3(0, -.55, .12), new T.Vector3(1, .25, -.1)), 14, .13, 8)), grave: () => geo('gv', () => new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(-1, -.2, -.1), new T.Vector3(0, .25, .12), new T.Vector3(1, -.2, -.1)), 14, .13, 8)),
  };
  const pose = (p, g, m, x, y, z, a, b, d, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(g, typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); o.scale.set(a, b ?? a, d ?? a); o.rotation.set(rx, ry, rz); p.add(o); return o; };
  const fonce = (c, k = .78) => '#' + new T.Color(c).multiplyScalar(k).getHexString();
  function visage(o) { // tête centrée sur 0, rayon .36, regard vers +z
    const te = new T.Group(), P = o.peau, C = o.cheveux || '#1b110c', q = o.fache;
    pose(te, G.tete(), P, 0, 0, 0, .345, .385, .345);
    for (const x of [-1, 1]) {
      pose(te, G.boule(), P, x * .345, -.02, -.01, .05, .085, .06); pose(te, G.boule(), fonce(P, .7), x * .368, -.02, .012, .026, .05, .035);
      const e = new T.Group(); e.position.set(x * .128, .025, .292); e.rotation.y = x * .3; te.add(e);
      pose(e, G.boule(), vif('#fffdf8'), 0, 0, 0, .078, .09, .045); pose(e, G.boule(), vif(o.iris || '#4a2a16'), -x * .012, -.004, .03, .048, .056, .024); pose(e, G.boule(), vif('#120a06'), -x * .012, -.004, .043, .028, .033, .015); pose(e, G.boule(), vif('#ffffff'), -x * .012 + .015, .018, .055, .012, .013, .006);
      const cil = pose(e, G.boule(), fonce(P, .86), 0, q ? .036 : .046, -.006, .083, q ? .062 : .05, .05, q ? .1 : -.2, 0, q ? x * .25 : 0); cil.renderOrder = 1; pose(e, G.capsule(), '#1b110c', 0, q ? .022 : .062, q ? .044 : .036, .015, .062, .015, 0, 0, PI / 2 + (q ? x * .25 : -x * .1));
      pose(te, G.capsule(), o.sourcils || C, x * .13, q ? .125 : .168, .305, .032, .072, .03, 0, x * .3, PI / 2 + (q ? x * .42 : x * .05));
      pose(te, G.boule(), new T.MeshBasicMaterial({ color: '#d2583c', transparent: true, opacity: .13, depthWrite: false }), x * .19, -.09, .262, .07, .05, .035);
    }
    pose(te, G.boule(), P, 0, -.045, .345, .042, .075, .05); pose(te, G.boule(), P, 0, -.085, .362, .062, .042, .046); for (const x of [-1, 1]) pose(te, G.boule(), fonce(P, .55), x * .027, -.104, .384, .014, .009, .01);
    pose(te, q ? G.grave() : G.sourire(), '#6d2a22', 0, -.182, .322, .1, .1, .06); if (!q && !o.barbe) pose(te, G.boule(), fonce(P, .8), 0, -.232, .312, .05, .016, .022);
    if (o.barbe) { const b = pose(te, G.barbe(), o.barbe, 0, -.235, .045, .315, o.barbeLongue ? .33 : .215, .3); b.position.y -= o.barbeLongue ? .08 : 0; pose(te, G.capsule(), o.barbe, -.062, -.148, .345, .042, .072, .035, 0, -.25, PI / 2 - .3); pose(te, G.capsule(), o.barbe, .062, -.148, .345, .042, .072, .035, 0, .25, PI / 2 + .3); pose(te, G.boule(), '#8f4a3c', 0, -.193, .345, .056, .02, .02); }
    if (o.voile) { pose(te, G.voile(), o.voile, 0, .03, -.03, .405, .43, .41); pose(te, G.anneau(), o.bandeau || fonce(o.voile, .62), 0, .17, -.012, .376, .372, .4, PI / 2 - .12); }
    else if (o.coiffe !== 'chauve') { pose(te, G.crepu(), C, 0, .075, -.045, .375, o.afro ? .4 : .365, .375); if (o.coiffe === 'boucles') for (let i = 0; i < 60; i++) { const a = i * 2.4, r = .3 + .03 * Math.sin(i * 7), y = .36 - i * .0098; if (Math.sin(a) > .35 && y < .22) continue; pose(te, G.boule(), C, Math.cos(a) * r * Math.sqrt(Math.max(.1, 1 - (y / .42) ** 2)) * 1.08, y + .03, Math.sin(a) * r * Math.sqrt(Math.max(.1, 1 - (y / .42) ** 2)) * 1.08 - .05, .078, .07, .078); }
      if (o.coiffe === 'longs') { pose(te, G.boule(), C, 0, -.12, -.17, .33, .42, .2); for (const x of [-1, 1]) { pose(te, G.capsule(), C, x * .315, -.1, -.03, .15, .27, .2, 0, 0, x * .1); pose(te, G.capsule(), C, x * .27, -.3, -.1, .17, .2, .17, 0, 0, -x * .15); } }
      if (o.coiffe === 'couettes') for (const x of [-1, 1]) { pose(te, G.anneau(), o.bandeau || '#f2b93b', x * .33, .2, -.06, .062, .062, .12, 0, PI / 2 - x * .3, 0); pose(te, G.crepu(), C, x * .45, .235, -.07, .155, .16, .155); }
      if (o.bandeau && o.coiffe !== 'couettes') pose(te, G.anneau(), o.bandeau, 0, .16, -.022, .362, .366, .3, PI / 2 - .14); }
    return te;
  }
  function perso(o = {}) {
    const g = new T.Group(), P = o.peau ??= '#7a4a2e', R = o.robe || '#f3e6c8', ce = o.ceinture || '#a8442c'; const sg = o.dos ? -1 : 1;
    const noeud = (pa, x, y, z) => { const e = new T.Group(), i = new T.Group(); e.position.set(sg * x, y, sg * z); if (o.dos) i.rotation.y = PI; e.add(i); pa.add(e); e.i = i; e.fixe = 1; return e; };
    const co = new T.Group(); g.add(co); const plier = (n, y) => { const e = new T.Group(); e.position.y = y; e.fixe = 1; n.i.add(e); n.pli = e; const d = new T.Group(); d.position.y = -y; e.add(d); return d; }; const TR = noeud(co, 0, 0, 0), tr = TR.i, court = o.court, pant = o.pantalon;
    if (o.robe !== null) { if (pant) { pose(tr, G.robe(.3, .325, .74), R, 0, .82, 0, 1, 1, .8); pose(tr, G.anneau(), fonce(R, .82), 0, .845, 0, .322, .262, .4, PI / 2); pose(tr, G.anneau(), fonce(R, .8), 0, 1.565, .01, .135, .12, .28, PI / 2 + .1); pose(tr, G.boule(), pant, 0, .8, 0, .31, .16, .245); } else { const y0 = court ? .5 : .16, h = 1.56 - y0; pose(tr, G.robe(o.fille ? .25 : .29, o.fille ? .54 : court ? .44 : .47, h), R, 0, y0, 0, 1, 1, .84); pose(tr, G.anneau(), o.galon || fonce(R, .72), 0, y0 + .035, 0, o.fille ? .535 : court ? .435 : .465, o.fille ? .45 : court ? .365 : .39, .32, PI / 2); }
      if (!pant) { pose(tr, G.cyl(), ce, 0, 1.03, 0, o.fille ? .272 : .312, .1, o.fille ? .23 : .264); if (!o.fille) { pose(tr, G.boule(), ce, .11, 1.03, .25, .055, .06, .04); pose(tr, G.capsule(), ce, .095, .87, .285, .055, .16, .03, -.12, 0, -.12); pose(tr, G.capsule(), ce, .15, .89, .275, .05, .13, .03, -.12, 0, .18); } } }
    if (o.manteau) pose(tr, G.robe(.335, .53, 1.4, .62), matD(o.manteau), 0, .17, -.02, 1, 1, .92);
    if (o.echarpe) { const e = pose(tr, G.anneau(), o.echarpe, 0, 1.25, 0, .4, .305, .75); e.rotation.set(PI / 2, 0, .72, 'ZXY'); }
    pose(tr, G.cyl(), P, 0, 1.58, 0, .115, .2, .11);
    const te = noeud(TR, 0, 1.975, .01); te.i.add(visage(o));
    const bras = (x) => { const B = noeud(co, x * .345, 1.43, 0), b = B.i, av = plier(B, -.32); pose(b, G.capsule(), P, x * .02, -.2, 0, .135, .19, .135); pose(av, G.capsule(), P, x * .025, -.42, .015, .118, .19, .118); pose(b, G.boule(), R, -x * .015, -.035, 0, .147, .14, .147); pose(b, G.manche(), R, x * .01, .0, 0, .158, court || pant ? .3 : .42, .158).material = matD(R); pose(av, G.boule(), P, x * .025, -.61, .02, .078, .09, .062); pose(av, G.capsule(), P, x * .025, -.69, .03, .085, .045, .055); pose(av, G.capsule(), P, -x * .04, -.63, .06, .038, .045, .038, -.4, 0, x * .5); B.main = new T.Group(); B.main.position.set(x * .025, -.66, .03); B.main.fixe = 1; av.add(B.main); return B; };
    const jambe = (x) => { const N = noeud(co, x * .16, .76, 0), h = N.i, j = plier(N, -.34), c = pant || P; pose(h, G.capsule(), c, 0, -.2, 0, pant ? .215 : .165, .21, pant ? .215 : .165); pose(j, G.capsule(), c, 0, -.46, 0, pant ? .185 : .135, .2, pant ? .185 : .135); if (pant) { pose(j, G.cyl(), fonce(pant, .8), 0, -.61, 0, .098, .05, .098); pose(j, G.boule(), '#fbf7ee', 0, -.7, .06, .1, .075, .175); pose(j, G.boule(), '#e8552f', 0, -.675, .1, .062, .056, .1); pose(j, G.cyl(), '#d9d2c2', 0, -.745, .055, .1, .03, .175); } else { pose(j, G.boule(), P, 0, -.695, .055, .078, .06, .155); pose(j, G.cyl(), '#5a3820', 0, -.745, .05, .092, .028, .17); pose(j, G.anneau(), '#6b4426', 0, -.69, .09, .083, .066, .2, .25); pose(j, G.anneau(), '#6b4426', 0, -.6, 0, .078, .078, .2, PI / 2); } return N; };
    const gch = bras(-1), dro = bras(1), jg = jambe(-1), jd = jambe(1);
    for (const n of [tr, te.i, gch.i, dro.i, jg.i, jd.i, gch.pli, dro.pli, jg.pli, jd.pli]) fondre(n);
    // de dos, la gauche de l'écran est la droite du personnage : on rend toujours les membres vus à l'écran
    return { g, co, sg, tr: TR, te, bg: o.dos ? dro : gch, bd: o.dos ? gch : dro, jg: o.dos ? jd : jg, jd: o.dos ? jg : jd };
  }
  const matD = (c) => mats['d' + c] ??= (() => { const m = mat(c).clone(); m.onBeforeCompile = mat(c).onBeforeCompile; m.side = T.DoubleSide; return m; })();
  // brebis : toison bouclée, museau, oreilles
  function brebis(c = '#fbf4e6', tete = '#4b3a30') { const g = new T.Group(), co = new T.Group(); g.add(co); pose(co, G.crepu(), c, 0, .74, -.05, .46, .43, .6); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 1 - i / 13, r = Math.sqrt(Math.max(0, 1 - y * y)); pose(co, G.boule(), c, Math.cos(a) * r * .4, .76 + y * .35, Math.sin(a) * r * .52 - .05, .16); } const te = new T.Group(); te.position.set(0, .98, .56); g.add(te); pose(te, G.boule(), tete, 0, 0, .05, .155, .17, .22, .35); pose(te, G.boule(), fonce(tete, 1.35), 0, -.08, .2, .095, .085, .09); pose(te, G.crepu(), c, 0, .12, -.04, .17, .13, .16); for (const x of [-1, 1]) { pose(te, G.boule(), tete, x * .2, .03, -.02, .12, .045, .065, 0, 0, -x * .35); pose(te, G.boule(), vif('#fff'), x * .09, .045, .17, .04, .045, .03, 0, x * .5); pose(te, G.boule(), vif('#150d08'), x * .095, .045, .19, .024, .03, .02, 0, x * .5); } g.p = [-.2, .2].flatMap((x) => [-.32, .28].map((z) => { const j = new T.Group(); j.position.set(x, .42, z); g.add(j); pose(j, G.capsule(), tete, 0, -.17, 0, .1, .17, .1); return j; })); g.te = te; g.co = co; return g; }
  // assemble les pièces fixes d'un membre en une seule forme : l'image est la même, le téléphone travaille dix fois moins
  const matF = (dbl) => mats['f' + dbl] ??= (() => { const m = mat('#ffffff', .32).clone(); m.onBeforeCompile = mat('#ffffff', .32).onBeforeCompile; m.vertexColors = true; if (dbl) m.side = T.DoubleSide; return m; })(), vifF = () => mats.vf ??= new T.MeshBasicMaterial({ vertexColors: true });
  const fondre = (n) => {
    n.updateMatrixWorld(true); const inv = n.matrixWorld.clone().invert(), lots = {}, ote = [];
    (function voir(o) { for (const e of o.children) { if (e.fixe) continue; if (e.isMesh) { if (e.material.transparent) continue; const k = e.material.isMeshBasicMaterial ? 'v' : e.material.side === T.DoubleSide ? 'd' : 'l'; (lots[k] ??= []).push(e); ote.push(e); } else voir(e); } })(n);
    for (const k in lots) { let nv = 0, ni = 0; for (const e of lots[k]) { nv += e.geometry.attributes.position.count; ni += (e.geometry.index || e.geometry.attributes.position).count; }
      const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = new Uint32Array(ni), v = new T.Vector3(), nm = new T.Matrix3(), M = new T.Matrix4(); let a = 0, b = 0;
      for (const e of lots[k]) { const g = e.geometry, p = g.attributes.position, q = g.attributes.normal, c = e.material.color; M.multiplyMatrices(inv, e.matrixWorld); nm.getNormalMatrix(M); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(P, (a + i) * 3); v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize().toArray(N, (a + i) * 3); c.toArray(C, (a + i) * 3); } const m = g.index ? g.index.count : p.count, inverse = M.determinant() < 0; for (let i = 0; i < m; i++) { const j = inverse ? i - i % 3 + 2 - i % 3 : i; I[b + i] = a + (g.index ? g.index.getX(j) : j); } a += p.count; b += m; }
      const G2 = new T.BufferGeometry(); G2.setAttribute('position', new T.BufferAttribute(P, 3)); G2.setAttribute('normal', new T.BufferAttribute(N, 3)); G2.setAttribute('color', new T.BufferAttribute(C, 3)); G2.setIndex(new T.BufferAttribute(I, 1)); n.add(new T.Mesh(G2, k === 'v' ? vifF() : matF(k === 'd' ? 1 : 0))); }
    for (const e of ote) e.parent.remove(e); return n; };
  // ——— les gestes. k : part du chemin faite vers la pose (0 à 1). La main va droit au point demandé, le coude suit.
  const BAS = new T.Vector3(0, -1, 0), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), L1 = .32, L2 = .34;
  function main(p, b, x, y, z, k, ec = .55) { // ec : coude écarté du corps, ou ramené devant s'il est négatif
    const c = Math.sign(b.position.x); v1.set(c * x, y, z * p.sg).sub(b.position); const d = Math.min(v1.length(), L1 + L2 - .005); v1.normalize();
    v2.set(c * ec, -1, (ec < 0 ? .3 : -.2) * p.sg); v2.addScaledVector(v1, -v2.dot(v1)).normalize(); const a = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * d * L1)));
    v3.copy(v1).multiplyScalar(a).addScaledVector(v2, Math.sqrt(1 - a * a)); q1.setFromUnitVectors(BAS, v3); b.quaternion.slerp(q1, k);
    v1.multiplyScalar(d).addScaledVector(v3, -L1).normalize(); q1.multiply(b.i.quaternion).invert(); v1.applyQuaternion(q1); b.pli.quaternion.slerp(q2.setFromUnitVectors(BAS, v1), k);
  }
  // un bâton tenu en main reste droit, quel que soit le bras
  const droit = (p, b, x = 0) => { q1.copy(b.quaternion).multiply(b.i.quaternion).multiply(b.pli.quaternion).invert(); b.main.quaternion.copy(q1).multiply(b.i.quaternion).multiply(q2.setFromAxisAngle(v1.set(1, 0, 0), x)); };
  const vers = (o, c, v, k) => { o.rotation[c] += (v - o.rotation[c]) * k; };
  // jambes à genoux (g de 0 à 1) : le corps descend, les tibias se couchent derrière
  const genoux = (p, g, k) => { p.co.position.y += (-.37 * g - p.co.position.y) * k; for (const j of [p.jg, p.jd]) { vers(j, 'x', 0, k); vers(j.pli, 'x', 1.5 * g, k); } };
  function geste(p, nom, t = 0, k = 1) {
    const sg = p.sg, tete = (x) => vers(p.te, 'x', x * sg, k), deux = (x, y, z, e) => { main(p, p.bg, x, y, z, k, e); main(p, p.bd, x, y, z, k, e); };
    if (nom === 'prier') { genoux(p, 1, k); deux(.035, 1.47 + Math.sin(t * 1.4) * .008, .4, -.7); tete(.34); }
    else if (nom === 'applaudir') { const s = Math.max(0, Math.sin(t * 6)), pl = Math.max(0, -Math.sin(t * 6)) * .45; deux(.05 + .2 * Math.abs(Math.sin(t * 9)), 1.55, .42); tete(-.12); p.co.position.y += (s * .34 - pl * .09 - p.co.position.y) * Math.min(1, k * 2); for (const j of [p.jg, p.jd]) { vers(j, 'x', -pl * sg, k); vers(j.pli, 'x', pl * 2 + s * .5, k); } }
    else if (nom === 'saluer') { genoux(p, 0, k); const w = Math.sin(t * 6.5) * .13; main(p, p.bg, .56 + w, 1.96, .1, k); main(p, p.bd, .56 + w, 1.96, .1, k); tete(-.06); }
    else if (nom === 'lent') { // pas court, dos penché, une main sur la canne
      const a = Math.sin(t), b = Math.cos(t); vers(p.jg, 'x', -a * .26 * sg, k); vers(p.jd, 'x', a * .26 * sg, k); vers(p.jg.pli, 'x', .12 + Math.max(0, b) * .4, k); vers(p.jd.pli, 'x', .12 + Math.max(0, -b) * .4, k);
      p.co.rotation.x = .17 * sg; p.co.position.y = -.02 + Math.abs(b) * .02; main(p, p.bd, .4, 1.02, .34 + a * .08, k); main(p, p.bg, .37, .86, .1 - a * .1, k); tete(-.08); }
    else { genoux(p, 0, k); for (const b of [p.bg, p.bd]) { vers(b, 'y', 0, k); b.pli.quaternion.slerp(q2.identity(), k); } }
    return p;
  }
  // course et marche : le genou se plie quand la jambe revient devant, les coudes restent souples
  const foulee = (p, a, f, k) => { const c = Math.cos(a) * p.sg; vers(p.jg.pli, 'x', f * (.12 + Math.max(0, -c) * 1.25), k); vers(p.jd.pli, 'x', f * (.12 + Math.max(0, c) * 1.25), k); for (const b of [p.bg, p.bd]) { vers(b, 'y', 0, k); b.pli.quaternion.slerp(q2.setFromAxisAngle(v1.set(1, 0, 0), -1.15 * f), k); } p.co.position.y += (0 - p.co.position.y) * k; };
  // un troupeau : la première brebis est modelée, les autres reprennent ses formes
  let modele; const mouton = () => { if (!modele) { const b = brebis(); modele = [fondre(b.co), fondre(b.te), fondre(b.p[0])]; } const g = new T.Group(), co = modele[0].clone(), te = modele[1].clone(); g.add(co, te); g.p = [-.2, .2].flatMap((x) => [-.32, .28].map((z) => { const j = modele[2].clone(); j.position.set(x, .42, z); g.add(j); return j; })); g.co = co; g.te = te; return g; };
  function loup() { const g = new T.Group(), co = new T.Group(), te = new T.Group(), g1 = '#6c6a72', g2 = '#4a4850', g3 = '#b9b4b0'; g.add(co);
    pose(co, G.capsule(), g1, 0, .78, -.05, .5, .62, .52, PI / 2); pose(co, G.crepu(), g2, 0, .9, .28, .34, .32, .4); pose(co, G.boule(), g3, 0, .62, .2, .2, .16, .4); pose(co, G.capsule(), g2, 0, .72, -.92, .16, .34, .16, -.9); pose(co, G.boule(), g3, 0, .5, -1.1, .07, .1, .07);
    te.position.set(0, 1.08, .62); g.add(te); pose(te, G.boule(), g1, 0, 0, 0, .25, .22, .26); pose(te, G.capsule(), g3, 0, -.07, .27, .17, .16, .15, PI / 2); pose(te, G.boule(), '#17131a', 0, -.03, .45, .05, .04, .04); for (const x of [-1, 1]) { pose(te, G.boule(), g3, x * .13, -.06, .1, .11, .1, .14); pose(te, new T.ConeGeometry(1, 1, 4), g2, x * .14, .25, -.04, .08, .2, .05, 0, 0, -x * .12); pose(te, G.boule(), vif('#ffd35a'), x * .1, .05, .215, .036, .034, .02, 0, x * .4); pose(te, G.boule(), vif('#1a0f08'), x * .1, .05, .233, .016, .024, .012, 0, x * .4); pose(te, G.capsule(), '#2c2a31', x * .1, .1, .21, .02, .055, .02, 0, 0, PI / 2 + x * .5); }
    g.p = [-.15, .15].flatMap((x) => [-.42, .3].map((z) => { const j = new T.Group(); j.position.set(x, .62, z); g.add(j); pose(j, G.capsule(), g1, 0, -.12, 0, .15, .2, .17); pose(j, G.capsule(), g2, 0, -.38, 0, .09, .2, .09); pose(j, G.boule(), g2, 0, -.57, .04, .07, .05, .1); return fondre(j); })); fondre(co); fondre(te); g.co = co; g.te = te; return g; }
  return { geste, main, droit, foulee, perso, visage, brebis, mouton, loup, fondre, pose, mat, matD, vif, G, fonce };
})();

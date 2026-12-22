// Dessine en volume les 39 témoins du jeu « Le témoin mystère » → public/jeux/portraits/*.webp
// À relancer seulement si on change un personnage : node tools/portraits-jeux.mjs (il faut Playwright).
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(process.env.PW || import.meta.url)('playwright');
const D = new URL('../public/jeux/', import.meta.url).pathname, L = 384, H = 416;
const src = readFileSync(D + 'mystere.js', 'utf8'), bloc = src.slice(src.indexOf('const N = '), src.indexOf('const PO = '));
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), p = await b.newPage();
p.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
await p.setContent('<canvas id="c"></canvas>'); await p.addScriptTag({ path: D + 'three.min.js' }); await p.addScriptTag({ path: D + 'gens.js' });
const out = await p.evaluate(({ bloc, L, H }) => {
  const T = new Function(bloc + ';return T')(), W = window.THREE, ren = new W.WebGLRenderer({ canvas: document.getElementById('c'), alpha: true, antialias: true, preserveDrawingBuffer: true }); ren.setPixelRatio(2); ren.setSize(L, H);
  const cam = new W.PerspectiveCamera(24, L / H, .1, 30), o = {}, P = GENS.pose, G = GENS.G, PI = Math.PI; cam.position.set(.5, 2.02, 3.75); cam.lookAt(0, 1.79, 0);
  for (const [id, [r, r2, v, peau, ch, ba, , k]] of Object.entries(T)) {
    const sc = new W.Scene(), a = new W.DirectionalLight('#fff0d6', 2.7), f = new W.DirectionalLight('#8fa8ff', 1.1); a.position.set(-3, 4, 5); f.position.set(4, 2, -3); sc.add(new W.HemisphereLight('#fff', '#8a6a5a', 1.35), a, f);
    const long = { samson: 1, 'jean-baptiste': 1, noe: 1 }[id], femme = k === 'femme';
    const q = GENS.perso({ peau, robe: r, ceinture: r2, echarpe: v ? '' : r2, voile: v, bandeau: v || id === 'david' ? r2 : k ? '' : id.length % 3 ? '' : r2, cheveux: ch, barbe: ba ? ch : '', barbeLongue: ba === 2, fille: femme, coiffe: long && !v ? 'longs' : ['david', 'joseph', 'etienne'].includes(id) ? 'boucles' : '', manteau: ba === 2 || k === 'roi' ? GENS.fonce(r, .72) : '', sourcils: ch === '#e8e2d6' ? '#d8d0c2' : '', iris: femme ? '#5a3418' : '#4a2a16' }), t = q.te.i;
    if (k === 'roi') { P(t, G.anneau(), '#f2c14a', 0, .23, -.03, .36, .36, .75, PI / 2 - .12); for (let i = 0; i < 9; i++) { const n = i / 9 * 2 * PI; P(t, new W.ConeGeometry(1, 1, 5), '#f2c14a', Math.sin(n) * .35, .35 - Math.cos(n) * .035, Math.cos(n) * .35 - .03, .06, .2, .06); P(t, G.boule(), i % 2 ? '#d8344a' : '#3a7ad8', Math.sin(n) * .375, .24 - Math.cos(n) * .035, Math.cos(n) * .375 - .03, .035); } }
    if (id === 'esther') { P(t, G.anneau(), '#f2c14a', 0, .25, -.02, .39, .385, .6, PI / 2 - .2); P(t, G.boule(), '#d8344a', 0, .31, .37, .05); }
    if (k === 'soldat') { P(t, G.boule(), '#c08a3a', 0, .13, -.04, .392, .34, .4); P(t, G.anneau(), '#8f6224', 0, .135, -.03, .385, .385, .45, PI / 2 - .1); for (const x of [-1, 1]) P(t, G.capsule(), '#c08a3a', x * .33, -.08, .06, .1, .2, .2); const m = P(t, new W.TorusGeometry(.4, .07, 8, 24, PI * 1.05), '#b8342a', 0, .12, -.04, 1); m.rotation.order = 'YXZ'; m.rotation.set(0, PI / 2, -.1); }
    q.bg.rotation.z = -.1; q.bd.rotation.z = .1; q.g.rotation.y = .12; q.te.rotation.y = .06; if (k === 'enfant') { q.g.scale.setScalar(.86); }
    sc.add(q.g); ren.render(sc, cam); const c = document.createElement('canvas'); c.width = L; c.height = H; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(ren.domElement, 0, 0, L, H); o[id] = c.toDataURL('image/webp', .8).split(',')[1];
  } return o; }, { bloc, L, H });
mkdirSync(D + 'portraits', { recursive: true }); let n = 0, s = 0; for (const [id, d] of Object.entries(out)) { const f = Buffer.from(d, 'base64'); writeFileSync(D + `portraits/${id}.webp`, f); n++; s += f.length; }
console.log(n, 'portraits,', Math.round(s / 1024), 'Ko'); await b.close();

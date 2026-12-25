// Fabrique toutes les icônes du téléphone et du navigateur à partir du tracé unique src/donnees/logo.js.
// Usage : NODE_PATH=$(npm root -g) node tools/logo.mjs   (Playwright)
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { Y_LOGO } from '../src/donnees/logo.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const FOND = '#14213A', OR = '#D9B160', I = new URL('../public/icons/', import.meta.url).pathname;
// champ = largeur du carré autour du Y (760 de large) ; « maskable » : tout tient dans le cercle sûr d'Android.
const svg = (champ, rayon) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-champ / 2} ${-champ / 2} ${champ} ${champ}" width="100%" height="100%"><rect x="${-champ / 2}" y="${-champ / 2}" width="${champ}" height="${champ}" rx="${champ * rayon}" fill="${FOND}"/><path d="${Y_LOGO}" fill="${OR}"/></svg>`;
const LISTE = [['icon-192', 192, 1080, .22], ['icon-512', 512, 1080, .22], ['apple-touch-icon', 180, 1100, 0], ['icon-maskable-192', 192, 1230, 0], ['icon-maskable-512', 512, 1230, 0], ['favicon-32', 32, 900, .2], ['favicon-48', 48, 900, .2]];
const b = await chromium.launch(), png = {};
for (const [nom, t, champ, r] of LISTE) {
  const p = await b.newPage({ viewport: { width: t, height: t } });
  await p.setContent(`<style>html,body{margin:0;height:100%;overflow:hidden}svg{display:block}</style>${svg(champ, r)}`);
  png[nom] = await p.screenshot({ omitBackground: true });
  // Un téléphone garde l'image tant que son ADRESSE ne change pas (Chrome 144 et plus). Si le logo change encore :
  // choisir un nouveau préfixe ici, puis dans le manifeste, index.html et src. Les anciens noms restent servis.
  for (const prefixe of ['', 'logo-y-']) writeFileSync(I + prefixe + nom + '.png', png[nom]);
  await p.close();
}
await b.close();
// favicon.ico : contient les deux petites tailles en PNG.
const im = [[32, png['favicon-32']], [48, png['favicon-48']]], tete = Buffer.alloc(6 + 16 * im.length);
tete.writeUInt16LE(1, 2); tete.writeUInt16LE(im.length, 4);
let pos = tete.length;
im.forEach(([t, d], i) => { const o = 6 + 16 * i; tete[o] = t; tete[o + 1] = t; tete.writeUInt16LE(1, o + 4); tete.writeUInt16LE(32, o + 6); tete.writeUInt32LE(d.length, o + 8); tete.writeUInt32LE(pos, o + 12); pos += d.length; });
writeFileSync(I + '../favicon.ico', Buffer.concat([tete, ...im.map((x) => x[1])]));
console.log('icônes créées');

// Icônes de Debout : une personne debout devant le soleil qui se lève. NODE_PATH=$(npm root -g) node tools/icones.mjs
import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'), D = new URL('../public/icones/', import.meta.url).pathname;
const dessin = (rayon, e) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%"><rect width="512" height="512" rx="${rayon}" fill="#182534"/><g transform="translate(256 256) scale(${e}) translate(-256 -256)"><path d="M76 350a180 180 0 0 1 360 0z" fill="#F2A154"/><path d="M60 350h392" stroke="#FBF6EE" stroke-width="20" stroke-linecap="round"/><g fill="#182534" stroke="#F2A154"  stroke-width="0"><circle cx="256" cy="216" r="28"/><path d="M256 254c-23 0-36 15-36 36v60h72v-60c0-21-13-36-36-36z"/></g><path d="M256 96V130M128 146l20 26M384 146l-20 26" stroke="#F2A154" stroke-width="20" stroke-linecap="round"/><path d="M150 398h212" stroke="#FBF6EE" stroke-opacity=".45" stroke-width="16" stroke-linecap="round"/></g></svg>`;
const b = await chromium.launch();
for (const [n, t, r, e] of [['debout-512', 512, 112, 1], ['debout-192', 192, 112, 1], ['debout-32', 32, 112, 1.1], ['debout-180', 180, 0, .95], ['debout-plein-512', 512, 0, .78]]) {
  const p = await b.newPage({ viewport: { width: t, height: t } });
  await p.setContent(`<style>html,body{margin:0;height:100%;overflow:hidden}svg{display:block}</style>${dessin(r, e)}`);
  writeFileSync(D + n + '.png', await p.screenshot({ omitBackground: true })); await p.close();
}
await b.close(); console.log('icônes créées');

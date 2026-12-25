// Prépare content/versets.json : le texte Louis Segond 1910 de chaque référence citée dans le parcours.
// Se lance depuis le dépôt de Yeshaya (il lit la Bible dans ../public/bible).
import { readFileSync, writeFileSync, readdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { pathToFileURL } from 'node:url';
const R = new URL('../../', import.meta.url).pathname, C = new URL('../content/', import.meta.url).pathname;
const f = join(mkdtempSync(join(tmpdir(), 'ref-')), 'r.mjs');
writeFileSync(f, readFileSync(R + 'src/bible/references.js', 'utf8').replace(/^import index.*$/m, 'const index = ' + readFileSync(R + 'public/bible/index.json', 'utf8') + ';'));
const { lireReference, PAR_CODE } = await import(pathToFileURL(f));
export const RE = /((?:Cantique des cantiques|(?:[1-3]\s?)?[A-ZÉÈ][a-zéèëêïîôûüç]+\.?)\s\d{1,3}:\d{1,3}(?:\s?[-–]\s?\d{1,3})?)/g;
const livres = {}, bible = (code) => (livres[code] ||= JSON.parse(readFileSync(R + 'public/bible/' + readdirSync(R + 'public/bible').find((x) => x.endsWith(`-${code}.json`)), 'utf8')).chapitres);
const sortie = {}; let rates = [];
for (const n of [...readdirSync(C + 'textes').map((x) => 'textes/' + x), ...readdirSync(C + 'voie').map((x) => 'voie/' + x)]) {
  const d = JSON.parse(readFileSync(C + n, 'utf8'));
  for (const b of [...(d.intro_phase || []), ...d.blocs, ...Object.values(d.ajouts || {}).flat().map((x) => ({ x }))]) for (const m of `${b.x} ${b.r || ''}`.matchAll(RE)) {
    const cle = m[0].replace(/\s/g, ' '), r = lireReference(cle);
    if (!r?.v) { rates.push(cle); continue; }
    sortie[cle] = Array.from({ length: (r.fin || r.v) - r.v + 1 }, (_, i) => [r.v + i, bible(r.code)[r.c - 1][r.v + i - 1]]);
  }
}
writeFileSync(C + 'versets.json', JSON.stringify(sortie));
console.log(Object.keys(sortie).length, 'références ; non reconnues :', [...new Set(rates)].join(', ') || 'aucune', PAR_CODE ? '' : '');

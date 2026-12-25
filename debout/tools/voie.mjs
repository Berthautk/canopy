// Compile content/source/*.txt en content/voie/*.json : les versets sont pris mot pour mot dans la Louis Segond 1910.
// Marques : « = » début d'un texte, « ## » titre, « > » verset, « - » point, « ? » question du carnet, « * » prière, « @voie » conseil propre à une dépendance.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { pathToFileURL } from 'node:url';
const R = new URL('../../', import.meta.url).pathname, C = new URL('../content/', import.meta.url).pathname, S = C + 'source/', V = C + 'voie/';
const f = join(mkdtempSync(join(tmpdir(), 'ref-')), 'r.mjs');
writeFileSync(f, readFileSync(R + 'src/bible/references.js', 'utf8').replace(/^import index.*$/m, 'const index = ' + readFileSync(R + 'public/bible/index.json', 'utf8') + ';'));
const { lireReference } = await import(pathToFileURL(f));
const livres = {}, bible = (code) => (livres[code] ||= JSON.parse(readFileSync(R + 'public/bible/' + readdirSync(R + 'public/bible').find((x) => x.endsWith(`-${code}.json`)), 'utf8')).chapitres);
const verset = (ref) => { const r = lireReference(ref); if (!r?.v) throw new Error('Référence inconnue : ' + ref); return Array.from({ length: (r.fin || r.v) - r.v + 1 }, (_, i) => { const t = bible(r.code)[r.c - 1][r.v + i - 1]; if (!t) throw new Error('Verset absent : ' + ref); return t.replace(/\s*\n\s*/g, ' '); }).join(' ').replace(/[\s,;:]+$/, '').replace(/^(?:(?:Cantique|Psaume)(?: des degrés| de David)?\. |De (?:David|Salomon)\. )+/, ''); };
rmSync(V, { recursive: true, force: true }); mkdirSync(V);
const index = { jours: [], docs: [], pratiques: {}, besoins: [] };
for (const n of ['textes.txt', 'voie1.txt', 'voie2.txt']) for (const bloc of readFileSync(S + n, 'utf8').split(/^=/m).slice(1)) {
  const [tete, ...lignes] = bloc.trim().split('\n'), [id, titre, accroche] = tete.split('|'), blocs = [], ajouts = {}; let k = 100;
  for (const l of lignes.map((x) => x.trim()).filter(Boolean)) {
    const x = l.replace(/^(##|>|-|\?|\*(?!\*))\s*/, ''), m = l.match(/^@(\w+)\s+(.*)$/);
    if (m) (ajouts[m[1]] ||= []).push(m[2]);
    else if (l.startsWith('##')) blocs.push({ t: 'h', x });
    else if (l.startsWith('>')) blocs.push({ t: 'cit', x: `« ${verset(x)} »`, r: x });
    else if (l.startsWith('- ')) blocs.push({ t: 'li', x });
    else if (l.startsWith('?')) blocs.push({ t: 'p', x, k: k++ });
    else if (/^\*(?!\*)/.test(l)) blocs.push({ t: 'pri', x });
    else blocs.push({ t: 'p', x: l });
  }
  if (/^\d+$/.test(id)) {
    if (Object.keys(ajouts).sort().join() !== 'alcool,drogue,purete,tabac') throw new Error('Conseils incomplets, jour ' + id);
    index.jours.push({ jour: +id, titre, accroche }); writeFileSync(V + `jour-${id.padStart(2, '0')}.json`, JSON.stringify({ jour: +id, titre, accroche, blocs, ajouts }));
  } else { index.docs.push({ id, titre }); writeFileSync(V + id + '.json', JSON.stringify({ id, titre, blocs })); }
}
for (const l of readFileSync(S + 'pratiques.txt', 'utf8').trim().split('\n')) { const [j, ref, acte] = l.split('|'); index.pratiques[j] = { ref, verset: verset(ref), acte }; }
for (const l of readFileSync(S + 'besoins.txt', 'utf8').trim().split('\n')) { const [titre, refs] = l.split('|'); index.besoins.push({ titre, versets: refs.split(';').map((ref) => ({ ref, x: verset(ref), ...(({ code, c, v }) => ({ code, c, v }))(lireReference(ref)) })) }); }
const faits = new Set([...index.jours.map((x) => x.jour), ...Object.keys(index.pratiques).map(Number)]);
for (let j = 1; j <= 90; j++) if (!faits.has(j)) throw new Error('Jour manquant : ' + j);
writeFileSync(C + 'voie.json', JSON.stringify(index)); console.log(index.jours.length, 'leçons,', Object.keys(index.pratiques).length, 'jours de pratique,', index.docs.length, 'textes');

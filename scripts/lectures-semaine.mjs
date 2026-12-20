// Prépare, pour chacun des 79 thèmes du suivi, une réserve de chapitres à lire un par jour (content/series/lectures-semaine.json).
// Rien n'est inventé : les chapitres viennent de la fiche du thème, de son enseignement relié (devoir, versets de base, textes cités)
// et des thèmes de versets reliés à cet enseignement. Chaque chapitre est vérifié dans la Bible de l'application.
// À lancer : npx esbuild scripts/lectures-semaine.mjs --bundle --platform=node --format=esm --loader:.json=json --outfile=/tmp/lec.mjs && node /tmp/lec.mjs
import fs from 'node:fs';
import path from 'node:path';
import { lireReference, ecrireReference, PAR_CODE } from '../src/bible/references.js';

const lireJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const marche = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? marche(path.join(d, e.name)) : [path.join(d, e.name)]));
const json = (d) => marche(d).filter((f) => f.endsWith('.json'));

const ENS = {};
for (const f of json('content/enseignements')) { try { const d = lireJson(f); if (d?.id) ENS[d.id] = d; } catch { /* fichier illisible */ } }
const THEMES = json('content/themes-bible').map(lireJson);
const FICHES = json('content/accompagnement').filter((f) => /(^|\/)(v\d-)?pas-\d/.test(f)).map(lireJson).filter((d) => d.parties);

const RE = /(?:[1-3]\s)?[A-ZÉ][A-Za-zéèêëîïôûùçÉ]+(?:\s(?:de|des|du)\s[A-Za-zéèêëîïôûùç]+)?\s\d{1,3}(?:[:.]\d{1,3}(?:[-–]\d{1,3})?)?/g;
const chapitre = (txt) => { const r = lireReference(String(txt).replace(/\./g, ':')) || lireReference(String(txt)); return r ? { code: r.code, c: r.c } : null; };
const cle = (x) => x.code + x.c;
const nom = (x) => ecrireReference({ code: x.code, c: x.c });
const refsDuTexte = (t) => (String(t).match(RE) || []).map(chapitre).filter(Boolean);

// Réserve de chapitres reconnus pour fortifier la foi, utilisée seulement pour compléter (livres variés).
const SOUTIEN = ['Psaume 23', 'Jean 15', 'Philippiens 4', 'Psaume 91', 'Romains 8', 'Proverbes 3', 'Ésaïe 40', 'Matthieu 6', 'Psaume 1', 'Colossiens 3', 'Psaume 103', 'Jacques 1', '1 Jean 4', 'Éphésiens 6', 'Psaume 119', 'Luc 15', 'Hébreux 11', 'Psaume 27', 'Galates 5', '2 Timothée 3', 'Psaume 46', 'Marc 4', 'Josué 1', '1 Pierre 1', 'Psaume 34'].map(chapitre).filter(Boolean);

// On évite deux chapitres du même livre à la suite.
function melanger(liste) {
  const reste = [...liste], r = [];
  while (reste.length) { const i = reste.findIndex((x) => !r.length || x.code !== r[r.length - 1].code); const [x] = reste.splice(i < 0 ? 0 : i, 1); r.push(x); }
  return r;
}

const sortie = {}; let manque = 0;
for (const fiche of FICHES) {
  const vus = new Set(), pool = [];
  const ajouter = (x) => { if (x && !vus.has(cle(x))) { vus.add(cle(x)); pool.push(x); } };
  (fiche.lecture?.jours || []).forEach((j) => ajouter(chapitre(j)));
  fiche.parties.forEach((p) => p.elements.forEach((e) => (e.refs || []).forEach((r) => ajouter(chapitre(r)))));
  const e = ENS[fiche.enseignement];
  if (e) {
    (e.devoir || []).forEach((d) => refsDuTexte(d).forEach(ajouter));
    refsDuTexte(e.verset_de_base || '').forEach(ajouter);
    const freq = new Map(); refsDuTexte(JSON.stringify(e.sections || [])).forEach((x) => freq.set(cle(x), { x, n: (freq.get(cle(x))?.n || 0) + 1 }));
    [...freq.values()].sort((a, b) => b.n - a.n).forEach((v) => ajouter(v.x));
    for (const t of THEMES) if (t.enseignement === e.id) (t.versets || []).forEach((v) => ajouter(chapitre(v)));
  }
  const reserve = pool.length;
  let k = 0; while (pool.length < 21 && k < SOUTIEN.length) ajouter(SOUTIEN[k++]);
  if (!e) manque++;
  const chapitres = melanger(pool.slice(0, 21)).map(nom);
  sortie[fiche.id] = { propres: Math.min(reserve, 21), chapitres };
}
fs.writeFileSync('content/series/lectures-semaine.json', JSON.stringify({ _note: 'Réserve de chapitres à lire un par jour, par thème du suivi. Générée par scripts/lectures-semaine.mjs à partir des fiches et des enseignements reliés ; « propres » = nombre de chapitres qui viennent du thème lui-même, les autres sont des chapitres de soutien.', themes: sortie }, null, 1) + '\n');
const tailles = Object.values(sortie).map((v) => v.chapitres.length), propres = Object.values(sortie).map((v) => v.propres);
console.log('thèmes', Object.keys(sortie).length, 'sans enseignement trouvé', manque, '| chapitres min/max', Math.min(...tailles), Math.max(...tailles), '| propres min/moy', Math.min(...propres), (propres.reduce((a, b) => a + b, 0) / propres.length).toFixed(1));

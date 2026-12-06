// Prépare le texte à lire d'un enseignement (même ordre que l'écoute dans l'application), références bibliques dites en clair.
// Utilisation : compilé par Vite puis lancé avec « node texte.cjs <id> <fichier-sortie> ».
import { readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { lireReference, ecrireReference, PAR_CODE } from '../../src/bible/references.js';

const NOMS_LONGS = (r) => `${r.code === 'PSA' ? 'Psaume' : ecrireReference({ code: r.code, c: 1 }).replace(/ 1$/, '')} ${r.c}${r.v ? `, verset ${r.v}${r.fin ? ' à ' + r.fin : ''}` : ''}`;
const pourLaVoix = (t) => (t || '')
  .replace(/((?:[1-3]\s?)?[A-ZÉÈ][a-zéèëêïîôûüç]+\.?\s\d{1,3}:\d{1,3}(?:\s?[-–]\s?\d{1,3})?)/g, (m) => { const r = lireReference(m); return r ? NOMS_LONGS(r) : m; })
  .replace(/\[(?:\.\.\.|…|nom[^\]]*)\]/gi, '…').replace(/[«»"“”]/g, '').replace(/\s—\s|\s–\s/g, ', ').replace(/[✅✦§#*`>]+/g, ' ').replace(/^\s*-\s+/gm, '').replace(/([.!?…])\s*\.+/g, '$1').replace(/\s+/g, ' ').trim();

const livres = {};
const passage = (ref) => {
  const r = lireReference(ref); if (!r) return '';
  const f = readFileSync(join('public/bible', PAR_CODE[r.code].fichier), 'utf8');
  const ch = JSON.parse(f).chapitres[r.c - 1] || [], de = r.v || 1, a = r.fin || r.v || ch.length;
  return `${NOMS_LONGS(r)}. ${ch.slice(de - 1, a).join(' ').replace(/\n/g, ' ')}`;
};
const fichiers = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? fichiers(p) : p.endsWith('.json') ? [p] : []; });

const [id, sortie] = process.argv.slice(2);
const f = ['content/enseignements', 'content/nouveau-converti', 'content/decouvrir-jesus'].flatMap(fichiers).find((p) => JSON.parse(readFileSync(p, 'utf8')).id === id);
if (!f) { console.error('Enseignement introuvable : ' + id); process.exit(1); }
const e = JSON.parse(readFileSync(f, 'utf8')), t = [];
const liste = (x) => (Array.isArray(x) ? x : x ? [x] : []);
if (/content\/(nouveau-converti|decouvrir-jesus)\//.test(f)) {   // « jours » du nouveau converti et leçons « Découvrir Jésus »
  t.push(pourLaVoix(`${e.titre}.`));
  if (e.objectifs?.length) t.push(pourLaVoix('Objectifs. ' + e.objectifs.join('. ')));
  liste(e.introduction).forEach((x) => t.push(pourLaVoix(x)));
  e.sections.forEach((s, i) => { t.push(pourLaVoix(`Point ${i + 1}. ${s.titre}.`)); liste(s.texte).forEach((x) => t.push(pourLaVoix(x))); });
  liste(e.conclusion).forEach((x) => t.push(pourLaVoix(x)));
  if (e.retenir?.length) t.push(pourLaVoix('À retenir. ' + e.retenir.join('. ')));
  if (e.memoriser) { t.push('Verset à mémoriser.'); t.push(pourLaVoix(passage(e.memoriser))); }
  if (e.pratique) t.push(pourLaVoix('À mettre en pratique. ' + e.pratique));
  if (e.partage) t.push(pourLaVoix('À partager. ' + e.partage));
  if (e.question) t.push(pourLaVoix('Pour réfléchir. ' + e.question));
  if (e.sujets?.length) { t.push('Sujets de prière.'); for (const s of e.sujets) t.push(pourLaVoix(`${s.titre ? s.titre + '. ' : ''}${s.texte}`)); }
  if (e.priere) t.push(pourLaVoix('Prions. ' + e.priere));
  writeFileSync(sortie, t.filter(Boolean).join('\n\n') + '\n');
  console.log(`${id} : ${t.join(' ').length} caractères`);
  process.exit(0);
}
const par = !e.auteur || e.auteur === 'Yeshaya' ? '' : e.auteur.startsWith('Pasteur') ? '. Enseignement du ' + e.auteur.replace(/^Pasteur/, 'pasteur') : '. Par ' + e.auteur + (e.traduction ? ', traduit de l\'anglais' : '');
t.push(pourLaVoix(`${e.titre}. ${e.resume || ''}${par}.`));
if (e.verset_de_base) t.push(passage(e.verset_de_base));
if (e.objectifs?.length) t.push(pourLaVoix('Objectifs. ' + e.objectifs.join('. ')));
if (e.introduction) t.push(pourLaVoix(e.introduction));
for (const s of e.sections) {
  t.push(pourLaVoix(`${s.transition ? s.transition + ' ' : ''}Point ${s.numero}. ${s.titre}.`));
  for (const b of s.blocs) t.push(b.verset ? pourLaVoix(passage(b.verset)) : pourLaVoix(b.texte || b.sous_titre));
}
if (e.sujets?.length) { t.push('Sujets de prière.'); for (const s of e.sujets) t.push(pourLaVoix(`${s.titre ? s.titre + '. ' : ''}${s.texte}`)); }
writeFileSync(sortie, t.filter(Boolean).join('\n\n') + '\n');
console.log(`${id} : ${t.join(' ').length} caractères`);

import { lireReference } from '../bible/references.js';

// Affiche un texte en rendant cliquables :
//  - les références du Coran : « Coran, sourate 65, verset 4 », « sourate 4, versets 24 à 26 », « Coran 65:4 » ;
//  - les hadiths : « Bukhari, numéro 5133 », « Muslim n° 1422 » ;
//  - les références bibliques : « (Proverbes 31:30) ».
// Les liens vers le Coran et les hadiths sont bleus (ref-source) ; ceux de la Bible gardent leur couleur.
const RE = /((?:Cantique des cantiques|(?:[1-3]\s?)?[A-ZÉÈ][a-zéèëêïîôûüç]+\.?)\s\d{1,3}:\d{1,3}(?:\s?[-–]\s?\d{1,3})?)/g;
const CORAN = '(?:Coran,?\\s+)?sourates?\\s+(\\d{1,3}),?\\s+versets?\\s+(\\d{1,3})(?:\\s*(?:à|et|-|–)\\s*(\\d{1,3}))?';
const CORAN_COURT = 'Coran\\s+(\\d{1,3}):(\\d{1,3})(?:\\s?[-–]\\s?(\\d{1,3}))?';
const HADITH = '(Bukhari|Muslim|Abu\\s+Dawud|Tirmidhi|Nasaï|Nasai|Ibn\\s+Majah),?\\s+(?:numéro|n°)\\s?(\\d{1,5})';
const SOURCES = new RegExp(`${CORAN}|${CORAN_COURT}|${HADITH}`, 'gi');
const RECUEIL = { bukhari: 'bukhari', muslim: 'muslim', 'abu dawud': 'abudawud', tirmidhi: 'tirmidhi', 'nasaï': 'nasai', nasai: 'nasai', 'ibn majah': 'ibnmajah' };

// Le lien d'une source (Coran ou hadith), ou null si la référence n'a pas de sens (sourate 200…).
function lienSource(m) {
  const [, s1, v1, f1, s2, v2, f2, rec, num] = m;
  if (rec) return `#/islam/hadith/${RECUEIL[rec.toLowerCase().replace(/\s+/g, ' ')]}/${+num}`;
  const s = +(s1 || s2), v = +(v1 || v2), f = +(f1 || f2 || 0);
  if (s < 1 || s > 114 || v < 1) return null;
  return `#/islam/coran/${s}/${f > v ? v + '-' + f : v}`;
}

// Références bibliques dans un morceau de texte.
function biblique(texte) {
  return texte.split(RE).map((m, i) => {
    if (i % 2 === 0) return m;
    const r = lireReference(m);
    return r ? <a class="ref-inline" href={`#/bible/lire/${r.code}/${r.c}/${r.v}`}>{m}</a> : m;
  });
}

// Typographie française : « » ; : ! ? ne restent jamais seuls en début ou en fin de ligne.
export const insecables = (t) => t.replace(/« /g, '«\u00a0').replace(/ ([»:;!?])/g, '\u00a0$1');

export function TexteRefs({ texte: brut }) {
  if (!brut) return null;
  const texte = insecables(brut);
  const sortie = []; let fin = 0;
  for (const m of texte.matchAll(SOURCES)) {
    const lien = lienSource(m); if (!lien) continue;
    sortie.push(...biblique(texte.slice(fin, m.index)), <a class="ref-inline ref-source" href={lien}>{m[0]}</a>);
    fin = m.index + m[0].length;
  }
  return sortie.length ? [...sortie, ...biblique(texte.slice(fin))] : biblique(texte);
}

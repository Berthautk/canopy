// La suite des enseignements : où se trouve un enseignement dans son niveau, ce qui est fait, et ce qui vient après.
import { NIVEAUX, NOMS_NIVEAUX, suiteDuNiveau, lienDe } from './contenu.js';

// Un élément de la suite est « fait » selon sa nature : enseignement lu, enseignement de Découvrir Jésus ou jour terminé.
export const estFait = (x, lus, p) => (x.type === 'nc' ? (p.faits || []).includes(x.n) : x.type === 'dj' ? (p.dj || []).includes(x.n) : lus.includes(x.id));
export const nomNiveau = (n) => NOMS_NIVEAUX[n.id] || n.sous_titre || n.nom;

// Les étapes d'un niveau, avec leurs enseignements : [{ num (à partir de 1), titre, description, l }]. Une étape vide n'est pas montrée.
export const etapesDe = (n) => { const s = suiteDuNiveau(n); return n.etapes.map((e, i) => ({ titre: e.titre || nomNiveau(n), description: e.description, l: s.filter((x) => x.etape === i) })).filter((e) => e.l.length).map((e, i) => ({ ...e, num: i + 1 })); };

// x = { type: 'ens' | 'nc' | 'dj', id, n }. Rend { niveau, etape, rang } ou null.
export function placeEns(x) {
  for (const niveau of NIVEAUX) for (const etape of etapesDe(niveau)) {
    const i = etape.l.findIndex((y) => (x.type === 'ens' ? y.type === 'ens' && y.id === x.id : y.type === x.type && y.n === x.n));
    if (i >= 0) return { niveau, etape, rang: i + 1, moi: etape.l[i] };
  }
  return null;
}

// Le bouton de la fin : l'enseignement suivant de l'étape (le premier qui n'est pas terminé), sinon l'étape suivante, sinon le niveau suivant.
export function apresEns(place, lus, p) {
  if (!place) return null;
  const { niveau, etape, rang, moi } = place, reste = etape.l.filter((x) => x !== moi && !estFait(x, lus, p));
  const x = reste.find((y) => etape.l.indexOf(y) >= rang) || reste[0] || etape.l[rang];
  if (x) return { t: 'Enseignement suivant', lien: lienDe(x), titre: x.titre };
  const e = etapesDe(niveau)[etape.num];
  if (e) return { t: 'Étape suivante', lien: `#/grandir/niveau/${niveau.id}/${e.num}`, titre: e.titre };
  const n = NIVEAUX[NIVEAUX.indexOf(niveau) + 1];
  return n ? { t: 'Niveau suivant', lien: '#/grandir/niveau/' + n.id, titre: nomNiveau(n) } : null;
}

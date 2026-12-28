// Reprendre un jeu : le dernier bloc, le dernier jeu de chaque bloc, et le niveau que chaque jeu garde déjà sur le téléphone.
// On lit seulement ce que les jeux ont enregistré : ils ne changent pas.
import { chemin } from './chemin.js';
import { aujourdhui } from './hasard.js';

const CLE = 'yeshaya:jeux-dernier';
const lire = (k, d = null) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
export const dernier = () => { const x = lire(CLE, {}); return x && typeof x === 'object' ? x : {}; };
export function noter(bloc, jeu) {
  const x = dernier();
  try { localStorage.setItem(CLE, JSON.stringify({ bloc, jeux: { ...x.jeux, ...(jeu && { [bloc]: jeu }) } })); } catch { /* stockage bloqué */ }
}

const NIVEAUX_MONTEE = ['commencement', 'patriarches', 'exode', 'rois', 'prophetes', 'naissance', 'ministere', 'croix', 'eglise', 'disciple'];
function montee() {
  const e = chemin.valeur.etoiles || {}, i = NIVEAUX_MONTEE.findIndex((id) => !(e[id] > 0));
  if (i >= 0) return i + 1;
  let n = 11; while (e['etape-' + n]) n++; return n;
}
const combien = (o) => (o && typeof o === 'object' ? Object.keys(o).length : 0);
const SUITE = { berger: 'jeux:berger', char: 'jeux:char', canaan: 'jeux:canaan', moisson: 'jeux:moisson', muraille: 'jeux:muraille', mystere: 'jeux:mystere-niv', manne: 'jeux:manne-niv' };
const nb = (n, mot) => (n > 0 ? `${n} ${mot}${n > 1 ? 's' : ''}` : '');

// Le texte à montrer (« Niv. 12 », ou « Niveau 12 » en entier). Vide tant que le premier niveau n'est pas passé.
export function niveauDe(k, entier = false) {
  const niv = (n) => (n > 1 ? `${entier ? 'Niveau' : 'Niv.'} ${n}` : '');
  if (SUITE[k]) return niv(+lire(SUITE[k], 1) || 1);
  if (k === 'montee') return niv(montee());
  if (k === 'fil') { const n = +lire('jeux:fil-niv', 1); return n > 1 ? niv(n) : nb(combien(lire('jeux:fil')), 'histoire'); }
  if (k === 'voyages') { const n = +lire('jeux:voyages-exp', 1); return n > 1 ? niv(n) : nb(combien(lire('jeux:voyages')), 'voyage'); }
  if (k === 'lanternes') { const n = +lire('jeux:lanternes-nuit', 1); return n > 1 ? `Nuit ${n}` : ''; }
  if (k === 'grave') return nb(combien(lire('jeux:grave')), 'verset');
  if (k === 'parole') return nb(combien(lire('parole:faits')), 'verset');
  if (k === 'course') { const r = lire('course3d:relais'), m = +lire('course3d:max', 0); return r?.d ? `${entier ? 'Relais de ' : ''}${Math.round(r.d * 0.005)} km` : m > 0 ? `Étape ${m + 1}` : ''; }
  if (k === 'david') { const m = +lire('david:max', 0); return m > 0 ? `Vallée ${(m >> 2) + 1}` : ''; }
  if (k === 'tempete') { const m = +lire('tempete:max', 0); return m > 0 ? `${entier ? 'Chapitre' : 'Chap.'} ${m + 1}` : ''; }
  return '';
}

export function faitAujourdhui(k) {
  if (k === 'defi') return !!chemin.valeur.etoiles['defi-' + aujourdhui()];
  const j = lire('jeux:manne-jour'); return !!(j && j.f && j.d === aujourdhui());
}

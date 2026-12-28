// « Ma journée avec Dieu » : chaque jour, trois pas d'environ 10 minutes (un verset, une prière, une leçon).
// Tout reste sur ce téléphone : le niveau choisi dans Enseignements et les pas faits aujourd'hui.
import { flammeVive } from '../outils/flamme.js';
import { jourDeDouala, leJour } from '../outils/jour.js';
import { signal } from '../outils/signal.js';
import { lectures } from './lectures.js';
import { parcours } from './priere.js';
import { versetDuJour, NIVEAUX, suiteDuNiveau, lienDe } from './contenu.js';
import { themeDuJour, numeroDuJour, dateLongue, ficheAujourdhui, aLecon } from './priereDuJour.js';
import { lireReference, ecrireReference } from '../bible/references.js';
import { cheminMontrer } from '../composants/Verset.jsx';

const CLE = 'yeshaya:chemin';          // même clé qu'avant : rien n'est perdu
const CLE_FINIE = 'yeshaya:journee-finie';
const aujourdhui = () => jourDeDouala();   // la même horloge que la fiche et le verset du jour
const lire = () => { try { const c = JSON.parse(localStorage.getItem(CLE) || '{}'); return c.date === aujourdhui() ? c.faits || [] : []; } catch { return []; } };
export const faitsJour = signal(lire());
let jourLu = aujourdhui();
// Nouveau jour : les trois coches repartent à zéro.
const actualiser = () => { if (jourLu !== aujourdhui()) { jourLu = aujourdhui(); faitsJour.valeur = lire(); } };
leJour.abonner(actualiser);

export const cocherPas = (id) => {
  actualiser();
  const f = faitsJour.valeur;
  if (f.includes(id)) return;
  faitsJour.valeur = [...f, id];
  try { localStorage.setItem(CLE, JSON.stringify({ date: aujourdhui(), faits: faitsJour.valeur })); } catch { /* stockage indisponible */ }
};
// En partant vers un pas, on le coche déjà ; sauf « Prier », coché seulement quand la prière est finie.
export const cocherEnPartant = (id) => { if (id !== 'priere') cocherPas(id); };
export const journeeDejaFinie = () => { try { return !!localStorage.getItem(CLE_FINIE); } catch { return false; } };
export const noterJourneeFinie = () => { try { if (localStorage.getItem(CLE_FINIE) !== aujourdhui()) flammeVive(); localStorage.setItem(CLE_FINIE, aujourdhui()); } catch { /* stockage indisponible */ } };

// Le pas qui vient après celui-ci, pour que chaque écran de la journée mène au suivant sans repasser par l'accueil.
export const VERBES = { verset: 'lire', meditation: 'méditer', priere: 'prier', lecon: 'apprendre' };
export function placeDuPas(id) {
  const { pas } = pasDuJour(), k = pas.findIndex((x) => x[0] === id);
  return { n: k + 1, total: pas.length, suivant: k < 0 ? null : pas[k + 1] || null };
}

const estFaitNiveau = (x, lus, p) => (x.type === 'nc' ? (p.faits || []).includes(x.n) : x.type === 'dj' ? (p.dj || []).includes(x.n) : lus.includes(x.id));

// Les trois pas du jour : [id, lien, icône, titre, description]. Le niveau et la leçon suivent la personne.
export function pasDuJour() {
  const { lus } = lectures.valeur, p = parcours.valeur;
  let niv = 'fondations'; try { niv = localStorage.getItem('yeshaya:niveau-grandir') || 'fondations'; } catch { /* stockage indisponible */ }
  const N = NIVEAUX.find((x) => x.id === niv) || NIVEAUX[0];
  const suite = suiteDuNiveau(N), lecon = suite.find((x) => !estFaitNiveau(x, lus, p));
  const fait = suite.filter((x) => estFaitNiveau(x, lus, p)).length;
  const tp = themeDuJour();
  // Le jour de « Prier comme Paul » est la base : son verset du jour et sa leçon passent avant le reste quand ils existent.
  const f = ficheAujourdhui();
  const ref = (f?.verset_du_jour && lireReference(f.verset_du_jour)) || lireReference(versetDuJour());
  const avecLecon = aLecon(f);
  const pas = (avecLecon ? [
    // Jour qui a sa narration : lire (le verset), méditer (le passage, puis la leçon), prier (le même passage).
    ref && ['verset', '#/' + cheminMontrer(ref) + '?journee=1', 'bible', 'Le verset du jour', ecrireReference(ref)],
    ['meditation', '#/bible/meditation?journee=1', 'mediter', 'Méditation du jour', f.lecon.titre],
    tp && ['priere', '#/priere/temps', 'priere', 'Ma prière', dateLongue(numeroDuJour() || 1) + ' · ' + tp.titre],
  ] : [
    ref && ['verset', '#/' + cheminMontrer(ref) + '?journee=1', 'bible', 'Le verset du jour', ecrireReference(ref)],
    tp && ['priere', '#/priere/temps', 'priere', 'Ma prière', dateLongue(numeroDuJour() || 1) + ' · ' + tp.titre],
    lecon && ['lecon', lienDe(lecon), 'ampoule', 'Mon enseignement', lecon.titre],
  ]).filter(Boolean);
  const titre = avecLecon ? f.lecon.titre : tp?.titre || lecon?.titre || '';   // le titre du jour, en grand sur l'accueil
  return { pas, titre, niveau: N, fait, total: suite.length };
}

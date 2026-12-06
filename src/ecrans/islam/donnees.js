// Données de la rubrique « Islam » : le Coran (une sourate par fichier, chargée à la demande) et les hadiths.
// Rien de tout cela n'est dans le bundle de départ : les fichiers sont téléchargés à l'ouverture, puis gardés pour le hors ligne.

export const MENTION_CORAN = 'Traduction de Muhammad Hamidullah (via Tanzil). Texte reproduit sans modification.';

// Nom court des recueils, pour les titres et les listes.
export const RECUEILS = {
  bukhari: 'Bukhari', muslim: 'Muslim', abudawud: 'Abu Dawud', tirmidhi: 'Tirmidhi', nasai: 'Nasaï', ibnmajah: 'Ibn Majah',
};

const memoire = {};
function charger(cle, f) {
  if (!memoire[cle]) memoire[cle] = f().catch((e) => { delete memoire[cle]; throw e; });
  return memoire[cle];
}
const json = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.json(); });

export const indexCoran = () => charger('index', () => json('/islam/coran/index.json'));
export const sourate = (n) => charger('s' + n, () => json(`/islam/coran/${String(n).padStart(3, '0')}.json`));
export const hadiths = () => charger('hadiths', () => import('../../../content/islam/hadiths.json').then((m) => m.default || m));

// Pour chercher sans se soucier des accents, des tirets ni des lettres doublées (« Al-Faatiha » = « fatiha »).
export const simplifier = (t) => (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '').replace(/([a-z])\1+/g, '$1');

// Un verset peut être demandé seul (« 24 ») ou en plage (« 24-26 ») : on rend { debut, fin }.
export function lireVise(t) {
  const m = /^(\d{1,3})(?:-(\d{1,3}))?$/.exec(t || '');
  if (!m) return null;
  const debut = +m[1], fin = m[2] ? Math.max(debut, +m[2]) : debut;
  return { debut, fin };
}

// Phrase terminée par un point, pour que la voix fasse une pause entre deux versets.
const FINI = /[.!?…»)]$/;
export const finir = (t) => { const x = (t || '').trim(); return FINI.test(x) ? x : x + '.'; };

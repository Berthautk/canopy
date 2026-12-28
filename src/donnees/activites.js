// Journal des choses commencées et terminées (enseignement, prière, nuit…), gardé sur ce téléphone seulement.
// Sert à : « Reprendre là où tu étais », au message quand on quitte avant la fin, et à « Ma fidélité ».
import { jourTexte } from '../outils/jour.js';
import { signal } from '../outils/signal.js';
import { compter } from './mesure.js';
import { PRIERES, VEILLES_OUVERTES } from './contenu.js';

const CLE = 'yeshaya:activites';
// Un lien qui mène à un contenu retiré (combat spirituel, besoins, anciens thèmes) n'est plus proposé.
export function lienRetire(lien = '') {
  if (/^#\/priere\/(combat|besoin|maintenant|chercher)/.test(lien)) return true;
  const m = lien.match(/^#\/priere\/theme\/([^/?]+)/);
  return !!m && !PRIERES.some((p) => p.id === m[1]);
}
const lire = () => {
  try {
    const v = JSON.parse(localStorage.getItem(CLE) || '{}') || {};
    const propre = Object.fromEntries(Object.entries(v).filter(([, a]) => !lienRetire(a.lien)));
    if (Object.keys(propre).length !== Object.keys(v).length) localStorage.setItem(CLE, JSON.stringify(propre));
    return propre;
  } catch { return {}; }
};
export const activites = signal(lire());
const sauver = (v) => {
  const l = Object.values(v).sort((a, b) => b.maj.localeCompare(a.maj)).slice(0, 150);
  const n = Object.fromEntries(l.map((x) => [x.cle, x]));
  activites.valeur = n;
  try { localStorage.setItem(CLE, JSON.stringify(n)); } catch { /* stockage plein ou bloqué */ }
};

export const TYPES = {
  veille: { nom: 'Veille de prière', icone: 'priere' },
  nuit: { nom: 'Nuit de prière', icone: 'lune' },
  priere: { nom: 'Prière', icone: 'priere' },
  enseignement: { nom: 'Enseignement', icone: 'grandir' },
  jeune: { nom: 'Jeûne', icone: 'soleil' },
  retraite: { nom: 'Retraite spirituelle', icone: 'soleil' },
  plan: { nom: 'Bible en un an', icone: 'bible' },
};

// Une activité avance : on la crée si besoin, sans jamais la « défaire » si elle est déjà terminée.
export function avancer({ cle, type, titre, lien, fraction = 0, libelle = '' }) {
  const v = activites.valeur, a = v[cle], t = new Date().toISOString();
  if (a?.fini) return;
  if (!a) compter('commence', type);
  if (['veille', 'priere', 'nuit'].includes(type) && fraction > (a?.fraction || 0)) compter('etape-' + type, 'a-' + Math.round(fraction * 10) * 10);   // où les gens s'arrêtent
  sauver({ ...v, [cle]: { cle, type, titre, lien, fraction: Math.max(a?.fraction || 0, fraction), libelle: libelle || a?.libelle || '', debut: a?.debut || t, maj: t, fini: false } });   // (une nouvelle activité réaffiche le rappel)
}
export function terminer(cle) {
  const v = activites.valeur, a = v[cle]; if (!a || a.fini) return false;
  compter('termine', a.type);
  sauver({ ...v, [cle]: { ...a, fraction: 1, fini: true, finiLe: new Date().toISOString() } });
  return true;
}
// Cacher un rappel de l'accueil sans toucher à « Ma fidélité » : l'activité reste comptée.
export function masquer(cle) { const a = activites.valeur[cle]; if (a) sauver({ ...activites.valeur, [cle]: { ...a, masque: true } }); }
export function oublier(cle) { const { [cle]: _, ...reste } = activites.valeur; sauver(reste); }

const JOURS = 864e5;
// Ce qui est commencé et pas fini, le plus récent d'abord. Sur l'accueil : 7 jours au plus, et pas les rappels fermés.
export const enCours = (v = activites.valeur, maintenant = Date.now(), jours = 7, avecMasques = false) =>
  Object.values(v).filter((a) => !a.fini && (VEILLES_OUVERTES || a.type !== 'veille') && (avecMasques || !a.masque) && maintenant - new Date(a.maj) < jours * JOURS).sort((a, b) => b.maj.localeCompare(a.maj));

// Ma fidélité : sur les 30 derniers jours, combien de choses commencées, combien terminées.
export function fidelite(v = activites.valeur, maintenant = Date.now()) {
  const recentes = Object.values(v).filter((a) => maintenant - new Date(a.debut) < 30 * JOURS);
  const finies = recentes.filter((a) => a.fini).length, commencees = recentes.length;
  const jours = new Set(Object.values(v).flatMap((a) => [a.debut, a.finiLe].filter(Boolean).map((d) => jourTexte(new Date(d))))).size;
  return { commencees, finies, pasFinies: commencees - finies, taux: commencees ? finies / commencees : 0, jours };
}

// Un mot d'encouragement selon la fidélité : sans reproche, avec un seul pas à faire.
export function motFidelite(f) {
  if (f.commencees < 3) return "Tu viens de commencer. Choisis une chose et va jusqu'au bout : c'est ainsi que naît une vie fidèle.";
  if (f.taux >= 0.8) return 'Tu vas jusqu’au bout de ce que tu commences. Continue : Jésus dit que celui qui est fidèle dans les petites choses l’est aussi dans les grandes (Luc 16:10).';
  if (f.taux >= 0.5) return "Tu termines plus de la moitié de ce que tu commences. Choisis, cette semaine, une chose en cours et finis-la.";
  return "Tu commences beaucoup de choses et tu en termines peu. Ce n'est pas grave : reprends une seule chose, la plus petite, et va jusqu'au bout.";
}

// Le message d'au revoir, quand on quitte avant la fin : court, chaleureux, jamais de reproche.
const AU_REVOIR = {
  priere: ["Reviens-nous vite. Quelques minutes devant Dieu changent toute une journée.", "Dieu ne se lasse pas de t'attendre. Reviens vite finir ta prière.", "Ton temps avec Dieu n'est pas perdu. Reviens le terminer : il t'y attend."],
  nuit: ["Ta nuit de prière t'attend. Reviens vite : Dieu a encore des choses à te dire.", "Reviens-nous vite. Un cœur qui veille est un cœur que Dieu visite."],
  enseignement: ["Cet enseignement t'attend. Reviens vite : la suite va t'affermir.", "Reviens-nous vite. Ce que tu apprends aujourd'hui te tiendra debout demain."],
  plan: ["Ta lecture de la Bible t'attend. Reviens vite : quelques versets suffisent pour avancer.", "Reviens-nous vite. La Parole de Dieu nourrit : une petite lecture te remettra en route."],
  veille: ["Reviens-nous vite. Quelques minutes devant Dieu changent toute une journée.", "Ta veille t'attend. Reviens vite la terminer avec Dieu."],
};
export const auRevoir = (type) => { const l = AU_REVOIR[type] || AU_REVOIR.priere; return l[Math.floor(Date.now() / 1000) % l.length]; };

// Le détail de « Ma fidélité » par sorte d'activité : [nom, terminées, commencées], sur 30 jours.
export function detailFidelite(v = activites.valeur, maintenant = Date.now()) {
  const m = {};
  for (const a of Object.values(v)) {
    if (maintenant - new Date(a.debut) >= 30 * JOURS) continue;
    const o = m[a.type] || (m[a.type] = [0, 0]); o[1]++; if (a.fini) o[0]++;
  }
  const noms = { enseignement: 'enseignements', veille: 'veilles', nuit: 'nuits de prière', priere: 'prières', jeune: 'jeûne', retraite: 'retraites', plan: 'Bible en un an' };
  return Object.entries(m).sort((a, b) => b[1][1] - a[1][1]).map(([t, [f, n]]) => [noms[t] || t, f, n]);
}

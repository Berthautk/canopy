// Assiduité d'un disciple : ce qu'il a fait chaque jour de son programme (cases cochées dans son carnet).
// Le berger les reçoit avec le carnet : rien de plus n'est envoyé.
import { etatDuDisciple } from './suivi.js';
import { cleJour } from './programme.js';

export const CATS = [['parole', 'Parole'], ['verset', 'Verset'], ['priere', 'Prière'], ['enseignement', 'Enseignement'], ['prochain', 'Prochain']];
const NOMS_JOUR = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
const JOUR = 864e5;

export function assiduite(carnets, n = 14) {
  const faits = {};
  for (const c of Object.values(carnets || {})) for (const [k, v] of Object.entries(c?.sem || {})) {
    const m = /^j:(\d{4}-\d{2}-\d{2}):(\w+)$/.exec(k);
    if (m && v) (faits[m[1]] ||= new Set()).add(m[2]);
  }
  const auj = new Date(); auj.setHours(12, 0, 0, 0);
  const jours = Array.from({ length: n }, (_, i) => {
    const d = new Date(auj.getTime() - (n - 1 - i) * JOUR), cle = cleJour(d), cats = faits[cle] || new Set();
    return { cle, lettre: NOMS_JOUR[d.getDay()], jourMois: d.getDate(), cats, nb: cats.size, auj: i === n - 1 };
  });
  const sem = jours.slice(-7), prec = jours.slice(-14, -7);
  const actifs = sem.filter((j) => j.nb > 0).length, actifsPrec = prec.filter((j) => j.nb > 0).length;
  // Série : jours de suite avec au moins un geste (si aujourd'hui est encore vide, on part d'hier).
  let serie = 0, i = jours.length - 1; if (jours[i].nb === 0) i--;
  while (i >= 0 && jours[i].nb > 0) { serie++; i--; }
  const parCat = Object.fromEntries(CATS.map(([c]) => [c, sem.filter((j) => j.cats.has(c)).length]));
  const total = sem.reduce((a, j) => a + j.nb, 0);
  const derniere = [...jours].reverse().find((j) => j.nb > 0) || null;
  const sansDonnee = Object.keys(faits).length === 0;
  return { jours, sem, actifs, actifsPrec, serie, parCat, total, derniere, sansDonnee, taux: Math.round((total / (CATS.length * 7)) * 100) };
}

// Les états des disciples reliés (une demande par disciple) : la liste et l'accueil du berger en ont besoin.
export async function chargerEtats(disciples) {
  const r = {};
  await Promise.all(disciples.filter((d) => d.code).map(async (d) => { try { r[d.id] = await etatDuDisciple(d); } catch { r[d.id] = null; } }));
  return r;
}
export const quandDernier = (a) => {
  if (!a?.derniere) return 'Aucune activité pour le moment';
  const d = a.jours.length - 1 - a.jours.indexOf(a.derniere);
  return d === 0 ? "Actif aujourd'hui" : d === 1 ? 'Actif hier' : `Dernière activité il y a ${d} jours`;
};

// Les carnets de ce téléphone (pour le nouveau converti lui-même : ce sont les mêmes données que son berger reçoit).
export function carnetsLocaux() {
  const r = {};
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('yeshaya:carnet:') && k !== 'yeshaya:carnet:en-cours') { try { r[k.slice(15)] = JSON.parse(localStorage.getItem(k)); } catch { /* carnet illisible */ } } } } catch { /* stockage indisponible */ }
  return r;
}

// Assiduité d'un disciple : ce qu'il a fait chaque jour de son programme (cases cochées dans son carnet).
// Le berger les reçoit avec le carnet : rien de plus n'est envoyé.
import { etatDuDisciple } from './suivi.js';
import { cleJour } from './programme.js';
import { serieDuCarnet } from './veilles.js';

// « carnet » : un jour où il a répondu ou coché un chapitre dans son carnet. Il compte comme jour actif, même sans programme du jour.
export const LIGNES = [['parole', 'Parole'], ['priere', 'Prière'], ['enseignement', 'Enseignement'], ['prochain', 'Prochain'], ['carnet', 'Carnet']];
export const CATS = [['parole', 'Parole'], ['priere', 'Prière'], ['enseignement', 'Enseignement'], ['prochain', 'Prochain']];
const NOMS_JOUR = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
const JOUR = 864e5;

export function assiduite(carnets, n = 14) {
  const faits = {};
  for (const c of Object.values(carnets || {})) for (const [k, v] of Object.entries(c?.sem || {})) {
    const m = /^j:(\d{4}-\d{2}-\d{2}):(\w+)$/.exec(k);
    if (m && v) (faits[m[1]] ||= new Set()).add(m[2]);
  }
  // Application pas encore à jour chez le converti : pas de jour noté, on prend le jour où son carnet est arrivé.
  for (const c of Object.values(carnets || {})) {
    if (!c?.maj || Object.keys(c.sem || {}).some((k) => k.endsWith(':carnet'))) continue;
    if (Object.values(c.r || {}).some((v) => String(v).trim()) || Object.keys(c.vf || {}).length || (c.lect || []).length || Object.keys(c.bilan || {}).length) (faits[cleJour(new Date(c.maj))] ||= new Set()).add('carnet');
  }
  const auj = new Date(); auj.setHours(12, 0, 0, 0);
  const jours = Array.from({ length: n }, (_, i) => {
    const d = new Date(auj.getTime() - (n - 1 - i) * JOUR), cle = cleJour(d), cats = faits[cle] || new Set();
    return { cle, lettre: NOMS_JOUR[d.getDay()], jourMois: d.getDate(), cats, nb: cats.size, auj: i === n - 1 };
  });
  const sem = jours.slice(-7), prec = jours.slice(-14, -7);
  const actifs = sem.filter((j) => j.nb > 0).length, actifsPrec = prec.filter((j) => j.nb > 0).length;
  const serie = serieDuCarnet(Object.keys(faits), auj);
  const parCat = Object.fromEntries(LIGNES.map(([c]) => [c, sem.filter((j) => j.cats.has(c)).length]));
  const total = sem.reduce((a, j) => a + CATS.filter(([c]) => j.cats.has(c)).length, 0);
  const derniere = [...jours].reverse().find((j) => j.nb > 0) || null;
  const sansDonnee = Object.keys(faits).length === 0;
  const inactif = derniere ? jours.length - 1 - jours.indexOf(derniere) : (sansDonnee ? null : n);
  return { inactif, jours, sem, actifs, actifsPrec, serie, parCat, total, derniere, sansDonnee, taux: Math.round((total / (CATS.length * 7)) * 100) };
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

// Dernière mise à jour reçue du disciple (heure du serveur) : le berger sait si les données sont à jour.
export const derniereMaj = (carnets) => Object.values(carnets || {}).map((c) => c?.maj).filter(Boolean).sort().pop() || null;
export const ilYA = (iso) => { if (!iso) return ''; const m = Math.round((Date.now() - Date.parse(iso)) / 60000); return m < 1 ? "à l'instant" : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `il y a ${Math.round(m / 1440)} j`; };
export const MOT_ENCOURAGEMENT = (prenom) => `Bonjour ${prenom} ! Je pense à toi et je prie pour toi. Comment vas-tu ? Ton programme dans l'application Yeshaya t'attend : même cinq minutes aujourd'hui te feront du bien. Je suis là si tu as une question.`;
export function resumeSemaine(prenom, a, bilans = []) {
  const l = [`Résumé de la semaine : ${prenom}`, '', `Jours actifs : ${a.actifs} sur 7`, `Jours de suite : ${a.serie}`, `Jours dans son carnet : ${a.parCat.carnet} sur 7`, ...(a.total ? [`Gestes faits : ${a.taux} %`] : []), ''];
  if (a.total) l.push('Gestes sur 7 jours :');
  if (a.total) for (const [c, nom] of CATS) l.push(`• ${nom} : ${a.parCat[c]} jour${a.parCat[c] > 1 ? 's' : ''} sur 7`);
  if (bilans.length) l.push('', 'Ce que ' + prenom + ' a écrit cette semaine :', ...bilans.map((b) => '« ' + b + ' »'));
  const faibles = CATS.filter(([c]) => a.parCat[c] <= 1).map(([, n]) => n.toLowerCase());
  l.push('', 'À aborder à la rencontre :', a.actifs >= 6 ? '• L\'encourager : très régulier.' : a.actifs >= 1 ? '• Chercher ensemble un moment fixe dans sa journée.' : '• Prendre de ses nouvelles avec douceur.');
  if (faibles.length && a.total > 0) l.push('• Gestes presque jamais faits : ' + faibles.join(', ') + '.');
  return l.join('\n');
}

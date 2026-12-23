// Statistiques de jeu et badges : uniquement personnels, gardés sur le téléphone, sans classement.
import { get, set } from 'idb-keyval';
import { signal } from '../outils/signal.js';

const CLE = 'yeshaya:jeux';
const VIDE = { quizJoues: 0, bonnes: 0, parfaits: 0, joursQuizDuJour: [], quiSuisJe: 0, ordre: 0, complete: 0, duels: 0, cheminNiveaux: 0, cheminEtoiles: 0, badges: {} };
export const stats = signal({ ...VIDE });
export async function chargerStats() { try { stats.valeur = { ...VIDE, ...((await get(CLE)) || {}) }; if (BADGES.some(([id, , , , prog]) => !stats.valeur.badges[id] && prog(stats.valeur) >= 1)) await enregistrer(() => ({})); } catch {} }   // badges gagnés dans un jeu en plein écran

// Avancement (0 à 1) vers un but, lu dans ce que le jeu a enregistré : un nombre, ou une liste d'éléments réussis.
function part(cle, but) {
  try { const v = JSON.parse(localStorage.getItem(cle)); const n = v && typeof v === 'object' ? Object.keys(v).length : +v || 0; return n <= 1 && cle.startsWith('jeux:') ? 0 : Math.min(1, n / but); } catch { return 0; }
}

// Badges : [id, nom, description, icône, (stats, autres) => progression 0..1]
export const BADGES = [
  ['premiers-pas', 'Premiers pas', 'Terminer un premier quiz', 'etoile', (s) => Math.min(1, s.quizJoues)],
  ['sans-faute', 'Sans faute', 'Obtenir 10 sur 10 à un quiz', 'trophee', (s) => Math.min(1, s.parfaits)],
  ['fidele', 'Fidèle au rendez-vous', 'Relever le défi du jour 7 jours (pas forcément de suite)', 'calendrier', (s) => Math.min(1, s.joursQuizDuJour.length / 7)],
  ['connaisseur', 'Bon connaisseur', 'Donner 50 bonnes réponses aux quiz', 'ampoule', (s) => Math.min(1, s.bonnes / 50)],
  ['detective', 'Détective biblique', 'Trouver 5 personnages dans « Le témoin mystère »', 'recherche', (s) => Math.min(1, s.quiSuisJe / 5)],
  ['historien', 'Historien', 'Remettre 3 histoires dans le bon ordre', 'liste', (s) => Math.min(1, s.ordre / 3)],
  ['memoire', 'Mémoire de la Parole', 'Compléter 10 versets dans « Les lanternes »', 'bible', (s) => Math.min(1, s.complete / 10)],
  ['equipe', 'Esprit d\'équipe', 'Jouer un face-à-face', 'groupe', (s) => Math.min(1, s.duels)],
  ['pelerin', 'Pèlerin', 'Réussir 5 niveaux de « La Montée »', 'grandir', (s) => Math.min(1, (s.cheminNiveaux || 0) / 5)],
  ['chemin-complet', 'Toute la Bible', 'Réussir 10 niveaux de « La Montée »', 'croix', (s) => Math.min(1, (s.cheminNiveaux || 0) / 10)],
  ['etoiles', 'Pluie d\'étoiles', 'Gagner 25 étoiles dans « La Montée »', 'etoile', (s) => Math.min(1, (s.cheminEtoiles || 0) / 25)],
  // Ajoutés le 24 déc. 2026 : on lit le niveau que chaque jeu garde déjà sur le téléphone.
  ['recolte', 'Récolte du pays', 'Atteindre le niveau 10 de « La terre promise »', 'cadeau', () => part('jeux:moisson', 10)],
  ['coeur-berger', 'Cœur de berger', 'Atteindre le niveau 10 du « Bon berger »', 'coeur', () => part('jeux:berger', 10)],
  ['batisseur-jerusalem', 'Bâtisseur de Jérusalem', 'Atteindre le niveau 10 de « La muraille »', 'couches', () => part('jeux:muraille', 10)],
  ['avec-caleb', 'En route avec Caleb', 'Atteindre le niveau 10 du « Voyage vers Canaan »', 'cible', () => part('jeux:canaan', 10)],
  ['geant-tombe', 'Le géant est tombé', 'Atteindre la vallée 2 de « David et Goliath »', 'bouclier', () => part('david:max', 4)],
  ['arrive-ile', 'Arrivé sur l\'île', 'Terminer 5 chapitres de « Paul dans la tempête »', 'drapeau', () => part('tempete:max', 5)],
  ['coureur', 'Coureur fidèle', 'Terminer 3 étapes de « La course de la vie »', 'flamme', () => part('course3d:max', 3)],
  ['parole-gardee', 'Parole gardée', 'Retrouver 10 versets dans « La Parole cachée »', 'surligner', () => part('parole:faits', 10)],
];

async function enregistrer(changement) {
  const avant = stats.valeur, s = { ...avant, ...changement(avant) };
  const nouveaux = [];
  for (const [id, , , , prog] of BADGES) if (!s.badges[id] && prog(s) >= 1) { s.badges = { ...s.badges, [id]: new Date().toISOString() }; nouveaux.push(id); }
  stats.valeur = s; try { await set(CLE, s); } catch {}
  return nouveaux;   // badges débloqués par cette action
}

export const badge = (id) => BADGES.find((b) => b[0] === id);

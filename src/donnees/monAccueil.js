// Ce qui décide de l'accueil : la réponse à « Où en es-tu avec Jésus ? », et avant elle le code d'un berger.
// Rien n'est effacé quand l'accueil change : prières, leçons, favoris, journal et carnet restent.
import { repondre } from './ouEnEsTu.js';
import { lienDisciple, travaillerSeul, quitterLien } from './suivi.js';
import { profil } from './profil.js';

export async function choisirReponse(rep) {
  const l = lienDisciple.valeur;
  try { localStorage.removeItem('yeshaya:accueil-complet'); localStorage.removeItem('yeshaya:parcours-fini'); } catch { /* stockage indisponible */ }
  repondre(rep);
  if (rep === 'nouveau') { if (!l) travaillerSeul(profil.valeur.prenom); }
  else if (l) await quitterLien(true);   // le carnet reste sur ce téléphone, et le parcours reprendra au même thème
}

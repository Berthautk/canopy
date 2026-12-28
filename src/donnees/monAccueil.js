// Ce que la réponse change : l'accueil, et le parcours fait seul. Le lien avec un berger n'est jamais coupé ici.
// Rien n'est effacé quand l'accueil change : prières, enseignements, favoris, journal et carnet restent.
import { repondre } from './ouEnEsTu.js';
import { lienDisciple, travaillerSeul, quitterLien } from './suivi.js';
import { profil } from './profil.js';

export async function choisirReponse(rep) {
  const l = lienDisciple.valeur;
  try { localStorage.removeItem('yeshaya:accueil-complet'); if (rep === 'nouveau') localStorage.removeItem('yeshaya:parcours-fini'); } catch { /* stockage indisponible */ }
  repondre(rep);
  if (rep === 'nouveau') { if (!l) travaillerSeul(profil.valeur.prenom); }
  else if (l?.mode === 'seul') await quitterLien();   // le carnet reste sur ce téléphone, et le parcours reprendra au même thème
}

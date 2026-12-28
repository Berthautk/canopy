// L'ancien parcours de 90 jours est maintenant une application à part. On ne touche pas aux réponses déjà écrites :
// elles restent sur le téléphone, et la personne peut en garder un fichier que la nouvelle application sait lire.
import { get } from 'idb-keyval';

export const NOUVELLE_ADRESSE = 'https://debout90.pages.dev/';   // Debout ; son accueil sait lire le fichier des réponses
export async function ancienParcours() {
  try { const o = await get('yeshaya:orizon'); return o && (o.faits?.length || o.lus?.length || Object.keys(o.journal || {}).length) ? o : null; } catch { return null; }
}
export function garderFichier(o) {
  const a = document.createElement('a'), f = new Blob([JSON.stringify({ format: 'yeshaya-sauvegarde', version: 1, date: new Date().toISOString(), donnees: { orizon: o } })], { type: 'application/json' });
  a.href = URL.createObjectURL(f); a.download = 'mon-parcours.json'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

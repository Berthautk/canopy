// Une seule horloge pour toute l'application. Avant, plusieurs endroits prenaient le jour en temps universel :
// à Douala, leur journée ne changeait qu'à 1 h du matin au lieu de minuit (corrigé le 24 déc. 2026).
import { signal } from './signal.js';

// Le jour du téléphone, « AAAA-MM-JJ ».
export const jourTexte = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// Numéro du jour du téléphone (pour ce qui tourne chaque jour).
export const jourNumero = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
// Le jour de « Prier comme Paul » : il change à minuit, heure de Douala (UTC+1), en même temps que la fiche et le verset.
export const jourDeDouala = (t = Date.now()) => new Date(t + 3600e3).toISOString().slice(0, 10);

// Change tout seul à minuit, même si l'application est restée ouverte, et au retour sur l'application.
const maintenant = () => jourTexte() + '|' + jourDeDouala();
export const leJour = signal(maintenant());
const verifier = () => { const j = maintenant(); if (j !== leJour.valeur) leJour.valeur = j; };
if (typeof document !== 'undefined') {
  setInterval(verifier, 20000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) verifier(); });
  addEventListener('pageshow', verifier);
}

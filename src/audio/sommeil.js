// Minuterie de sommeil pour l'écoute de la Bible : la voix s'arrête après 15, 30 ou 60 minutes, ou à la fin du chapitre en cours.
import { signal } from '../outils/signal.js';
import { pauseVoix } from './voix.js';

export const sommeil = signal({ fin: null, finChapitre: false });   // fin : heure d'arrêt (ms) ou null
let minuteur = null, tic = null;

export function annulerSommeil() {
  clearTimeout(minuteur); clearInterval(tic); minuteur = tic = null;
  sommeil.valeur = { fin: null, finChapitre: false };
}
// `minutes` : un nombre, ou 'chapitre' (arrêt à la fin du chapitre lu).
export function programmerSommeil(minutes) {
  annulerSommeil();
  if (minutes === 'chapitre') { sommeil.valeur = { fin: null, finChapitre: true }; return; }
  const fin = Date.now() + minutes * 6e4;
  sommeil.valeur = { fin, finChapitre: false };
  minuteur = setTimeout(() => { pauseVoix(); annulerSommeil(); }, minutes * 6e4);
  tic = setInterval(() => { sommeil.valeur = { ...sommeil.valeur }; }, 3e4);   // le temps restant affiché se met à jour
}
// À appeler à la fin d'un chapitre écouté : vrai si la minuterie demande de s'arrêter là.
export function arretFinChapitre() {
  if (!sommeil.valeur.finChapitre) return false;
  annulerSommeil(); return true;
}
export const minutesRestantes = (s) => (s.fin ? Math.max(1, Math.ceil((s.fin - Date.now()) / 6e4)) : 0);

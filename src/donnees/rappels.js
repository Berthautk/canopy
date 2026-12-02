// Les rappels (« Reprendre ma lecture », « Reprendre : … ») se ferment avec une croix et ne restent pas éternellement :
//  - une fois fermé, un rappel ne revient que si la personne a fait quelque chose de nouveau depuis ;
//  - sans croix, il disparaît tout seul après 7 jours.
// Fermer un rappel ne change AUCUNE statistique : on cache seulement la carte.
import { signal } from '../outils/signal.js';

const CLE = 'yeshaya:rappels';       // { cle: { ferme: ms, vu: ms } }
const lire = () => { try { return JSON.parse(localStorage.getItem(CLE) || '{}') || {}; } catch { return {}; } };
export const rappels = signal(lire());
const sauver = (v) => { rappels.valeur = v; try { localStorage.setItem(CLE, JSON.stringify(v)); } catch { /* stockage plein ou bloqué */ } };

export const JOURS_DE_RAPPEL = 7;
export const fermerRappel = (cle) => sauver({ ...rappels.valeur, [cle]: { ...rappels.valeur[cle], ferme: Date.now() } });

// Visible ? `date` = quand la personne a fait quelque chose pour la dernière fois (ms ou ISO) ; inconnue = on compte depuis la première fois qu'on l'a vu.
export function rappelVisible(cle, date, maintenant = Date.now()) {
  const r = rappels.valeur[cle] || {};
  let d = date ? new Date(date).getTime() : NaN;
  if (!isFinite(d)) { d = r.vu || maintenant; }
  if (maintenant - d > JOURS_DE_RAPPEL * 864e5) return false;
  if (r.ferme && r.ferme >= d) return false;
  return true;
}
// Retient la première fois qu'un rappel sans date est affiché (pour qu'il puisse expirer).
export function noterVu(cle) { const r = rappels.valeur[cle]; if (!r?.vu) sauver({ ...rappels.valeur, [cle]: { ...r, vu: Date.now() } }); }

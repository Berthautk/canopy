// Mode discret : pour une personne qui doit cacher qu'elle utilise cette application.
// Rien n'est effacé. L'application se couvre d'un écran neutre (une vraie calculatrice) ;
// en tapant son code puis « = », la personne retrouve tout, exactement comme elle l'avait laissé.
import { signal } from '../outils/signal.js';

const CLE = 'yeshaya:discret';
const lire = () => { try { return { actif: false, code: '', auSortir: true, ...JSON.parse(localStorage.getItem(CLE) || '{}') }; } catch { return { actif: false, code: '', auSortir: true }; } };
export const discret = signal(lire());
// L'écran neutre est affiché dès l'ouverture quand le mode est actif.
export const couvert = signal(discret.valeur.actif && !!discret.valeur.code);

export function reglerDiscret(maj) {
  const n = { ...discret.valeur, ...maj };
  try { localStorage.setItem(CLE, JSON.stringify(n)); } catch { /* stockage indisponible */ }
  discret.valeur = n;
  if (!n.actif) couvert.valeur = false;
}
export const codeValide = (c) => /^\d{4,8}$/.test(c || '');
export const cacherMaintenant = () => { if (discret.valeur.actif && discret.valeur.code) couvert.valeur = true; };
export const montrerApplication = () => { couvert.valeur = false; };
export const estDiscret = () => !!(discret.valeur.actif && discret.valeur.code);

// En quittant l'application (autre application, écran verrouillé), l'écran neutre se remet tout seul.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.hidden && discret.valeur.auSortir) cacherMaintenant(); });
}

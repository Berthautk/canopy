// Mode discret : pour une personne qui doit cacher qu'elle utilise cette application.
// Rien n'est effacé. L'application se couvre d'un écran neutre (une vraie calculatrice) ;
// en tapant son code puis « = », la personne retrouve tout, exactement comme elle l'avait laissé.
import { signal } from '../outils/signal.js';

const CLE = 'yeshaya:discret';
const lire = () => { try { return { actif: false, code: '', secours: '', auSortir: true, ...JSON.parse(localStorage.getItem(CLE) || '{}') }; } catch { return { actif: false, code: '', secours: '', auSortir: true }; } };
export const discret = signal(lire());
// L'écran neutre est affiché dès l'ouverture quand le mode est actif.
export const couvert = signal(discret.valeur.actif && !!discret.valeur.code);

export function reglerDiscret(maj) {
  const n = { ...discret.valeur, ...maj };
  try { localStorage.setItem(CLE, JSON.stringify(n)); } catch { /* stockage indisponible */ }
  discret.valeur = n;
  if (!n.actif) couvert.valeur = false;
}
// La date de secours, tapée JJMMAAAA : elle rouvre l'application quand le code est oublié.
export const dateValide = (c) => {
  if (!/^\d{8}$/.test(c || '')) return false;
  const j = +c.slice(0, 2), m = +c.slice(2, 4), a = +c.slice(4), d = new Date(a, m - 1, j);
  return a >= 1900 && a <= 2100 && d.getDate() === j && d.getMonth() === m - 1;
};
// Ce que la personne a tapé, chiffre par chiffre (« 0123 » garde son zéro).
export const cleDe = (saisie, d = discret.valeur) => (!saisie ? '' : saisie === d.code ? 'code' : d.secours && saisie === d.secours ? 'secours' : '');
// Code à choisir de nouveau (après la date de secours), ou date encore à choisir (mode activé avant qu'elle existe).
export const codeOublie = signal(false);
const SEMAINE = 7 * 864e5;
export const secoursAChoisir = (d = discret.valeur, t = Date.now()) => !!(d.actif && d.code && !d.secours && !(t - (d.rappelSecours || 0) < SEMAINE));
export const codeValide = (c) => /^\d{4,8}$/.test(c || '');
export const cacherMaintenant = () => { if (discret.valeur.actif && discret.valeur.code) couvert.valeur = true; };
export const montrerApplication = () => { couvert.valeur = false; };
export const estDiscret = () => !!(discret.valeur.actif && discret.valeur.code);

// En quittant l'application (autre application, écran verrouillé), l'écran neutre se remet tout seul.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.hidden && discret.valeur.auSortir) cacherMaintenant(); });
}

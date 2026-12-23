// « Ma semaine avec Dieu » (écran Mon espace) : les jours où la personne a prié, lu ou étudié.
// Un jour compte s'il a une prière notée, quelque chose de terminé, ou au moins 2 minutes passées
// dans la prière, la Bible, la méditation ou les enseignements. Tout est lu sur le téléphone, rien n'est envoyé.
import { jourCle } from './rythme.js';

const AVEC_DIEU = ['priere', 'parole', 'meditation', 'enseignement'], MINIMUM = 120;

export const joursDePriere = (aiPrie) => new Set(Object.values(aiPrie || {}).flat().map((x) => jourCle(new Date(x))));

export function maSemaine({ aiPrie, temps, activites }, auj = new Date()) {
  const pries = joursDePriere(aiPrie), finis = new Set(Object.values(activites || {}).filter((a) => a.finiLe).map((a) => jourCle(new Date(a.finiLe))));
  return ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((lettre, i) => {
    const d = new Date(auj.getFullYear(), auj.getMonth(), auj.getDate() - ((auj.getDay() + 6) % 7) + i, 12), k = jourCle(d);
    const secondes = AVEC_DIEU.reduce((n, a) => n + (temps?.[k]?.[a] || 0), 0);
    return { lettre, nom: d.toLocaleDateString('fr-FR', { weekday: 'long' }), prie: pries.has(k), fait: pries.has(k) || finis.has(k) || secondes >= MINIMUM, aujourdhui: k === jourCle(auj) };
  });
}

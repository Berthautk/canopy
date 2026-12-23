// « Où en es-tu avec Jésus ? » : la réponse choisie sur l'accueil, qui range l'accueil selon la personne.
// Elle reste sur ce téléphone : rien n'est envoyé ni compté.
import { signal } from '../outils/signal.js';

const CLE = 'yeshaya:ou-en-es-tu';
export const REPONSES = {
  decouvre: 'Je le découvre',
  nouveau: 'Je viens de lui donner ma vie',
  marche: 'Je marche déjà avec lui',
};
const lire = () => {
  try {
    const v = localStorage.getItem(CLE);
    if (v === 'question' || REPONSES[v]) return v;
    // Quelqu'un qui utilisait déjà Yeshaya n'est pas interrogé : son accueil s'ouvre directement sur sa journée.
    const deja = ['yeshaya:activites', 'yeshaya:lectures', 'yeshaya:chemin', 'yeshaya:journee-finie', 'yeshaya:disciples', 'yeshaya:suivi-disciple'].some((k) => localStorage.getItem(k));
    if (deja) return '';
    localStorage.setItem(CLE, 'question');   // la question reste jusqu'à la réponse
    return 'question';
  } catch { return ''; }
};
// '' (personne déjà habituée, sans réponse) | 'question' (à poser) | 'decouvre' | 'nouveau' | 'marche'
export const ouEnEsTu = signal(lire());
export const repondre = (v) => { ouEnEsTu.valeur = v; try { localStorage.setItem(CLE, v); } catch { /* stockage indisponible */ } };

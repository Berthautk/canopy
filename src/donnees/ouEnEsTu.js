// La réponse aux deux questions du départ, telle que l'accueil la lit. Elle se change dans Mon espace (« Ma paix avec Jésus »).
// Elle reste sur ce téléphone : rien n'est envoyé ni compté.
import { signal } from '../outils/signal.js';

const CLE = 'yeshaya:ou-en-es-tu';
const REPONSES = ['decouvre', 'nouveau', 'marche'];
const lire = () => { try { const v = localStorage.getItem(CLE); return REPONSES.includes(v) ? v : ''; } catch { return ''; } };
// '' (sans réponse) | 'decouvre' (il est sur un chemin vers la prière) | 'nouveau' | 'marche'
export const ouEnEsTu = signal(lire());
export const repondre = (v) => { ouEnEsTu.valeur = v; try { localStorage.setItem(CLE, v); } catch { /* stockage indisponible */ } };

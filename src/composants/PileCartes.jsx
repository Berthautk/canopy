import { useEffect, useRef } from 'preact/hooks';
import { ouvrirPlein } from '../outils/routeur.js';
import { concentre } from './Navigation.jsx';

// Pendant un écran plein (prière, lecture), la navigation du bas disparaît : rien ne distrait.
export function useRetourFerme(fermer) {
  const f = useRef(fermer); f.current = fermer;
  useEffect(() => ouvrirPlein(() => f.current?.()), []);
}
export function useConcentre(actif = true) {
  useEffect(() => {
    if (!actif) return;
    concentre.valeur = concentre.valeur + 1;
    document.body.classList.add('sans-defilement');
    return () => {
      concentre.valeur = Math.max(0, concentre.valeur - 1);
      if (!concentre.valeur) document.body.classList.remove('sans-defilement');
    };
  }, [actif]);
}

// Progrès d'une prière ou d'une lecture, pour proposer « Continuer » ou « Recommencer » au retour.
const CLE = 'yeshaya:progres:';
export function lireProgres(cle) { try { return JSON.parse(localStorage.getItem(CLE + cle)) || null; } catch { return null; } }
export function garderProgres(cle, p) { try { localStorage.setItem(CLE + cle, JSON.stringify({ ...p, date: Date.now() })); } catch {} }
export function effacerProgres(cle) { try { localStorage.removeItem(CLE + cle); } catch {} }

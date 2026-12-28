import { useEffect, useRef } from 'preact/hooks';
import { signal, useSignal } from '../outils/signal.js';
import { route } from '../outils/routeur.js';
import { Icone } from './Icone.jsx';
import { activites } from '../donnees/activites.js';

// Quand on quitte quelque chose qu'on n'a pas fini : aucun écran ne retient la personne. Un petit mot dit seulement
// que sa place est gardée ; elle la retrouve avec « Continuer ».
const adieu = signal(null);

// À poser dans une page : `decrire()` rend l'activité en cours (ou null si tout est fini).
export function useGardeSortie(decrire) {
  const ref = useRef(decrire); ref.current = decrire;
  useEffect(() => {
    const h0 = route.valeur.hash;
    return () => {
    if (route.valeur.hash === h0) return;                    // la page a seulement changé de vue, on n'est pas parti
    const a = ref.current();
    if (!a || (a.cle && activites.valeur[a.cle]?.fini)) return;
    const dest = route.valeur.segments[0];
    if (dest === 'bible' || dest === 'montrer') return;      // un verset ouvert depuis la page : on reviendra
    if (dest === 'recevoir-jesus' || dest === 'ecrire') return;   // la fin d'une leçon l'y a invité : on ne le retient pas
    adieu.valeur = 'Ta place est gardée. Tu continueras quand tu veux.';
    };
  }, []);
}

export function SortieAvantFin() {
  const m = useSignal(adieu);
  useEffect(() => { if (m) { const t = setTimeout(() => { adieu.valeur = null; }, 3500); return () => clearTimeout(t); } }, [m]);
  return m ? <div class="adieu" role="status" onClick={() => { adieu.valeur = null; }}><Icone nom="verifie" taille={20} /><span>{m}</span></div> : null;
}

import { useEffect } from 'preact/hooks';
import { useSignal } from '../outils/signal.js';
import { rappels, rappelVisible, fermerRappel, noterVu } from '../donnees/rappels.js';

// Entoure un rappel d'une petite croix pour le fermer. Il disparaît aussi tout seul après 7 jours.
export function Fermable({ cle, date, enfants, children }) {
  useSignal(rappels);
  useEffect(() => { if (!date) noterVu(cle); }, [cle, date]);
  if (!rappelVisible(cle, date)) return null;
  return (
    <div class="fermable">
      {enfants || children}
      <button class="fermable__croix" aria-label="Fermer ce rappel" title="Fermer" onClick={() => fermerRappel(cle)}>✕</button>
    </div>
  );
}

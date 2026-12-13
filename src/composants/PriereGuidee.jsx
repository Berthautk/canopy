import { useSignal, useMemoire } from '../outils/signal.js';
import { Icone } from './Icone.jsx';
import { voix, arreterVoix } from '../audio/voix.js';
import { PrierPlein } from '../ecrans/priere/PrierPlein.jsx';

// Prier un proche : « Écouter et prier » ouvre la même séance que toutes les prières
// (réglage du temps, puis un sujet à la fois sur tout l'écran).
// etapes = [{ titre, texte?, sujets: [{ titre?, texte }] }]
export function PriereGuidee({ id, idPriere, titre, etapes, introduction }) {
  const [ouvert, setOuvert] = useMemoire('guide-ouvert-' + id, false);
  const v = useSignal(voix);
  if (!v.disponible) return null;
  const sujets = etapes.flatMap((e) => e.sujets.map((s) => ({ ...s, phase: e.titre })));
  return (
    <>
      <button class="carte priere-guidee__lancer priere-guidee__lancer--fort" onClick={() => setOuvert(true)}>
        <span class="priere-guidee__icone" aria-hidden="true"><Icone nom="lecture" taille={28} /></span>
        <span class="ligne__corps"><span class="ligne__titre" style="display:block">Écouter et prier</span>
          <span class="ligne__desc">Règle ton temps de prière, puis chaque sujet s'affiche seul, sur tout l'écran.</span></span>
      </button>
      {ouvert && <PrierPlein id={idPriere || id} cle={id} titre={titre} sujets={sujets} appel={introduction} fermer={() => { arreterVoix(); setOuvert(false); }} retour="Revenir au jour" />}
    </>
  );
}

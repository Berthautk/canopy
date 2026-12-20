import { useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { useSignal } from '../../outils/signal.js';
import { PAR_CODE } from '../../bible/references.js';
import { positionLecture, lectureFermee, fermerLecture } from '../../donnees/annotations.js';

// La lecture de la Bible commencée et pas finie : la même carte sur l'accueil et dans la Bible.
// La croix la ferme (après confirmation) aux deux endroits à la fois.
export function lectureAReprendre() {
  const p = positionLecture.valeur;
  if (!p || !PAR_CODE[p.code] || (lectureFermee.valeur && lectureFermee.valeur >= (p.maj || 0))) return null;
  return p;
}

export function ReprendreLecture() {
  const pos = useSignal(positionLecture); useSignal(lectureFermee);
  const [confirme, setConfirme] = useState(false);
  const p = lectureAReprendre();
  if (!p) return null;
  const livre = PAR_CODE[p.code], nom = p.code === 'PSA' ? 'Psaume' : livre.nom, nb = livre.chapitres.length;
  const lien = `#/bible/lire/${p.code}/${p.c}${p.v ? '/' + p.v : ''}`;
  if (confirme) return (
    <div class="mq-reprendre-boite mq-reprendre-conf" role="alertdialog" aria-label="Fermer ce rappel">
      <b>Ne plus proposer de continuer cette lecture ?</b>
      <small>{nom} {p.c}. Tu pourras toujours la retrouver dans « Lire la Bible ».</small>
      <div class="mq-reprendre-conf__btn">
        <button class="bouton bouton--contour" onClick={() => setConfirme(false)}>Non, garder</button>
        <button class="bouton" onClick={() => { fermerLecture(); setConfirme(false); }}>Oui, fermer</button>
      </div>
    </div>
  );
  return (
    <div class="mq-reprendre-boite">
      <a class="mq-reprendre" href={lien}>
        <span class="mq-play"><Icone nom="lecture" taille={22} /></span>
        <span class="mq-reprendre__txt"><b>Reprendre : {nom} {p.c}{p.v ? ':' + p.v : ''}</b><small>Ta lecture de la Bible · chapitre {p.c} sur {nb}</small></span>
        <span class="mq-barre" aria-hidden="true"><i style={{ width: Math.max(8, Math.round((p.c / nb) * 100)) + '%' }} /></span>
        <Icone nom="chevron" taille={20} />
      </a>
      <button class="mq-reprendre__x" aria-label="Fermer ce rappel" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setConfirme(true); }}><Icone nom="fermer" taille={16} /></button>
    </div>
  );
}

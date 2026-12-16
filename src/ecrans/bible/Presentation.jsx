import { useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { PAR_CODE, lireReference } from '../../bible/references.js';
import INFOS from '../../../content/livres-bible.json';

// Présentation d'un livre de la Bible, en quelques lignes : qui l'a écrit, pour qui, son message.
// Sur la page du livre et avant le chapitre 1 ; elle se replie d'un toucher pour lire tout de suite.
export function PresentationLivre({ code }) {
  const x = INFOS[code], l = PAR_CODE[code];
  const [ferme, setFerme] = useState(false);
  if (!x || !l) return null;
  const r = x.verset ? lireReference(x.verset) : null;
  const basculer = () => setFerme(!ferme);
  return (
    <section class={'carte presentation-livre' + (ferme ? ' presentation-livre--fermee' : '')}>
      <button class="presentation-livre__tete" onClick={basculer} aria-expanded={!ferme}>
        <Icone nom="bible" taille={20} /><b>Présentation : {l.nom}</b>
        <span class={'presentation-livre__fleche' + (ferme ? '' : ' presentation-livre__fleche--ouverte')}><Icone nom="chevron" taille={18} /></span>
      </button>
      {!ferme && <div class="presentation-livre__corps">
        <p><b>Qui l'a écrit ?</b> {x.auteur}</p>
        <p><b>Pour qui ?</b> {x.pour}</p>
        <p><b>Son message :</b> {x.message}</p>
        {r && <p class="presentation-livre__verset"><b>Un verset à retenir :</b> <a class="ref-inline" href={`#/bible/lire/${r.code}/${r.c}/${r.v}`}>{x.verset}</a></p>}
      </div>}
    </section>
  );
}

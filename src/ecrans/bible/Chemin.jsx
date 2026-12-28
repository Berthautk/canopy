import { Icone } from '../../composants/Icone.jsx';
import { usePassage, cheminMontrer } from '../../composants/Verset.jsx';
import { CHEMIN_DU_SALUT as C } from '../../donnees/contenu.js';
import { ecrireReference, lireReference } from '../../bible/references.js';
import { partager } from '../../outils/partage.js';
import { LeconEnEtapes } from '../../composants/Lecteur.jsx';
import { PassageCite } from '../priere/Priere.jsx';

// Écran 22 : le chemin du salut, un verset à la fois avec une courte explication. Même format que toutes les leçons.
export function Chemin({ etape }) {
  const n = etape ? Math.min(Math.max(1, +etape), C.etapes.length) : null;
  return <LeconEnEtapes id="chemin-du-salut" key={n} image="/assets/jesus/jesus-main-tendue.webp" haut="Le chemin du salut" titre={C.titre} resume={C.introduction} direct={n ? n - 1 : undefined} motFin="Tu connais maintenant le chemin."
    finContenu={<a class="mq-bouton couv__go" href="#/recevoir-jesus">Comment recevoir Jésus ?</a>}
    etapes={C.etapes.map((e, i) => ({ nom: `Étape ${i + 1} sur ${C.etapes.length}`, titre: e.titre, blocs: [
      { lire: { texte: e.titre + '.' }, rendu: () => null },
      { lire: { reference: e.reference }, rendu: (x) => <div {...x}><PassageCite reference={e.reference} /></div> },
      { lire: { texte: e.explication }, rendu: (x) => <p class="section-ens__texte" {...x}>{e.explication}</p> }], libre: <Gestes e={e} n={i + 1} /> }))} />;
}
function Gestes({ e, n }) {
  const etat = usePassage(e.reference), r = lireReference(e.reference);
  return r && (
    <div class="verset__actions" style="justify-content:center">
      <a class="bouton bouton--contour bouton--petit" href={'#/' + cheminMontrer(r)}><Icone nom="agrandir" taille={18} /> Montrer</a>
      <button class="bouton bouton--contour bouton--petit" onClick={() => partager({ titre: e.titre, texte: `${e.titre}\n« ${etat.texte} » — ${ecrireReference(r)} (LSG)`, chemin: `bible/chemin/${n}` })}><Icone nom="partager" taille={18} /> Partager</button>
    </div>);
}

import { useState } from 'preact/hooks';
import { Icone, Vignette, LogoComplet, Embleme } from '../composants/Icone.jsx';
import { REPONSES } from '../donnees/ouEnEsTu.js';
import { TextePolitique } from './Confidentialite.jsx';

const CHOIX = [['decouvre', 'f-decouvrir'], ['nouveau', 'f-debut'], ['marche', 'f-marche']];

function Politique({ fermer }) {
  return (
    <div class="feuille-politique" role="dialog" aria-modal="true" aria-label="Politique de confidentialité">
      <div class="feuille-politique__corps">
        <div class="feuille-politique__tete">
          <h2>Politique de confidentialité</h2>
          <button class="bouton bouton--contour bouton--petit" onClick={fermer}>Fermer</button>
        </div>
        <TextePolitique />
      </div>
    </div>);
}

// Première ouverture : une seule question, trois réponses, et le petit lien vers la politique. La réponse mène au bon accueil.
// (L'ouverture animée est dans index.html. Notre vision et nos engagements se lisent dans « À propos ».)
export function Demarrage({ surCommencer, miseAJour, dejaAccepte }) {
  const [politique, setPolitique] = useState(false);
  const lien = <button type="button" class="lien-texte" onClick={() => setPolitique(true)}>politique de confidentialité</button>;
  if (!miseAJour) return (
    <div class="ecran-prune premiere">
      <Embleme class="premiere__logo" width="84" height="82" />
      <h1>Où en es-tu avec Jésus ?</h1>
      {CHOIX.map(([id, image]) => <button type="button" class="premiere__choix" onClick={() => surCommencer(id)}><Vignette image={image} /><b>{REPONSES[id]}</b><Icone nom="chevron" taille={24} trait={2.6} /></button>)}
      <p class="premiere__accord">{dejaAccepte ? 'Lire notre' : 'En répondant, tu acceptes notre'} {lien}.</p>
      {politique && <Politique fermer={() => setPolitique(false)} />}
    </div>);
  return (
    <div class="demarrage">
      <img class="demarrage__fond" src="/assets/lieux-bibliques/sentier-coucher-de-soleil.webp" alt="" />
      <div class="demarrage__voile" />
      <div class="demarrage__logo">
        <h1 class="demarrage__nom"><LogoComplet class="demarrage__embleme" width="230" height="230" /></h1>
        <p class="demarrage__slogan">« L'Éternel est salut »</p>
      </div>
      <div class="demarrage__bandeau carte demarrage__politique">
        <h2>Notre politique de confidentialité a changé</h2>
        <p class="demarrage__accord">En continuant, tu acceptes notre {lien}. Les visites sont comptées sans nom ni identifiant ; tu peux l'arrêter dans les paramètres.</p>
        <div class="demarrage__choix"><button class="bouton bouton--plein" onClick={() => surCommencer()}>Continuer</button></div>
      </div>
      {politique && <Politique fermer={() => setPolitique(false)} />}
    </div>
  );
}

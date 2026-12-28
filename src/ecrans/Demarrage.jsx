import { useState } from 'preact/hooks';
import { Icone, LogoComplet, Embleme } from '../composants/Icone.jsx';
import { REPONSES } from '../donnees/ouEnEsTu.js';
import { TextePolitique } from './Confidentialite.jsx';

const CHOIX = [['decouvre', 'debut', 'prune', 'Je veux savoir qui il est'], ['nouveau', 'coeur', 'orange', 'Je veux bien commencer'], ['marche', 'marche', 'bleu', 'Je veux grandir chaque jour']];
const PROMESSES = [
  '100 % gratuit',
  'Aucune publicité',
  'Aucun compte',
  'Ton journal et tes notes restent sur ton téléphone',
  'Fonctionne sans internet (la Bible et les images se téléchargent une seule fois)',
];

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

// « Où en es-tu avec Jésus ? » : la réponse, ou le code de son berger, décide de l'accueil.
export function PremierChoix({ choisir }) {
  return (
    <div class="premiere">
      <Embleme carte class="premiere__logo" width="84" height="82" />
      <h1>Où en es-tu avec Jésus ?</h1>
      <p class="premiere__sous">Ta réponse prépare ton accueil.</p>
      {CHOIX.map(([id, icone, couleur, texte]) => <button type="button" class="premiere__choix" onClick={() => choisir(id)}><i class={'carre carre--' + couleur} aria-hidden="true"><Icone nom={icone} taille={26} /></i><span><b>{REPONSES[id]}</b><small>{texte}</small></span><Icone nom="chevron" taille={22} trait={2.6} /></button>)}
      <a class="premiere__code" href="#/accompagner/code"><Icone nom="cle" taille={21} /> J'ai reçu un code de mon berger</a>
      <p class="premiere__pied">Tu pourras changer plus tard, dans Mon espace.</p>
    </div>);
}

// Première ouverture : la vision de Yeshaya, puis nos engagements et l'accord. Ensuite vient « Où en es-tu avec Jésus ? ».
// (L'ouverture animée est dans index.html.)
export function Demarrage({ surCommencer, miseAJour }) {
  const [etape, setEtape] = useState(miseAJour ? 'politique' : 'vision'), [politique, setPolitique] = useState(false);
  return (
    <div class="demarrage">
      <img class="demarrage__fond" src="/assets/accueil/accueil-priere-prune.webp" alt="" width="852" height="556" />
      <div class="demarrage__voile" />
      <div class="demarrage__logo">
        <h1 class="demarrage__nom"><LogoComplet class="demarrage__embleme" width="230" height="230" /></h1>
        <p class="demarrage__slogan">« L'Éternel est salut »</p>
      </div>
      {etape === 'vision' ? (
        <div class="demarrage__bandeau carte demarrage__vision">
          <h2>Notre vision</h2>
          <p>Conduire chaque personne à Jésus-Christ, l'affermir dans la foi, et en faire un disciple qui prie, qui grandit dans la sainteté et qui annonce l'Évangile autour de lui.</p>
          <p class="ligne__desc">Prière · Bible · Enseignements · Évangélisation · Jeux bibliques</p>
          <button class="bouton bouton--plein" onClick={() => setEtape('accueil')}>Découvrir Yeshaya</button>
        </div>
      ) : (
        <div class="demarrage__bandeau carte demarrage__politique">
          {miseAJour ? <h2>Notre politique de confidentialité a changé</h2> : <ul>{PROMESSES.map((p) => <li>{p}</li>)}</ul>}
          <p class="demarrage__accord">
            En {miseAJour ? 'continuant' : 'touchant Commencer'}, tu acceptes notre{' '}
            <button type="button" class="lien-texte" onClick={() => setPolitique(true)}>politique de confidentialité</button>.
            {' '}Les visites sont comptées sans nom ni identifiant ; tu peux l'arrêter dans les paramètres.
          </p>
          <div class="demarrage__choix"><button class="bouton bouton--plein" onClick={() => surCommencer()}>{miseAJour ? 'Continuer' : 'Commencer'}</button></div>
        </div>
      )}
      {politique && <Politique fermer={() => setPolitique(false)} />}
    </div>
  );
}

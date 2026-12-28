import { useState } from 'preact/hooks';
import { LogoComplet } from '../composants/Icone.jsx';
import { TextePolitique } from './Confidentialite.jsx';

const PROMESSES = [
  '100 % gratuit',
  'Aucune publicité',
  'Aucun compte',
  'Ton journal et tes notes restent sur ton téléphone',
  'Fonctionne sans internet (la Bible et les images se téléchargent une seule fois)',
];

// Écran 1 : démarrage. Au premier lancement, affiche le bandeau des engagements et un bouton « Commencer ».
export function Demarrage({ premierLancement, surCommencer, miseAJour }) {
  const [etape, setEtape] = useState(miseAJour ? 'politique' : 'vision');   // vision → accueil (engagements + accord)
  const [politique, setPolitique] = useState(false);
  return (
    <div class={'demarrage' + (premierLancement ? '' : ' demarrage--ouverture')}>
      {/* À l'ouverture : le même écran bleu et le même logo que ceux du téléphone, sans changement d'image. */}
      {premierLancement && <img class="demarrage__fond" src="/assets/lieux-bibliques/sentier-coucher-de-soleil.webp" alt="" />}
      {premierLancement && <div class="demarrage__voile" />}
      <div class="demarrage__logo">
        <h1 class="demarrage__nom"><LogoComplet class="demarrage__embleme" width="230" height="230" /></h1>
        <p class="demarrage__slogan">« L'Éternel est salut »</p>
      </div>
      {premierLancement && etape === 'vision' ? (
        <div class="demarrage__bandeau carte demarrage__vision">
          <h2>Notre vision</h2>
          <p>Conduire chaque personne à Jésus-Christ, l'affermir dans la foi, et en faire un disciple qui prie, qui grandit dans la sainteté et qui annonce l'Évangile autour de lui.</p>
          <p class="ligne__desc">Prière · Bible · Enseignements · Évangélisation · Jeux bibliques</p>
          <button class="bouton bouton--plein" onClick={() => setEtape('accueil')}>Découvrir Yeshaya</button>
        </div>
      ) : premierLancement && (etape === 'accueil' || etape === 'politique') ? (
        <div class="demarrage__bandeau carte demarrage__politique">
          {miseAJour ? <h2>Notre politique de confidentialité a changé</h2> : <ul>{PROMESSES.map((p) => <li>{p}</li>)}</ul>}
          <p class="demarrage__accord">
            En {miseAJour ? 'continuant' : 'touchant Commencer'}, tu acceptes notre{' '}
            <button type="button" class="lien-texte" onClick={() => setPolitique(true)}>politique de confidentialité</button>.
            {' '}Les visites sont comptées sans nom ni identifiant ; tu peux l'arrêter dans les paramètres.
          </p>
          <div class="demarrage__choix">
            <button class="bouton bouton--plein" onClick={() => surCommencer()}>{miseAJour ? 'Continuer' : 'Commencer'}</button>
          </div>
        </div>
      ) : (
        <div class="demarrage__chargement" role="progressbar" aria-label="Chargement"><span /></div>
      )}
      {politique && (
        <div class="feuille-politique" role="dialog" aria-modal="true" aria-label="Politique de confidentialité">
          <div class="feuille-politique__corps">
            <div class="feuille-politique__tete">
              <h2>Politique de confidentialité</h2>
              <button class="bouton bouton--contour bouton--petit" onClick={() => setPolitique(false)}>Fermer</button>
            </div>
            <TextePolitique />
          </div>
        </div>
      )}
    </div>
  );
}

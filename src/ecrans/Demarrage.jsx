import { useState } from 'preact/hooks';
import { Embleme } from '../composants/Icone.jsx';
import { RESUME_POLITIQUE, TextePolitique } from './Confidentialite.jsx';

const PROMESSES = [
  '100 % gratuit',
  'Aucune publicité',
  'Aucun compte',
  'Votre journal et vos notes restent sur votre téléphone',
  'Fonctionne sans internet (la Bible et les images se téléchargent une seule fois)',
];

// Écran 1 : démarrage. Au premier lancement, affiche le bandeau des engagements et un bouton « Commencer ».
export function Demarrage({ premierLancement, surCommencer, miseAJour }) {
  const [etape, setEtape] = useState(miseAJour ? 'politique' : 'vision');   // vision → accueil → politique
  return (
    <div class="demarrage">
      <img class="demarrage__fond" src="/assets/lieux-bibliques/sentier-coucher-de-soleil.webp" alt="" />
      <div class="demarrage__voile" />
      <div class="demarrage__logo">
        <Embleme class="demarrage__embleme" />
        <h1 class="demarrage__nom">YESHAYA</h1>
        <p class="demarrage__slogan">« L'Éternel est salut »</p>
      </div>
      {premierLancement && etape === 'vision' ? (
        <div class="demarrage__bandeau carte demarrage__vision">
          <h2>Notre vision</h2>
          <p>Conduire chaque personne à Jésus-Christ, l'affermir dans la foi, et en faire un disciple qui prie, qui grandit dans la sainteté et qui annonce l'Évangile autour de lui.</p>
          <p class="ligne__desc">Prière · Bible · Enseignements · Évangélisation · Jeux bibliques</p>
          <button class="bouton bouton--plein" onClick={() => setEtape('accueil')}>Découvrir Yeshaya</button>
        </div>
      ) : premierLancement && etape === 'accueil' ? (
        <div class="demarrage__bandeau carte">
          <ul>
            {PROMESSES.map((p) => <li>{p}</li>)}
          </ul>
          <button class="bouton bouton--plein" onClick={() => setEtape('politique')}>Commencer</button>
        </div>
      ) : premierLancement && etape === 'politique' ? (
        <div class="demarrage__bandeau carte demarrage__politique">
          <h2>Confidentialité</h2>
          <ul>{RESUME_POLITIQUE.map((p) => <li>{p}</li>)}</ul>
          <details><summary>Lire la politique de confidentialité complète</summary><TextePolitique /></details>
          <p class="ligne__desc">Yeshaya compte, sans aucun nom ni identifiant, combien de personnes l'utilisent et quelles rubriques sont ouvertes, pour s'améliorer. Si tu préfères que ta visite ne soit pas comptée, tu peux l'arrêter dans Paramètres → Compter ma visite.</p>
          <div class="demarrage__choix">
            <button class="bouton bouton--plein" onClick={() => surCommencer()}>{miseAJour ? 'Continuer' : 'Commencer'}</button>
          </div>
        </div>
      ) : (
        <div class="demarrage__chargement" role="progressbar" aria-label="Chargement"><span /></div>
      )}
    </div>
  );
}

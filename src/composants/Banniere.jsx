import { Icone } from './Icone.jsx';
import { retour as revenir } from '../outils/routeur.js';

// Grande bannière photo avec le titre dessus : l'entrée visuelle de chaque rubrique.
// Avec « retour », le bouton retour est dans l'image (comme les maquettes 09 et 12).
export function Banniere({ image, titre, sous, bas = 'center', retour }) {
  return (
    <header class="banniere">
      <img src={image} alt="" style={{ objectPosition: 'center ' + bas }} />
      {retour !== undefined && <button class="nc-hero__retour" onClick={() => revenir(retour || undefined)} aria-label="Retour"><Icone nom="retour" taille={24} /></button>}
      <div class="banniere__texte"><h2>{titre}</h2>{sous && <p>{sous}</p>}</div>
    </header>
  );
}

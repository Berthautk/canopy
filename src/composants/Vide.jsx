import { Icone } from './Icone.jsx';

// Une page sans contenu : on dit pourquoi, et on propose une seule chose à faire.
export const Vide = ({ icone, titre, texte, lien, bouton, faire }) => (
  <section class="vide">
    <i class="carre carre--prune" aria-hidden="true"><Icone nom={icone} taille={30} /></i>
    <h2>{titre}</h2><p>{texte}</p>
    {bouton && (faire ? <button type="button" class="mq-bouton" onClick={faire}>{bouton}</button> : <a class="mq-bouton" href={'#/' + lien}>{bouton}</a>)}
  </section>);

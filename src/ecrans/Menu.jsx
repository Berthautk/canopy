import { useEffect } from 'preact/hooks';
import { Icone } from '../composants/Icone.jsx';
import { Avatar } from '../composants/Avatar.jsx';
import { useSignal } from '../outils/signal.js';
import { profil } from '../donnees/profil.js';
import { publications, chargerPublications, GENRES } from '../donnees/publications.js';

const Rang = ({ lien, icone, couleur, titre, texte }) => (
  <a class="mq-ligne mq-ligne--carre" href={'#/' + lien}><i class={'carre carre--' + couleur}><Icone nom={icone} taille={22} /></i>
    <span><b>{titre}</b>{texte && <small>{texte}</small>}</span><Icone nom="chevron" taille={22} /></a>);

// La page « Plus » (lot 3) : Mon espace, servir les autres, et l'application. Annonces et témoignages de l'équipe : seulement s'il y en a.
export function MenuPlus() {
  const p = useSignal(profil), pubs = useSignal(publications);
  useEffect(() => { chargerPublications(); }, []);
  const ily = (genre) => pubs.some((x) => x.genre === genre);
  return (
    <div class="page mq mn">
      <a class="mn-moi" href="#/plus"><Avatar taille={54} /><span><b>{p.prenom || 'Mon espace'}</b><small>{p.prenom ? 'Mon espace : journal, favoris, rappels' : 'Journal, favoris, rappels'}</small></span><Icone nom="chevron" taille={22} /></a>
      <h2 class="mn-titre">Servir les autres</h2>
      <nav class="mn-deux" aria-label="Servir les autres">
        <a class="mn-prune" href="#/accompagner"><em aria-hidden="true"><Icone nom="main-coeur" taille={104} trait={1.2} /></em><i><Icone nom="main-coeur" taille={26} /></i><b>Accompagner</b><small>Un nouveau converti, pas à pas</small></a>
        <a class="mn-orange" href="#/evangeliser"><em aria-hidden="true"><Icone nom="annonce" taille={104} trait={1.2} /></em><i><Icone nom="annonce" taille={26} /></i><b>Évangéliser</b><small>Annoncer Jésus simplement</small></a>
      </nav>
      <h2 class="mn-titre">Yeshaya</h2>
      <div class="mn-bloc">
        <Rang lien="jouer" icone="puzzle" couleur="vert" titre="Jeux bibliques" texte="Seul, en famille, en groupe" />
        <Rang lien="partager" icone="partager" couleur="rose" titre="Partager Yeshaya" texte="Envoyer l'application à un ami" />
        <Rang lien="parametres" icone="reglages" couleur="ardoise" titre="Réglages et aide" texte="Texte, voix, nous écrire" />
        {ily('annonce') && <Rang lien={GENRES.annonce.route} icone="annonce" couleur="orange" titre="Annonces" texte="Les nouvelles de l'équipe" />}
        {ily('temoignage') && <Rang lien={GENRES.temoignage.route} icone="radio" couleur="bleu" titre="Témoignages de l'équipe" texte="Des vies changées par Jésus" />}
      </div>
    </div>
  );
}

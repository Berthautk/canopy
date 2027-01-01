// La bannière de l'accueil, la même sur les quatre accueils : les annonces, les messages d'évangélisation, les témoignages, puis le reste.
// Elle défile doucement, s'arrête dès qu'on la touche, et se tourne avec le doigt. Une vidéo montre son image : rien ne se charge avant qu'on la touche.
import { useEffect, useState } from 'preact/hooks';
import { Icone } from '../composants/Icone.jsx';
import { Carrousel } from '../composants/Carrousel.jsx';
import { useSignal } from '../outils/signal.js';
import { leJour } from '../outils/jour.js';
import { sansPoint } from '../outils/typographie.js';
import { ENSEIGNEMENTS, ouvrirProgrammes, messageDeLAn } from '../donnees/contenu.js';
import { publications, chargerPublications, urlMedia, miniatureYouTube, GENRES } from '../donnees/publications.js';
import { leconDeLaSerie } from './Accueil.jsx';

// Les messages d'évangélisation, toujours présents (demande du responsable : ne pas les retirer).
const MESSAGES = [
  ['enseignement-premiere-chose-chretien-doit-savoir', "La première chose qu'un chrétien doit savoir", 'Jésus et la croix'],   // demande du responsable, 29 décembre 2026 : sans date de fin
  ['enseignement-nouvelle-naissance', 'Es-tu né de nouveau ?', 'Même Nicodème ne le savait pas'],
  ['enseignement-examine-toi', "Et si c'était cette nuit ?", 'Cinq lampes à vérifier avant minuit'],
];

function Carte({ lien, image, genre, titre, texte, video }) {
  return (
    <a class="ban" href={lien} draggable={false}>
      {image && <img src={image} alt="" loading="lazy" draggable={false} />}
      <span class="ban__texte"><small>{genre}</small><b>{titre}</b>{texte && <span>{texte}</span>}</span>
      <i class="ban__go" aria-hidden="true"><Icone nom={video ? 'lecture' : 'chevron'} taille={22} trait={2.6} /></i>
    </a>);
}
const dePublication = (p) => <Carte lien={`#/${GENRES[p.genre].route}/${p.id}`} genre={GENRES[p.genre].un} titre={p.titre} texte={p.sous_titre}
  image={p.images?.[0] ? urlMedia(p.images[0]) : p.video ? miniatureYouTube(p.video) : '/assets/photos/prier-colline-soleil.webp'} video={!!p.video} />;

export function BanniereAccueil() {
  useSignal(leJour); const liste = useSignal(publications), [, refaire] = useState(0);
  useEffect(() => { chargerPublications(); }, []);
  // À l'heure prévue (ou au retour sur l'application), un message programmé apparaît sans rien toucher.
  useEffect(() => {
    const f = () => { if (!document.hidden && ouvrirProgrammes()) refaire((n) => n + 1); };
    f(); const t = setInterval(f, 30000); document.addEventListener('visibilitychange', f);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', f); };
  }, []);
  const par = Object.fromEntries(ENSEIGNEMENTS.map((e) => [e.id, e])), an = messageDeLAn(), e = leconDeLaSerie(par), de = (g) => liste.filter((p) => p.genre === g).slice(0, 5).map(dePublication);
  const ens = (x) => '#/grandir/enseignement/' + x.id;
  // Le message de l'an ouvre la bannière la première semaine de janvier, puis il reprend sa place.
  const d = new Date(), tete = d.getMonth() === 0 && d.getDate() <= 7;
  const carteAn = an && <Carte lien={ens(an)} image={an.image} genre={an.serie} titre={sansPoint(an.titre)} texte="Bonne année !" />;
  const diapos = [
    tete && carteAn,
    ...de('annonce'),
    ...MESSAGES.map(([id, titre, texte]) => par[id] && <Carte lien={ens(par[id])} image={par[id].image} genre="Message" titre={titre} texte={texte} />),
    ...de('temoignage'),
    !tete && carteAn,
    e && e !== an && !MESSAGES.some(([id]) => id === e.id) && <Carte lien={ens(e)} image={e.image} genre="Enseignement du jour" titre={sansPoint(e.titre)} texte={e.lecture_minutes ? `${e.lecture_minutes} min` : null} />,
  ].filter(Boolean);
  return <Carrousel diapos={diapos} delai={7000} etiquette="Annonces, messages et témoignages" />;
}

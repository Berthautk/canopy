import { useEffect, useState } from 'preact/hooks';
import { Icone } from '../composants/Icone.jsx';
import { Vide } from '../composants/Vide.jsx';
import { useSignal } from '../outils/signal.js';
import { partager } from '../outils/partage.js';
import { publications, etatPublications, chargerPublications, urlMedia, miniatureYouTube, GENRES } from '../donnees/publications.js';

// Témoignages et annonces publiés par l'équipe de Yeshaya : vidéo YouTube (lue au toucher), audio, photos, texte.

// Texte simple : une ligne vide = un paragraphe, **gras**. Aucune balise n'est interprétée.
export function TexteSimple({ texte }) {
  if (!texte) return null;
  return texte.split(/\n{2,}/).map((para) => (
    <p>{para.split('\n').map((ligne, i) => [i > 0 && <br />, ...ligne.split(/(\*\*[^*]+\*\*)/).map((m) => (/^\*\*[^*]+\*\*$/.test(m) ? <b>{m.slice(2, -2)}</b> : m))])}</p>
  ));
}

// Vidéo YouTube légère : seule la miniature est chargée ; le lecteur s'ouvre quand on touche ▶ (comme DCCI et Vainqueur).
export function VideoYouTube({ id, titre }) {
  const [lancee, setLancee] = useState(false);
  if (lancee) return (
    <div class="pub-video">
      <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`} title={titre || 'Vidéo'}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerpolicy="strict-origin-when-cross-origin" />
    </div>
  );
  return (
    <button type="button" class="pub-video pub-video--miniature" onClick={() => setLancee(true)} aria-label={'Lire la vidéo : ' + (titre || '')}>
      <img src={miniatureYouTube(id)} alt="" loading="lazy" />
      <span class="pub-video__play"><Icone nom="lecture" taille={30} /></span>
    </button>
  );
}

function Photos({ ids }) {
  const [grande, setGrande] = useState(null);
  if (!ids?.length) return null;
  return (
    <>
      <div class={'pub-photos pub-photos--' + Math.min(ids.length, 3)}>
        {ids.map((id) => <button type="button" onClick={() => setGrande(id)} aria-label="Agrandir la photo"><img src={urlMedia(id)} alt="" loading="lazy" /></button>)}
      </div>
      {grande && <div class="pub-zoom" role="dialog" aria-label="Photo" onClick={() => setGrande(null)}>
        <img src={urlMedia(grande)} alt="" />
        <button type="button" class="pub-zoom__fermer" aria-label="Fermer"><Icone nom="fermer" /></button>
      </div>}
    </>
  );
}

const dateCourte = (d) => { try { return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); } catch { return ''; } };

// Une publication. `apercu` : affichée dans l'espace admin avant publication (sources locales possibles).
export function PublicationCarte({ p, entiere = false, apercu = false }) {
  const [ouverte, setOuverte] = useState(entiere);
  const long = (p.texte || '').length > 420;
  const g = GENRES[p.genre] || GENRES.temoignage;
  return (
    <article class={'carte pub' + (p.epingle ? ' pub--epingle' : '')}>
      <p class="pub__genre"><Icone nom={g.icone} taille={16} /> {g.un}{p.epingle ? ' · à la une' : ''}{p.date && !apercu ? ' · ' + dateCourte(p.date) : ''}</p>
      <h3 class="pub__titre">{p.titre || 'Sans titre'}</h3>
      {p.sous_titre && <p class="pub__sous">{p.sous_titre}</p>}
      {p.video && <VideoYouTube id={p.video} titre={p.titre} />}
      {p.audio && <audio class="pub-audio" controls preload="none" src={p.audioLocal || urlMedia(p.audio)} />}
      <Photos ids={p.images} />
      {p.texte && <div class={'pub__texte' + (long && !ouverte ? ' pub__texte--coupe' : '')}><TexteSimple texte={p.texte} /></div>}
      {long && !ouverte && <button type="button" class="bouton bouton--contour bouton--petit" onClick={() => setOuverte(true)}>Lire la suite</button>}
      <div class="pub__actions">
        {p.lien && <a class="bouton bouton--or bouton--petit" href={p.lien} target="_blank" rel="noopener noreferrer">{p.lien_texte || 'Ouvrir le lien'}</a>}
        {!apercu && <button type="button" class="bouton bouton--contour bouton--petit" onClick={() => partager({ titre: p.titre, texte: p.titre + (p.sous_titre ? ' · ' + p.sous_titre : ''), chemin: g.route + '/' + p.id })}><Icone nom="partager" taille={18} /> Partager</button>}
      </div>
    </article>
  );
}

// Page « Témoignages » ou « Annonces » (ou une seule publication, ouverte depuis un lien partagé).
export function Publications({ genre = 'temoignage', id }) {
  const liste = useSignal(publications), etat = useSignal(etatPublications);
  useEffect(() => { chargerPublications(); }, []);
  const g = GENRES[genre];
  if (id) {
    const p = liste.find((x) => String(x.id) === String(id));
    return (
      <div class="page pubs">
        {p ? <PublicationCarte p={p} entiere /> : <p class="ligne__desc pubs__vide">{etat.charge ? 'Chargement…' : 'Cette publication n\'est plus en ligne.'}</p>}
        <a class="bouton bouton--contour" style="width:100%;margin-top:14px" href={'#/' + g.route}>Voir tous les {g.titre.toLowerCase()}</a>
      </div>
    );
  }
  const miens = liste.filter((x) => x.genre === genre);
  return (
    <div class="page pubs">
      <p class="ligne__desc pubs__intro">{genre === 'temoignage' ? 'Des vies changées par Jésus : en vidéo, en audio ou par écrit.' : 'Les nouvelles et les rendez-vous de l\'équipe de Yeshaya.'}</p>
      {etat.erreur && miens.length > 0 && <p class="ligne__desc pubs__reseau">Pas de réseau : voici ce qui était déjà sur ton téléphone.</p>}
      {!miens.length && (etat.charge ? <p class="ligne__desc pubs__vide">Chargement…</p> : <Vide icone={genre === 'temoignage' ? 'temoignages' : 'annonces'}
        titre={genre === 'temoignage' ? 'Pas encore de témoignage' : 'Pas encore d\'annonce'} texte={genre === 'temoignage' ? "Quand l'équipe en publiera un, il s'affichera ici. Et toi, qu'est-ce que Dieu a fait dans ta vie ?" : "Quand l'équipe aura une nouvelle ou un rendez-vous à donner, tu le verras ici."}
        lien={genre === 'temoignage' ? 'evangeliser/temoignage' : 'accueil'} bouton={genre === 'temoignage' ? 'Écrire mon témoignage' : "Retour à l'accueil"} />)}
      {miens.map((p) => <PublicationCarte p={p} />)}
    </div>
  );
}

// Sur l'accueil : l'annonce à la une (ou la plus récente) et le dernier témoignage, seulement s'il y en a.
export function NouvellesAccueil() {
  const liste = useSignal(publications);
  useEffect(() => { chargerPublications(); }, []);
  const annonce = liste.find((x) => x.genre === 'annonce');
  const temoignage = liste.find((x) => x.genre === 'temoignage');
  if (!annonce && !temoignage) return null;
  const ligne = (p) => {
    const g = GENRES[p.genre];
    const vignette = p.video ? miniatureYouTube(p.video) : p.images?.[0] ? urlMedia(p.images[0]) : null;
    return (
      <a class="carte ligne pub-ligne" href={'#/' + g.route + '/' + p.id}>
        {vignette ? <span class="pub-ligne__image"><img src={vignette} alt="" loading="lazy" />{p.video && <Icone nom="lecture" taille={18} />}</span>
          : <span class="ligne__icone"><Icone nom={p.audio ? 'musique' : g.icone} /></span>}
        <span class="ligne__corps"><span class="ligne__desc pub-ligne__genre">{g.un}{p.video ? ' en vidéo' : p.audio ? ' à écouter' : ''}</span>
          <span class="ligne__titre" style="display:block">{p.titre}</span></span>
        <Icone nom="chevron" taille={20} />
      </a>
    );
  };
  return (
    <section class="nouvelles-accueil">
      {annonce && ligne(annonce)}
      {temoignage && ligne(temoignage)}
    </section>
  );
}

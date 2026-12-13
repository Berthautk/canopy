import { useState } from 'preact/hooks';
import { Banniere } from '../../composants/Banniere.jsx';
import { Fermable } from '../../composants/Fermable.jsx';
import { Icone } from '../../composants/Icone.jsx';
import { positionLecture } from '../../donnees/annotations.js';
import { PAR_CODE } from '../../bible/references.js';
import { useSignal } from '../../outils/signal.js';
import { aller } from '../../outils/routeur.js';
import { useBloc, PuceBloc, ChoixBloc } from './Blocs.jsx';
import { CartePlanJour } from './Plan.jsx';
import { PuceVersion, ChoixVersion } from './Versions.jsx';
import { versionActive, PAR_ID } from '../../bible/versions.js';
import { reglages } from '../../donnees/reglages.js';
import { meditationDuJour, SUJETS } from '../../donnees/contenu.js';

const CARTES = [
  ['bible/livres', 'Lire la Bible', 'Choisis un livre et commence ta lecture', 'bible', '/assets/objets-bibliques/bible-ouverte.webp'],
  ['bible/meditation', 'Méditation du jour', 'Un texte, des questions, un défi', 'soleil', '/assets/paysages/lever-soleil-collines.webp'],
  ['bible/recherche', 'Rechercher', 'Trouve vite un passage dans la Bible', 'recherche', '/assets/etude-biblique/loupe-et-carte.webp'],
  ['bible/plan', 'Plan en 1 an', 'Lis la Bible en 365 jours', 'calendrier', '/assets/objets-quotidien/calendrier.webp'],
];

// Écran 15 : accueil de la Bible.
export function BibleAccueil() {
  const pos = useSignal(positionLecture);
  const [q, setQ] = useState('');
  const [versions, setVersions] = useState(false);
  const [bloc, setBloc] = useBloc();
  const [choixBloc, setChoixBloc] = useState(false);
  useSignal(reglages);
  const chercher = (e) => { e.preventDefault(); if (q.trim()) aller('bible/recherche?q=' + encodeURIComponent(q.trim())); };

  return (
    <div class="page bible-accueil">
      <section class="bb-hero">
        <img src="/assets/photos/prier-femme-bible-matin.webp" alt="" />
        <div class="bb-hero__texte">
          <h1>Bible</h1>
          <p>Lis, médite, comprends et vis la Parole de Dieu.</p>
          <blockquote>« Le salut est auprès de l'Éternel : que ta bénédiction soit sur ton peuple ! » <b>Psaume 3:9</b></blockquote>
        </div>
      </section>
      <div class="bible-version-ligne"><PuceVersion onClick={() => setVersions(true)} /><span class="ligne__desc">{PAR_ID[versionActive()].nom} · touche pour changer de version</span></div>
      {versions && <ChoixVersion fermer={() => setVersions(false)} />}

      <form class="barre-recherche" onSubmit={chercher} role="search">
        <Icone nom="recherche" taille={20} />
        <input class="barre-recherche__champ" type="search" value={q} onInput={(e) => setQ(e.currentTarget.value)}
          placeholder="Mot ou référence (Jn 3 16)" aria-label="Rechercher dans la Bible" enterkeyhint="search" />
      </form>
      <PuceBloc bloc={bloc} onClick={() => setChoixBloc(true)} />
      {choixBloc && <ChoixBloc choisi={bloc.id} choisir={setBloc} fermer={() => setChoixBloc(false)} />}

      <CartePlanJour style="margin-top:12px" />
      {pos && (
        <Fermable cle="bible-lecture" date={pos.maj} enfants={
        <a class="carte reprendre" href={`#/bible/lire/${pos.code}/${pos.c}${pos.v ? '/' + pos.v : ''}`}>
          <span class="reprendre__icone"><Icone nom="lecture" taille={20} /></span>
          <span class="ligne__corps">
            <span class="ligne__desc" style="display:block">Reprendre ma lecture</span>
            <span class="ligne__titre">{PAR_CODE[pos.code].nom} {pos.c}{pos.v ? ', verset ' + pos.v : ''}</span>
          </span>
          <Icone nom="chevron" taille={20} />
        </a>} />
      )}

      <div class="bb-tuiles">
        {CARTES.map(([lien, titre, texte, icone, image]) => (
          <a class="bb-tuile" href={'#/' + lien}>
            <img src={image} alt="" loading="lazy" />
            <span class="bb-tuile__ic"><Icone nom={icone} taille={24} /></span>
            <b>{titre}</b><small>{texte}</small>
            <span class="bb-tuile__go"><Icone nom="chevron" taille={16} /></span>
          </a>))}
      </div>
      <div class="bb-entete"><h2 class="en-titre">Versets par thème</h2><a href="#/bible/sujets">Tout voir ›</a></div>
      <div class="bb-themes">
        {SUJETS.slice(0, 4).map((x) => <a href={'#/bible/sujets/' + x.id}><img src={x.image} alt="" loading="lazy" /><b>{x.titre}</b></a>)}
      </div>

      <div class="liste" style="margin-top:12px">
        <a class="carte ligne" href="#/bible/ressources">
          <img class="ligne__photo" src="/assets/etude-biblique/bible-surlignee.webp" alt="" loading="lazy" />
          <span class="ligne__corps"><span class="ligne__titre">Mes favoris, surlignages et notes</span></span>
          <Icone nom="chevron" taille={20} />
        </a>
        <a class="carte ligne" href="#/jouer">
          <img class="ligne__photo" src="/assets/photos/jouer-duel.webp" alt="" loading="lazy" />
          <span class="ligne__corps"><span class="ligne__titre" style="display:block">Jouer et apprendre la Bible</span><span class="ligne__desc">Quiz, défis et jeux bibliques, pour les petits et les grands.</span></span>
          <Icone nom="chevron" taille={20} />
        </a>
      </div>

    </div>
  );
}

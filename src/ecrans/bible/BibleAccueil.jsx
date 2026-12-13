import { useState } from 'preact/hooks';
import { Banniere } from '../../composants/Banniere.jsx';
import { Icone } from '../../composants/Icone.jsx';
import { positionLecture } from '../../donnees/annotations.js';
import { PAR_CODE } from '../../bible/references.js';
import { useSignal } from '../../outils/signal.js';
import { aller } from '../../outils/routeur.js';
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

// « Ma lecture en cours » (maquette 10) : le livre en cours, le chapitre, et où on en est dans le livre.
function LectureEnCours({ pos }) {
  const code = pos?.code || 'JHN';
  const livre = PAR_CODE[code];
  const c = pos?.c || 1;
  const nb = livre.chapitres.length;
  const pct = pos ? Math.round((c / nb) * 100) : 0;
  const lien = `#/bible/lire/${code}/${c}${pos?.v ? '/' + pos.v : ''}`;
  const nom = code === 'PSA' ? 'Psaume' : livre.nom;
  return (
    <section class="bb-encours">
      <h2 class="bb-encours__titre"><Icone nom="bible" taille={22} /> Ma lecture en cours</h2>
      <div class="bb-encours__corps">
        <a class="bb-encours__img" href={lien}><img src="/assets/paysages/arbre-coucher-de-soleil.webp" alt="" loading="lazy" /><b>{livre.nom}</b></a>
        <div class="bb-encours__info">
          <b>{nom} {c}{pos?.v ? ':' + pos.v : ''}</b>
          <div class="bb-encours__ligne"><div class="progression progression--fine"><span style={{ width: Math.max(pct, 2) + '%' }} /></div><i>{pct} %</i></div>
          <small>{pos ? `Chapitre ${c} sur ${nb}` : 'Commence par l\'Évangile de Jean'}</small>
        </div>
      </div>
      <a class="bb-encours__go" href={lien}><Icone nom="lecture" taille={20} /> {pos ? 'Continuer la lecture' : 'Commencer la lecture'}</a>
    </section>
  );
}

// Écran 15 : accueil de la Bible.
export function BibleAccueil() {
  const pos = useSignal(positionLecture);
  const [q, setQ] = useState('');
  const [versions, setVersions] = useState(false);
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

      <LectureEnCours pos={pos} />
      <CartePlanJour style="margin-top:12px" />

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

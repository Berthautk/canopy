import { useState } from 'preact/hooks';
import { Banniere } from '../../composants/Banniere.jsx';
import { Fermable } from '../../composants/Fermable.jsx';
import { Icone } from '../../composants/Icone.jsx';
import { positionLecture } from '../../donnees/annotations.js';
import { PAR_CODE } from '../../bible/references.js';
import { useSignal } from '../../outils/signal.js';
import { aller } from '../../outils/routeur.js';
import { CartePlanJour } from './Plan.jsx';
import { PuceVersion, ChoixVersion } from './Versions.jsx';
import { versionActive, PAR_ID } from '../../bible/versions.js';
import { reglages } from '../../donnees/reglages.js';
import { meditationDuJour } from '../../donnees/contenu.js';

const CARTES = [
  ['bible/livres', 'Lire la Bible', 'Tous les livres, chapitre par chapitre.', 'bible', '/assets/objets-bibliques/bible-ouverte.webp'],
  ['bible/plan', 'Plan 1 an', 'Lire toute la Bible en 365 jours.', 'calendrier', '/assets/objets-quotidien/calendrier.webp'],
  ['bible/meditation', 'Méditation du jour', 'Un texte, des questions, un défi, un verset à retenir.', 'soleil', '/assets/paysages/lever-soleil-collines.webp'],
  ['bible/sujets', 'Versets par sujet', 'Paix, peur, deuil, pardon, foi…', 'coeur', '/assets/symboles/mains-ouvertes-lumiere.webp'],
];

// Écran 15 : accueil de la Bible.
export function BibleAccueil() {
  const pos = useSignal(positionLecture);
  const [q, setQ] = useState('');
  const [versions, setVersions] = useState(false);
  useSignal(reglages);
  const chercher = (e) => { e.preventDefault(); if (q.trim()) aller('bible/recherche?q=' + encodeURIComponent(q.trim())); };

  return (
    <div class="page bible-accueil">
      <Banniere image="/assets/photos/banniere-bible.webp" titre="La Bible" sous={`${PAR_ID[versionActive()].nom} ${PAR_ID[versionActive()].annee} · à lire et à écouter, même sans internet`} />
      <div class="bible-version-ligne"><PuceVersion onClick={() => setVersions(true)} /><span class="ligne__desc">Touche pour changer de version de la Bible</span></div>
      {versions && <ChoixVersion fermer={() => setVersions(false)} />}

      <form class="barre-recherche" onSubmit={chercher} role="search">
        <Icone nom="recherche" taille={20} />
        <input class="barre-recherche__champ" type="search" value={q} onInput={(e) => setQ(e.currentTarget.value)}
          placeholder="Mot ou référence (Jn 3 16)" aria-label="Rechercher dans la Bible" enterkeyhint="search" />
      </form>

      {(() => { const m = meditationDuJour(new Date()); return m && (
        <a class="carte ligne" href="#/bible/meditation" style="margin-top:12px">
          <span class="ligne__icone"><Icone nom="ampoule" /></span>
          <span class="ligne__corps"><span class="ligne__titre" style="display:block">Méditation du jour</span><span class="ligne__desc">{m.reference}</span></span>
          <Icone nom="chevron" taille={20} />
        </a>); })()}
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

      <div class="grille-cartes">
        {CARTES.map(([lien, titre, texte, icone, image]) => (
          <a class="carte carte-image" href={'#/' + lien}>
            <img src={image} alt="" loading="lazy" />
            <span class="carte-image__corps">
              <span class="carte-image__icone"><Icone nom={icone} taille={18} /></span>
              <span class="carte-image__titre">{titre}</span>
              <span class="carte-image__texte">{texte}</span>
            </span>
          </a>
        ))}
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

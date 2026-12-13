import { useState, useEffect, useRef } from 'preact/hooks';
import { Icone, Embleme } from './Icone.jsx';
import { aller, retour, revenir, provenance, route } from '../outils/routeur.js';
import { Avatar } from './Avatar.jsx';
import { profil } from '../donnees/profil.js';
import { useSignal } from '../outils/signal.js';
import { reglages, modifierReglages } from '../donnees/reglages.js';
import { installation, installer } from '../outils/telephone.js';
import { aDuNouveau, dernierVu, pubsVues } from '../ecrans/Nouveautes.jsx';
import { publications, chargerPublications } from '../donnees/publications.js';
import { barreLecture } from './barreLecture.js';
import { journeeDejaFinie, faitsJour } from '../donnees/journee.js';

// Bandeau « Installer » sous l'en-tête, sur toutes les pages, tant que l'app n'est pas installée.
// Un toucher : la fenêtre d'installation du téléphone s'ouvre. Sinon, on montre comment faire.
function BandeauInstaller() {
  const i = useSignal(installation), r = useSignal(route); useSignal(faitsJour);
  const [cache, setCache] = useState(() => { try { return Date.now() - Number(localStorage.getItem('yeshaya:installer-cache') || 0) < 7 * 864e5; } catch { return false; } });
  if (i.installee || cache || !['accueil', 'plus'].includes(r.segments[0]) || r.segments[0] === 'telechargements') return null;
  if (r.segments[0] === 'accueil' && !journeeDejaFinie()) return null;   // proposé une fois la première journée finie
  const toucher = async () => { if (i.pret) { await installer(); } else aller('telechargements'); };
  return (
    <div class="bandeau-installer">
      <button class="bandeau-installer__btn" onClick={toucher}><Icone nom="telecharger" taille={18} /><span>Installer Yeshaya sur mon téléphone</span></button>
      <button class="bandeau-installer__fermer" aria-label="Masquer pendant une semaine"
        onClick={() => { setCache(true); try { localStorage.setItem('yeshaya:installer-cache', String(Date.now())); } catch {} }}><Icone nom="fermer" taille={16} /></button>
    </div>
  );
}

export function Logo() {
  return (
    <div class="logo">
      <Embleme class="logo__embleme" />
      <div>
        <div class="logo__nom">YESHAYA</div>
        <div class="logo__slogan">L'ÉTERNEL EST SALUT</div>
      </div>
    </div>
  );
}

// En-tête commun. `titre` ajoute la barre secondaire avec le bouton retour (écrans de détail).
export function Entete({ titre }) {
  useSignal(dernierVu); useSignal(pubsVues); useSignal(publications);
  useEffect(() => { chargerPublications(); }, []);
  const lecture = useSignal(barreLecture);
  // Hauteur réelle de l'en-tête (elle varie avec le bandeau « Installer » et le titre) : les barres collantes se placent dessous.
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const maj = () => document.documentElement.style.setProperty('--haut-entete', el.getBoundingClientRect().height + 'px');
    maj(); if (typeof ResizeObserver === 'undefined') return;
    const o = new ResizeObserver(maj); o.observe(el); return () => o.disconnect();
  }, []);
  return (
    <header class="entete" ref={ref}>
      <div class="entete__ligne">
        <a class="entete__btn entete__cloche" href="#/nouveautes" aria-label={aDuNouveau() ? 'Nouveautés : il y a du nouveau' : 'Nouveautés'}><Icone nom="cloche" />{aDuNouveau() && <i class="entete__pastille" aria-hidden="true" />}</a>
        <a class="entete__logo" href="#/accueil" aria-label="Yeshaya, accueil"><Logo /></a>
        <a class="entete__btn entete__profil" href="#/plus" aria-label="Mon espace"><Avatar taille={34} /></a>
      </div>
      <BandeauInstaller />
      {titre && lecture && (
        <div class="sous-titre sous-titre--lecture">
          <button class="entete__btn" onClick={() => retour()} aria-label="Retour"><Icone nom="retour" /></button>
          <button class="puce-version puce-version--haut" onClick={lecture.ouvrirVersions} aria-label={'Version de la Bible : ' + lecture.version + '. Changer de version'}>{lecture.version} <span aria-hidden="true">▾</span></button>
          <button class="selecteur selecteur--haut" onClick={lecture.ouvrirPassage} aria-label="Choisir un autre livre ou chapitre">{lecture.livre} {lecture.c} <span aria-hidden="true">▾</span></button>
          <button class="rond rond--haut" onClick={lecture.chercher} aria-label="Rechercher dans la Bible"><Icone nom="recherche" taille={20} /></button>
          <button class="rond rond--haut" disabled={!lecture.prec} onClick={lecture.allerPrec} aria-label="Chapitre précédent"><Icone nom="precedent" taille={20} /></button>
          <button class="rond rond--haut" disabled={!lecture.suiv} onClick={lecture.allerSuiv} aria-label="Chapitre suivant"><Icone nom="chevron" taille={20} /></button>
        </div>
      )}
      {titre && !lecture && (
        <div class="sous-titre">
          <button class="entete__btn" onClick={() => retour()} aria-label="Retour"><Icone nom="retour" /></button>
          <h1>{titre}</h1>
          <BoutonRevenir />
        </div>
      )}
    </header>
  );
}

// Bouton « Revenir » : visible dans la Bible quand on y est arrivé depuis une autre page (un verset dans une prière…).
export function BoutonRevenir() {
  const p = useSignal(provenance), r = useSignal(route);
  if (!p || !(r.segments[0] === 'bible' || r.segments[0] === 'montrer')) return null;
  return (
    <button class="revenir-pastille" onClick={revenir} aria-label={'Revenir à ' + (p.titre || 'la page précédente')}>
      <Icone nom="retour" taille={16} /><span>{p.titre || 'Revenir'}</span>
    </button>
  );
}

// Carte pour les sections qui arrivent dans les phases suivantes.
export function Bientot({ image, titre, texte }) {
  return (
    <div class="carte bientot">
      {image && <img src={image} alt="" loading="lazy" />}
      <span class="pastille pastille--or">Bientôt disponible</span>
      <h2 style="font-size:1.15rem">{titre}</h2>
      <p>{texte}</p>
    </div>
  );
}

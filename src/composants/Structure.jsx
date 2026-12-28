import { useState, useEffect, useRef } from 'preact/hooks';
import { Icone, Embleme } from './Icone.jsx';
import { aller, retour, revenir, provenance, route } from '../outils/routeur.js';
import { Avatar } from './Avatar.jsx';
import { profil } from '../donnees/profil.js';
import { useSignal } from '../outils/signal.js';
import { reglages, modifierReglages } from '../donnees/reglages.js';
import { installation, installer } from '../outils/telephone.js';
import { aDuNouveau, nombreNouveau, dernierVu, pubsVues } from '../ecrans/Nouveautes.jsx';
import { publications, chargerPublications } from '../donnees/publications.js';
import { barreLecture } from './barreLecture.js';
import { RUBRIQUES, ouvrirRoute } from './Navigation.jsx';
import { journeeDejaFinie, faitsJour } from '../donnees/journee.js';
import { voix, pauseVoix, reprendreVoix, arreterVoix, sauterVoix, vitesseVoix, VITESSES_VOIX } from '../audio/voix.js';
import { sommeil, programmerSommeil, annulerSommeil, minutesRestantes } from '../audio/sommeil.js';

// Lecteur de la Bible : quand la voix lit le chapitre, il prend la place de la bande du haut.
function LecteurBible({ lecture }) {
  const v = useSignal(voix), rg = useSignal(reglages), so = useSignal(sommeil);
  const [menu, setMenu] = useState(false);
  const sommeilActif = !!(so.fin || so.finChapitre);
  const iv = VITESSES_VOIX.indexOf(v.vitesse);
  return (
    <div class="sous-titre sous-titre--lecture sous-titre--lecteur" role="group" aria-label="Lecture à voix haute">
      <button class={'rond rond--haut rond--plat' + (sommeilActif ? ' lecteur-bible__reglages--sommeil' : '')} onClick={() => setMenu(!menu)} aria-label={"Options d'écoute" + (sommeilActif ? ' (minuterie de sommeil active)' : '')} aria-expanded={menu}><Icone nom="reglages" taille={18} /></button>
      <button class="rond rond--haut rond--plat" onClick={() => sauterVoix(-1)} aria-label="Verset précédent"><Icone nom="precedent" taille={20} /></button>
      <button class="lecteur-bible__jouer" onClick={v.lecture ? pauseVoix : reprendreVoix} aria-label={v.lecture ? 'Pause' : 'Reprendre'}><Icone nom={v.lecture ? 'pause' : 'lecture'} taille={22} /></button>
      <button class="rond rond--haut rond--plat" onClick={() => sauterVoix(1)} aria-label="Verset suivant"><Icone nom="chevron" taille={20} /></button>
      <button class="lecteur-bible__ref" onClick={() => lecture.montrerVerset(v.index)} aria-label="Voir le verset lu">{v.attente > 0 ? `Pause ${v.attente} s` : lecture.refVoix(v.index)}</button>
      <button class="lecteur-bible__vitesse" onClick={() => vitesseVoix(VITESSES_VOIX[(iv + 1) % VITESSES_VOIX.length])} aria-label={'Vitesse de la voix : ' + v.vitesse + '. Changer'}>{String(v.vitesse).replace('.', ',')}×</button>
      <button class="rond rond--haut rond--plat" onClick={() => { setMenu(false); arreterVoix(); }} aria-label="Arrêter la lecture"><Icone nom="fermer" taille={18} /></button>
      {menu && (
        <div class="lecteur-bible__menu" role="dialog" aria-label="Options d'écoute">
          <button class={'puce' + (rg.enchainerBible !== false ? ' puce--active' : '')} aria-pressed={rg.enchainerBible !== false} onClick={() => modifierReglages({ enchainerBible: rg.enchainerBible === false })}>Enchaîner les chapitres : {rg.enchainerBible !== false ? 'oui' : 'non'}</button>
          <button class={'puce' + (rg.boucleBible ? ' puce--active' : '')} aria-pressed={!!rg.boucleBible} onClick={() => modifierReglages({ boucleBible: !rg.boucleBible })}>Relire en boucle : {rg.boucleBible ? 'oui' : 'non'}</button>
          <p class="lecteur-bible__sous">Minuterie de sommeil : {so.fin ? `arrêt dans ${minutesRestantes(so)} min` : so.finChapitre ? 'arrêt à la fin du chapitre' : 'non'}</p>
          <div class="lecteur-bible__puces" role="group" aria-label="Minuterie de sommeil">
            {[[15, '15 min'], [30, '30 min'], [60, '1 h'], ['chapitre', 'Fin du chapitre']].map(([m, lib]) => (
              <button class="puce" onClick={() => { programmerSommeil(m); setMenu(false); }}>{lib}</button>))}
            {sommeilActif && <button class="puce puce--active" onClick={annulerSommeil}>Annuler</button>}
          </div>
          {v.muet && <p class="ligne__desc" style="margin:4px 0 0">Ce téléphone n'a pas de voix de lecture : le texte se colore à ton rythme.</p>}
          {v.aucuneVoixFr && !v.muet && <p class="ligne__desc" style="margin:4px 0 0">Aucune voix française : installe-la dans les réglages du téléphone (« Synthèse vocale »).</p>}
        </div>
      )}
    </div>
  );
}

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
        <img class="logo__nom" src="/icons/yeshaya-nom-blanc.svg" alt="Yeshaya" width="556" height="98" />
        <div class="logo__slogan">L'Éternel est salut</div>
      </div>
    </div>
  );
}

// La courbe jaune sous l'en-tête, sur les écrans des onglets (les écrans de détail ont un trait jaune droit).
const Courbe = () => (
  <svg class="entete__courbe" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs><linearGradient id="entete-degrade" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="var(--bleu-vif)" /><stop offset="1" stop-color="var(--bleu-vif-2)" /></linearGradient></defs>
    <path d="M0 0V18Q50 182 100 18V0Z" fill="var(--courbe)" /><path d="M0 0Q50 164 100 0Z" fill="url(#entete-degrade)" />
  </svg>
);

// En-tête commun. `titre` ajoute la barre secondaire avec le bouton retour (écrans de détail).
export function Entete({ titre }) {
  useSignal(dernierVu); useSignal(pubsVues); useSignal(publications);
  useEffect(() => { chargerPublications(); }, []);
  const lecture = useSignal(barreLecture), vx = useSignal(voix);
  const lecteur = lecture && vx.id === lecture.idVoix;
  const [menuBible, setMenuBible] = useState(false);
  useEffect(() => setMenuBible(false), [lecture && lecture.livre, lecture && lecture.c]);
  // Hauteur réelle de l'en-tête (elle varie avec le bandeau « Installer » et le titre) : les barres collantes se placent dessous.
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const maj = () => document.documentElement.style.setProperty('--haut-entete', el.getBoundingClientRect().height + 'px');
    maj(); if (typeof ResizeObserver === 'undefined') return;
    const o = new ResizeObserver(maj); o.observe(el); return () => o.disconnect();
  }, []);
  return (
    <header class={'entete' + (titre && lecture ? ' entete--lecture' : '')} ref={ref}>
      <div class="entete__ligne">
        <a class="entete__btn entete__cloche" href="#/nouveautes" aria-label={aDuNouveau() ? 'Nouveautés : il y a du nouveau' : 'Nouveautés'}><Icone nom="cloche" />{aDuNouveau() && <i class="entete__pastille" aria-hidden="true">{Math.min(nombreNouveau(), 9) || ''}{nombreNouveau() > 9 ? '+' : ''}</i>}</a>
        <a class="entete__logo" href="#/accueil" aria-label="Yeshaya, accueil"><Logo /></a>
        <a class="entete__btn entete__profil" href="#/plus" aria-label="Mon espace"><Avatar taille={34} /></a>
      </div>
      {!titre && <Courbe />}
      {titre && lecteur && <LecteurBible lecture={lecture} />}
      {titre && lecture && !lecteur && (
        <div class="sous-titre sous-titre--lecture" style="position:relative">
          <button class="entete__btn" onClick={() => retour()} aria-label="Retour"><Icone nom="retour" /></button>
          <button class="puce-version puce-version--haut" onClick={lecture.ouvrirVersions} aria-label={'Version de la Bible : ' + lecture.version + '. Changer de version'}>{lecture.version} <span aria-hidden="true">▾</span></button>
          <button class="selecteur selecteur--haut" onClick={lecture.ouvrirPassage} aria-label="Choisir un autre livre ou chapitre">{lecture.livre} {lecture.c} <span aria-hidden="true">▾</span></button>
          {lecture.ecoute && <button class="rond rond--haut" onClick={lecture.ecouter} aria-label="Écouter ce chapitre"><Icone nom="son" taille={20} /></button>}
          <button class="rond rond--haut" disabled={!lecture.prec} onClick={lecture.allerPrec} aria-label="Chapitre précédent"><Icone nom="precedent" taille={20} /></button>
          <button class="rond rond--haut" disabled={!lecture.suiv} onClick={lecture.allerSuiv} aria-label="Chapitre suivant"><Icone nom="chevron" taille={20} /></button>
          <button class="rond rond--haut rond--plat" onClick={() => setMenuBible(!menuBible)} aria-label="Plus : rechercher, versets par sujet, favoris…" aria-expanded={menuBible}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5h.01M12 12h.01M12 19h.01" /></svg></button>
          {menuBible && (
            <div class="menu-bible" role="menu" aria-label="Bible">
              {RUBRIQUES.bible.subs.map((x) => (
                <button role="menuitem" onClick={() => { setMenuBible(false); ouvrirRoute(x[4]); }}><Icone nom={x[2]} taille={20} /><span>{x[0] === 'lire' ? 'Tous les livres' : x[1]}</span></button>
              ))}
            </div>
          )}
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

// Fiche de suivi ⇄ Bible : un bouton flottant pour basculer entre les deux sans rien perdre.
// Sur la fiche : « Bible » ouvre la lecture là où on l'avait laissée. Dans la Bible : « Revenir à la fiche » ramène au même endroit.
export function BasculeFicheBible() {
  const p = useSignal(provenance), r = useSignal(route);
  const surFiche = r.segments[0] === 'accompagner' && r.segments[1] === 'pas' && r.params.imprimer !== 'vierge';
  const dansBible = (r.segments[0] === 'bible' || r.segments[0] === 'montrer') && p && /^#\/accompagner\/pas\//.test(p.hash);
  if (surFiche) return (
    <button class="bascule-fiche" onClick={() => { location.hash = '#/bible/lire'; }} aria-label="Ouvrir la Bible (la fiche reste ouverte)">
      <Icone nom="bible" taille={20} /><span>Bible</span>
    </button>);
  if (dansBible) return (
    <button class="bascule-fiche bascule-fiche--retour" onClick={revenir} aria-label={'Revenir à la fiche ' + (p.titre || '')}>
      <Icone nom="retour" taille={18} /><span>Revenir à la fiche{p.titre ? ' : ' + p.titre : ''}</span>
    </button>);
  return null;
}

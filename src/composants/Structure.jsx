import { useState, useEffect, useRef } from 'preact/hooks';
import { Icone } from './Icone.jsx';
import { retour, revenir, provenance, route } from '../outils/routeur.js';
import { useSignal } from '../outils/signal.js';
import { reglages, modifierReglages } from '../donnees/reglages.js';
import { nonLus } from '../donnees/messages.js';
import { aDuNouveau, dernierVu, pubsVues } from '../ecrans/Nouveautes.jsx';
import { publications, chargerPublications } from '../donnees/publications.js';
import { voix, pauseVoix, reprendreVoix, sauterVoix, vitesseVoix, VITESSES_VOIX } from '../audio/voix.js';
import { sommeil, programmerSommeil, annulerSommeil, minutesRestantes } from '../audio/sommeil.js';

// Lecteur de la Bible : pendant l'écoute, il se tient sous la Bible ouverte.
export function LecteurBible({ lecture }) {
  const v = useSignal(voix), rg = useSignal(reglages), so = useSignal(sommeil);
  const [menu, setMenu] = useState(false);
  const sommeilActif = !!(so.fin || so.finChapitre);
  const iv = VITESSES_VOIX.indexOf(v.vitesse);
  return (
    <div class="lecteur-bible" role="group" aria-label="Lecture à voix haute">
      <button class={'rond rond--haut rond--plat' + (sommeilActif ? ' lecteur-bible__reglages--sommeil' : '')} onClick={() => setMenu(!menu)} aria-label={"Options d'écoute" + (sommeilActif ? ' (minuterie de sommeil active)' : '')} aria-expanded={menu}><Icone nom="reglages" taille={18} /></button>
      {lecture.active && !lecture.finie ? <>
      <button class="rond rond--haut rond--plat" onClick={() => sauterVoix(-1)} aria-label="Verset précédent"><Icone nom="precedent" taille={20} /></button>
      <button class="lecteur-bible__jouer" onClick={v.lecture ? pauseVoix : reprendreVoix} aria-label={v.lecture ? 'Pause' : 'Reprendre'}><Icone nom={v.lecture ? 'pause' : 'lecture'} taille={22} /></button>
      <button class="rond rond--haut rond--plat" onClick={() => sauterVoix(1)} aria-label="Verset suivant"><Icone nom="chevron" taille={20} /></button>
      <button class="lecteur-bible__ref" onClick={() => lecture.montrerVerset(v.index)} aria-label="Voir le verset lu">{v.attente > 0 ? `Pause ${v.attente} s` : lecture.refVoix(v.index)}</button>
      <button class="lecteur-bible__vitesse" onClick={() => vitesseVoix(VITESSES_VOIX[(iv + 1) % VITESSES_VOIX.length])} aria-label={'Vitesse de la voix : ' + v.vitesse + '. Changer'}>{String(v.vitesse).replace('.', ',')}×</button>
      </> : <>
        <button class="lecteur-bible__page" onClick={lecture.ecouter}><Icone nom={lecture.finie ? 'rejouer' : 'son'} taille={20} /> {lecture.finie ? 'Réécouter' : 'Écouter cette page'}</button>
        {lecture.finie && <button class="lecteur-bible__suite halo" onClick={lecture.suivant}>Suivant <Icone nom="chevron" taille={18} /></button>}
        {lecture.finie && <span class="lb-cache" role="status">Page écoutée</span>}
      </>}
      <button class="rond rond--haut rond--plat" onClick={() => { setMenu(false); lecture.fermer(); }} aria-label="Arrêter la lecture"><Icone nom="fermer" taille={18} /></button>
      {menu && (
        <div class="lecteur-bible__menu" role="dialog" aria-label="Options d'écoute">
          <button type="button" class="lect-continue__menu" role="switch" aria-checked={!!rg.lectureContinue} onClick={() => modifierReglages({ lectureContinue: !rg.lectureContinue, boucleBible: false })}><Icone nom="enchainer" taille={21} /><b>Lecture continue<small>La page tourne avec la voix</small></b><i aria-hidden="true" /></button>
          <button class={'puce' + (rg.boucleBible ? ' puce--active' : '')} aria-pressed={!!rg.boucleBible} onClick={() => modifierReglages({ boucleBible: !rg.boucleBible, lectureContinue: rg.boucleBible ? rg.lectureContinue : false })}>Relire la page en boucle : {rg.boucleBible ? 'oui' : 'non'}</button>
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

// La cloche des nouveautés, avec leur nombre.
export function Cloche({ taille = 21 }) {
  useSignal(dernierVu); useSignal(pubsVues); useSignal(publications); useSignal(nonLus);
  useEffect(() => { chargerPublications(); }, []);
  const neuf = aDuNouveau();
  return (
    <a class="entete__rond entete__cloche" href="#/nouveautes" aria-label={neuf ? 'Nouveautés : il y a du nouveau' : 'Nouveautés'}><Icone nom="cloche" taille={taille} />
      {neuf && <i class="entete__pastille" aria-hidden="true" />}</a>);
}

// En-tête des pages : « onglet » donne un grand titre (la cloche est seulement sur l'accueil) ; « titre » donne le bouton retour et le nom de la page (écrans de détail).
// L'accueil et les pages dont le titre est posé sur une photo n'ont pas d'en-tête.
// « outils » : les boutons ronds à droite du grand titre, [route, icône, libellé].
export function Entete({ titre, onglet, outils, droite }) {
  const genre = onglet ? 'onglet' : titre ? 'detail' : '';
  // Hauteur réelle de l'en-tête : les barres collantes se placent dessous.
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current, poser = (h) => document.documentElement.style.setProperty('--haut-entete', h + 'px');
    if (!el) { poser(0); return; }
    const maj = () => poser(el.getBoundingClientRect().height);
    maj(); if (typeof ResizeObserver === 'undefined') return;
    const o = new ResizeObserver(maj); o.observe(el); return () => o.disconnect();
  }, [genre]);
  if (!genre) return null;
  return (
    <header class={'entete entete--' + genre} ref={ref}>
      {genre === 'onglet' && <div class="entete__onglet"><h1>{onglet}</h1>
        {outils && <div class="entete__outils">{outils.map(([l, ic, t]) => typeof l === 'function' ? <button type="button" class="entete__rond" onClick={l} aria-label={t}><Icone nom={ic} taille={22} trait={2.1} /></button> : <a class="entete__rond" href={'#/' + l} aria-label={t}><Icone nom={ic} taille={22} trait={2.1} /></a>)}</div>}</div>}
      {genre === 'detail' && (
        <div class="entete__detail">
          <button class="entete__rond" onClick={() => retour()} aria-label="Retour"><Icone nom="retour" taille={21} trait={2.3} /></button>
          <h1>{titre}</h1>
          <BoutonRevenir />{droite}
        </div>)}
    </header>
  );
}

// Bouton « Revenir » : visible dans la Bible quand on y est arrivé depuis une autre page (un verset dans une prière…).
export function BoutonRevenir() {
  const p = useSignal(provenance), r = useSignal(route);
  if (!p || !(r.segments[0] === 'bible' || r.segments[0] === 'montrer') || ['meditation', 'chemin'].includes(r.segments[1])) return null;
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
  const dansBible = ((r.segments[0] === 'bible' && r.segments[1] !== 'lire') || r.segments[0] === 'montrer') && p && /^#\/accompagner\/pas\//.test(p.hash);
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

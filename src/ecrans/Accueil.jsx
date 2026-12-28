import { jourTexte, jourNumero, leJour } from '../outils/jour.js';
import { AccueilNC } from '../composants/ProgrammeNC.jsx';
import { Pastilles } from '../composants/Assiduite.jsx';
import { chargerEtats } from '../donnees/assiduite.js';
import { lireDisciples } from '../donnees/carnet.js';
import { programmeActif } from '../donnees/programme.js';
import { publications, chargerPublications, urlMedia, miniatureYouTube, GENRES } from '../donnees/publications.js';
import { faitsJour, cocherPas, pasDuJour, noterJourneeFinie } from '../donnees/journee.js';
import { useEffect, useRef, useState } from 'preact/hooks';
import MOTS from '../../content/series/mots-accueil.json';
import MOTS_SOIR from '../../content/series/mots-accueil-soir.json';
import { lireProgres } from '../composants/PileCartes.jsx';
import { activites, enCours, lienRetire } from '../donnees/activites.js';
import { RappelRetraite } from './priere/Retraite.jsx';
import { CarteCouple } from './priere/Couple.jsx';
import { RappelJeune } from './priere/Jeune.jsx';
import { lienDisciple, actualiserDisciple } from '../donnees/suivi.js';
import { rendezVousAVenir, quand, dateDe, telechargerAgenda, rappelerSiProche, rappelsPossibles, rappelsEtat, autoriserRappels } from '../donnees/rendezVous.js';
import { Icone, Vignette } from '../composants/Icone.jsx';
import { Carrousel, Diapo } from '../composants/Carrousel.jsx';
import { ReprendreLecture, lectureAReprendre } from './bible/ReprendreLecture.jsx';
import { positionLecture, lectureFermee } from '../donnees/annotations.js';
import { ENSEIGNEMENTS, NIVEAUX, DECOUVRIR_JESUS, DJ_FONDUS, ouvrirProgrammes, messageDeLAn } from '../donnees/contenu.js';
import { themeDuJour, numeroDuJour, dateLongue, ficheDuJour, suffixeTour } from '../donnees/priereDuJour.js';
import { parcours } from '../donnees/priere.js';
import { lectures } from '../donnees/lectures.js';
import { profil } from '../donnees/profil.js';
import { ouEnEsTu, repondre, REPONSES } from '../donnees/ouEnEsTu.js';
import { usePassage } from '../composants/Verset.jsx';
import { ouvrirPlus } from '../composants/Navigation.jsx';
import { aller } from '../outils/routeur.js';
import { derniereEcoute, jouer, formatTemps, lecteur } from '../audio/lecteur.js';
import { useSignal } from '../outils/signal.js';

// Un enseignement par niveau (Fondations, Maturité 1 à 5), qui change chaque jour et défile toutes les 6 secondes.
export function BanniereNiveaux() {
  const jour = jourNumero(), par = Object.fromEntries(ENSEIGNEMENTS.map((e) => [e.id, e]));
  // Les séries suivies (bouton « Suivi » dans un enseignement) passent en premier.
  let suivies = []; try { suivies = JSON.parse(localStorage.getItem('yeshaya:series-suivies') || '[]'); } catch {}
  const niveaux = [...NIVEAUX].sort((a, b) => (suivies.includes(b.id) ? 1 : 0) - (suivies.includes(a.id) ? 1 : 0));
  const diapos = niveaux.map((n) => {
    const k = NIVEAUX.indexOf(n);
    const liste = (n.enseignements || []).map((id) => par[id]).filter((e) => e && e.image);
    if (!liste.length) return null;
    const e = liste[(jour + k * 7) % liste.length];
    return <Diapo lien={'#/grandir/enseignement/' + e.id} image={e.image} etiquette="Enseignement du jour" badge={n.nom} titre={e.titre} texte={e.lecture_minutes ? 'Lecture : ' + e.lecture_minutes + ' min · ' + n.nom : n.nom} />;
  }).filter(Boolean);
  if (diapos.length < 2) return null;
  return <Carrousel diapos={diapos} delai={6000} etiquette="Enseignements du jour" />;
}

// Les deux vitrines de Yeshaya, toujours sur l'accueil (demande du responsable : ne pas les retirer) : naître de nouveau, et s'examiner.
const VITRINES = [
  ['enseignement-nouvelle-naissance', 'Es-tu né de nouveau ?', 'Même Nicodème ne le savait pas'],
  ['enseignement-examine-toi', 'Et si c\'était cette nuit ?', 'Cinq lampes à vérifier avant minuit'],
];

// Sur l'accueil, une bannière qui défile : les deux vitrines, puis l'enseignement du jour. Celui-ci est pris dans une série suivie si la personne en suit une, sinon dans son niveau.
function Vitrines() {
  // À l'heure prévue (ou au retour sur l'application), un message programmé apparaît sans rien toucher.
  const [, refaire] = useState(0);
  useEffect(() => {
    const f = () => { if (!document.hidden && ouvrirProgrammes()) refaire((n) => n + 1); };
    f(); const t = setInterval(f, 30000); document.addEventListener('visibilitychange', f);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', f); };
  }, []);
  const jour = jourNumero(), par = Object.fromEntries(ENSEIGNEMENTS.map((e) => [e.id, e]));
  let suivies = [], niv = 'fondations';
  try { suivies = JSON.parse(localStorage.getItem('yeshaya:series-suivies') || '[]'); niv = localStorage.getItem('yeshaya:niveau-grandir') || niv; } catch { /* stockage indisponible */ }
  const n = NIVEAUX.find((x) => suivies.includes(x.id)) || NIVEAUX.find((x) => x.id === niv) || NIVEAUX[0];
  const liste = (n?.enseignements || []).map((id) => par[id]).filter((e) => e && e.image);
  const e = liste.length ? liste[(jour + NIVEAUX.indexOf(n) * 7) % liste.length] : null;
  const diapos = VITRINES.map(([id, badge, texte]) => par[id] && <Diapo lien={'#/grandir/enseignement/' + id} image={par[id].image} badge={badge} titre={par[id].titre} texte={texte} />);
  const an = messageDeLAn();
  if (an) diapos.unshift(<Diapo lien={'#/grandir/enseignement/' + an.id} image={an.image} badge={an.serie} titre={an.titre} texte={`Bonne année ! Lecture : ${an.lecture_minutes} min`} />);
  if (e && e !== an && !VITRINES.some(([id]) => id === e.id)) diapos.push(<Diapo lien={'#/grandir/enseignement/' + e.id} image={e.image} badge={'Enseignement du jour · ' + n.nom} titre={e.titre} texte={e.lecture_minutes ? 'Lecture : ' + e.lecture_minutes + ' min' : null} />);
  return (
    <section class="mq-vitrines" aria-label="À écouter aujourd'hui">
      <Entete titre="À écouter aujourd'hui" lien="#/grandir" suite="Tous les niveaux" />
      <Carrousel diapos={diapos.filter(Boolean)} delai={6000} etiquette="À écouter aujourd'hui" />
    </section>
  );
}

const Entete = ({ titre, lien, suite, surClic }) => (
  <div class="mq-equipe__entete"><h2 class="mq-titre">{titre}</h2>{lien ? <a href={lien}>{suite} ›</a> : surClic ? <button type="button" onClick={surClic}>{suite} ›</button> : null}</div>
);

// Une seule carte : la meilleure prochaine étape pour cette personne, choisie selon ce qu'elle a déjà commencé.
// ---------- Accueil, d'après la maquette « Ma journée avec Dieu » ----------
// Le mot d'accueil change chaque jour à minuit (heure du téléphone) : le message, la photo et les couleurs.
// Les messages sont des bénédictions écrites ici, sans citation inventée.
// Les photos viennent de la bibliothèque de l'application (position = ce qu'on garde du cadre, pour montrer le visage).
const PHOTOS = [
  ['maquette/h-accueil', '78% center'], ['maquette/h-veille-femme', '60% 30%'], ['maquette/h-priere-homme', '8% center'], ['maquette/h-seance', '65% 30%'], ['maquette/h-fin', '70% 25%'],
  ['photos/prier-colline-soleil', 'center 35%'], ['photos/prier-femme-bible-matin', 'center 25%'], ['photos/prier-mere-ainee', 'center 30%'], ['photos/plus-lecture-banc', 'center 30%'],
  ['photos/bible-ouverte-table', 'center 45%'], ['photos/bible-enfant-lit', 'center 35%'], ['photos/bible-vieil-homme', 'center 30%'], ['photos/fardeau-paix-retrouvee', 'center 30%'],
  ['photos/prier-famille-repas', 'center 35%'], ['photos/plus-bible-cahier', 'center 50%'], ['photos/grandir-notes-lampe', 'center 35%'], ['photos/grandir-groupe-manguier', 'center 40%'],
  ['photos/grandir-pasteur-enseigne', 'center 40%'], ['priere/femme-en-priere', 'center 25%'], ['priere/mains-levees', 'center 30%'], ['priere/priere-en-famille', 'center 35%'],
  ['priere/priere-en-groupe', 'center 35%'],
];
// Cinq palettes : le fond est toujours uni à gauche (là où est le texte), clair avec texte sombre ou foncé avec texte blanc.
const PALETTES = [
  { clair: true, fond: 'linear-gradient(120deg,#FBF3E1 0%,#F3DDB0 60%,#E2B977 100%)', texte: '#14213A', corps: '#14213A', trait: '#96722A' },
  { fond: 'linear-gradient(120deg,#1B2D50 0%,#22375F 55%,#2D4675 100%)', texte: '#FFFFFF', corps: '#ECE9E0', trait: '#D9B160' },
  { clair: true, fond: 'linear-gradient(120deg,#F8F4EA 0%,#EADFC8 60%,#D5C19A 100%)', texte: '#14213A', corps: '#14213A', trait: '#96722A' },
  { fond: 'linear-gradient(120deg,#14213A 0%,#1B2D50 60%,#3A3A4C 100%)', texte: '#FFFFFF', corps: '#ECE9E0', trait: '#D9B160' },
  { clair: true, fond: 'linear-gradient(120deg,#FAF0E4 0%,#EFD5B8 60%,#DCAE84 100%)', texte: '#14213A', corps: '#14213A', trait: '#96722A' },
];
const jourLocal = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
function Salut() {
  const prenom = useSignal(profil).prenom || useSignal(lienDisciple)?.prenom;
  const [jour, setJour] = useState(jourLocal);
  // À minuit pile, le mot change, même si l'application est restée ouverte ; et au retour sur l'application.
  useEffect(() => {
    let t;
    const programmer = () => { const n = new Date(); const minuit = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 1); t = setTimeout(() => { setJour(jourLocal()); programmer(); }, minuit - n); };
    const retour = () => { if (!document.hidden) setJour(jourLocal()); };
    programmer(); document.addEventListener('visibilitychange', retour);
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', retour); };
  }, []);
  const h = new Date().getHours(), soir = h >= 18 || h < 4, premiere = useSignal(ouEnEsTu) === 'question';
  // Après midi, on ne dit plus « Commence ta journée » ni « Bonne journée ».
  const mots = soir ? MOTS_SOIR : h >= 12 ? MOTS.filter((m) => !/^(Commence|Bonne) /.test(m)) : MOTS;
  const [img, pos] = PHOTOS[jour % PHOTOS.length], f = PALETTES[jour % PALETTES.length], mot = premiere ? 'Yeshaya t\'aide à marcher avec Jésus, un jour à la fois.' : mots[jour % mots.length];
  const bonjour = premiere ? 'Bienvenue' : soir ? 'Bonsoir' : h >= 12 ? 'Bon après-midi' : 'Bonjour';
  return (
    <section class={'mq-salut' + (f.clair ? ' mq-salut--clair' : '')} style={{ '--salut-fond': f.fond, '--salut-texte': f.texte, '--salut-corps': f.corps, '--salut-trait': f.trait }}>
      <img class="mq-salut__photo" src={`/assets/${img}.webp`} alt="" style={{ objectPosition: pos }} />
      <div class="mq-salut__texte">
        <h1>{bonjour}{prenom ? ' ' + prenom : ''},</h1>
        <p>{mot}</p>
      </div>
    </section>
  );
}

// Pour le nouveau converti relié à un berger : la prochaine rencontre, en une carte.
function MaRencontre() {
  const lien = useSignal(lienDisciple);
  const r = rendezVousAVenir(new Date(), lien).find((x) => x.role === 'disciple');
  if (!r) return null;
  return (
    <section class="mq-disc" aria-label="Ma prochaine rencontre">
      <h2 class="mq-titre">Ma prochaine rencontre</h2>
      <a class="mq-disc__carte mq-disc__carte--seule" href="#/accompagner/disciple">
        <span class="mq-disc__haut"><span class="acc-chemin__icone"><Icone nom="calendrier" taille={22} /></span><b>Avec ton berger</b><Icone nom="chevron" taille={18} /></span>
        <span class="mq-disc__rdv"><span>{quand(r.rdv)}{r.lieu ? ' · ' + r.lieu : ''}</span></span>
      </a>
    </section>
  );
}

// Pour le berger : ses disciples en bannière qui tourne en boucle, de droite à gauche, sans jamais revenir en arrière : après le dernier,
// le premier arrive de la droite (une copie du premier est posée à la suite, puis on revient au vrai premier sans qu'on le voie).
// Le plus proche rendez-vous passe en premier ; chaque carte dit quand, où, et comment va la semaine du disciple.
function MesDisciples() {
  const [l, setL] = useState(lireDisciples), [etats, setEtats] = useState({}), [chargees, setChargees] = useState(false), [i, setI] = useState(0);
  const rail = useRef(null), pause = useRef(0);
  useEffect(() => { if (l.length) chargerEtats(l).then((e) => { setEtats(e); setL(lireDisciples()); setChargees(true); }); }, []);
  const maintenant = Date.now();
  const liste = [...l].sort((a, b) => {
    const ta = dateDe(a.rdv)?.getTime() ?? Infinity, tb = dateDe(b.rdv)?.getTime() ?? Infinity;
    const va = ta > maintenant - 2 * 3600e3, vb = tb > maintenant - 2 * 3600e3;   // un rendez-vous passé depuis plus de 2 h passe après
    return (va ? ta : Infinity) - (vb ? tb : Infinity) || a.prenom.localeCompare(b.prenom, 'fr');
  });
  const n = liste.length, boucle = n > 1;
  const pasDe = () => { const c = rail.current?.firstElementChild; return c ? c.offsetWidth + 10 : 0; };
  // Défilement doux, une carte toutes les 5 secondes ; il s'arrête dès qu'on touche la bannière (12 s), et si le téléphone demande moins d'animations.
  useEffect(() => {
    if (!boucle || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => {
      const r = rail.current, pas = pasDe();
      if (!r || !pas || document.hidden || Date.now() < pause.current) return;
      r.scrollTo({ left: (Math.round(r.scrollLeft / pas) + 1) * pas, behavior: 'smooth' });
    }, 5000);
    return () => clearInterval(t);
  }, [n]);
  const touche = () => { pause.current = Date.now() + 12000; };
  const defile = () => {
    const r = rail.current, pas = pasDe(); if (!r || !pas) return;
    if (boucle && r.scrollLeft >= n * pas - 2) {   // arrivé sur la copie du premier : on retourne au vrai premier, sans transition
      r.style.scrollSnapType = 'none'; r.scrollLeft -= n * pas;
      requestAnimationFrame(() => { r.style.scrollSnapType = ''; });
    }
    setI(Math.round(r.scrollLeft / pas) % n);
  };
  if (!n) return null;
  const Carte = ({ d, copie }) => {
    const t = dateDe(d.rdv), proche = t && t.getTime() > maintenant - 2 * 3600e3;
    return (
      <a class="mq-disc__carte" href={'#/accompagner/encadreur/' + d.id} aria-hidden={copie ? 'true' : undefined} tabIndex={copie ? -1 : undefined}>
        <span class="mq-disc__haut">
          <span class="acc-chemin__icone acc-chemin__icone--lettre">{(d.prenom[0] || '?').toUpperCase()}</span>
          <b>{d.prenom}</b>
          <Icone nom="chevron" taille={18} />
        </span>
        <span class={'mq-disc__rdv' + (proche ? '' : ' mq-disc__rdv--vide')}><Icone nom="calendrier" taille={16} />{proche ? <span>{quand(d.rdv)}{d.lieu ? ' · ' + d.lieu : ''}</span> : <span>Rencontre pas encore fixée</span>}</span>
        <span class="mq-disc__etat">{d.code ? (etats[d.id]?.demande ? <span class="ligne__desc"><b>Demande à revenir depuis un autre téléphone</b></span> : etats[d.id]?.arrete ? <span class="ligne__desc">A arrêté le lien : prends de ses nouvelles</span> : etats[d.id] ? <Pastilles carnets={etats[d.id].carnets} /> : <span class="ligne__desc">{chargees ? 'Pas de réseau pour le moment' : 'Chargement…'}</span>) : <span class="ligne__desc">Sur papier, sans code</span>}</span>
      </a>);
  };
  return (
    <section class="mq-disc" aria-label="Mes disciples">
      <div class="mq-disc__tete"><h2 class="mq-titre">Mes disciples cette semaine</h2>{boucle && <span class="mq-disc__n" aria-live="polite">{i + 1} / {n}</span>}</div>
      <div class="mq-disc__rail" ref={rail} onScroll={defile} onTouchStart={touche} onPointerDown={touche} onWheel={touche}>
        {liste.map((d) => <Carte d={d} />)}
        {boucle && <Carte d={liste[0]} copie />}
      </div>
    </section>
  );
}

// On retient le lien avant de cocher : sinon le bouton passe au pas suivant pendant le toucher, et on saute une étape.
const ouvrirPas = (id, lien) => (e) => { e.preventDefault(); cocherPas(id); aller(lien.replace(/^#\//, '')); };

// « Ma journée avec Dieu » : le verset écrit en entier, trois pas, et un seul bouton qui annonce le pas suivant.
const PAS = { verset: ['Lire', 'le verset', 'lire'], meditation: ['Méditer', 'la leçon', 'méditer'], priere: ['Prier', 'le passage', 'prier'], lecon: ['Apprendre', 'ma leçon', 'apprendre'] };
function MaJournee() {
  const faits = useSignal(faitsJour); useSignal(lectures); useSignal(parcours); useSignal(ficheDuJour);
  const { pas } = pasDuJour();
  const nb = pas.filter(([id]) => faits.includes(id)).length, fini = pas.length > 0 && nb === pas.length;
  const suivant = pas.find(([id]) => !faits.includes(id));
  const verset = pas.find(([id]) => id === 'verset');
  useEffect(() => { if (fini) noterJourneeFinie(); }, [fini]);
  return (
    <section class="mq-journee" aria-label="Ma journée avec Dieu">
      <img class="mq-journee__fond" src="/assets/priere/priere-et-bible.webp" alt="" loading="eager" />
      <div class="mq-journee__haut">
        <h2>Ma journée<br />avec Dieu <span class="mq-duree">15 min</span></h2>
        <span class="mq-prog" aria-label={nb + ' sur ' + pas.length}><b>{nb}/{pas.length}</b><i><em style={{ width: (pas.length ? (nb / pas.length) * 100 : 0) + '%' }} /></i></span>
      </div>
      {verset && <VersetJournee pas={verset} />}
      <ol class="mq-trois">
        {pas.map(([id, lien, , titre, desc], k) => { const fait = faits.includes(id), [verbe, quoi] = PAS[id]; return (
          <li class={fait ? 'mq-trois--fait' : suivant?.[0] === id ? 'mq-trois--suivant' : ''}>
            <a href={lien} onClick={ouvrirPas(id, lien)} aria-label={`${titre} : ${desc}${fait ? ' (fait)' : ''}`}>
              <i aria-hidden="true">{fait ? <Icone nom="verifie" taille={16} /> : k + 1}</i><b>{verbe}</b><small>{quoi}</small>
            </a>
          </li>); })}
      </ol>
      {suivant && suivant[0] !== 'verset' && <p class="mq-journee__suite">{suivant[4]}</p>}
      {suivant
        ? <a class="mq-bouton" href={suivant[1]} onClick={ouvrirPas(suivant[0], suivant[1])}><Icone nom="lecture" taille={22} /> {nb === 0 ? 'Commencer' : 'Continuer : ' + PAS[suivant[0]][2]}</a>
        : <p class="mq-termine"><Icone nom="verifie" taille={22} /> Journée terminée</p>}
    </section>
  );
}
// Le texte vient de la Bible de l'application. Sans réseau et sans Bible téléchargée, on montre seulement la référence.
function VersetJournee({ pas: [, lien, , , ref] }) {
  const { ref: r, versets, erreur } = usePassage(ref);
  // L'en-tête d'un psaume (« Cantique de David. ») est rangé dans le verset 1 : il ne fait pas partie du verset à méditer.
  const texte = versets?.map((x) => (r.code === 'PSA' && x.v === 1 ? x.texte.replace(/^(De David|Cantique|Psaume|Au chef des chantres)[^\n]*\.\n/, '') : x.texte).replace(/\n/g, ' ')).join(' ');
  return (
    <a class={'mq-journee__verset' + ((texte || '').length > 150 ? ' mq-journee__verset--long' : '')} href={lien} onClick={ouvrirPas('verset', lien)}>
      {!erreur && <span>{texte ? <>«&nbsp;{texte}&nbsp;»</> : '…'}</span>}
      <small>{ref}</small>
    </a>
  );
}

// ---------- « Où en es-tu avec Jésus ? » ----------
const Ligne = ({ image, titre, texte, ...x }) => {
  const T = x.href ? 'a' : 'button';
  return <T class="mq-ligne" {...(x.href ? {} : { type: 'button' })} {...x}><Vignette image={'f-' + image} /><span><b>{titre}</b><small>{texte}</small></span><Icone nom="chevron" taille={20} /></T>;
};
// La prochaine leçon de « Découvrir Jésus » qui n'est pas encore faite.
export const leconJesus = (p, lus) => DECOUVRIR_JESUS.find((l) => !(DJ_FONDUS[l.jour] ? lus.includes(DJ_FONDUS[l.jour]) : (p.dj || []).includes(l.jour)));
function Question() {
  const { lus } = useSignal(lectures), l = leconJesus(useSignal(parcours), lus) || DECOUVRIR_JESUS[0];
  const choisir = (id, chemin) => { repondre(id); if (chemin) aller(chemin); else scrollTo({ top: 0 }); };
  return (
    <section class="mq-carte" aria-label="Où en es-tu avec Jésus ?">
      <h2>Où en es-tu avec Jésus ?</h2>
      <p>Choisis, et Yeshaya te guide. Tu pourras changer.</p>
      <Ligne image="decouvrir" titre={REPONSES.decouvre} texte="Qui est Jésus, et pourquoi il est venu" onClick={() => choisir('decouvre', 'grandir/decouvrir-jesus/' + l.jour)} />
      <Ligne image="debut" titre={REPONSES.nouveau} texte="Mes premiers pas, avec un berger ou seul" onClick={() => choisir('nouveau', 'accompagner/disciple')} />
      <Ligne image="marche" titre={REPONSES.marche} texte="Prier, lire et grandir chaque jour" onClick={() => choisir('marche')} />
    </section>
  );
}
// Pour la personne qui découvre Jésus : sa prochaine leçon, une à la fois.
function DecouvrirJesus() {
  const { lus } = useSignal(lectures), p = useSignal(parcours);
  const l = leconJesus(p, lus), total = DECOUVRIR_JESUS.length;
  return (
    <section class="mq-carte" aria-label="Découvrir Jésus">
      <h2>Découvrir Jésus</h2>
      <p>{l ? `Leçon ${l.jour} sur ${total}` : `Tu as terminé les ${total} leçons.`}</p>
      {l && <a class="mq-ligne" href={'#/grandir/decouvrir-jesus/' + l.jour}><img src="/assets/jesus/jesus-main-tendue.webp" alt="" /><span><b>{l.titre}</b><small>{l.jour === 1 ? 'Commencer la première leçon' : 'Continuer'}</small></span><Icone nom="chevron" taille={20} /></a>}
      <Ligne image="debut" titre="J'ai donné ma vie à Jésus" texte="Commencer mes premiers pas" onClick={() => { repondre('nouveau'); aller('accompagner/disciple'); }} />
    </section>
  );
}
// Pour le nouveau converti qui n'a pas encore commencé son suivi.
const PremiersPas = () => (
  <section class="mq-carte" aria-label="Mes premiers pas">
    <h2>Mes premiers pas</h2>
    <p>Un thème par semaine, avec un berger ou seul.</p>
    <Ligne image="debut" titre="Commencer mon parcours" texte="Avec le code de ton berger, ou sans code" href="#/accompagner/disciple" />
  </section>
);

// ---------- Les six portes ----------
const PORTES = [
  ['evangeliser', 'evangeliser', 'Évangéliser', 'Parler de Jésus'],
  ['priere/demander', 'demander-priere', 'Demander la prière', 'Confie ton sujet'],
  ['priere/pour-quelqu-un', 'prier-proche', 'Prier pour un proche', 'Un jour à la fois'],
  ['accompagner', 'accompagner', 'Accompagner', 'Un nouveau converti'],
  ['ecouter', 'ecouter', 'Écouter', 'Sans lire'],
  ['jouer', 'jeux', 'Jeux bibliques', 'Seul ou en famille'],
];
const Portes = ({ titre }) => (
  <section aria-label={titre}>
    <Entete titre={titre} suite="Tout voir" surClic={ouvrirPlus} />
    <div class="mq-portes">{PORTES.map(([r, img, t, d]) => <a href={'#/' + r}><span class="mq-portes__ic"><Icone nom={'f-' + img} /></span><b>{t}</b><small>{d}</small></a>)}</div>
  </section>
);

// « Reprendre » : seulement s'il y a quelque chose d'inachevé qui n'est pas déjà dans la carte du jour.
const CLE_FERME = 'yeshaya:reprendre-ferme';
const lireFerme = () => { try { return localStorage.getItem(CLE_FERME) || ''; } catch { return ''; } };
// La prière du jour (« Prier comme Paul »), seulement si elle est commencée et pas terminée (le progrès est effacé à la fin).
function priereCommencee() {
  const n = numeroDuJour(); if (!n) return null;
  const p = lireProgres('priere:paul-' + n + suffixeTour(n));
  if (!p || !(p.i > 0) || !(p.total > 0) || p.i >= p.total) return null;
  return { id: 'paul-' + n + '-' + p.i, n, fraction: p.i / p.total, t: themeDuJour() };
}
function Reprendre({ reprendre }) {
  const v = useSignal(activites); useSignal(faitsJour); useSignal(ficheDuJour); useSignal(positionLecture); useSignal(lectureFermee);
  const [ferme, setFerme] = useState(lireFerme());
  const fermer = (id) => { try { localStorage.setItem(CLE_FERME, id); } catch {} setFerme(id); };
  const croix = (id) => <button class="mq-reprendre__x" aria-label="Fermer ce rappel" onClick={(e) => { e.preventDefault(); e.stopPropagation(); fermer(id); }}><Icone nom="fermer" taille={16} /></button>;
  const pj = priereCommencee();
  if (pj && ferme !== pj.id) return (
    <div class="mq-reprendre-boite">
      <a class="mq-reprendre" href="#/priere/jour/aujourdhui">
        <span class="mq-play"><Icone nom="lecture" taille={22} /></span>
        <span class="mq-reprendre__txt"><b>Reprendre : Prier comme Paul</b><small>{dateLongue(pj.n)}{pj.t ? ' · ' + pj.t.titre : ''}</small></span>
        <span class="mq-barre" aria-hidden="true"><i style={{ width: Math.max(8, Math.round(pj.fraction * 100)) + '%' }} /></span>
        <Icone nom="chevron" taille={20} />
      </a>
      {croix(pj.id)}
    </div>
  );
  const liens = pasDuJour().pas.map((x) => x[1].split('?')[0]);
  const a = enCours(v).find((x) => !liens.includes(x.lien) && !lienRetire(x.lien) && x.type !== 'veille' && ferme !== x.cle + '@' + x.maj);
  const lec = lectureAReprendre();
  if (lec && (!a || (lec.maj || 0) > Date.parse(a.maj))) return <ReprendreLecture />;
  if (a) return (
    <div class="mq-reprendre-boite">
      <a class="mq-reprendre" href={a.lien}>
        <span class="mq-play"><Icone nom="lecture" taille={22} /></span>
        <span class="mq-reprendre__txt"><b>Reprendre : {a.titre}</b><small>{a.libelle ? a.libelle.charAt(0).toUpperCase() + a.libelle.slice(1) : 'Là où tu t\'étais arrêté'}</small></span>
        <span class="mq-barre" aria-hidden="true"><i style={{ width: Math.max(8, Math.round((a.fraction || 0) * 100)) + '%' }} /></span>
        <Icone nom="chevron" taille={20} />
      </a>
      {croix(a.cle + '@' + a.maj)}
    </div>
  );
  if (reprendre) return (
    <button class="mq-reprendre" onClick={() => jouer(reprendre.piste)} style="width:100%;text-align:left">
      <span class="mq-play"><Icone nom="lecture" taille={22} /></span>
      <span class="mq-reprendre__txt"><b>Reprendre : {reprendre.piste.titre}</b><small>{formatTemps(reprendre.position)} sur {formatTemps(reprendre.duree)}</small></span>
      <span class="mq-barre" aria-hidden="true"><i style={{ width: Math.round((reprendre.position / reprendre.duree) * 100) + '%' }} /></span>
      <Icone nom="chevron" taille={20} />
    </button>
  );
  return null;
}

// « De l'équipe » : toutes les publications actives (témoignages et annonces) défilent toutes seules, une après l'autre, en boucle.
// La publication à la une passe en premier, puis les plus récentes. Elles restent jusqu'à leur date de fin (réglée dans l'espace
// administrateur), ou jusqu'à ce qu'elles soient retirées.
function CartePub({ p }) {
  const g = GENRES[p.genre] || GENRES.annonce;
  const vignette = p.video ? miniatureYouTube(p.video) : p.images?.[0] ? urlMedia(p.images[0]) : null;
  const extrait = String(p.texte || '').replace(/\*\*/g, '').split('\n').find((l) => l.trim()) || '';
  return (
    <a class="mq-equipe__carte" href={'#/' + g.route + '/' + p.id}>
      <span class="mq-equipe__image">
        {vignette ? <img src={vignette} alt="" loading="lazy" /> : <img src="/assets/photos/partager-temoignage-arbre.webp" alt="" loading="lazy" />}
        {(p.video || p.audio) && <span class="mq-equipe__lire"><Icone nom="lecture" taille={20} /></span>}
      </span>
      <span class="mq-equipe__txt">
        <span class="mq-puce">{g.un}</span>
        <b>{p.titre}</b>
        {extrait && <small>{extrait}</small>}
      </span>
      <Icone nom="chevron" taille={20} />
    </a>
  );
}
function DeLEquipe() {
  const liste = useSignal(publications);
  useEffect(() => { chargerPublications(); }, []);
  const maintenant = new Date().toISOString(), jour = jourTexte();
  const visibles = liste.filter((x) => (!x.date || x.date <= maintenant) && (!x.fin || x.fin >= maintenant || (x.fin.length === 10 && x.fin >= jour)));
  const recentes = [...visibles].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const ordre = [...recentes.filter((x) => x.epingle), ...recentes.filter((x) => !x.epingle)];
  if (!ordre.length) return null;
  return (
    <section class="mq-equipe">
      <Entete titre="De l'équipe" lien="#/nouveautes" suite="Tout voir" />
      <Carrousel diapos={ordre.map((p) => <CartePub p={p} />)} delai={6000} decalage={3000} etiquette="Publications de l'équipe" />
    </section>
  );
}

// Rendez-vous d'accompagnement : visible par le berger et par le disciple, avec rappel.
export function RendezVous() {
  const lien = useSignal(lienDisciple);
  const [, force] = useState(0);
  useEffect(() => { actualiserDisciple().then(() => { force((n) => n + 1); rappelerSiProche(); }); }, []);
  const liste = rendezVousAVenir(new Date(), lien).slice(0, 2);
  const [etat, setEtat] = useState(rappelsEtat());
  if (!liste.length) return null;
  return (
    <section class="carte rendez-vous">
      <h2 class="rendez-vous__titre"><Icone nom="calendrier" taille={20} /> {liste.length > 1 ? 'Tes rendez-vous' : 'Ton rendez-vous'}</h2>
      {liste.map((r) => (
        <div class="rendez-vous__ligne">
          <p><b>{r.role === 'berger' ? 'Rencontre avec ' + r.avec : 'Rencontre avec ton berger'}</b><br />{quand(r.rdv)}{r.lieu ? ' · ' + r.lieu : ''}</p>
          <button class="lien" onClick={() => telechargerAgenda(r)}>Ajouter à mon agenda</button>
        </div>
      ))}
      {rappelsPossibles() && etat === 'default' && <button class="bouton bouton--contour rendez-vous__rappel" onClick={async () => { await autoriserRappels(); setEtat(rappelsEtat()); rappelerSiProche(); }}>Me rappeler la veille et le jour même</button>}
    </section>
  );
}

// L'accueil, de haut en bas : un mot, ce qui concerne la personne, sa journée avec Dieu, ce qu'elle a commencé, puis les portes et les nouvelles.
//  - première visite : la question « Où en es-tu avec Jésus ? » ;  - découvre Jésus : sa prochaine leçon ;
//  - nouveau converti : ses premiers pas, puis son programme et sa rencontre dès qu'il est suivi ;
//  - berger : ses disciples, après sa propre journée avec Dieu.
// L'accueil simple, pour la personne qui découvre Jésus ou qui vient de lui donner sa vie : une seule chose à faire,
// une ligne vers son parcours, et tout le reste derrière « Voir tout Yeshaya ». Le choix reste sur ce téléphone.
const CLE_COMPLET = 'yeshaya:accueil-complet';
const lireComplet = () => { try { return localStorage.getItem(CLE_COMPLET) === '1'; } catch { return false; } };
const Changer = ({ etape }) => (
  <button type="button" class="mq-changer" onClick={() => { repondre('question'); scrollTo({ top: 0, behavior: 'smooth' }); }}>
    <span>Où en es-tu avec Jésus ?{etape ? <b> {REPONSES[etape]}</b> : null}</span><u>{etape ? 'Changer' : 'Répondre'}</u>
  </button>);
function MonParcours({ lien }) {
  const r = rendezVousAVenir(new Date(), lien).find((x) => x.role === 'disciple');
  return <Ligne image="accompagner" titre={r ? 'Ma rencontre et mon parcours' : 'Mon parcours'} texte={r ? quand(r.rdv) + (r.lieu ? ' · ' + r.lieu : '') : lien.mode === 'relie' ? 'Mon thème, mon carnet, mon berger' : 'Mon thème et mon carnet'} href="#/accompagner/disciple" />;
}
function AccueilSimple({ lien, etape, toutVoir }) {
  const programme = programmeActif(lien);
  return (
    <div class="page accueil mq mq--simple">
      <Salut />
      {!lien && etape === 'decouvre' && <DecouvrirJesus />}
      {!lien && etape === 'nouveau' && <PremiersPas />}
      <AccueilNC />
      <RappelJeune />
      <RappelRetraite />
      {!programme && etape !== 'decouvre' && <MaJournee />}
      {lien && <MonParcours lien={lien} />}
      <Ligne image="nous-ecrire" titre="J'ai besoin d'aide" texte="Une question, une prière : écris-nous" href="#/ecrire?sujet=accompagnement" />
      {!lien && <Changer etape={etape} />}
      <button type="button" class="mq-tout" onClick={toutVoir}>Voir tout Yeshaya <Icone nom="chevron" taille={18} /></button>
    </div>
  );
}

export function Accueil() {
  useSignal(leJour);
  const derniere = useSignal(derniereEcoute), piste = useSignal(lecteur).piste;
  const lien = useSignal(lienDisciple), etape = useSignal(ouEnEsTu);
  const reprendre = derniere && derniere.position > 5 && derniere.position < derniere.duree - 5 && piste?.id !== derniere.piste.id ? derniere : null;
  const question = etape === 'question' && !lien;
  const [complet, setComplet] = useState(lireComplet);
  // Celui qui accompagne déjà des disciples garde l'accueil complet.
  const debutant = (lien || etape === 'decouvre' || etape === 'nouveau') && !lireDisciples().length;
  const basculer = (v) => { setComplet(v); try { v ? localStorage.setItem(CLE_COMPLET, '1') : localStorage.removeItem(CLE_COMPLET); } catch { /* stockage indisponible */ } scrollTo(0, 0); };
  if (debutant && !complet) return <AccueilSimple lien={lien} etape={lien ? '' : etape} toutVoir={() => basculer(true)} />;
  return (
    <div class="page accueil mq">
      <Salut />
      {question && <Question />}
      {!lien && etape === 'decouvre' && <DecouvrirJesus />}
      {!lien && etape === 'nouveau' && <PremiersPas />}
      <AccueilNC />
      <MaRencontre />
      <RappelJeune />
      <RappelRetraite />
      {!programmeActif(lien) && <MaJournee />}
      <CarteCouple />
      <Reprendre reprendre={reprendre} />
      <MesDisciples />
      <Vitrines />
      {/* Première ouverture : la question, la journée et les deux vitrines suffisent. */}
      {(!question || complet) && <><Portes titre={question ? 'Découvre aussi' : 'De quoi as-tu besoin ?'} />
      <DeLEquipe /></>}
      <Ligne image="nous-ecrire" titre="Besoin d'aide pour grandir ?" texte="Un berger, une Bible, un témoignage : écris-nous" href="#/ecrire?sujet=accompagnement" />
      {!question && !lien && <Changer etape={etape} />}
      {question && !complet && <button type="button" class="mq-tout" onClick={() => basculer(true)}>Voir tout Yeshaya <Icone nom="chevron" taille={18} /></button>}
      {debutant && <button type="button" class="mq-tout" onClick={() => basculer(false)}>Revenir à l'accueil simple</button>}
    </div>
  );
}

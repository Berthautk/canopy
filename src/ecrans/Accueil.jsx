import { AccueilNC } from '../composants/ProgrammeNC.jsx';
 '../composants/ProgrammeNC.jsx';
import { Pastilles } from '../composants/Assiduite.jsx';
 '../composants/Assiduite.jsx';
import { chargerEtats } from '../donnees/assiduite.js';
 '../donnees/assiduite.js';
import { lireDisciples } from '../donnees/carnet.js';
 '../donnees/carnet.js';
import { publications, chargerPublications, urlMedia, miniatureYouTube, GENRES } from '../donnees/publications.js';
 '../donnees/publications.js';
import { faitsJour, cocherPas, pasDuJour, noterJourneeFinie } from '../donnees/journee.js';
 '../donnees/journee.js';
import { useEffect, useRef, useState } from 'preact/hooks';
 'preact/hooks';
import MOTS from '../../content/series/mots-accueil.json';
import { lireProgres } from '../composants/PileCartes.jsx';
 '../composants/PileCartes.jsx';
import { activites, enCours, lienRetire } from '../donnees/activites.js';
 '../donnees/activites.js';
import { LigneReprise } from './Fidelite.jsx';
 './Fidelite.jsx';
import { lienDisciple, actualiserDisciple } from '../donnees/suivi.js';
 '../donnees/suivi.js';
import { rendezVousAVenir, quand, dateDe, telechargerAgenda, rappelerSiProche, rappelsPossibles, rappelsEtat, autoriserRappels } from '../donnees/rendezVous.js';
 '../donnees/rendezVous.js';
import { Icone } from '../composants/Icone.jsx';
 '../composants/Icone.jsx';
import { Carrousel, Diapo } from '../composants/Carrousel.jsx';
 '../composants/Carrousel.jsx';
import { BandeauTelephone } from '../composants/BandeauTelephone.jsx';
 '../composants/BandeauTelephone.jsx';
import { prochainParcours } from './grandir/NouveauConverti.jsx';
 './grandir/NouveauConverti.jsx';
import { CartePlanJour } from './bible/Plan.jsx';
import { ReprendreLecture, lectureAReprendre } from './bible/ReprendreLecture.jsx';
import { positionLecture, lectureFermee } from '../donnees/annotations.js';
 './bible/Plan.jsx';
import { ENSEIGNEMENTS, NIVEAUX, suiteDuNiveau, lienDe } from '../donnees/contenu.js';
 '../donnees/contenu.js';
import { themeDuJour, numeroDuJour, dateLongue, ficheDuJour } from '../donnees/priereDuJour.js';
 '../donnees/priereDuJour.js';
import { orizon, jourCourant } from '../donnees/orizon.js';
 '../donnees/orizon.js';
import { parcours } from '../donnees/priere.js';
 '../donnees/priere.js';
import { lectures } from '../donnees/lectures.js';
 '../donnees/lectures.js';
import { plan } from '../bible/plans.js';
 '../bible/plans.js';
import { profil } from '../donnees/profil.js';
 '../donnees/profil.js';
import { rythme, temps, chargerRythme, bilan, ACTIVITES } from '../donnees/rythme.js';
 '../donnees/rythme.js';
import { derniereEcoute, jouer, formatTemps, lecteur } from '../audio/lecteur.js';
 '../audio/lecteur.js';
import { useSignal } from '../outils/signal.js';
 '../outils/signal.js';

// Quatre grandes portes, une par pilier de Yeshaya : prier, lire la Parole, être enseigné, évangéliser.
const TUILES = [
  ['#/priere', 'prier-femme-bible-matin', 'Prier', () => { const t = themeDuJour(); return t ? `${dateLongue(numeroDuJour() || 1)} · ${t.titre}` : 'Prière du jour, nuit de prière'; }],
  ['#/bible', 'bible-ouverte-table', 'Lire la Bible', 'Lire, écouter, méditer, même sans internet'],
  ['#/grandir', 'grandir-groupe-manguier', 'Les enseignements', 'Pour t\'affermir, niveau après niveau'],
  ['#/evangeliser', 'partager-conversation-boutique', 'Évangéliser', 'Parler de Jésus avec amour autour de soi'],
];



// Un enseignement par niveau (Fondations, Maturité 1 à 5), qui change chaque jour et défile toutes les 6 secondes.
export function BanniereNiveaux() {
  const jour = Math.floor(Date.now() / 864e5), par = Object.fromEntries(ENSEIGNEMENTS.map((e) => [e.id, e]));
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

// Un moyen simple de joindre l'équipe : un message écrit dans l'application (aucun numéro n'est montré).
export function EcrisNous() {
  return (
    <a class="ecris-nous" href="#/ecrire">
      <Icone nom="partager" taille={22} />
      <span><b>Une question ? Un problème ?</b><small>Écris-nous un message</small></span>
      <Icone nom="chevron" taille={20} />
    </a>
  );
}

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
  { clair: true, fond: 'linear-gradient(120deg,#FFF3D6 0%,#FBD9A0 55%,#F3B86A 100%)', texte: '#172B49', corps: '#1B2535', trait: '#A9780B' },
  { fond: 'linear-gradient(120deg,#143B6B 0%,#1C4F86 55%,#2A6A9E 100%)', texte: '#FFFFFF', corps: '#EAF2FB', trait: '#F7C948' },
  { clair: true, fond: 'linear-gradient(120deg,#E7F5EF 0%,#BFE3D6 55%,#8CCDB8 100%)', texte: '#0B3B36', corps: '#12332F', trait: '#0F766E' },
  { fond: 'linear-gradient(120deg,#0E4D49 0%,#0F6B63 55%,#1A8378 100%)', texte: '#FFFFFF', corps: '#E6F6F3', trait: '#F7C948' },
  { clair: true, fond: 'linear-gradient(120deg,#FFE9E0 0%,#F9C8B5 55%,#F0A58C 100%)', texte: '#4A1D14', corps: '#3B1A14', trait: '#B4472B' },
];
const jourLocal = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
function Salut() {
  const prenom = useSignal(profil).prenom;
  const [jour, setJour] = useState(jourLocal);
  // À minuit pile, le mot change, même si l'application est restée ouverte ; et au retour sur l'application.
  useEffect(() => {
    let t;
    const programmer = () => { const n = new Date(); const minuit = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 1); t = setTimeout(() => { setJour(jourLocal()); programmer(); }, minuit - n); };
    const retour = () => { if (!document.hidden) setJour(jourLocal()); };
    programmer(); document.addEventListener('visibilitychange', retour);
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', retour); };
  }, []);
  const [img, pos] = PHOTOS[jour % PHOTOS.length], f = PALETTES[jour % PALETTES.length], mot = MOTS[jour % MOTS.length];
  return (
    <section class={'mq-salut' + (f.clair ? ' mq-salut--clair' : '')} style={{ '--salut-fond': f.fond, '--salut-texte': f.texte, '--salut-corps': f.corps, '--salut-trait': f.trait }}>
      <img class="mq-salut__photo" src={`/assets/${img}.webp`} alt="" style={{ objectPosition: pos }} />
      <div class="mq-salut__texte">
        <h1>Bonjour{prenom ? ' ' + prenom : ''},</h1>
        <p>{mot}</p>
        <i aria-hidden="true" />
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
  const [l] = useState(lireDisciples), [etats, setEtats] = useState({}), [chargees, setChargees] = useState(false), [i, setI] = useState(0);
  const rail = useRef(null), pause = useRef(0);
  useEffect(() => { if (l.length) chargerEtats(l).then((e) => { setEtats(e); setChargees(true); }); }, []);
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
        <span class="mq-disc__etat">{d.code ? (etats[d.id] ? <Pastilles carnets={etats[d.id].carnets} /> : <span class="ligne__desc">{chargees ? 'Pas de réseau pour le moment' : 'Chargement…'}</span>) : <span class="ligne__desc">Sur papier, sans code</span>}</span>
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

// « Ma journée avec Dieu » : trois pas (verset, prière, leçon), un seul bouton, et la progression.
function MaJournee() {
  const faits = useSignal(faitsJour); useSignal(lectures); useSignal(parcours); useSignal(ficheDuJour);
  const { pas } = pasDuJour();
  const nb = pas.filter(([id]) => faits.includes(id)).length, fini = pas.length > 0 && nb === pas.length;
  const suivant = pas.find(([id]) => !faits.includes(id));
  useEffect(() => { if (fini) noterJourneeFinie(); }, [fini]);
  return (
    <section class="mq-journee" aria-label="Ma journée avec Dieu">
      <img class="mq-journee__fond" src="/assets/priere/priere-et-bible.webp" alt="" loading="eager" />
      <div class="mq-journee__haut">
        <h2>Ma journée<br />avec Dieu <span class="mq-duree">10 min</span></h2>
        <span class="mq-prog" aria-label={nb + ' sur ' + pas.length}><b>{nb}/{pas.length}</b><i><em style={{ width: (pas.length ? (nb / pas.length) * 100 : 0) + '%' }} /></i></span>
      </div>
      <ol class="mq-pas">
        {pas.map(([id, lien, , titre, desc]) => (
          <li class={faits.includes(id) ? 'mq-pas--fait' : ''}>
            <a href={lien} onClick={() => cocherPas(id)}>
              <span class="mq-coche" aria-hidden="true">{faits.includes(id) && <Icone nom="verifie" taille={16} />}</span>
              <span class="mq-pas__txt"><b>{titre}</b> : {desc}</span>
            </a>
          </li>))}
      </ol>
      {suivant
        ? <a class="mq-bouton" href={suivant[1]} onClick={() => cocherPas(suivant[0])}><Icone nom="lecture" taille={22} /> {nb === 0 ? 'Commencer' : 'Continuer'}</a>
        : <p class="mq-termine"><Icone nom="verifie" taille={22} /> Journée terminée</p>}
    </section>
  );
}

// « Reprendre » : seulement s'il y a quelque chose d'inachevé qui n'est pas déjà dans la carte du jour.
const CLE_FERME = 'yeshaya:reprendre-ferme';
const lireFerme = () => { try { return localStorage.getItem(CLE_FERME) || ''; } catch { return ''; } };
// La prière du jour (« Prier comme Paul »), seulement si elle est commencée et pas terminée (le progrès est effacé à la fin).
function priereCommencee() {
  const n = numeroDuJour(); if (!n) return null;
  const p = lireProgres('priere:paul-' + n);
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
  const liens = pasDuJour().pas.map((x) => x[1]);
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
  const maintenant = new Date().toISOString(), jour = maintenant.slice(0, 10);
  const visibles = liste.filter((x) => (!x.date || x.date <= maintenant) && (!x.fin || x.fin >= maintenant || (x.fin.length === 10 && x.fin >= jour)));
  const recentes = [...visibles].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const ordre = [...recentes.filter((x) => x.epingle), ...recentes.filter((x) => !x.epingle)];
  if (!ordre.length) return null;
  return (
    <section class="mq-equipe">
      <div class="mq-equipe__entete"><h2 class="mq-titre">De l'équipe</h2><a href="#/nouveautes">Tout voir ›</a></div>
      <Carrousel diapos={ordre.map((p) => <CartePub p={p} />)} delai={6000} decalage={3000} etiquette="Publications de l'équipe" />
    </section>
  );
}

function DeuxAcces() {
  return (
    <div class="mq-duo">
      <a class="mq-duo__accompagner" href="#/accompagner">
        <img src="/assets/maquette/acc-duo.webp" alt="" loading="lazy" />
        <b>Accompagner</b>
        <Icone nom="chevron" taille={22} />
      </a>
      <a class="mq-duo__wa" href="#/ecrire">
        <span class="mq-duo__wa-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.4z" /><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.3-1.8-1-1 .8c-1-.4-1.8-1.2-2.2-2.2l.8-1-1-1.8z" /></svg></span>
        <b>Écris-nous<br />un message</b>
        <Icone nom="chevron" taille={22} />
      </a>
    </div>
  );
}


const duree = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')}` : `${Math.round(m)} min`);


const salutation = (prenom) => {
  const h = new Date().getHours(), mot = h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';
  return prenom ? `${mot}, ${prenom}` : mot;
};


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

// L'accueil tient en quelques blocs : un mot, une question, une grande action, la suite de ce que j'ai commencé,
// les quatre piliers, puis ce qui change chaque jour et chaque semaine. Les chiffres détaillés sont dans « Ma fidélité » (menu).
export function Accueil() {
  const derniere = useSignal(derniereEcoute);
  const piste = useSignal(lecteur).piste;
  const reprendre = derniere && derniere.position > 5 && derniere.position < derniere.duree - 5 && piste?.id !== derniere.piste.id ? derniere : null;
  return (
    <div class="page accueil mq">
      <Salut />
      <AccueilNC />
      <MaRencontre />
      <MesDisciples />
      <MaJournee />
      <BanniereNiveaux />
      <Reprendre reprendre={reprendre} />
      <DeLEquipe />
      <DeuxAcces />
    </div>
  );
}

import { ProgrammeNC } from '../composants/ProgrammeNC.jsx';
import { Pastilles } from '../composants/Assiduite.jsx';
import { chargerEtats } from '../donnees/assiduite.js';
import { lireDisciples } from '../donnees/carnet.js';
import { publications, chargerPublications, urlMedia, miniatureYouTube, GENRES } from '../donnees/publications.js';
import { faitsJour, cocherPas, pasDuJour, noterJourneeFinie } from '../donnees/journee.js';
import { useEffect, useState } from 'preact/hooks';
import { activites, enCours, fidelite, detailFidelite } from '../donnees/activites.js';
import { LigneReprise } from './Fidelite.jsx';
import { lienDisciple, actualiserDisciple } from '../donnees/suivi.js';
import { rendezVousAVenir, quand, telechargerAgenda, rappelerSiProche, rappelsPossibles, rappelsEtat, autoriserRappels } from '../donnees/rendezVous.js';
import { Icone } from '../composants/Icone.jsx';
import { usePassage, cheminMontrer } from '../composants/Verset.jsx';
import { Carrousel, Diapo } from '../composants/Carrousel.jsx';
import { BandeauTelephone } from '../composants/BandeauTelephone.jsx';
import { prochainParcours } from './grandir/NouveauConverti.jsx';
import { CartePlanJour } from './bible/Plan.jsx';
import { versetDuJour, veilleDuMoment, enseignementDuJour, meditationDuJour, ENSEIGNEMENTS, CYCLE_VEILLES, NIVEAUX, suiteDuNiveau, lienDe } from '../donnees/contenu.js';
import { jourDuCycle } from '../donnees/veilles.js';
import { themeDeLaSemaine } from '../donnees/nuit.js';
import { pourLaSemaine } from '../donnees/suggestions.js';
import { orizon, jourCourant } from '../donnees/orizon.js';
import { parcours } from '../donnees/priere.js';
import { lectures } from '../donnees/lectures.js';
import { plan } from '../bible/plans.js';
import { profil } from '../donnees/profil.js';
import { rythme, temps, chargerRythme, bilan, ACTIVITES } from '../donnees/rythme.js';
import { derniereEcoute, jouer, formatTemps, lecteur } from '../audio/lecteur.js';
import { useSignal } from '../outils/signal.js';
import { ecrireReference } from '../bible/references.js';
import { chercherBesoin } from '../donnees/chercherBesoin.js';
import { BESOINS, besoinDeLaSemaine, prieresDu } from '../donnees/besoins.js';

// Quatre grandes portes, une par pilier de Yeshaya : prier, lire la Parole, être enseigné, évangéliser.
const TUILES = [
  ['#/priere', 'prier-femme-bible-matin', 'Prier', () => { const v = veilleDuMoment(); return v ? `${v.titre} · ${v.heures}` : 'Veilles, prières et combat spirituel'; }],
  ['#/bible', 'bible-ouverte-table', 'Lire la Bible', 'Lire, écouter, méditer, même sans internet'],
  ['#/grandir', 'grandir-groupe-manguier', 'Les enseignements', 'Pour t\'affermir, niveau après niveau'],
  ['#/evangeliser', 'partager-conversation-boutique', 'Accompagner', 'Suivre un nouveau converti, parler de Jésus avec amour'],
];

// « Comment vas-tu aujourd'hui ? » : un toucher, et la Parole répond tout de suite, avec une prière qui va avec.
// [id, mot, icône, verset, route, libellé du bouton]
const HUMEURS = [
  ['inquiet', 'Inquiet', 'lune', 'Philippiens 4:6-7', 'priere/theme/priere-angoisse', 'Prier contre l\'angoisse'],
  ['malade', 'Malade', 'croix', 'Ésaïe 53:5', 'priere/theme/priere-malades', 'Prier pour la guérison'],
  ['decourage', 'Découragé', 'flamme', 'Ésaïe 40:31', 'priere/theme/priere-foi-et-confiance', 'Prier pour la foi'],
  ['seul', 'Seul', 'groupe', 'Deutéronome 31:8', 'priere/theme/priere-connaitre-jesus', 'Prier pour connaître Jésus'],
  ['faute', 'Coupable', 'coeur', '1 Jean 1:9', 'priere/theme/priere-moment-de-repentance', 'Prier dans la repentance'],
  ['merci', 'Heureux', 'soleil', 'Psaume 103:1-2', 'priere/maintenant', 'Louer Dieu maintenant'],
];

function ReponseHumeur({ h }) {
  const etat = usePassage(h[3]);
  return (
    <div class="humeur__reponse" role="status">
      <p class="humeur__verset">{etat.texte ? '« ' + court(etat.texte, 260) + ' »' : etat.erreur ? '' : '…'}</p>
      <p class="humeur__ref">{h[3]}</p>
      <div class="humeur__actions">
        <a class="bouton bouton--or bouton--petit" href={'#/' + h[4]}>{h[5]}</a>
        {etat.ref && <a class="bouton bouton--clair bouton--petit" href={'#/' + cheminMontrer(etat.ref)}>Lire le passage</a>}
      </div>
    </div>
  );
}

// Le premier verset du sujet trouvé, pour donner tout de suite une parole.
function VersetTrouve({ sujet }) {
  const etat = usePassage(sujet.versets?.[0]);
  return (
    <a class="humeur__trouve humeur__trouve--verset" href={'#/bible/sujets/' + sujet.id}>
      <span class="humeur__type">Versets · {sujet.titre}</span>
      {etat.texte && <span class="humeur__verset">« {court(etat.texte, 200)} »</span>}
      {etat.ref && <span class="humeur__ref">{ecrireReference(etat.ref)}</span>}
      <span class="humeur__voir">Voir tous les versets <Icone nom="chevron" taille={16} /></span>
    </a>
  );
}

function Autre() {
  const [texte, setTexte] = useState(() => sessionStorage.getItem('yeshaya:humeur-autre') || '');
  const [res, setRes] = useState({ pour: null, trouve: null });
  useEffect(() => {
    sessionStorage.setItem('yeshaya:humeur-autre', texte);
    const t = setTimeout(() => setRes({ pour: texte, trouve: texte.trim().length >= 3 ? chercherBesoin(texte) : null }), 250);
    return () => clearTimeout(t);
  }, [texte]);
  const assez = texte.trim().length >= 3, pret = res.pour === texte, trouve = res.trouve;
  return (
    <div class="humeur__reponse humeur__autre">
      <label class="humeur__label" for="humeur-texte">Dis-le avec tes mots</label>
      <textarea id="humeur-texte" class="humeur__champ" rows={2} value={texte} onInput={(e) => setTexte(e.currentTarget.value)}
        placeholder="Par exemple : j'ai peur pour mon examen, mon mari est malade…" />
      {assez && trouve && <div class="humeur__resultats" aria-live="polite">
        {trouve.versets && <VersetTrouve key={trouve.versets.objet.id} sujet={trouve.versets.objet} />}
        {trouve.prieres.map((x) => (
          <a class="humeur__trouve" href={x.lien}><span class="humeur__type">{x.type === 'besoin' ? 'Prières' : 'Prière'}</span>
            <span class="humeur__nom">{x.objet.nom_court ? x.objet.titre : x.objet.titre}</span><Icone nom="chevron" taille={16} /></a>))}
        {trouve.enseignements.map((x) => (
          <a class="humeur__trouve" href={x.lien}><span class="humeur__type">Enseignement</span>
            <span class="humeur__nom">{x.objet.titre}</span><Icone nom="chevron" taille={16} /></a>))}
      </div>}
      {assez && pret && !trouve && <p class="humeur__rien">Je n'ai pas trouvé de contenu avec ces mots. Essaie un autre mot, ou prie avec la prière sur mesure.</p>}
      {assez && <a class="bouton bouton--or bouton--petit" href={'#/priere/chercher?q=' + encodeURIComponent(texte.trim())}>Prier pour ce que j'ai écrit</a>}
    </div>
  );
}

function CommentVasTu() {
  const [choix, setChoix] = useState(null);
  const prenom = useSignal(profil).prenom;
  const h = HUMEURS.find((x) => x[0] === choix);
  const basculer = (id) => setChoix(choix === id ? null : id);
  return (
    <section class="humeur" aria-label="Comment vas-tu aujourd'hui ?">
      <h2 class="humeur__titre">Comment vas-tu aujourd'hui{prenom ? ', ' + prenom : ''} ?</h2>
      <p class="humeur__sous">Dis-le à Dieu. Voici une parole et une prière pour ce que tu vis.</p>
      <div class="humeur__grille">
        {HUMEURS.map(([id, mot, icone]) => (
          <button class={'humeur__tuile' + (choix === id ? ' humeur__tuile--active' : '')} aria-pressed={choix === id} onClick={() => basculer(id)}>
            <Icone nom={icone} taille={22} /><span>{mot}</span>
          </button>))}
        <button class={'humeur__tuile humeur__tuile--autre' + (choix === 'autre' ? ' humeur__tuile--active' : '')} aria-pressed={choix === 'autre'} onClick={() => basculer('autre')}>
          <Icone nom="note" taille={22} /><span>Autre chose…</span>
        </button>
      </div>
      {h && <ReponseHumeur key={h[0]} h={h} />}
      {choix === 'autre' && <Autre />}
    </section>
  );
}

const court = (s, n) => (s && s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s || '');

const IMAGE_PRIERE = { 1: '/assets/priere/priere-en-famille.webp', 2: '/assets/priere/mains-levees.webp', 3: '/assets/priere/priere-pour-eglise.webp', 4: '/assets/priere/priere-pour-la-nation.webp', 5: '/assets/priere/priere-pour-le-monde.webp', 6: '/assets/priere/priere-pour-un-malade.webp', 7: '/assets/priere/mains-levees.webp' };
const IMAGE_SEMAINE = { 1: '/assets/photos/prier-famille-repas.webp', 2: '/assets/photos/fardeau-factures.webp', 3: '/assets/photos/plus-famille-eglise.webp', 4: '/assets/photos/partager-marche-village.webp', 5: '/assets/photos/partager-conversation-boutique.webp', 6: '/assets/photos/fardeau-enfant-malade.webp', 7: '/assets/photos/prier-colline-soleil.webp' };

// « Aujourd'hui » : une seule grande action (prier maintenant), puis quatre portes vers ce qui change chaque jour.
function Aujourdhui() {
  const etat = usePassage(versetDuJour());
  const pl = useSignal(plan);
  const ens = enseignementDuJour(new Date()), med = meditationDuJour(new Date()), v = veilleDuMoment();
  const j = v ? CYCLE_VEILLES.find((x) => x.numero === jourDuCycle()) : null;
  const hero = v
    ? { lien: '#/priere/veille/' + v.id.replace('veille-', ''), image: v.image, titre: 'Prier maintenant', sous: v.titre + ' · ' + v.heures, bouton: 'Commencer' }
    : etat.ref ? { lien: '#/' + cheminMontrer(etat.ref), image: '/assets/photos/banniere-accueil.webp', titre: 'Verset du jour', sous: etat.texte ? '« ' + court(etat.texte, 90) + ' »' : ecrireReference(etat.ref), bouton: 'Lire' } : null;
  const portes = [
    etat.ref && ['#/' + cheminMontrer(etat.ref), '/assets/photos/banniere-accueil.webp', 'Verset', 'Du jour · ' + ecrireReference(etat.ref)],
    ens && ['#/grandir/enseignement/' + ens.id, ens.image, 'Enseignement', 'Du jour · ' + ens.lecture_minutes + ' min'],
    med && ['#/bible/meditation', '/assets/photos/bible-ouverte-table.webp', 'Méditation', 'Du jour · ' + med.reference],
    ['#/bible/plan', '/assets/photos/prier-femme-bible-matin.webp', 'Plan de lecture', pl ? 'Continuer mon plan' : 'Lire la Bible en un an'],
  ].filter(Boolean);
  return (
    <>
      {hero && (
        <a class="hero" href={hero.lien}>
          <img src={hero.image} alt="" loading="eager" />
          <span class="hero__texte">
            <b>{hero.titre}</b>
            <span class="hero__sous">{hero.sous}</span>
            {j && <span class="hero__jour">Aujourd'hui : {j.priere}</span>}
            <span class="hero__bouton">{hero.bouton} <Icone nom="chevron" taille={18} /></span>
          </span>
        </a>)}
      <h2 class="titre-section sous-rubrique">Aujourd'hui</h2>
      <div class="portes">
        {portes.map(([lien, image, titre, desc]) => (
          <a class="porte" href={lien}>
            <img src={image} alt="" loading="lazy" />
            <span class="porte__texte"><b>{titre}</b><small>{desc}</small></span>
          </a>))}
      </div>
    </>
  );
}

// Deux chiffres simples, calculés sur ce téléphone : ce que j'ai terminé, ce que j'ai commencé.
export function MesChiffres() {
  const v = useSignal(activites), f = fidelite(v), d = detailFidelite(v);
  if (!f.commencees) return null;
  return (
    <a class="chiffres" href="#/fidelite" aria-label="Ma fidélité" style="flex-wrap:wrap">
      <span class="chiffre"><b>{f.finies}</b><small>activité{f.finies > 1 ? 's' : ''} terminée{f.finies > 1 ? 's' : ''}</small></span>
      <span class="chiffre"><b>{f.commencees}</b><small>activité{f.commencees > 1 ? 's' : ''} commencée{f.commencees > 1 ? 's' : ''}</small></span>
      <small style="flex:1 1 100%;text-align:center;margin-top:6px;color:var(--texte)">Ces 30 derniers jours : {d.map(([nom, fini, tot]) => `${nom} ${fini}/${tot}`).join(' · ')}</small>
    </a>
  );
}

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

// Un moyen simple de joindre l'équipe : un message WhatsApp.
const LIEN_WHATSAPP = 'https://wa.me/message/MLZROIFZLESLK1';
export function EcrisNous() {
  return (
    <a class="ecris-nous" href={LIEN_WHATSAPP} target="_blank" rel="noopener noreferrer">
      <Icone nom="partager" taille={22} />
      <span><b>Une question ? Un problème ?</b><small>Écris-nous sur WhatsApp</small></span>
      <Icone nom="chevron" taille={20} />
    </a>
  );
}

// Le thème de la semaine : chaque semaine, un autre thème (la famille, le travail, l'Église, le pays…).
// En dessous de la bannière : des enseignements surtout, une ou deux prières, qui changent d'une semaine à l'autre.
function ThemeDeLaSemaine() {
  if (!CYCLE_VEILLES.length) return null;
  const jour = themeDeLaSemaine(CYCLE_VEILLES), { enseignements, prieres } = pourLaSemaine(jour);
  const titresEns = new Set(enseignements.map((e) => e.titre.toLowerCase()));
  const prieresSeules = prieres.filter((p) => !titresEns.has(p.titre.toLowerCase()));
  const mot = (jour.mots || [jour.court])[0];
  // Un rail qui se fait glisser du doigt : léger sur l'accueil (une seule ligne de petites cartes), sans défilement automatique.
  return (
    <section class="semaine" aria-label={'Cette semaine : ' + jour.theme}>
      <div class="semaine__tete">
        <div><span class="pastille pastille--or pastille--mini">Cette semaine</span><h2>{jour.theme}</h2></div>
        <a class="lien" href={'#/priere/chercher?q=' + encodeURIComponent(mot)}>Prier</a>
      </div>
      <div class="semaine__rail">
        {enseignements.map((e) => (
          <a class="semaine__carte" href={'#/grandir/enseignement/' + e.id}>
            <img src={e.image} alt="" loading="lazy" />
            <b>{e.titre}</b><small>Enseignement · {e.lecture_minutes} min</small>
          </a>))}
        {prieresSeules.map((p) => (
          <a class="semaine__carte semaine__carte--priere" href={p.lien}>
            <img src={p.image || IMAGE_SEMAINE[jour.numero] || '/assets/priere/priere-en-groupe.webp'} alt="" loading="lazy" />
            <b>{p.titre}</b><small>Prière</small>
          </a>))}
        <a class="semaine__carte semaine__carte--priere" href={'#/priere/chercher?q=' + encodeURIComponent(mot)}>
          <img src={IMAGE_PRIERE[jour.numero] || '/assets/priere/mains-levees.webp'} alt="" loading="lazy" />
          <b>Prier pour {jour.court}</b><small>Un sujet à la fois</small>
        </a>
      </div>
    </section>
  );
}

// Une seule carte : la meilleure prochaine étape pour cette personne, choisie selon ce qu'elle a déjà commencé.
// ---------- Accueil, d'après la maquette « Ma journée avec Dieu » ----------
// Le mot d'accueil change chaque jour à minuit (heure du téléphone) : le message, la photo et les couleurs.
// Les messages sont des bénédictions écrites ici, sans citation inventée.
const MOTS = [
  // La foi
  "Que la paix de Dieu soit avec toi aujourd'hui.",
  "Dieu t'aime tel que tu es. Viens à lui avec confiance.",
  "Dieu est fidèle : il n'abandonne pas ceux qui le cherchent.",
  "Fais confiance à Dieu pour ce que tu ne comprends pas encore.",
  "Tu n'es pas seul : Dieu marche avec toi aujourd'hui.",
  "La foi commence par un petit pas. Fais-le aujourd'hui.",
  "Dieu connaît ta situation. Il ne l'oublie pas.",
  // La prière
  "Prends un moment pour te taire et écouter Dieu.",
  "Parle à Dieu comme à un père. Il t'écoute.",
  "Commence ta journée par la prière, même quelques minutes.",
  "Aujourd'hui, remets tes soucis entre les mains de Dieu.",
  "Prie pour quelqu'un que tu aimes. Dieu entend.",
  "Dis merci à Dieu pour trois choses aujourd'hui.",
  "Un cœur qui prie ne marche jamais seul.",
  // La Parole
  "Ouvre ta Bible aujourd'hui : Dieu a une parole pour toi.",
  "Lis un passage lentement, et demande à Dieu de te parler.",
  "La Parole de Dieu éclaire le chemin d'aujourd'hui.",
  "Garde un verset dans ton cœur toute la journée.",
  "Un chapitre aujourd'hui, c'est une force pour demain.",
  "Médite la Parole : laisse-la descendre dans ton cœur.",
  // La journée
  "Bonne journée ! Que Dieu bénisse ce que tes mains vont faire.",
  "Que ta journée soit remplie de la bonté de Dieu.",
  "Sois un encouragement pour quelqu'un aujourd'hui.",
  "Que ta journée soit douce, et ton cœur en paix.",
  "Marche avec courage : Dieu va devant toi.",
  "Que la joie du Seigneur soit ta force aujourd'hui.",
  // L'espérance et l'amour
  "Dieu peut changer ta situation. Garde espoir.",
  "Même dans la difficulté, Dieu reste bon.",
  "Aime ton prochain aujourd'hui, comme Dieu t'aime.",
  "Pardonne, et sois libre : Dieu t'a pardonné le premier.",
  "Que Dieu te donne du repos, de la force et de la joie.",
];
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
  { fond: 'linear-gradient(120deg,#FFF3D6 0%,#FBD9A0 55%,#F3B86A 100%)', texte: '#172B49', corps: '#1B2535', trait: '#A9780B' },
  { fond: 'linear-gradient(120deg,#143B6B 0%,#1C4F86 55%,#2A6A9E 100%)', texte: '#FFFFFF', corps: '#EAF2FB', trait: '#F7C948' },
  { fond: 'linear-gradient(120deg,#E7F5EF 0%,#BFE3D6 55%,#8CCDB8 100%)', texte: '#0B3B36', corps: '#12332F', trait: '#0F766E' },
  { fond: 'linear-gradient(120deg,#0E4D49 0%,#0F6B63 55%,#1A8378 100%)', texte: '#FFFFFF', corps: '#E6F6F3', trait: '#F7C948' },
  { fond: 'linear-gradient(120deg,#FFE9E0 0%,#F9C8B5 55%,#F0A58C 100%)', texte: '#4A1D14', corps: '#3B1A14', trait: '#B4472B' },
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
    <section class="mq-salut" style={{ '--salut-fond': f.fond, '--salut-texte': f.texte, '--salut-corps': f.corps, '--salut-trait': f.trait }}>
      <img class="mq-salut__photo" src={`/assets/${img}.webp`} alt="" style={{ objectPosition: pos }} />
      <div class="mq-salut__texte">
        <h1>Bonjour{prenom ? ' ' + prenom : ''},</h1>
        <p>{mot}</p>
        <i aria-hidden="true" />
      </div>
    </section>
  );
}

// Pour le berger : où en sont ses disciples cette semaine, d'un coup d'œil (visible seulement s'il en a).
function MesDisciples() {
  const [l] = useState(lireDisciples), [etats, setEtats] = useState({});
  useEffect(() => { if (l.length) chargerEtats(l).then(setEtats); }, []);
  if (!l.length) return null;
  return (
    <section class="mq-disc">
      <h2 class="mq-titre">Mes disciples cette semaine</h2>
      <div class="mq-disc__liste">{l.map((d) => (
        <a class="mq-disc__ligne" href={'#/accompagner/encadreur/' + d.id}>
          <span class="acc-chemin__icone acc-chemin__icone--lettre">{(d.prenom[0] || '?').toUpperCase()}</span>
          <span class="ligne__corps"><b>{d.prenom}</b>{d.code ? (etats[d.id] ? <Pastilles carnets={etats[d.id].carnets} /> : <span class="ligne__desc">Chargement…</span>) : <span class="ligne__desc">Sur papier, sans code</span>}</span>
          <Icone nom="chevron" taille={20} />
        </a>))}</div>
    </section>
  );
}

// « Ma journée avec Dieu » : trois pas (verset, prière, leçon), un seul bouton, et la progression.
function MaJournee() {
  const faits = useSignal(faitsJour); useSignal(lectures); useSignal(parcours);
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
function Reprendre({ reprendre }) {
  const v = useSignal(activites); useSignal(faitsJour);
  const liens = pasDuJour().pas.map((x) => x[1]);
  const a = enCours(v).find((x) => !liens.includes(x.lien));
  if (a) return (
    <a class="mq-reprendre" href={a.lien}>
      <span class="mq-play"><Icone nom="lecture" taille={22} /></span>
      <span class="mq-reprendre__txt"><b>Reprendre : {a.titre}</b><small>{a.libelle ? a.libelle.charAt(0).toUpperCase() + a.libelle.slice(1) : 'Là où tu t\'étais arrêté'}</small></span>
      <span class="mq-barre" aria-hidden="true"><i style={{ width: Math.max(8, Math.round((a.fraction || 0) * 100)) + '%' }} /></span>
      <Icone nom="chevron" taille={20} />
    </a>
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

// « De l'équipe » : la publication à la une, sinon la plus récente. Elle reste pour tout le monde, même après l'avoir ouverte,
// jusqu'à sa date de fin (réglée dans l'espace administrateur), ou jusqu'à ce qu'elle soit retirée ou remplacée.
function DeLEquipe() {
  const liste = useSignal(publications);
  useEffect(() => { chargerPublications(); }, []);
  const maintenant = new Date().toISOString(), jour = maintenant.slice(0, 10);
  const visibles = liste.filter((x) => (!x.date || x.date <= maintenant) && (!x.fin || x.fin >= maintenant || (x.fin.length === 10 && x.fin >= jour)));
  const p = visibles.find((x) => x.epingle) || [...visibles].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))[0];
  if (!p) return null;
  const g = GENRES[p.genre] || GENRES.annonce;
  const vignette = p.video ? miniatureYouTube(p.video) : p.images?.[0] ? urlMedia(p.images[0]) : null;
  const extrait = String(p.texte || '').replace(/\*\*/g, '').split('\n').find((l) => l.trim()) || '';
  return (
    <section class="mq-equipe">
      <h2 class="mq-titre">De l'équipe</h2>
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
    </section>
  );
}

const LIEN_WA = 'https://wa.me/message/MLZROIFZLESLK1';
function DeuxAcces() {
  return (
    <div class="mq-duo">
      <a class="mq-duo__accompagner" href="#/evangeliser">
        <img src="/assets/maquette/acc-duo.webp" alt="" loading="lazy" />
        <b>Accompagner<br />quelqu'un</b>
        <Icone nom="chevron" taille={22} />
      </a>
      <a class="mq-duo__wa" href={LIEN_WA} target="_blank" rel="noopener noreferrer">
        <span class="mq-duo__wa-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.4z" /><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.3-1.8-1-1 .8c-1-.4-1.8-1.2-2.2-2.2l.8-1-1-1.8z" /></svg></span>
        <b>Écris-nous<br />sur WhatsApp</b>
        <Icone nom="chevron" taille={22} />
      </a>
    </div>
  );
}

function ProchaineEtape({ reprendre }) {
  const p = useSignal(parcours), o = useSignal(orizon), pl = useSignal(plan), { lus, dernier } = useSignal(lectures);
  const carte = (lien, image, tag, titre, desc) => (
    <a class="carte ligne carte-parcours prochaine-etape" href={lien}>
      {image && <img src={image} alt="" loading="lazy" />}
      <span class="ligne__corps"><span class="pastille pastille--or pastille--mini">{tag}</span>
        <span class="ligne__titre" style="display:block">{titre}</span>
        <span class="ligne__desc">{desc}</span></span>
      <Icone nom="chevron" taille={20} />
    </a>
  );
  if (reprendre) return (
    <button class="carte ligne carte-parcours prochaine-etape" onClick={() => jouer(reprendre.piste)} style="width:100%;text-align:left">
      <span class="continuer__icone"><Icone nom="lecture" taille={22} /></span>
      <span class="ligne__corps"><span class="pastille pastille--or pastille--mini">Ta prochaine étape</span>
        <span class="ligne__titre" style="display:block">Continuer l'écoute : {reprendre.piste.titre}</span>
        <span class="ligne__desc">{formatTemps(reprendre.position)} sur {formatTemps(reprendre.duree)}</span></span>
      <Icone nom="chevron" taille={20} />
    </button>
  );
  const pc = prochainParcours(p);
  if (pc) return carte(pc.lien, pc.image, 'Ta prochaine étape · ' + pc.tag, pc.titre, pc.desc);
  if (o.faits.length && o.faits.length < 90) return carte('#/orizon/jour/' + jourCourant(), '/assets/temoignage/chaines-brisees.webp', 'Ta prochaine étape', 'Vaincre en 90 jours : jour ' + jourCourant(), 'Ta journée t\'attend. Un thème à la fois.');
  if (pl) return <CartePlanJour style="margin:0" />;
  const reprise = dernier && !lus.includes(dernier) ? ENSEIGNEMENTS.find((e) => e.id === dernier) : null;
  if (reprise) return carte('#/grandir/enseignement/' + reprise.id, reprise.image, 'Ta prochaine étape', 'Reprendre : ' + reprise.titre, 'Là où tu t\'es arrêté.');
  if (!(p.dj || []).length && !p.faits.length && !lus.length) return carte('#/grandir/niveau/fondations', '/assets/jesus/jesus-main-tendue.webp', 'Nouveau ici ?', 'Commence par les Fondations', 'Qui est Dieu, qui est Jésus, comment lui donner ta vie : les enseignements de base, dans l\'ordre.');
  return null;
}

const duree = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')}` : `${Math.round(m)} min`);

// Mes temps avec Dieu : calculé sur ce téléphone seulement, jamais envoyé nulle part.
function MesTemps() {
  useSignal(temps); useSignal(rythme);
  useEffect(() => { if (rythme.valeur === null) chargerRythme(); }, []);
  const b = bilan(7);
  const l = Object.entries(b).map(([k, v]) => ({ k, ...ACTIVITES[k], minutes: v.minutes })).filter((x) => x.minutes >= 1).sort((a, c) => c.minutes - a.minutes);
  const total = l.reduce((s, x) => s + x.minutes, 0);
  if (!total) return null;
  return (
    <>
      <div class="titre-rang">
        <h2 class="titre-section sous-rubrique" style="margin:0">Mes temps avec Dieu</h2>
        <a class="lien" href="#/equilibre">Tout voir</a>
      </div>
      <p class="ligne__desc" style="margin:-6px 4px 10px">Ces 7 derniers jours, {duree(total)} au total. Ce décompte reste sur ton téléphone.</p>
      <div class="stats-perso">
        {l.slice(0, 4).map((x) => (
          <div class="stat-perso">
            <span class="stat-perso__nom"><Icone nom={x.icone} taille={15} /> {x.nom}</span>
            <b>{duree(x.minutes)}</b>
            <span class="stat-perso__part"><i style={{ width: Math.max(4, (x.minutes / total) * 100) + '%' }} /></span>
            <span class="stat-perso__pc">{Math.round((x.minutes / total) * 100)} % de ton temps</span>
          </div>
        ))}
      </div>
    </>
  );
}

const salutation = (prenom) => {
  const h = new Date().getHours(), mot = h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';
  return prenom ? `${mot}, ${prenom}` : mot;
};

// Écran 2 : accueil.
// « Voici où tu étais » : ce qui est commencé et pas fini, avec un mot de bon retour.
function Reprises() {
  const v = useSignal(activites);
  const liste = enCours(v), f = fidelite(v);
  if (!liste.length) return f.commencees > 0 ? <a class="carte reprises reprises--mince" href="#/fidelite">Ma fidélité : {f.finies} terminé{f.finies > 1 ? 's' : ''} sur {f.commencees} commencé{f.commencees > 1 ? 's' : ''} ces 30 jours</a> : null;
  const h = liste.length ? (Date.now() - new Date(liste[0].maj)) / 36e5 : 0;
  const mot = !liste.length ? null : h >= 72 ? 'Bon retour ! Ça fait quelques jours : reprends doucement là où tu t\'étais arrêté.' : h >= 6 ? 'Bon retour ! Continue avec ce que tu avais commencé.' : 'Voici où tu étais.';
  return (
    <section class="carte reprises">
      {liste.length > 0 && <><h2>{mot}</h2>{liste.slice(0, 3).map((a) => <LigneReprise a={a} oubliable />)}</>}
      {f.commencees > 0 && <a class="reprises__fidelite" href="#/fidelite" style="display:block;margin-top:8px;color:inherit;text-decoration:none">
        <small>Ma fidélité : {f.finies} terminé{f.finies > 1 ? 's' : ''} sur {f.commencees} commencé{f.commencees > 1 ? 's' : ''} ces 30 jours</small>
        <div class="fidelite__barre"><i style={{ width: Math.round(f.taux * 100) + '%' }} /></div></a>}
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

// L'accueil tient en quelques blocs : un mot, une question, une grande action, la suite de ce que j'ai commencé,
// les quatre piliers, puis ce qui change chaque jour et chaque semaine. Les chiffres détaillés sont dans « Ma fidélité » (menu).
export function Accueil() {
  const derniere = useSignal(derniereEcoute);
  const piste = useSignal(lecteur).piste;
  const reprendre = derniere && derniere.position > 5 && derniere.position < derniere.duree - 5 && piste?.id !== derniere.piste.id ? derniere : null;
  return (
    <div class="page accueil mq">
      <Salut />
      <ProgrammeNC compact />
      <MesDisciples />
      <MaJournee />
      <BanniereNiveaux />
      <Reprendre reprendre={reprendre} />
      <DeLEquipe />
      <DeuxAcces />
    </div>
  );
}

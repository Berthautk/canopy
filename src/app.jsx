import { useEffect, useState } from 'preact/hooks';
import { Entete, Bientot, BasculeFicheBible } from './composants/Structure.jsx';
import { BarreOnglets } from './composants/Navigation.jsx';
import { Notification, FenetreMiseAJour } from './composants/Notification.jsx';
import { Demarrage } from './ecrans/Demarrage.jsx';
import { Accueil } from './ecrans/Accueil.jsx';
import { Plus } from './ecrans/Plus.jsx';
import { Publications } from './ecrans/Publications.jsx';
import { Nouveautes } from './ecrans/Nouveautes.jsx';
import { Parametres } from './ecrans/Parametres.jsx';
import { MessageAudio } from './ecrans/evangeliser/MessageAudio.jsx';
import { FormationBerger } from './ecrans/accompagner/Formation.jsx';
import { APropos } from './ecrans/APropos.jsx';
import { BibleAccueil } from './ecrans/bible/BibleAccueil.jsx';
import { Livres } from './ecrans/bible/Livres.jsx';
import { Lecture, allerLecture } from './ecrans/bible/Lecture.jsx';
import { Recherche } from './ecrans/bible/Recherche.jsx';
import { Montrer } from './ecrans/bible/Montrer.jsx';
import { Ressources } from './ecrans/bible/Ressources.jsx';
import { Sujets } from './ecrans/bible/Sujets.jsx';
import { Chemin } from './ecrans/bible/Chemin.jsx';
import { Meditation } from './ecrans/bible/Meditation.jsx';
import { Plan } from './ecrans/bible/Plan.jsx';
import { Ecouter } from './ecrans/audio/Ecouter.jsx';
import { Telechargements } from './ecrans/audio/Telechargements.jsx';
import { MiniLecteur, MiniVoix } from './composants/Audio.jsx';
import { Priere, ThemePriere } from './ecrans/priere/Priere.jsx';
import { Journal } from './ecrans/priere/Journal.jsx';
import { Jeune } from './ecrans/priere/Jeune.jsx';
import { Nuit } from './ecrans/priere/Nuit.jsx';
import { JourPriere, JoursPriere } from './ecrans/priere/JourPriere.jsx';
import { theme as themePaul, dateLongue } from './donnees/priereDuJour.js';
import { Fidelite } from './ecrans/Fidelite.jsx';
import { PriereSurMesure } from './ecrans/priere/Mesure.jsx';
import { SortieAvantFin } from './composants/SortieAvantFin.jsx';
import { EnseignementEcrit } from './ecrans/grandir/EnseignementEcrit.jsx';
import { Grandir, Enseignements, SerieEnseignements, NiveauEnseignements, TousEnseignements } from './ecrans/grandir/Grandir.jsx';
import { Parcours, PARCOURS } from './ecrans/grandir/NouveauConverti.jsx';
import { Evangeliser, Article, Rubrique } from './ecrans/evangeliser/Evangeliser.jsx';
import { Dialogue } from './ecrans/evangeliser/Dialogue.jsx';
import { Memoriser } from './ecrans/jeux/Memoriser.jsx';
import { PourQuelquun } from './ecrans/priere/PourQuelquun.jsx';
import { Conversation } from './ecrans/evangeliser/Conversation.jsx';
import { MonTemoignage } from './ecrans/evangeliser/MonTemoignage.jsx';
import { Outil } from './ecrans/evangeliser/Outil.jsx';
import { Approche } from './ecrans/evangeliser/Approche.jsx';
import { IslamAccueil, CoranListe, CoranLecture, HadithsListe, HadithPage } from './ecrans/islam/Islam.jsx';
import { RECUEILS } from './ecrans/islam/donnees.js';
import { Admin } from './ecrans/Admin.jsx';
import { Equilibre, Rappels } from './ecrans/Equilibre.jsx';
import { Formation } from './ecrans/grandir/Formation.jsx';
import { EcranDiscret, BoutonDiscret } from './composants/EcranDiscret.jsx';
import { VersCarnetBilan, AccompagnerMenu, QuiEsTu, EspaceConverti, MesDisciples, AvantRencontre, Envoye, Methodes } from './ecrans/accompagner/Parcours.jsx';
import { pasDe } from './ecrans/accompagner/Accompagner.jsx';
import { lienDisciple } from './donnees/suivi.js';
import { RencontreAccueil, Essai, Pas, Bilan, BilanSynthese, FicheDisciple, Orientations, Volumes } from './ecrans/accompagner/Accompagner.jsx';
import { DefiJour, VersetSemaine, Temoignages, ListeCinq } from './ecrans/grandir/Disciple.jsx';
import { OrizonAccueil, OrizonDoc, OrizonJour } from './ecrans/orizon/Orizon.jsx';
import { suivreRubrique } from './donnees/rythme.js';
import { CheminFoi, NiveauChemin, DefiDuJour } from './ecrans/jeux/Chemin.jsx';
import { Confidentialite, VERSION_POLITIQUE } from './ecrans/Confidentialite.jsx';
import { DemanderPriere } from './ecrans/priere/DemanderPriere.jsx';
import { EcrireEquipe } from './ecrans/EcrireEquipe.jsx';
import { compterPage } from './donnees/mesure.js';
import { Jouer, QuizDuJour, QuizThemes, BlocJeux, BLOCS, VersJeu3D } from './ecrans/jeux/Jouer.jsx';
import { PetitsAccueil, Alphabet, Compter, Trouver, CompleteMot } from './ecrans/jeux/Petits.jsx';
import { Tribunal } from './ecrans/jeux/Tribunal.jsx';
import { Pelerin } from './ecrans/jeux/Pelerin.jsx';
import { ProtectionYeux } from './ecrans/jeux/Yeux.jsx';
import { CompleteVerset } from './ecrans/jeux/CompleteVerset.jsx';
import { QuiSuisJe } from './ecrans/jeux/QuiSuisJe.jsx';
import { Ordre } from './ecrans/jeux/Ordre.jsx';
import { Duel } from './ecrans/jeux/Duel.jsx';
import { Badges } from './ecrans/jeux/Badges.jsx';
import { QUIZ } from './donnees/contenu.js';
import { PRIERES, EVANGELISATION, DIALOGUES, ENSEIGNEMENTS, NIVEAUX, DECOUVRIR_JESUS, placeDans, DJ_FONDUS, OUTILS, APPROCHES, CONVERSATIONS } from './donnees/contenu.js';
import { lecteur } from './audio/lecteur.js';
import { voix } from './audio/voix.js';
import { route, ongletDe, remplacer } from './outils/routeur.js';
import { useSignal } from './outils/signal.js';
import { reglages, modifierReglages, demanderStockagePersistant } from './donnees/reglages.js';
import { positionLecture } from './donnees/annotations.js';
import { SUJETS } from './donnees/contenu.js';
import { PAR_CODE } from './bible/references.js';

// Écrans des phases suivantes : affichés comme « Bientôt disponible » en attendant.
const A_VENIR = {
};

// Titre de la barre secondaire (avec bouton retour) selon l'écran.
function titre([a, b, c, d]) {
  if (a === 'parametres') return "Paramètres de l'application";
  if (a === 'a-propos') return 'À propos de Yeshaya';
  if (a === 'nouveautes') return 'Nouveautés';
  if (a === 'temoignages') return b ? 'Témoignage' : 'Témoignages';
  if (a === 'annonces') return b ? 'Annonce' : 'Annonces';
  if (a === 'admin') return 'Espace administrateur';
  if (a === 'plus') return null;  // le titre est dans l'image (maquette 06)
  if (a === 'equilibre') return b === 'rappels' ? 'Mes rappels' : 'Mon équilibre avec Dieu';
  if (a === 'disciple') return { defi: 'Défi de 21 jours', verset: 'Le verset de la semaine', temoignages: 'Mes témoignages', cinq: 'Ma liste des 5' }[b] || 'Mes outils de disciple';
  if (a === 'orizon') return b === 'jour' ? 'Vaincre en 90 jours · Jour ' + c : 'Vaincre en 90 jours';
  if (a === 'confidentialite') return 'Confidentialité';
  if (a === 'ecrire') return 'Nous écrire';
  if (a === 'fidelite') return 'Ma fidélité';
  if (a === 'priere' && b === 'chercher') return 'Prière sur mesure';
  if (a === 'priere' && b === 'jeune') return null;  // titre et retour dans l'image
  if (a === 'priere' && b === 'demander') return 'Demander la prière';
  if (a === 'priere' && b === 'section' && c === 'journal') return null;  // titre et retour dans l'image
  if (a === 'priere' && b === 'section') return { veilles: 'Prier maintenant', proche: 'Prier pour un proche', journal: 'Journal et demandes', combat: "Prier pour l'évangélisation", evangelisation: "Prier pour l'évangélisation" }[c] || 'Prière';
  if (a === 'jouer') return {
    'quiz-du-jour': 'Quiz du jour', themes: c ? (QUIZ.find((q) => q.id === 'quiz-' + c)?.theme ?? 'Quiz') : 'Quiz par thème', complete: 'Complète le verset',
    petits: 'Petits enfants', course: 'La course de la vie', david: 'David et Goliath', tempete: 'Paul dans la tempête', parole: 'La Parole cachée', tribunal: 'Le Tribunal de la Parole', pelerin: 'Le Pèlerin', bloc: BLOCS.find((x) => x.id === c)?.titre ?? 'Jeux',
    'qui-suis-je': 'Qui suis-je ?', chemin: 'Le Chemin de la foi', defi: 'Défi biblique du jour', memoriser: 'Mémoriser un verset', ordre: "Remets dans l'ordre", duel: 'Duel à deux', badges: 'Mes badges',
  }[b] ?? (b ? 'Jouer et apprendre' : null);
  if (a === 'islam') return b === 'coran' ? (c ? `Sourate ${c}` : 'Le Coran en français')
    : b === 'hadiths' ? 'Les hadiths' : b === 'hadith' ? `${RECUEILS[c] || 'Hadith'}, numéro ${d}` : null;  // titre et retour dans l'image
  if (a === 'telechargements') return 'Mon téléphone';
  if (a === 'ecouter') return 'Écouter';
  if (a === 'priere' && b === 'pour-quelqu-un') return c === 'jour' ? 'Prier pour un proche · Jour ' + arguments[0][3] : 'Prier pour un proche';
  if (a === 'priere' && (b === 'nuit' || b === 'sommeil')) return null;  // titre et retour dans l'image
  if (a === 'priere' && b === 'maintenant') return 'Prier maintenant';
  if (a === 'priere' && b === 'journal') return null;  // le titre est dans l'image (maquette 12)
  if (a === 'priere' && b === 'jour') return c === 'aujourdhui' || !c ? 'Prière du jour' : (themePaul(Number(c)) ? dateLongue(Number(c)) : 'Prière du jour');
  if (a === 'priere' && b === 'jours') return 'Prier comme Paul';
  if (a === 'priere' && b === 'theme') return PRIERES.find((x) => x.id === c)?.nom_court ?? PRIERES.find((x) => x.id === c)?.titre ?? 'Prière';
  if (a === 'priere' && b === 'veille') return 'Prière du jour';
  if (a === 'priere' && b === 'combat') return 'Prière';
  if (a === 'priere' && b === 'besoin') return 'Prière';
  if (a === 'accompagner') { const p = route.valeur.params || {}; const dsc = b === 'encadreur' && c && c !== 'nouveau' ? (JSON.parse(localStorage.getItem('yeshaya:disciples') || '[]').find((x) => x.id === c)?.prenom || 'Disciple') : null;
    const th = b === 'pas' ? pasDe(c) : null;
    if (!b) return 'Accompagner';
    if (b === 'suivi') return 'Suivi des nouveaux convertis';
    if (b === 'pas' && th && p.imprimer !== 'vierge' && (p.role === 'encadreur' || p.role === 'accompagnateur')) return `Thème ${th.numero} · ${th.titre}`;
    return b === 'pas' ? (p.imprimer === 'vierge' ? 'Fiche vierge' : p.role === 'encadreur' || p.role === 'accompagnateur' ? 'Fiche du berger' : 'Mon carnet') : b === 'bilan' ? (c === 'synthese' ? 'Synthèse du bilan' : 'Mon bilan de vie') : b === 'formation' ? 'Formation du berger' : b === 'disciple' ? (lienDisciple.valeur ? 'Mon programme' : 'Nouveau converti') : b === 'encadreur' ? (c === 'nouveau' ? 'Mes disciples' : d === 'accueil' ? 'Rencontre d\'accueil' : d === 'envoye' ? 'Rencontre terminée' : dsc || 'Mes disciples') : b === 'disciples' ? 'Mes disciples' : b === 'orientations' ? 'Orientations' : b === 'volumes' ? 'Les volumes' : b === 'essai' ? 'Fiche d\'essai' : b === 'accueil' ? 'Rencontre d\'accueil' : 'Suivi des nouveaux convertis'; }
  if (a === 'grandir' && b === 'enseignements') return null;  // le titre est dans l'image (maquette 14)
  if (a === 'grandir' && b === 'formation') return 'Formation';
  if (a === 'grandir' && b === 'serie') return NIVEAUX.find((x) => x.id === c)?.nom ?? 'Série';
  if (a === 'grandir' && b === 'tous') return 'Tous les enseignements';
  if (a === 'grandir' && b === 'niveau') return NIVEAUX.find((x) => x.id === c)?.nom ?? 'Enseignements';
  if (a === 'grandir' && b === 'enseignement') return ENSEIGNEMENTS.find((x) => x.id === c)?.titre ?? 'Enseignement';
  if (a === 'grandir' && b === 'nouveau-converti') return c ? (placeDans('nc', +c)?.niveau.nom || 'Enseignement') : null;
  if (a === 'grandir' && b === 'decouvrir-jesus') return c ? ((DJ_FONDUS[c] ? ENSEIGNEMENTS.find((x) => x.id === DJ_FONDUS[c]) : DECOUVRIR_JESUS.find((x) => x.jour === +c))?.titre || 'Enseignement') : null;
  if (a === 'evangeliser' && b === 'methodes') return 'Évangéliser';
  if (a === 'evangeliser' && b === 'message') return 'Message à écouter';
  if (a === 'evangeliser' && b === 'rubrique') return { presenter: 'Annoncer l\'Évangile', approches: 'Selon sa religion', temoignages: 'Témoignages', dialogues: 'Conversations', motivation: 'Pourquoi partager', formation: 'Apprendre à témoigner', objection: 'Questions difficiles', suite: 'Après la décision' }[c] ?? 'Évangéliser';
  if (a === 'evangeliser' && b === 'article') return EVANGELISATION.find((x) => x.id === c)?.titre ?? 'Évangéliser';
  if (a === 'evangeliser' && b === 'dialogue') return 'Dialogue';
  if (a === 'evangeliser' && b === 'temoignage') return 'Mon témoignage en 3 minutes';
  if (a === 'evangeliser' && b === 'conversation') return CONVERSATIONS.find((x) => x.id === c)?.titre ?? 'Évangéliser';
  if (a === 'evangeliser' && b === 'outil') return OUTILS.find((x) => x.id === c)?.titre ?? 'Évangéliser';
  if (a === 'evangeliser' && b === 'approche') return APPROCHES.find((x) => x.id === c)?.nom_court ?? 'Évangéliser';
  if (a !== 'bible' || !b) return null;
  // Pages Bible au nouveau style : le titre et le retour sont dans la grande photo.
  if (['livres', 'recherche', 'plan', 'meditation', 'sujets', 'ressources'].includes(b) || (b === 'chemin' && !c)) return null;
  return {
    livres: c && PAR_CODE[c] ? PAR_CODE[c].nom : 'Livres de la Bible', lire: 'Lire la Bible', recherche: 'Rechercher dans la Bible',
    plan: 'Plan de lecture', meditation: 'Méditation du jour', sujets: c ? SUJETS.find((s) => s.id === c)?.titre ?? 'Versets par sujet' : 'Versets par sujet',
    chemin: 'Le chemin du salut', ressources: 'Mes favoris et notes',
  }[b] ?? 'Bible';
}

// Ancienne page « Leçons d'affermissement » : ses leçons sont dans les niveaux, on y va directement.
function VersFondations() { useEffect(() => { remplacer('grandir/niveau/fondations'); }, []); return null; }
function VersNiveaux() { useEffect(() => { remplacer('grandir/enseignements'); }, []); return null; }

function Ecran({ r }) {
  const [a, b, c, d, e] = r.segments;
  const pos = useSignal(positionLecture);
  if (a === 'accueil') return <Accueil />;
  if (a === 'plus') return <Plus />;
  if (a === 'nouveautes') return <Nouveautes />;
  if (a === 'temoignages') return <Publications genre="temoignage" id={b} key={'t' + (b || '')} />;
  if (a === 'annonces') return <Publications genre="annonce" id={b} key={'a' + (b || '')} />;
  if (a === 'fidelite') return <Fidelite />;
  if (a === 'parametres') return <Parametres />;
  if (a === 'admin') return <Admin />;
  if (a === 'equilibre') return b === 'rappels' ? <Rappels /> : <Equilibre modifier={b === 'modifier'} />;
  if (a === 'accompagner') return b === 'pas' ? <Pas key={c} id={c} role={r.params.role} imprimer={r.params.imprimer} disciple={r.params.disciple} partie={r.params.partie} /> : b === 'bilan' ? (c === 'synthese' ? <BilanSynthese /> : <VersCarnetBilan />)
    : b === 'formation' ? <FormationBerger /> : b === 'suivi' ? <QuiEsTu /> : b === 'disciple' ? <EspaceConverti /> : b === 'encadreur' || b === 'disciples' ? (c === 'nouveau' ? <MesDisciples ajout /> : c && d === 'accueil' ? <RencontreAccueil disciple={c} /> : c && d === 'avant' ? <AvantRencontre id={c} /> : c && d === 'envoye' ? <Envoye id={c} fin={r.params.fin} /> : c ? <FicheDisciple id={c} /> : <MesDisciples />)
    : b === 'volumes' ? <Volumes /> : b === 'orientations' ? <Orientations /> : b === 'essai' ? <Essai /> : b === 'accueil' ? <RencontreAccueil /> : <AccompagnerMenu />;
  if (a === 'disciple') return b === 'defi' ? <DefiJour id={c} /> : b === 'verset' ? <VersetSemaine /> : b === 'temoignages' ? <Temoignages /> : b === 'cinq' ? <ListeCinq /> : <VersFondations />;   // les outils du disciple sont au début de Fondations
  if (a === 'orizon') return b === 'jour' ? <OrizonJour j={c} /> : b === 'doc' ? <OrizonDoc id={c} /> : <OrizonAccueil />;
  if (a === 'confidentialite') return <Confidentialite />;
  if (a === 'ecrire') return <EcrireEquipe />;
  if (a === 'a-propos') return <APropos />;
  if (a === 'telechargements') return <Telechargements />;
  if (a === 'islam') return b === 'coran' ? (c ? <CoranLecture key={c} n={c} vise={d} /> : <CoranListe />) : b === 'hadiths' ? <HadithsListe /> : b === 'hadith' ? <HadithPage key={c + d} recueil={c} numero={d} /> : <IslamAccueil />;
  if (a === 'jouer') return ({ 'quiz-du-jour': <QuizDuJour />, themes: <QuizThemes theme={c} niveau={d} />, complete: <CompleteVerset />,
    'qui-suis-je': <QuiSuisJe />, ordre: <Ordre id={c} />, duel: <Duel />, badges: <Badges />, chemin: c ? <NiveauChemin id={c} /> : <CheminFoi />, defi: <DefiDuJour />, memoriser: <Memoriser />,
    petits: c === 'alphabet' ? <Alphabet /> : c === 'compter' ? <Compter /> : c === 'trouver' ? <Trouver /> : c === 'mot' ? <CompleteMot /> : <PetitsAccueil />, course: <VersJeu3D jeu="course" />, david: <VersJeu3D jeu="david" />, tempete: <VersJeu3D jeu="tempete" />, parole: <VersJeu3D jeu="parole" />, tribunal: <Tribunal />, pelerin: <Pelerin />, bloc: <BlocJeux id={c} /> })[b] ?? <Jouer />;
  if (a === 'priere') return b === 'section' ? <Priere section={c} /> : b === 'demander' ? <DemanderPriere /> : b === 'journal' ? <Journal nouveau={r.params.nouveau} /> : b === 'theme' ? (PRIERES.some((x) => x.id === c) ? <ThemePriere id={c} guide={r.params.guide === '1'} /> : <Priere />) : b === 'jour' ? <JourPriere n={c} guide={r.params.guide === '1'} /> : b === 'jours' ? <JoursPriere /> : b === 'veille' ? <JourPriere n="aujourdhui" /> : b === 'combat' || b === 'besoin' ? <Priere /> : b === 'pour-quelqu-un' ? <PourQuelquun jour={c === 'jour' ? r.segments[3] : null} /> : b === 'chercher' ? <PriereSurMesure q={r.params.q || ''} /> : b === 'jeune' ? <Jeune /> : b === 'nuit' ? <Nuit /> : b === 'sommeil' ? <Nuit /> : b === 'maintenant' ? <JourPriere n="aujourdhui" /> : <Priere />;
  if (a === 'grandir' && b === 'niveau') return <NiveauEnseignements id={c} />;
  if (a === 'grandir' && b === 'tous') return <TousEnseignements />;
  if (a === 'grandir' && b === 'formation') return <VersNiveaux />;   // les 38 leçons sont déjà rangées dans Fondations et Maturité
  if (a === 'grandir' && b === 'decouvrir-jesus' && (!c || DJ_FONDUS[c])) return c ? <EnseignementEcrit id={DJ_FONDUS[c]} /> : <NiveauEnseignements id="fondations" />;
  if (a === 'grandir') return PARCOURS[b] ? <Parcours id={b} jour={c} /> : b === 'enseignement' ? <EnseignementEcrit id={c} ecouter={r.params.ecouter === '1'} /> : b === 'formation' ? <Formation /> : b === 'serie' ? <SerieEnseignements niv={c} gi={d} /> : b === 'enseignements' || !b ? <Enseignements /> : <Grandir />;
  if (a === 'evangeliser') return b === 'methodes' ? <Methodes /> : b === 'message' ? <MessageAudio id={c} /> : b === 'rubrique' ? <Rubrique id={c} /> : b === 'article' ? <Article id={c} /> : b === 'dialogue' ? <Dialogue id={c} /> : b === 'outil' ? <Outil id={c} key={c} /> : b === 'conversation' ? <Conversation id={c} key={c} /> : b === 'temoignage' ? <MonTemoignage /> : b === 'approche' ? <Approche id={c} /> : <Evangeliser />;
  if (a === 'ecouter') return <Ecouter id={b} />;
  if (a === 'bible') {
    if (!b) return <BibleAccueil />;
    if (b === 'livres') return <Livres code={c} />;
    if (b === 'lire') { if (!c || !d) { allerLecture(pos); return null; } return <Lecture code={c} c={+d} vise={e ? +e : null} ecouter={r.params.ecouter === '1'} depuisPlan={r.params.plan === '1'} portee={r.params.portee || ''} />; }
    if (b === 'recherche') return <Recherche q={r.params.q || ''} />;
    if (b === 'ressources') return <Ressources />;
    if (b === 'sujets') return <Sujets id={c} />;
    if (b === 'chemin') return <Chemin etape={c} />;
    if (b === 'meditation') return <Meditation />;
    if (b === 'plan') return <Plan jourVu={r.params.jour || ''} />;
  }
  const v = A_VENIR[a];
  if (v) return <div class="page" style="padding-top:12px"><Bientot titre={v[0]} image={v[1]} texte={v[2]} /></div>;
  return <div class="page" style="padding-top:12px"><Bientot titre="Page introuvable" texte="Cette page n'existe pas." /></div>;
}

// Une partie est en cours : les barres du haut et du bas se rangent, tout l'écran est pour le jeu.
const enPartie = ([, b, c]) => !!b && !['bloc', 'badges', 'pelerin'].includes(b) && !(['petits', 'themes', 'chemin'].includes(b) && !c);

export function App() {
  const r = useSignal(route);
  const cleRoute = r.segments.join('/');
  useEffect(() => { compterPage(r.segments); suivreRubrique(r.segments); }, [cleRoute]);
  const reg = useSignal(reglages);
  const l = useSignal(lecteur), vx = useSignal(voix);
  const [demarrage, setDemarrage] = useState(true);
  const accepte = reg.premierLancementVu && (reg.politiqueAcceptee || 0) >= VERSION_POLITIQUE;

  // Écran de démarrage : court à chaque ouverture, bandeau des engagements au premier lancement.
  useEffect(() => {
    if (accepte) { const t = setTimeout(() => setDemarrage(false), 900); return () => clearTimeout(t); }
  }, [accepte]);

  if (demarrage) {
    return (
      <Demarrage premierLancement={!accepte} miseAJour={!!reg.premierLancementVu}
        surCommencer={() => { modifierReglages({ premierLancementVu: true, politiqueAcceptee: VERSION_POLITIQUE }); demanderStockagePersistant(); setDemarrage(false); }} />
    );
  }

  // Mode « Montrer » : plein écran, sans en-tête ni onglets.
  if (r.segments[0] === 'montrer') {
    const [, code, c, v] = r.segments;
    return <><Montrer code={code} c={c} v={v} /><Notification /><EcranDiscret /></>;
  }

  return (
    <div class={'app' + (r.segments[0] === 'jouer' ? (enPartie(r.segments) ? ' app--partie' : ' app--jeux') : '') + ((l.piste && r.segments[0] !== 'ecouter') || (vx.id && vx.fond && !l.piste) ? ' app--mini' : '')}>
      {/* Les enseignements ont leur propre en-tête vert (maquette 07) : retour, logo, partager, menu. */}
      {!(r.segments[0] === 'grandir' && (r.segments[1] === 'enseignement' || ((r.segments[1] === 'decouvrir-jesus' || r.segments[1] === 'nouveau-converti') && r.segments[2]))) && <Entete titre={titre(r.segments)} />}
      <main id="contenu"><Ecran r={r} /></main>
      <ProtectionYeux actif={r.segments[0] === 'jouer'} />
      <MiniLecteur />
      <MiniVoix />
      <BarreOnglets actif={ongletDe(r.segments)} />
      <Notification />
      <SortieAvantFin />
      <BasculeFicheBible />
      <FenetreMiseAJour />
      <BoutonDiscret />
      <EcranDiscret />
    </div>
  );
}

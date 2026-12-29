import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { Entete, Bientot, BasculeFicheBible } from './composants/Structure.jsx';
import { BarreOnglets } from './composants/Navigation.jsx';
import { Notification, FenetreMiseAJour } from './composants/Notification.jsx';
import { FeuillePartage } from './composants/PartagerVerset.jsx';
import { Demarrage } from './ecrans/Demarrage.jsx';
import { Questions } from './ecrans/Questions.jsx';
import { MonChemin, Consolation, titreChemin } from './ecrans/MonChemin.jsx';
import { depart, avancerDepart, repondrePaix, CHEMINS } from './donnees/paix.js';
import { EntreeCode, TrouverBerger } from './ecrans/accompagner/Entree.jsx';
import { AjouterDisciple } from './ecrans/accompagner/Berger.jsx';
import { lireDisciples } from './donnees/carnet.js';
import { Accueil, RendezVous } from './ecrans/Accueil.jsx';
import { Plus } from './ecrans/Plus.jsx';
import { PartagerApp } from './ecrans/PartagerApp.jsx';
import { Publications } from './ecrans/Publications.jsx';
import { Nouveautes } from './ecrans/Nouveautes.jsx';
import { Parametres, PageReglage, REGLAGES, Sauvegarde } from './ecrans/Parametres.jsx';
import { Messages, Conversation as MonEchange, titreConversation } from './ecrans/Messages.jsx';
import { conversations } from './donnees/messages.js';
import { Chercher } from './ecrans/Chercher.jsx';
import { MessageAudio } from './ecrans/evangeliser/MessageAudio.jsx';
import { FormationBerger } from './ecrans/accompagner/Formation.jsx';
import { APropos } from './ecrans/APropos.jsx';
import { BibleAccueil, VersChoix } from './ecrans/bible/BibleAccueil.jsx';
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
import { MiniLecteur } from './composants/Audio.jsx';
import { EcranPriere, TempsPriere, AutresPrieres, JeuneRetraite } from './ecrans/priere/ParcoursPriere.jsx';
import { Priere, ThemePriere } from './ecrans/priere/Priere.jsx';
import { Journal } from './ecrans/priere/Journal.jsx';
import { Retraite, RetraiteEnCours, FicheRetraite, TITRES_RETRAITE } from './ecrans/priere/Retraite.jsx';
import { RETRAITE } from './donnees/contenu.js';
import { Jeune, JourDeJeune, FicheJeune, FICHES_JEUNE, TITRES_JEUNE } from './ecrans/priere/Jeune.jsx';
import { Nuit } from './ecrans/priere/Nuit.jsx';
import { Veille } from './ecrans/priere/Veille.jsx';
import { JourPriere, JoursPriere } from './ecrans/priere/JourPriere.jsx';
import { LeconPaul, LeconsDuJour } from './ecrans/priere/LeconPaul.jsx';
import { theme as themePaul, dateLongue } from './donnees/priereDuJour.js';
import { Fidelite } from './ecrans/Fidelite.jsx';
import { PriereSurMesure } from './ecrans/priere/Mesure.jsx';
import { SortieAvantFin } from './composants/SortieAvantFin.jsx';
import { EnseignementEcrit } from './ecrans/grandir/EnseignementEcrit.jsx';
import { Enseignements, SerieEnseignements, NiveauEnseignements, TousEnseignements, EtapeEnseignements, InfoNiveau, titreEtape } from './ecrans/grandir/Grandir.jsx';
import { Parcours, PARCOURS } from './ecrans/grandir/NouveauConverti.jsx';
import { Evangeliser, GroupeEvangeliser, TITRES_GROUPES, Article, Rubrique } from './ecrans/evangeliser/Evangeliser.jsx';
import { Dialogue } from './ecrans/evangeliser/Dialogue.jsx';
import { PourQuelquun } from './ecrans/priere/PourQuelquun.jsx';
import { OUVERTURES } from './donnees/ouverturesPriere.js';
import { Conversation } from './ecrans/evangeliser/Conversation.jsx';
import { MonTemoignage } from './ecrans/evangeliser/MonTemoignage.jsx';
import { Outil } from './ecrans/evangeliser/Outil.jsx';
import { Approche } from './ecrans/evangeliser/Approche.jsx';
import { IslamAccueil, CoranListe, CoranLecture, HadithsListe, HadithPage } from './ecrans/islam/Islam.jsx';
import { RECUEILS } from './ecrans/islam/donnees.js';
import { Admin } from './ecrans/Admin.jsx';
import { MenuPlus } from './ecrans/Menu.jsx';
import { Equilibre, Rappels } from './ecrans/Equilibre.jsx';
import { Formation } from './ecrans/grandir/Formation.jsx';
import { EcranDiscret, BoutonDiscret, SuiteDiscret } from './composants/EcranDiscret.jsx';
import { AideBerger, VersCarnetBilan, AccompagnerMenu, EspaceConverti, MesDisciples, AvantRencontre, Envoye, ReponsesDisciple } from './ecrans/accompagner/Parcours.jsx';
import { pasDe } from './ecrans/accompagner/Accompagner.jsx';
import { lienDisciple } from './donnees/suivi.js';
import { RencontreAccueil, Essai, Pas, Bilan, BilanSynthese, FicheDisciple, Orientations, Volumes } from './ecrans/accompagner/Accompagner.jsx';
import { DefiJour, VersetSemaine, Temoignages, ListeCinq } from './ecrans/grandir/Disciple.jsx';
import { Demenagement } from './ecrans/Demenagement.jsx';
import { suivreRubrique } from './donnees/rythme.js';
import { Confidentialite, VERSION_POLITIQUE } from './ecrans/Confidentialite.jsx';
import { DemanderPriere } from './ecrans/priere/DemanderPriere.jsx';
import { EcrireEquipe } from './ecrans/EcrireEquipe.jsx';
import { CheminSalut } from './composants/CheminSalut.jsx';
import { compterPage } from './donnees/mesure.js';
import { Jouer, BlocJeux, BLOCS, TITRES_JEUX, VersJeu, estUnJeu } from './ecrans/jeux/Jouer.jsx';
import { ProtectionYeux } from './ecrans/jeux/Yeux.jsx';
import { Badges } from './ecrans/jeux/Badges.jsx';
import { VEILLES, VEILLES_OUVERTES, veilleDuMoment, PRIERES, EVANGELISATION, DIALOGUES, ENSEIGNEMENTS, NIVEAUX, NOMS_NIVEAUX, DECOUVRIR_JESUS, placeDans, DJ_FONDUS, OUTILS, APPROCHES, CONVERSATIONS } from './donnees/contenu.js';
import { lecteur } from './audio/lecteur.js';
import { voix } from './audio/voix.js';
import { route, ongletDe, remplacer, remplacerPlein, quitterVers } from './outils/routeur.js';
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
  if (a === 'parametres') return REGLAGES[b] || 'Réglages et aide';
  if (a === 'chercher') return 'Chercher';
  if (a === 'messages') return b ? titreConversation(b) : 'Mes messages';
  if (a === 'a-propos') return 'À propos de Yeshaya';
  if (a === 'nouveautes') return 'Nouveautés';
  if (a === 'temoignages') return b ? 'Témoignage' : "Témoignages de l'équipe";
  if (a === 'annonces') return b ? 'Annonce' : 'Annonces';
  if (a === 'admin') return { detail: 'Tout le détail', suivi: 'Suivi des convertis', historique: 'Historique', rapport: 'Envoyer le rapport' }[b] || 'Espace administrateur';
  if (a === 'plus') return 'Mon espace';
  if (a === 'partager') return 'Partager Yeshaya';
  if (a === 'sauvegarde') return 'Sauvegarder mes progrès';
  if (a === 'equilibre') return b === 'rappels' ? 'Mes rappels' : 'Mon rythme et mes rappels';
  if (a === 'disciple') return { defi: 'Défi de 21 jours', verset: 'Le verset de la semaine', temoignages: 'Mes témoignages', cinq: 'Ma liste des 5' }[b] || 'Mes outils de disciple';
  if (a === 'orizon') return 'Ton parcours déménage';
  if (a === 'confidentialite') return 'Confidentialité';
  if (a === 'ecrire') return 'Nous écrire';
  if (a === 'recevoir-jesus') return 'Recevoir Jésus';
  if (a === 'mon-chemin') return b ? 'Dieu console' : titreChemin();
  if (a === 'fidelite') return 'Mon historique';
  if (a === 'priere' && (!b || b === 'temps' || b === 'maintenant')) return null;  // le titre est dans l'écran
  if (a === 'priere' && b === 'autres') return 'Autres prières';
  if (a === 'priere' && b === 'jeune-retraite') return 'Jeûne et retraite';
  if (a === 'priere' && b === 'chercher') return 'Prière sur mesure';
  if (a === 'priere' && b === 'retraite') return TITRES_RETRAITE[c] || 'Retraite spirituelle';
  if (a === 'priere' && b === 'jeune') return TITRES_JEUNE[c] || 'Jeûne';
  if (a === 'priere' && b === 'demander') return 'Demander la prière';
  if (a === 'priere' && b === 'section' && c === 'journal') return null;  // titre et retour dans l'image
  if (a === 'priere' && b === 'section') return { veilles: 'Les veilles', proche: 'Prier pour quelqu\'un', combat: 'Prier pour les perdus', evangelisation: 'Prier pour les perdus' }[c] || 'Prière';
  if (a === 'jouer') return { ...TITRES_JEUX, bloc: BLOCS.find((x) => x.id === c)?.titre ?? 'Jeux', badges: 'Mes badges', }[b] ?? 'Jeux';
  if (a === 'islam') return b === 'coran' ? (c ? `Sourate ${c}` : 'Le Coran en français')
    : b === 'hadiths' ? 'Les hadiths' : b === 'hadith' ? `${RECUEILS[c] || 'Hadith'}, numéro ${d}` : null;  // titre et retour dans l'image
  if (a === 'telechargements') return 'Installer et télécharger';
  if (a === 'ecouter') return 'Écouter';
  if (a === 'priere' && b === 'couple') return c === 'nous' ? 'Notre couple' : 'Prier en couple';
  if (a === 'priere' && b === 'pour-quelqu-un') return (OUVERTURES[c]?.nom || 'Prier pour quelqu\'un') + (d ? ' · Jour ' + d : '');
  if (a === 'priere' && (b === 'nuit' || b === 'sommeil')) return null;  // titre et retour dans l'image
  if (a === 'priere' && b === 'journal') return null;  // le titre est dans l'image (maquette 12)
  if (a === 'priere' && b === 'jour') return c === 'aujourdhui' || !c ? 'Prière du jour' : (themePaul(Number(c)) ? dateLongue(Number(c)) : 'Prière du jour');
  if (a === 'priere' && b === 'jours') return 'Prier comme Paul';
  if (a === 'priere' && b === 'lecon') return null;  // titre et retour dans l'image
  if (a === 'priere' && b === 'theme') return PRIERES.find((x) => x.id === c)?.nom_court ?? PRIERES.find((x) => x.id === c)?.titre ?? 'Prière';
  if (a === 'priere' && !VEILLES_OUVERTES && (b === 'veille' || c === 'veilles')) return '';
  if (a === 'priere' && b === 'veille') return 'Les veilles';
  if (a === 'priere' && b === 'combat') return 'Prière';
  if (a === 'priere' && b === 'besoin') return 'Prière';
  if (a === 'accompagner') { const p = route.valeur.params || {}; const dsc = b === 'encadreur' && c && c !== 'nouveau' ? (JSON.parse(localStorage.getItem('yeshaya:disciples') || '[]').find((x) => x.id === c)?.prenom || 'Disciple') : null;
    const th = b === 'pas' ? pasDe(c) : null;
    if (!b) return 'Accompagner';
    if (b === 'suivi') return 'Accompagner';
    if (b === 'aide') return "Pour t'aider";
    if (b === 'encadreur' && !c) return 'Accompagner';
    if (b === 'trouver') return 'Trouver un berger';
    if (b === 'pas' && th && p.imprimer !== 'vierge' && (p.role === 'encadreur' || p.role === 'accompagnateur')) return `Thème ${th.numero} · ${th.titre}`;
    return b === 'pas' ? (p.imprimer === 'vierge' ? 'Fiche vierge' : p.role === 'encadreur' || p.role === 'accompagnateur' ? 'Fiche du berger' : 'Mon carnet') : b === 'bilan' ? (c === 'synthese' ? 'Synthèse du bilan' : 'Mon bilan de vie') : b === 'formation' ? 'Formation du berger' : b === 'disciple' ? (lienDisciple.valeur ? 'Mon programme' : 'Nouveau converti') : b === 'encadreur' ? (c === 'nouveau' ? 'Mon disciple' : !c && !lireDisciples().length ? 'Accompagner' : d === 'accueil' ? 'Rencontre d\'accueil' : d === 'envoye' ? 'Rencontre terminée' : d === 'reponses' ? 'Ses réponses' : dsc || 'Mes disciples') : b === 'disciples' ? 'Mes disciples' : b === 'orientations' ? 'Orientations' : b === 'volumes' ? 'Les volumes' : b === 'essai' ? 'Fiche d\'essai' : b === 'accueil' ? 'Rencontre d\'accueil' : 'Suivi des nouveaux convertis'; }
  if (a === 'grandir' && b === 'enseignements') return null;  // le titre est dans l'image (maquette 14)
  if (a === 'grandir' && b === 'formation') return 'Formation';
  if (a === 'grandir' && b === 'serie') return NIVEAUX.find((x) => x.id === c)?.nom ?? 'Série';
  if (a === 'grandir' && b === 'tous') return 'Chercher un enseignement';
  if (a === 'grandir' && b === 'lecons-du-jour') return null;  // titre et retour dans l'image
  if (a === 'grandir' && b === 'niveau') return (d && titreEtape(c, +d)) || (NOMS_NIVEAUX[c] ?? 'Enseignements');
  if (a === 'grandir' && b === 'enseignement') return ENSEIGNEMENTS.find((x) => x.id === c)?.titre ?? 'Enseignement';
  if (a === 'grandir' && b === 'nouveau-converti') return c ? (placeDans('nc', +c)?.niveau.nom || 'Enseignement') : null;
  if (a === 'grandir' && b === 'decouvrir-jesus') return c ? ((DJ_FONDUS[c] ? ENSEIGNEMENTS.find((x) => x.id === DJ_FONDUS[c]) : DECOUVRIR_JESUS.find((x) => x.jour === +c))?.titre || 'Enseignement') : null;
  if (a === 'evangeliser' && (!b || b === 'methodes')) return 'Évangéliser';
  if (a === 'evangeliser' && b === 'groupe') return TITRES_GROUPES[c] || 'Évangéliser';
  if (a === 'evangeliser' && b === 'message') return 'Message à écouter';
  if (a === 'evangeliser' && b === 'rubrique') return { presenter: 'Annoncer l\'Évangile', approches: 'Selon sa religion', temoignages: 'Témoignages à écouter', apprendre: 'Apprendre à témoigner', dialogues: 'Conversations', motivation: 'Pourquoi partager', formation: 'Apprendre à témoigner', objection: 'Questions difficiles', suite: 'Après la décision' }[c] ?? 'Évangéliser';
  if (a === 'evangeliser' && b === 'article') return EVANGELISATION.find((x) => x.id === c)?.titre ?? 'Évangéliser';
  if (a === 'evangeliser' && b === 'dialogue') return 'Dialogue';
  if (a === 'evangeliser' && b === 'temoignage') return 'Mon témoignage en 3 minutes';
  if (a === 'evangeliser' && b === 'conversation') return CONVERSATIONS.find((x) => x.id === c)?.titre ?? 'Évangéliser';
  if (a === 'evangeliser' && b === 'outil') return OUTILS.find((x) => x.id === c)?.titre ?? 'Évangéliser';
  if (a === 'evangeliser' && b === 'approche') return APPROCHES.find((x) => x.id === c)?.nom_court ?? 'Évangéliser';
  if (a !== 'bible' || !b) return null;
  // Pages Bible au nouveau style : le titre et le retour sont dans la grande photo.
  if (['lire', 'livres', 'recherche', 'plan', 'sujets', 'ressources'].includes(b)) return null;
  if (b === 'meditation' || (b === 'chemin' && !c)) return 'Bible';   // le titre est sur la page : on ne le répète pas
  return {
    livres: c && PAR_CODE[c] ? PAR_CODE[c].nom : 'Livres de la Bible', recherche: 'Rechercher dans la Bible',
    plan: 'La Bible en un an', sujets: c ? SUJETS.find((s) => s.id === c)?.titre ?? 'Un verset pour moi' : 'Un verset pour moi',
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
  if (a === 'menu') return <MenuPlus />;
  if (a === 'plus') return <Plus />;
  if (a === 'partager') return <PartagerApp />;
  if (a === 'nouveautes') return <Nouveautes />;
  if (a === 'temoignages') return <Publications genre="temoignage" id={b} key={'t' + (b || '')} />;
  if (a === 'annonces') return <Publications genre="annonce" id={b} key={'a' + (b || '')} />;
  if (a === 'fidelite') return <Fidelite />;
  if (a === 'parametres') return REGLAGES[b] ? <PageReglage id={b} key={b} /> : <Parametres />;
  if (a === 'chercher') return <Chercher />;
  if (a === 'messages') return b ? <MonEchange id={b} key={b} /> : <Messages />;
  if (a === 'sauvegarde') return <Sauvegarde />;
  if (a === 'admin') return <Admin page={b} />;
  if (a === 'equilibre') return b === 'rappels' ? <Rappels /> : <>{!b && <div class="page eq-rdv"><RendezVous /></div>}<Equilibre modifier={b === 'modifier'} /></>;
  if (a === 'accompagner') return b === 'pas' ? <Pas key={c} id={c} role={r.params.role} imprimer={r.params.imprimer} disciple={r.params.disciple} partie={r.params.partie} /> : b === 'bilan' ? (c === 'synthese' ? <BilanSynthese /> : <VersCarnetBilan />)
    : b === 'aide' ? <AideBerger /> : b === 'formation' ? <FormationBerger /> : b === 'disciple' ? <EspaceConverti /> : b === 'trouver' ? <TrouverBerger /> : b === 'encadreur' || b === 'disciples' ? (c === 'nouveau' ? <AjouterDisciple /> : c && d === 'accueil' ? <RencontreAccueil disciple={c} /> : c && d === 'avant' ? <AvantRencontre id={c} /> : c && d === 'reponses' ? <ReponsesDisciple id={c} pas={r.params.pas} /> : c && d === 'envoye' ? <Envoye id={c} fin={r.params.fin} /> : c ? <FicheDisciple key={c + (r.params.voir || '')} id={c} /> : <MesDisciples />)
    : b === 'volumes' ? <Volumes /> : b === 'orientations' ? <Orientations /> : b === 'essai' ? <Essai /> : b === 'accueil' ? <RencontreAccueil /> : <AccompagnerMenu />;
  if (a === 'disciple') return b === 'defi' ? <DefiJour id={c} /> : b === 'verset' ? <VersetSemaine /> : b === 'temoignages' ? <Temoignages /> : b === 'cinq' ? <ListeCinq /> : <VersFondations />;   // les outils du disciple sont au début de Fondations
  if (a === 'orizon') return <Demenagement />;
  if (a === 'confidentialite') return <Confidentialite />;
  if (a === 'ecrire') return <EcrireEquipe />;
  if (a === 'recevoir-jesus') return <CheminSalut source={r.params.source || 'enseignement'} fermer={() => quitterVers('accueil')} />;
  if (a === 'mon-chemin') return b ? <Consolation /> : <MonChemin />;
  if (a === 'a-propos') return <APropos />;
  if (a === 'telechargements') return <Telechargements />;
  if (a === 'islam') return b === 'coran' ? (c ? <CoranLecture key={c} n={c} vise={d} /> : <CoranListe />) : b === 'hadiths' ? <HadithsListe /> : b === 'hadith' ? <HadithPage key={c + d} recueil={c} numero={d} /> : <IslamAccueil />;
  if (a === 'jouer') return estUnJeu(b) ? <VersJeu jeu={b} id={c} /> : b === 'badges' ? <Badges /> : b === 'bloc' ? <BlocJeux id={c} /> : <Jouer />;
  if (a === 'priere') return b === 'temps' || b === 'maintenant' ? <TempsPriere n={c} key={c} /> : b === 'autres' ? <AutresPrieres /> : b === 'jeune-retraite' ? <JeuneRetraite /> : b === 'section' ? (c === 'proche' ? <PourQuelquun /> : c === 'journal' || c === 'evangelisation' || c === 'combat' || (c === 'veilles' && VEILLES_OUVERTES) ? <Priere section={c} /> : <EcranPriere />) : b === 'demander' ? <DemanderPriere /> : b === 'journal' ? <Journal nouveau={r.params.nouveau} /> : b === 'theme' ? (PRIERES.some((x) => x.id === c) ? <ThemePriere id={c} guide={r.params.guide === '1'} /> : <EcranPriere />) : b === 'jour' ? <JourPriere n={c} guide={r.params.guide === '1'} courte={r.params.courte === '1'} /> : b === 'jours' ? <JoursPriere /> : b === 'lecon' ? <LeconPaul n={c} /> : b === 'veille' && !VEILLES_OUVERTES ? <EcranPriere /> : b === 'veille' ? <Veille key={c} id={VEILLES.some((x) => x.id === 'veille-' + c) ? c : veilleDuMoment().id.slice(7)} /> : b === 'combat' || b === 'besoin' ? <EcranPriere /> : b === 'couple' ? <PourQuelquun id="couple-31" jour={c} fiche={+d} code={r.params.code} prenom={r.params.prenom} /> : b === 'pour-quelqu-un' ? <PourQuelquun id={c} jour={d} prier={r.params.prier === '1'} /> : b === 'chercher' ? <PriereSurMesure q={r.params.q || ''} /> : b === 'retraite' ? (c === 'maintenant' ? <RetraiteEnCours /> : RETRAITE.fiches[c] ? <FicheRetraite id={c} key={c} /> : <Retraite />) : b === 'jeune' ? (c === 'aujourdhui' ? <JourDeJeune /> : FICHES_JEUNE[c] ? <FicheJeune id={c} key={c} /> : <Jeune />) : b === 'nuit' ? <Nuit /> : b === 'sommeil' ? <Nuit /> : <EcranPriere />;
  if (a === 'grandir' && b === 'niveau') return d ? <EtapeEnseignements key={c + d} id={c} k={+d} /> : <NiveauEnseignements key={c} id={c} />;
  if (a === 'grandir' && b === 'tous') return <TousEnseignements />;
  if (a === 'grandir' && b === 'lecons-du-jour') return <LeconsDuJour />;
  if (a === 'grandir' && b === 'formation') return <VersNiveaux />;   // les 38 leçons sont déjà rangées dans Fondations et Maturité
  if (a === 'grandir' && b === 'decouvrir-jesus' && (!c || DJ_FONDUS[c])) return c ? <EnseignementEcrit id={DJ_FONDUS[c]} /> : <NiveauEnseignements id="fondations" />;
  if (a === 'grandir') return PARCOURS[b] ? <Parcours id={b} jour={c} ecouter={r.params.ecouter === '1'} reprendre={r.params.reprendre === '1'} /> : b === 'enseignement' ? <EnseignementEcrit id={c} ecouter={r.params.ecouter === '1'} reprendre={r.params.reprendre === '1'} /> : b === 'formation' ? <Formation /> : b === 'serie' ? <SerieEnseignements niv={c} gi={d} /> : b === 'enseignements' || !b ? <Enseignements /> : <VersNiveaux />;
  if (a === 'evangeliser') return b === 'message' ? <MessageAudio id={c} ecouter={r.params.ecouter === '1'} /> : b === 'groupe' ? <GroupeEvangeliser id={c} key={c} /> : b === 'rubrique' ? <Rubrique id={c} /> : b === 'article' ? <Article id={c} /> : b === 'dialogue' ? <Dialogue id={c} /> : b === 'outil' ? <Outil id={c} key={c} /> : b === 'conversation' ? <Conversation id={c} key={c} /> : b === 'temoignage' ? <MonTemoignage /> : b === 'approche' ? <Approche id={c} /> : <Evangeliser />;
  if (a === 'ecouter') return <Ecouter id={b} />;
  if (a === 'bible') {
    if (!b) return <BibleAccueil />;
    if (b === 'livres') return <VersChoix depart={c} />;
    if (b === 'lire') { if (!c || !d) { allerLecture(pos); return null; } return <Lecture code={c} c={+d} vise={e ? +e : null} ecouter={r.params.ecouter === '1'} depuisPlan={r.params.plan === '1'} portee={r.params.portee || ''} />; }
    if (b === 'recherche') return <Recherche q={r.params.q || ''} />;
    if (b === 'ressources') return <Ressources />;
    if (b === 'sujets') return <Sujets id={c} />;
    if (b === 'chemin') return <Chemin etape={c} />;
    if (b === 'meditation') return <Meditation journee={r.params.journee === '1'} />;
    if (b === 'plan') return <Plan jourVu={r.params.jour || ''} />;
  }
  const v = A_VENIR[a];
  if (v) return <div class="page" style="padding-top:12px"><Bientot titre={v[0]} image={v[1]} texte={v[2]} /></div>;
  return <div class="page" style="padding-top:12px"><Bientot titre="Page introuvable" texte="Cette page n'existe pas." /></div>;
}

// Les écrans des onglets : un grand titre en haut, sans bouton retour.
const ongletRacine = ([a, b]) => ({ menu: 'Plus', bible: !b && 'Bible', grandir: (!b || b === 'enseignements') && 'Enseignements' }[a] || '');

// À droite du titre : ce que l'on garde, et la recherche.
const OUTILS_ONGLET = { menu: [['chercher', 'recherche', 'Chercher dans Yeshaya']], bible: [['bible/ressources', 'signet', 'Mes favoris et mes notes'], ['bible/recherche', 'recherche', 'Rechercher dans la Bible']], grandir: [['grandir/tous', 'recherche', 'Chercher un enseignement']] };

// Un jeu s'ouvre : les barres du haut et du bas se rangent.
const enPartie = ([, b]) => estUnJeu(b);

async function ecranPret() {
  try {
    const debut = Date.now();
    while (!document.querySelector('#contenu > *, .demarrage') && Date.now() - debut < 3000) await new Promise((r) => setTimeout(r, 40));
    const images = [...document.querySelectorAll('#app img')].filter((i) => { const r = i.getBoundingClientRect(); return r.width && r.top < innerHeight; });
    await Promise.race([Promise.all([document.fonts.ready, ...images.map((i) => i.decode().catch(() => {}))]), new Promise((r) => setTimeout(r, 2000))]);
  } finally { window.__yeshayaPret = true; }
}

export function App() {
  const r = useSignal(route);
  const cleRoute = r.segments.join('/');
  useEffect(() => { compterPage(r.segments); suivreRubrique(r.segments); }, [cleRoute]);
  // Changement d'écran : un fondu de 200 ms, sauf pour lire la Bible et si le téléphone demande moins d'animations.
  const premier = useRef(true);
  useLayoutEffect(() => {
    if (premier.current) { premier.current = false; return; }
    if ((r.segments[0] === 'bible' && r.segments[1] === 'lire') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.getElementById('contenu')?.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
  }, [cleRoute]);
  const reg = useSignal(reglages);
  const l = useSignal(lecteur), vx = useSignal(voix);
  const debut = useRef(cleRoute), bouge = useRef(false), dep = useSignal(depart); useSignal(lienDisciple); useSignal(conversations);
  if (cleRoute !== debut.current) bouge.current = true;
  const accepte = reg.premierLancementVu && (reg.politiqueAcceptee || 0) >= VERSION_POLITIQUE;

  // L'écran d'ouverture (index.html) attend ce signal : l'écran est dessiné, ses images et ses lettres sont là.
  useEffect(() => { ecranPret(); }, []);

  // Le nouveau départ, une seule fois pour tout le monde : la vision, l'accord, puis les deux questions. Rien n'est effacé.
  // Ouverte par un lien partagé ou un rappel, l'application montre d'abord ce contenu ; le départ vient dès que la personne va vers l'accueil ou un onglet.
  // Le lien d'un berger et les pages où l'on écrit demandent l'accord avant, comme aujourd'hui. Quand la politique de confidentialité change, on le dit une fois.
  const [a, b] = r.segments, racine = a === 'accueil' || (bouge.current && (!b || ongletRacine(r.segments)) && ['priere', 'bible', 'grandir', 'menu', 'plus', 'evangeliser', 'accompagner', 'jouer'].includes(a));
  const vision = !dep && a !== 'accompagner' || !reg.premierLancementVu, accorder = () => { scrollTo(0, 0); if (vision && dep !== '2') avancerDepart('questions'); modifierReglages({ premierLancementVu: true, politiqueAcceptee: VERSION_POLITIQUE }); demanderStockagePersistant(); };
  if ((racine && (!accepte || !dep)) || (!accepte && ['accompagner', 'ecrire'].includes(a))) return <><Demarrage key={vision ? 'v' : 'p'} miseAJour={!vision} ancien={!!reg.premierLancementVu} surCommencer={accorder} /><EcranDiscret /></>;
  if (a === 'ma-paix' || (racine && dep !== '2')) return <><Questions key={a === 'ma-paix' ? 'm' : 'q'} quitter={a === 'ma-paix' ? () => quitterVers('plus') : null} finir={async (rep) => {
    await repondrePaix(rep); if (dep !== '2') avancerDepart('2');
    // L'Évangile s'ouvre d'abord pour celui qui a un berger ou des disciples : son accueil reste le sien. Celui qui revient voit aussi tout son chemin.
    (history.state?.plein ? remplacerPlein : remplacer)(CHEMINS[rep] && (rep === 'eloigne' || lienDisciple.valeur?.code || lireDisciples().length) ? 'mon-chemin' : 'accueil');
  }} /><EcranDiscret /></>;
  if (r.segments[0] === 'accompagner' && (r.segments[1] === 'code' || (r.segments[1] === 'disciple' && r.params.code))) return <><EntreeCode key={r.params.code || ''} code0={r.params.code} /><Notification /></>;

  // Mode « Montrer » : plein écran, sans en-tête ni onglets.
  if (r.segments[0] === 'montrer') {
    const [, code, c, v] = r.segments;
    return <><Montrer code={code} c={c} v={v} journee={r.params.journee === '1'} /><FeuillePartage /><Notification /><EcranDiscret /></>;
  }

  return (
    <div class={'app' + (r.segments[0] === 'jouer' ? (enPartie(r.segments) ? ' app--partie' : ' app--jeux') : '') + ((l.piste && r.segments[0] !== 'ecouter') || (vx.id && vx.fond && !l.piste) ? ' app--mini' : '')}>
      {/* Les enseignements ont leur propre en-tête : retour, partager, menu. */}
      {!(r.segments[0] === 'grandir' && (r.segments[1] === 'enseignement' || ((r.segments[1] === 'decouvrir-jesus' || r.segments[1] === 'nouveau-converti') && r.segments[2]))) && <Entete titre={titre(r.segments)} onglet={ongletRacine(r.segments)} droite={r.segments[1] === 'niveau' && !r.segments[3] && r.segments[0] === 'grandir' ? <InfoNiveau key={r.segments[2]} id={r.segments[2]} /> : null} outils={OUTILS_ONGLET[r.segments[0]]} />}
      <main id="contenu"><Ecran r={r} /></main>
      <ProtectionYeux actif={r.segments[0] === 'jouer'} />
      <MiniLecteur />
      <BarreOnglets actif={ongletDe(r.segments)} />
      <FeuillePartage />
      <Notification />
      <SortieAvantFin />
      <BasculeFicheBible />
      <FenetreMiseAJour />
      <BoutonDiscret />
      <SuiteDiscret />
      <EcranDiscret />
    </div>
  );
}

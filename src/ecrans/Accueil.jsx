import { jourNumero, leJour } from '../outils/jour.js';
import { AccueilNC } from '../composants/ProgrammeNC.jsx';
import { chargerEtats } from '../donnees/assiduite.js';
import { lireDisciples } from '../donnees/carnet.js';
import { programmeActif } from '../donnees/programme.js';
import { faitsJour, cocherEnPartant, pasDuJour, noterJourneeFinie } from '../donnees/journee.js';
import { useEffect, useState } from 'preact/hooks';
import { activites, enCours, lienRetire } from '../donnees/activites.js';
import { RappelRetraite, ligneRetraite } from './priere/Retraite.jsx';
import { ligneCouple } from './priere/Couple.jsx';
import { RappelJeune, ligneJeune } from './priere/Jeune.jsx';
import { jeune } from '../donnees/jeune.js';
import { retraite } from '../donnees/retraite.js';
import { lien as lienCouple, mesHeures, prevu, synchroniser } from '../donnees/couple.js';
import { pq, profilDe } from '../donnees/pourQuelquun.js';
import { lienDisciple, actualiserDisciple } from '../donnees/suivi.js';
import { rendezVousAVenir, quand, telechargerAgenda, rappelerSiProche, rappelsPossibles, rappelsEtat, autoriserRappels } from '../donnees/rendezVous.js';
import { Icone, Vignette, FlammeJour } from '../composants/Icone.jsx';
import { Avatar } from '../composants/Avatar.jsx';
import { Cloche } from '../composants/Structure.jsx';
import { Carrousel, Diapo } from '../composants/Carrousel.jsx';
import { lectureAReprendre } from './bible/ReprendreLecture.jsx';
import { positionLecture, lectureFermee } from '../donnees/annotations.js';
import { PAR_CODE } from '../bible/references.js';
import { ENSEIGNEMENTS, NIVEAUX, DECOUVRIR_JESUS, DJ_FONDUS, ouvrirProgrammes, messageDeLAn } from '../donnees/contenu.js';
import { ficheDuJour } from '../donnees/priereDuJour.js';
import { parcours } from '../donnees/priere.js';
import { lectures } from '../donnees/lectures.js';
import { profil } from '../donnees/profil.js';
import { ouEnEsTu, repondre } from '../donnees/ouEnEsTu.js';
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

// ---------- Accueil, d'après la maquette « Ma journée avec Dieu » ----------
// Une seule photo, celle du design définitif (28 décembre 2026) ; tous les textes sont écrits ici, jamais dans l'image.
function Salut() {
  const prenom = useSignal(profil).prenom || useSignal(lienDisciple)?.prenom || '';
  // Le bonjour suit l'heure du téléphone, aussi quand on revient sur l'application restée ouverte.
  const [h, setH] = useState(() => new Date().getHours());
  useEffect(() => {
    const maj = () => setH(new Date().getHours()), t = setInterval(maj, 6e4);
    document.addEventListener('visibilitychange', maj);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', maj); };
  }, []);
  const bonjour = h >= 18 || h < 4 ? 'Bonsoir' : h >= 12 ? 'Bon après-midi' : 'Bonjour';
  return (
    <section class="mq-salut">
      <img class="mq-salut__photo" src="/assets/accueil/accueil-priere-prune.webp" alt="" width="852" height="556" />
      <div class="mq-salut__haut">
        <a class="mq-salut__logo" href="#/accueil" aria-label="Yeshaya, accueil"><img src="/icons/yeshaya-symbole-prune-sur-clair.svg" alt="" width="42" height="41" /><img class="logo__nom" src="/icons/yeshaya-nom-prune.svg" alt="Yeshaya" width="104" height="18" /></a>
        <Cloche />
        <a class="entete__rond" href="#/plus" aria-label="Mon espace et mes réglages">{profil.valeur.photo ? <Avatar taille={36} /> : <Icone nom="profil" taille={21} />}</a>
      </div>
      <div class="mq-salut__texte">
        <p class="mq-salut__date">{majuscule(new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }))}</p>
        <h1 class={(bonjour + prenom).length > 11 ? 'mq-salut__long' : ''}>{bonjour}{prenom ? ' ' + prenom : ''}&nbsp;!</h1>
        <p>Dieu a une parole pour toi.</p>
      </div>
    </section>
  );
}

// On retient le lien avant de cocher : sinon le bouton passe au pas suivant pendant le toucher, et on saute une étape.
const majuscule = (x) => x[0].toUpperCase() + x.slice(1);
const ouvrirPas = (id, lien) => (e) => { e.preventDefault(); cocherEnPartant(id); aller(lien.replace(/^#\//, '')); };

// « Ma journée avec Dieu » : le verset écrit en entier, trois pas, et un seul bouton qui annonce le pas suivant.
const PAS = { verset: ['Lire', 'bible', 'lire'], meditation: ['Méditer', 'mediter', 'méditer'], priere: ['Prier', 'priere', 'prier'], lecon: ['Apprendre', 'enseignements', 'apprendre'] };
function MaJournee() {
  const faits = useSignal(faitsJour); useSignal(lectures); useSignal(parcours); useSignal(ficheDuJour);
  const { pas } = pasDuJour();
  const nb = pas.filter(([id]) => faits.includes(id)).length, fini = pas.length > 0 && nb === pas.length;
  const suivant = pas.find(([id]) => !faits.includes(id));
  const verset = pas.find(([id]) => id === 'verset');
  useEffect(() => { if (fini) noterJourneeFinie(); }, [fini]);
  const part = !pas.length ? 0 : fini ? 1 : nb / pas.length;
  return (
    <section class="mq-journee" aria-label="Ma journée avec Dieu">
      <span class="mq-journee__flamme" role="img" aria-label={`${nb} étape${nb > 1 ? 's' : ''} sur ${pas.length}`}><FlammeJour part={part} /></span>
      <h2>Ma journée avec Dieu</h2>
      {verset && <VersetJournee pas={verset} />}
      <ol class="mq-trois" style={{ '--n': pas.length }}>
        {pas.map(([id, lien, , titre, desc], k) => { const fait = faits.includes(id), [verbe, icone] = PAS[id]; return (
          <li class={fait ? 'mq-trois--fait' : suivant?.[0] === id ? 'mq-trois--suivant' : ''}>
            <a href={lien} onClick={ouvrirPas(id, lien)} aria-label={`${titre} : ${desc}${fait ? ' (fait)' : ''}`}>
              <i class="mq-rond" aria-hidden="true"><Icone nom={fait ? 'verifie' : icone} taille={fait ? 22 : 23} trait={fait ? 3 : 2} /></i><b>{verbe}</b>
            </a>
          </li>); })}
      </ol>
      {suivant
        ? <a class="mq-bouton" href={suivant[1]} onClick={ouvrirPas(suivant[0], suivant[1])}>{(nb === 0 ? 'Commencer : ' : 'Continuer : ') + PAS[suivant[0]][2]}<Icone nom="chevron" taille={21} trait={2.8} /></a>
        : <p class="mq-termine"><Icone nom="verifie" taille={22} trait={3} /> Journée terminée</p>}
    </section>
  );
}
// Le texte vient de la Bible de l'application. Sans réseau et sans Bible téléchargée, on montre seulement la référence.
function VersetJournee({ pas: [, lien, , , ref] }) {
  const { ref: r, versets, erreur } = usePassage(ref);
  // L'en-tête d'un psaume (« Cantique de David. ») est rangé dans le verset 1 : il ne fait pas partie du verset à méditer.
  const texte = versets?.map((x) => (r.code === 'PSA' && x.v === 1 ? x.texte.replace(/^(De David|Cantique|Psaume|Au chef des chantres)[^\n]*\.\n/, '') : x.texte).replace(/\n/g, ' ')).join(' ');
  return (
    <a class={'mq-journee__verset' + ((texte || '').length > 220 ? ' mq-journee__verset--tres-long' : (texte || '').length > 110 ? ' mq-journee__verset--long' : '')} href={lien} onClick={ouvrirPas('verset', lien)}>
      {!erreur && <span>{texte ? `« ${texte.trim()} »` : '…'}</span>}
      <small>{ref}</small>
    </a>
  );
}

const Ligne = ({ image, titre, texte, ...x }) => {
  const T = x.href ? 'a' : 'button';
  return <T class="mq-ligne" {...(x.href ? {} : { type: 'button' })} {...x}><Vignette image={'f-' + image} /><span><b>{titre}</b><small>{texte}</small></span><Icone nom="chevron" taille={20} /></T>;
};
// La prochaine leçon de « Découvrir Jésus » qui n'est pas encore faite.
export const leconJesus = (p, lus) => DECOUVRIR_JESUS.find((l) => !(DJ_FONDUS[l.jour] ? lus.includes(DJ_FONDUS[l.jour]) : (p.dj || []).includes(l.jour)));
// Pour la personne qui découvre Jésus : sa prochaine leçon, un seul gros bouton.
function DecouvrirJesus() {
  const { lus } = useSignal(lectures), p = useSignal(parcours);
  const l = leconJesus(p, lus), total = DECOUVRIR_JESUS.length;
  const debut = l === DECOUVRIR_JESUS[0];
  return (
    <section class="mq-carte carte-simple" aria-label="Découvrir Jésus">
      <img src="/assets/jesus/jesus-main-tendue.webp" alt="" />
      <h2>Découvrir Jésus</h2>
      <p>{l ? `Leçon ${l.jour} sur ${total}` : `Tu as terminé les ${total} leçons.`}</p>
      {l && <b class="carte-simple__titre">{l.titre}</b>}
      {l ? <a class="mq-bouton" href={'#/grandir/decouvrir-jesus/' + l.jour}>{debut ? 'Commencer' : 'Continuer'}<Icone nom="chevron" taille={21} trait={2.8} /></a>
        : <button type="button" class="mq-bouton" onClick={versPremiersPas}>J'ai donné ma vie à Jésus<Icone nom="chevron" taille={21} trait={2.8} /></button>}
    </section>
  );
}
const versPremiersPas = () => { repondre('nouveau'); aller('accompagner/disciple'); };
// Pour le nouveau converti qui n'a pas encore commencé son suivi.
const PremiersPas = () => (
  <section class="mq-carte carte-simple" aria-label="Mes premiers pas">
    <h2>Mes premiers pas</h2>
    <p>Un thème par semaine, avec le code de ton berger, ou seul.</p>
    <a class="mq-bouton" href="#/accompagner/disciple">Commencer mon parcours<Icone nom="chevron" taille={21} trait={2.8} /></a>
  </section>
);
// Sa journée avec Dieu, en une petite ligne : le pas suivant.
function MaJourneeEnLigne() {
  const faits = useSignal(faitsJour); useSignal(lectures); useSignal(parcours); useSignal(ficheDuJour);
  const { pas } = pasDuJour(), suite = pas.find(([id]) => !faits.includes(id)), x = suite || pas[0];
  useEffect(() => { if (pas.length && !suite) noterJourneeFinie(); }, [!suite]);
  return x ? <Ligne image="bible" titre="Ma journée avec Dieu" texte={suite ? `${faits.length ? 'Continuer' : 'Commencer'} : ${PAS[suite[0]][2]}` : 'Journée terminée'} href={x[1]} onClick={ouvrirPas(x[0], x[1])} /> : null;
}

// ---------- Sous « Ma journée avec Dieu » : une seule ligne, la première qui s'applique ----------
//  1. un jeûne ou une retraite (en cours, ou choisis pour bientôt) ;  2. une rencontre avec un disciple ou avec son berger, aujourd'hui ou demain ;
//  3. la prière en couple du jour, pas encore faite ;  4. la leçon ou la lecture à reprendre (sept jours au plus).
// Rien à montrer : pas de ligne. Chaque ligne : { sur, titre, icone, lien } (ou « faire » à la place du lien).
const SEPT_JOURS = 7 * 864e5;
const fermeAvant = () => { try { return localStorage.getItem('yeshaya:reprendre-ferme') || ''; } catch { return ''; } };   // ce que la personne avait fermé reste fermé
function ligneRendezVous(lien) {
  const r = rendezVousAVenir(new Date(), lien)[0];
  if (!r || !/^(aujourd'hui|demain)/.test(quand(r.rdv))) return null;
  return { sur: 'Rendez-vous ' + quand(r.rdv), titre: 'Avec ' + r.avec, icone: 'calendrier', lien: r.role === 'berger' ? '#/accompagner/encadreur/' + r.id : '#/accompagner/disciple' };
}
function ligneReprise(ecoute) {
  const jour = pasDuJour().pas.map((x) => x[1].split('?')[0]), ferme = fermeAvant();
  const a = enCours().find((x) => !jour.includes(x.lien) && !lienRetire(x.lien) && ferme !== x.cle + '@' + x.maj);
  const l = lectureAReprendre(), lec = l && Date.now() - (l.maj || 0) < SEPT_JOURS ? l : null;
  if (lec && (!a || (lec.maj || 0) > Date.parse(a.maj))) return { sur: 'Reprendre ma lecture', titre: `${lec.code === 'PSA' ? 'Psaume' : PAR_CODE[lec.code].nom} ${lec.c}`, icone: 'bible', lien: `#/bible/lire/${lec.code}/${lec.c}${lec.v ? '/' + lec.v : ''}` };
  if (a) return { sur: 'Reprendre', titre: a.titre, icone: { enseignement: 'enseignements', plan: 'bible', nuit: 'lune' }[a.type] || 'priere', lien: a.lien + (a.type === 'enseignement' ? '?reprendre=1' : '') };
  if (ecoute) return { sur: `Reprendre l'écoute, ${formatTemps(ecoute.position)} sur ${formatTemps(ecoute.duree)}`, titre: ecoute.piste.titre, icone: 'ecouter', faire: () => jouer(ecoute.piste) };
  return null;
}
function UneLigne({ lien, ecoute }) {
  useSignal(activites); useSignal(faitsJour); useSignal(ficheDuJour); useSignal(positionLecture); useSignal(lectureFermee); const { lus } = useSignal(lectures);
  const j = useSignal(jeune), r = useSignal(retraite), couple = !!profilDe('couple-31', useSignal(pq)), lc = useSignal(lienCouple); useSignal(mesHeures); useSignal(prevu);
  const [, refaire] = useState(0);
  // À l'heure prévue (ou au retour sur l'application), un message programmé s'ouvre dans les Leçons sans rien toucher.
  useEffect(() => {
    const f = () => { if (!document.hidden) { ouvrirProgrammes(); refaire((n) => n + 1); } };
    f(); const t = setInterval(f, 30000); document.addEventListener('visibilitychange', f);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', f); };
  }, []);
  // Les nouvelles des disciples et du conjoint arrivent en silence.
  useEffect(() => { const d = lireDisciples(); if (d.length) chargerEtats(d).then(() => refaire((n) => n + 1)).catch(() => {}); }, []);
  useEffect(() => { if (!couple || !lc?.cle) return; synchroniser(); const t = setInterval(() => !document.hidden && synchroniser(), 60000); return () => clearInterval(t); }, [couple, lc?.cle]);
  const an = messageDeLAn();
  const x = ligneJeune(j) || ligneRetraite(r) || ligneRendezVous(lien) || ligneCouple() || ligneReprise(ecoute)
    || (an && !lus.includes(an.id) ? { sur: an.serie, titre: an.titre, icone: 'enseignements', lien: '#/grandir/enseignement/' + an.id } : null);
  if (!x) return null;
  const T = x.lien ? 'a' : 'button';
  return (
    <T class="mq-ligne mq-ligne--carre une-ligne" {...(x.lien ? { href: x.lien } : { type: 'button', onClick: x.faire })}>
      <i class="carre carre--prune"><Icone nom={x.icone} taille={23} /></i><span><small>{x.sur}</small><b>{x.titre}</b></span><Icone nom="chevron" taille={22} /></T>);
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

// L'accueil simple, pour la personne qui découvre Jésus ou qui vient de lui donner sa vie : un seul gros bouton, le reste en petites lignes.
// Tout le reste de Yeshaya est dans « Plus ». Pour changer de réponse à « Où en es-tu avec Jésus ? » : Mon espace.
const CLE_COMPLET = 'yeshaya:accueil-complet';   // les personnes qui avaient choisi « Voir tout Yeshaya » gardent l'accueil complet
const lireComplet = () => { try { return localStorage.getItem(CLE_COMPLET) === '1'; } catch { return false; } };
function MonParcours({ lien }) {
  const r = rendezVousAVenir(new Date(), lien).find((x) => x.role === 'disciple');
  return <Ligne image="accompagner" titre={r ? 'Ma rencontre et mon parcours' : 'Mon parcours'} texte={r ? quand(r.rdv) + (r.lieu ? ' · ' + r.lieu : '') : lien.mode === 'relie' ? 'Mon thème, mon carnet, mon berger' : 'Mon thème et mon carnet'} href="#/accompagner/disciple" />;
}
function AccueilSimple({ lien, etape }) {
  const programme = programmeActif(lien);
  return (
    <div class="page accueil mq mq--simple">
      <Salut />
      {!lien && etape === 'decouvre' && <DecouvrirJesus />}
      {!lien && etape === 'decouvre' && <Ligne image="salut" titre="Le chemin du salut" texte="Comprendre comment être sauvé, en 8 étapes" href="#/bible/chemin" />}
      {!lien && etape === 'nouveau' && <PremiersPas />}
      {programme ? <AccueilNC /> : lien && <MaJournee />}
      <RappelJeune />
      <RappelRetraite />
      {!lien && etape === 'nouveau' && <MaJourneeEnLigne />}
      {!lien && etape === 'decouvre' && <Ligne image="debut" titre="J'ai donné ma vie à Jésus" texte="Commencer mes premiers pas" onClick={versPremiersPas} />}
      {lien && !programme && <AccueilNC />}
      {lien && <MonParcours lien={lien} />}
      <Ligne image="nous-ecrire" titre="J'ai besoin d'aide" texte="Une question, une prière : écris-nous" href="#/ecrire?sujet=accompagnement" />
      <button type="button" class="mq-tout" onClick={ouvrirPlus}>Voir tout Yeshaya <Icone nom="chevron" taille={18} /></button>
    </div>
  );
}

// L'accueil complet : le bonjour, « Ma journée avec Dieu » et son bouton, puis une ligne au plus.
export function Accueil() {
  useSignal(leJour);
  const derniere = useSignal(derniereEcoute), piste = useSignal(lecteur).piste;
  const lien = useSignal(lienDisciple), etape = useSignal(ouEnEsTu);
  const ecoute = derniere && derniere.position > 5 && derniere.position < derniere.duree - 5 && piste?.id !== derniere.piste.id ? derniere : null;
  const [complet, setComplet] = useState(lireComplet);
  // Celui qui accompagne déjà des disciples garde l'accueil complet.
  const debutant = (lien || etape === 'decouvre' || etape === 'nouveau') && !lireDisciples().length;
  if (debutant && !complet) return <AccueilSimple lien={lien} etape={lien ? '' : etape} />;
  const simple = () => { try { localStorage.removeItem(CLE_COMPLET); } catch { /* stockage indisponible */ } setComplet(false); scrollTo(0, 0); };
  return (
    <div class="page accueil mq">
      <Salut />
      {programmeActif(lien) ? <AccueilNC /> : <MaJournee />}
      <UneLigne lien={lien} ecoute={ecoute} />
      {debutant && <button type="button" class="mq-tout" onClick={simple}>Revenir à l'accueil simple</button>}
    </div>
  );
}

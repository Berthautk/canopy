import { useEffect, useRef, useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { CarteCitation } from '../../composants/Verset.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { ENSEIGNEMENTS, NIVEAUX } from '../../donnees/contenu.js';
import { aller, remplacer, route } from '../../outils/routeur.js';
import { useSignal } from '../../outils/signal.js';
import { compter } from '../../donnees/mesure.js';
import { partager } from '../../outils/partage.js';
import { lireDisciples, compteReponses } from '../../donnees/carnet.js';
import {
  lienDisciple, etatEnvoi, continuerSeul, actualiserDisciple,
  etatDuDisciple, avancerDisciple, fixerSemaine, effacerMesDonnees, repondreDemande,
} from '../../donnees/suivi.js';
import { conseilsSemaine, messageSemaine, resoudre } from '../../donnees/semaine.js';
import { leconRecommandee } from '../../donnees/programme.js';
import { ProgrammeNC, BilanSemaine } from '../../composants/ProgrammeNC.jsx';
import { chargerEtats, assiduite } from '../../donnees/assiduite.js';
import { lireLeBilan } from '../../donnees/bilan.js';
import { BilanDomaines } from './BilanDomaines.jsx';
import { LECONS, leconsLues } from './Formation.jsx';
import { quandCourt } from '../MonParcours.jsx';
import { sansPoint } from '../../outils/typographie.js';
import { BergerSansDisciple } from './Berger.jsx';
import { EntreeCode } from './Entree.jsx';
import {
  tousLesPas, pasDe, pasSuivant, nomPas, Refs, useFiche, Attente, Encadre, BlocBilan, PAS_BILAN, aEcrit, ilYA,
} from './Accompagner.jsx';

// Nouvelle rubrique « Accompagner » (écrans E01 à E18, validés le 19 déc. 2026).
// Une chose par écran : Accompagner → Qui es-tu ? → (converti) code, prénom, Ma semaine
//                                                → (berger) mes disciples, avant la rencontre, rencontre partie par partie, fin.
// Les données ne changent pas : mêmes clés de stockage, mêmes appels au serveur que l'ancien suivi.

const IMG = (n) => `/assets/photos/${n}.webp`;
const Ic = ({ n, t = 26 }) => <span class="acn-ic" aria-hidden="true"><img src={`/assets/accompagner/ic-${n}-v1.svg`} alt="" width={t} height={t} /></span>;
const Visuel = ({ n, forme = '' }) => <div class={'acn-visuel ' + forme}><img src={IMG(n)} alt="" decoding="async" /></div>;
const Barres = ({ n, total, texte }) => (
  <div class="acn-barres"><div aria-hidden="true">{Array.from({ length: total }, (_, k) => <i class={k < n ? 'on' : ''} />)}</div><span>{texte}</span></div>);
const Coche = ({ on }) => <span class={'acn-rond' + (on ? ' acn-rond--on' : '')} aria-hidden="true">{on && <Icone nom="verifie" taille={16} />}</span>;

// Numéros des questions : une seule numérotation, du premier « Vrai ou faux » à la dernière question du thème.
function numerotation(f) {
  const numeros = new Map(), parPartie = []; let n = 0;
  f.parties.forEach((p) => {
    const debut = n + 1;
    p.elements.forEach((e) => { if (e.type === 'question') numeros.set(e, ++n); else if (e.type === 'vf') e.items.forEach((it) => numeros.set(it, ++n)); });
    parPartie.push(n >= debut ? [debut, n] : null);
  });
  return { numeros, parPartie, total: n };
}
const plage = (parPartie, de, a = parPartie.length - 1) => {
  const l = parPartie.slice(de, a + 1).filter(Boolean);
  return l.length ? [l[0][0], l[l.length - 1][1]] : null;
};
const questionsDe = (r) => (r ? (r[0] === r[1] ? `à la question ${r[0]}` : `aux questions ${r[0]} à ${r[1]}`) : 'aux questions');
const maj = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const nomPartie = (t) => maj(t.replace(/^Pour commencer : /, '').replace(/ \?$/, '').split(' : ')[0]);
// « Jean 1 à Jean 7, un chapitre par jour » ; des passages (avec « : ») restent « un texte par jour ».
const lectureCourte = (jours) => (!jours?.length ? '' : jours.length === 1 ? jours[0] : `${jours[0]} à ${jours[jours.length - 1]}, ${jours.some((j) => j.includes(':')) ? 'un texte' : 'un chapitre'} par jour`);

// Barre du haut des grands écrans d'Accompagner : l'en-tête et la barre du bas de l'app sont cachés,
// on ne voit que l'écran (retour à gauche, accueil de l'app à droite).
export function Haut({ titre, retour }) {
  return (
    <div class="acn-haut">
      <button class="acn-haut__btn" onClick={() => (retour ? remplacer(retour) : history.back())} aria-label="Retour"><Icone nom="retour" taille={21} trait={2.3} /></button>
      <span class="acn-haut__titre">{titre}</span>
      <button class="acn-haut__btn" onClick={() => aller('accueil')} aria-label="Quitter Accompagner, revenir à l'accueil"><Icone nom="accueil" taille={20} /></button>
    </div>
  );
}

// ---------- Fenêtre superposée (modèle donné le 19 déc. : carte arrondie au centre, écran assombri) ----------
// Une chose par fenêtre. Le bouton principal ne s'active qu'une fois le contenu lu jusqu'en bas.
// pied(lu) rend les boutons du bas ; « lu » passe à vrai quand on a défilé jusqu'au bout (ou si tout tient à l'écran).
export function Fenetre({ pastille, titre, fermer, pied, grand, sansIndice, children }) {
  const corps = useRef(null), [lu, setLu] = useState(false);
  const verifier = () => { const el = corps.current; if (el && el.scrollTop + el.clientHeight >= el.scrollHeight - 16) setLu(true); };
  useEffect(() => {
    const t = setTimeout(verifier, 80), html = document.documentElement, avant = html.style.overflow;
    html.style.overflow = 'hidden';
    const esc = (e) => { if (e.key === 'Escape' && fermer) fermer(); };
    addEventListener('keydown', esc); addEventListener('resize', verifier);
    return () => { clearTimeout(t); html.style.overflow = avant; removeEventListener('keydown', esc); removeEventListener('resize', verifier); };
  }, []);
  return (
    <div class="acn acn-voile2" role="dialog" aria-modal="true" aria-label={titre}>
      <div class={'acn-f' + (grand ? ' acn-f--grand' : '')}>
        {fermer && <button class="acn-f__x" onClick={fermer} aria-label="Fermer"><Icone nom="fermer" taille={22} /></button>}
        <div class="acn-f__tete">
          {pastille && <span class="acn-f__pastille">{pastille}</span>}
          <h2 class="acn-f__titre">{titre}</h2>
        </div>
        <div class="acn-f__corps" ref={corps} onScroll={verifier}>{children}</div>
        {pied && <div class="acn-f__pied">
          {pied(lu)}
          {!lu && !sansIndice && <p class="acn-f__indice" aria-live="polite">Fais défiler jusqu'en bas pour continuer</p>}
        </div>}
      </div>
    </div>
  );
}

// L'ancienne page « Bilan de vie » à part : le bilan se remplit maintenant dans le carnet du thème 1 (« Ma vie avant Christ »).
export function VersCarnetBilan() {
  useEffect(() => { remplacer('accompagner/pas/pas-01-le-salut'); }, []);
  return null;
}

// ---------- Pièces communes de l'écran « Accompagner » (réorganisé le 23 déc. 2026) ----------
export const Tete = ({ titre, texte }) => (
  <section class="ac2-tete"><img src="/assets/photos/grandir-accompagnement.webp" alt="" /><div>{titre && <h1>{titre}</h1>}{texte && <p>{texte}</p>}</div></section>);
export const Titre = ({ children }) => <h2 class="ac2-titre">{children}</h2>;
// Une ligne qui s'ouvre quand on la touche : ce qui sert moins souvent ne prend pas de place.
export const Pli = ({ titre, sous, ouvert, children }) => (
  <details class="ac2-pli" open={ouvert}><summary><span><b>{titre}</b>{sous && <small>{sous}</small>}</span><Icone nom="chevron" taille={20} /></summary><div class="ac2-pli__corps">{children}</div></details>);
const Lien = ({ href, titre, sous }) => <a class="ac2-ligne" href={href}><span><b>{titre}</b>{sous && <small>{sous}</small>}</span><Icone nom="chevron" taille={20} /></a>;
// Une rencontre reste « prochaine » jusqu'à trois heures après son début.
export const rdvAVenir = (r) => { const t = r ? Date.parse(r) : NaN; return !isNaN(t) && t > Date.now() - 3 * 36e5 ? new Date(t) : null; };
export const jourHeure = (d) => d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) + ' à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ');

// ---------- E01 · Accompagner : l'écran s'adapte à la personne ----------
// Berger : ses disciples. Nouveau converti : son thème et ses gestes du jour. Sinon : « Ajouter mon disciple », et le code reçu d'un berger.
export function AccompagnerMenu() {
  const l = useSignal(lienDisciple);
  if (lireDisciples().length) return <MesDisciples />;
  if (l) return <MaSemaine />;
  return <BergerSansDisciple />;
}

// ---------- Nouveau converti ----------
export function EspaceConverti() {
  const l = useSignal(lienDisciple);
  return l ? <MaSemaine /> : <EntreeCode />;
}

// Nouveau téléphone : le berger compare ce numéro avec celui de sa fiche, puis il accepte.
function AttenteBerger({ l }) {
  const message = `Bonjour ! J'ai changé de téléphone. J'ai besoin de ton accord dans Yeshaya pour retrouver mon carnet. Mon numéro : ${l.numero}. Ouvre « Accompagner », puis mon nom.`;
  return (
    <section class="ac2-demande" aria-label="En attente de ton berger">
      <h2>Ton berger doit donner son accord</h2>
      <p>Tu as changé de téléphone. Donne-lui ce numéro :</p>
      <p class="acn-code" aria-label={'Numéro ' + l.numero}>{l.numero}</p>
      <p>Dès qu'il accepte, tes réponses reviennent ici. Personne d'autre ne peut les ouvrir.</p>
      <button class="acn-bouton" onClick={() => partager({ titre: 'Mon numéro Yeshaya', texte: message })}><Icone nom="partager" taille={20} /> Prévenir mon berger</button>
      <button class="acn-lien" onClick={actualiserDisciple}>Il a accepté : vérifier maintenant</button>
    </section>
  );
}
// Côté berger : la demande, en haut de la fiche.
export function DemandeTelephone({ d, demande, apres }) {
  const [envoi, setEnvoi] = useState(false);
  const repondre = async (accord) => {
    if (!accord && !confirm(`Refuser cette demande ? Ce téléphone ne verra rien. ${d.prenom} garde l'accès sur son ancien téléphone.`)) return;
    setEnvoi(true);
    try { await repondreDemande(d, demande.numero, accord); notifier(accord ? `Accepté : ${d.prenom} retrouve son carnet` : 'Demande refusée'); } catch (err) { notifier(err.message); }
    setEnvoi(false); apres();
  };
  return (
    <section class="ac2-demande" aria-label="Demande de changement de téléphone">
      <h2>{d.prenom} a changé de téléphone ?</h2>
      <p>Quelqu'un demande à ouvrir son carnet sur un autre téléphone. Appelle {d.prenom} et demande-lui le numéro affiché sur son écran. Ce doit être :</p>
      <p class="acn-code" aria-label={'Numéro ' + demande.numero}>{demande.numero}</p>
      <p>Si c'est bien {d.prenom} et si le numéro est le même, accepte. Sinon, refuse : personne ne verra ses réponses.</p>
      <button class="acn-bouton" disabled={envoi} onClick={() => repondre(true)}>C'est bien {d.prenom}, j'accepte</button>
      <button class="acn-bouton acn-bouton--contour" disabled={envoi} onClick={() => repondre(false)}>Refuser</button>
    </section>
  );
}

// E13 · Mon parcours : le thème et le carnet en haut, puis les gestes du jour.
function MaSemaine() {
  const l = useSignal(lienDisciple), env = useSignal(etatEnvoi);
  const attente = l.mode === 'attente';
  useEffect(() => { actualiserDisciple(); if (!attente) return; const t = setInterval(actualiserDisciple, 20000); return () => clearInterval(t); }, [attente]);
  const p = pasDe(l.pas) || pasDe('pas-01-le-salut'), f = useFiche(p.id).f;
  const relie = l.mode === 'relie', rdv = rdvAVenir(l.rdv), berger = lireDisciples().length > 0;
  const s = l.semaine?.pas === p.id ? l.semaine : null;
  const suite = s && !s.fini && f?.parties[(s.partie ?? -1) + 1]?.titre;
  const reco = leconRecommandee(l);
  const liste = tousLesPas().filter((x) => x.id && x.volume === p.volume);
  // En route avant le nouvel ordre : tout ce qui n'est plus à faire est déjà fait.
  const faits = l.reste && p.volume === 1 ? liste.filter((x) => x.id !== p.id && !l.reste.includes(x.id)) : liste.slice(0, liste.findIndex((x) => x.id === p.id));
  return (
    <div class="page acn acn-semaine">
      <Haut titre="Mon parcours" retour={berger ? 'accompagner' : 'accueil'} />
      {l.arret && <p class="ac2-attention">{l.arret === 'refus' ? "Ta demande n'a pas été acceptée, ou une autre demande l'a remplacée. Parle avec ton berger, puis entre de nouveau ton code plus bas." : l.arret === 'berger' ? 'Ton berger a arrêté ce suivi. Tes réponses restent sur ce téléphone : tu peux continuer seul. Si tu reçois un nouveau code, entre-le plus bas.' : 'Ton carnet est maintenant relié sur un autre téléphone. Ici, ton berger ne voit plus ce que tu écris. Pour revenir sur ce téléphone, entre de nouveau ton code plus bas.'}</p>}
      <Tete titre={l.prenom ? <>Bonjour<br />{l.prenom}</> : 'Bonjour'} texte={<>Un pas de plus<br />avec Jésus.</>} />
      {attente && <AttenteBerger l={l} />}
      <section class="ac2-carte" aria-label="Mon thème de la semaine">
        <small>Mon thème de la semaine</small>
        <h2>{nomPas(p)}</h2>
        {suite && <p>À reprendre : {suite}</p>}
        {(l.semaine?.mot || reco) && <div class="ac2-mot"><small>Ton berger te recommande</small>{reco && <a href={reco.lien}>{reco.titre}<Icone nom="chevron" taille={18} trait={2.6} /></a>}{l.semaine?.mot && <span>« {l.semaine.mot} »</span>}</div>}
        <p>{attente ? 'Tu peux déjà travailler : ce que tu écris reste sur ce téléphone.' : !relie ? "Tu avances seul pour l'instant." : rdv ? <>Rencontre avec ton berger :<br />{jourHeure(rdv)}{l.lieu ? ' · ' + l.lieu : ''}</> : 'Prochaine rencontre : pas encore fixée'}</p>
        <div class="ac2-boutons"><a class="ac2-bouton" href={'#/accompagner/pas/' + p.id}><Icone nom="note" taille={20} /> Ouvrir mon carnet</a></div>
      </section>
      <ProgrammeNC />
      <Titre>Et aussi</Titre>
      <Pli titre="Ce que Dieu m'a appris cette semaine" sous={relie ? 'Quelques lignes que ton berger lira' : 'Quelques lignes pour garder le fil'}><BilanSemaine /></Pli>
      {faits.length > 0 && <Pli titre={`Mes thèmes déjà faits (${faits.length})`} sous="À relire quand tu veux">
        {faits.map((x) => <a class="acn-rang" href={'#/accompagner/pas/' + x.id}><Coche on /><span class="acn-rang__texte">{nomPas(x)}</span></a>)}</Pli>}
      <Pli titre={relie || attente ? 'Mon berger et mon code' : "J'ai un code de berger"} sous={attente ? 'Annuler ma demande, effacer' : relie ? `Code ${l.code}, arrêter le lien, effacer` : 'Entrer le code, ou tout effacer'}>
        <p>{relie ? <>Mon code : <b>{l.code}</b>. Ton berger voit ce que tu écris dans ton carnet{env.statut === 'attente' ? ' (envoi en attente de réseau)' : ''}.</> : attente ? <>Mon code : <b>{l.code}</b>. Ta demande attend l'accord de ton berger.</> : "Tu n'as pas encore de berger. Quand tu en auras un, il te donnera un code à entrer ici."}</p>
        {!relie && !attente && <button class="acn-bouton acn-bouton--contour" onClick={() => aller('accompagner/code')}>Entrer le code de mon berger</button>}
        {(relie || attente) && <button class="acn-bouton acn-bouton--contour" onClick={() => { if (!relie || confirm('Arrêter le lien avec ton berger ? Il ne verra plus tes réponses. Ton carnet reste sur ce téléphone, et tu continues à ton rythme.')) continuerSeul(); }}>
          {attente ? 'Annuler ma demande' : 'Arrêter le lien avec mon berger'}</button>}
        {relie && <a class="acn-lien" style="display:block;text-align:center" href="#/ecrire?sujet=signaler">Signaler un problème</a>}
        <button class="acn-bouton acn-bouton--contour acn-danger" onClick={async () => { if (confirm('Tout effacer de ce téléphone : ton prénom, tes réponses, ton bilan de vie et le lien avec ton berger ? Cela ne peut pas être annulé.')) { await effacerMesDonnees(); notifier('Tout a été effacé'); } }}>
          <Icone nom="corbeille" taille={18} /> Tout effacer de ce téléphone</button>
      </Pli>
      <Lien href="#/ecrire?sujet=accompagnement" titre="J'ai besoin d'aide" sous="Une question, une prière : écris-nous" />
      <Lien href="#/accompagner/encadreur" titre={berger ? 'Mes disciples' : "J'accompagne quelqu'un"} sous={berger ? 'Les personnes que tu accompagnes' : 'Devenir berger à ton tour'} />
    </div>
  );
}

// ---------- Berger ----------
// E05 · Mes disciples (E16 si personne)
export function MesDisciples() {
  const [l, setL] = useState(lireDisciples), [etats, setEtats] = useState({}), moi = useSignal(lienDisciple);
  useEffect(() => { chargerEtats(l).then((e) => { setEtats(e); setL(lireDisciples()); }).catch(() => {}); }, []);
  if (!l.length) return <BergerSansDisciple code={!moi} />;
  return (
    <div class="page mq brg">
      <AFaire l={l} />
      <h3 class="brg__titre">Mes disciples <a href="#/accompagner/encadreur/nouveau">Ajouter</a></h3>
      {l.map((x, i) => <LigneDisciple d={x} i={i} e={etats[x.id]} charge={!!x.code && !(x.id in etats)} />)}
      <a class="mq-ligne mq-ligne--carre brg__aide" href="#/accompagner/aide"><i class="carre carre--prune"><Icone nom="pourquoi" taille={24} /></i><span><b>Pour t'aider</b><small>Formation, volumes, orientations</small></span><Icone nom="chevron" taille={22} /></a>
      {moi && <a class="mq-ligne mq-ligne--carre" href="#/accompagner/disciple"><i class="carre carre--orange"><Icone nom="debut" taille={22} /></i><span><b>Mon propre parcours</b><small>Je suis aussi accompagné · {nomPas(pasDe(moi.pas) || pasDe('pas-01-le-salut'))}</small></span><Icone nom="chevron" taille={22} /></a>}
    </div>
  );
}

// La carte du haut : la prochaine rencontre ; sinon la rencontre d'accueil à faire ; sinon un rendez-vous à fixer.
function AFaire({ l }) {
  const prevu = l.map((d) => ({ d, r: rdvAVenir(d.rdv) })).filter((x) => x.r).sort((a, b) => a.r - b.r)[0], q = prevu && quandCourt(prevu.d.rdv);
  const d = prevu?.d || l.find((x) => !x.accueil) || l[0], p = pasDe(d.pas) || pasDe('pas-01-le-salut'), fiche = '#/accompagner/encadreur/' + d.id;
  return (
    <section class="brg__carte" aria-label="À faire">
      <small>{prevu ? 'Prochaine rencontre, ' + q[0].toLowerCase() + q.slice(1) : 'Pas encore de date'}</small>
      <h2>Avec {d.prenom}</h2>
      <p>{d.accueil ? `Thème ${p.numero} : ${sansPoint(p.titre)}` : "La rencontre d'accueil"}{prevu && d.lieu ? ' · ' + d.lieu : ''}</p>
      <a class="mq-bouton" href={prevu ? fiche + '/avant' : fiche + '?voir=rdv'}>{prevu ? 'Préparer la rencontre' : 'Fixer la date'}<Icone nom="chevron" taille={21} trait={2.8} /></a>
    </section>
  );
}
const TEINTES = ['rose', 'bleu', 'prune', 'vert'];
function LigneDisciple({ d, e, charge, i = 0 }) {
  const p = pasDe(d.pas) || pasDe('pas-01-le-salut'), c = e?.carnets?.[d.pas], rdv = rdvAVenir(d.rdv);
  const enCours = d.semaine?.pas === d.pas && !d.semaine.fini;
  const f = useFiche(p.id).f, rep = f ? compteReponses(f, c) : null;
  const a = d.code && e?.rejoint ? assiduite(e.carnets) : null;
  const travail = !d.code ? 'Travaille sur papier'
    : charge ? 'Chargement de son travail…'
    : !e ? "Pas de réseau : son travail s'affichera plus tard"
    : !e.rejoint ? `N'a pas encore entré son code (${d.code})`
    : e.demande ? 'Demande à revenir depuis un autre téléphone : ouvre sa fiche'
    : e.arrete ? 'A arrêté le lien : prends de ses nouvelles'
    : (rep?.fait ? `${rep.fait} réponse${rep.fait > 1 ? 's' : ''} sur ${rep.total}` : 'Pas encore de réponse') + (a && !a.sansDonnee ? ` · actif ${a.actifs} jour${a.actifs > 1 ? 's' : ''} sur 7` : '');
  const proche = rdv && rdv - Date.now() < 6 * 864e5;
  return (
    <a class="mq-ligne mq-ligne--carre" href={'#/accompagner/encadreur/' + d.id}>
      <i class={'carre carre--rond carre--' + TEINTES[i % 4]} aria-hidden="true">{(d.prenom[0] || '?').toUpperCase()}</i>
      <span><b>{d.prenom}</b><small>{!d.accueil ? "Rencontre d'accueil à faire" : nomPas(p) + (enCours ? `, partie ${(d.semaine.partie ?? -1) + 2}` : '')}</small><small>{travail}</small></span>
      {rdv && <em>{rdv.toLocaleDateString('fr-FR', proche ? { weekday: 'long' } : { day: 'numeric', month: 'short' })}</em>}
      <Icone nom="chevron" taille={20} />
    </a>
  );
}
// « Pour t'aider » : tout ce qui sert au berger, sur une seule page.
export function AideBerger() {
  const n = leconsLues().filter((x) => LECONS.some((y) => y.id === x)).length;
  const Rang = ({ lien, icone, couleur, titre, sous }) => <a class="mq-ligne mq-ligne--carre" href={lien}><i class={'carre carre--' + couleur}><Icone nom={icone} taille={22} /></i><span><b>{titre}</b><small>{sous}</small></span><Icone nom="chevron" taille={22} /></a>;
  return (
    <div class="page mq brg">
      <Rang lien="#/accompagner/formation" icone="enseignements" couleur="rose" titre="Me former" sous={!n ? '6 leçons courtes, quand tu veux' : n === LECONS.length ? 'Leçons lues, à relire quand tu veux' : `${n} sur ${LECONS.length} leçons lues`} />
      <Rang lien="#/accompagner/accueil" icone="main-coeur" couleur="prune" titre="La rencontre d'accueil" sous="Le déroulé de la toute première rencontre" />
      <Rang lien="#/accompagner/volumes" icone="livres" couleur="bleu" titre="Les volumes et leurs thèmes" sous="Imprimer la fiche vierge de chaque thème" />
      <Rang lien="#/accompagner/orientations" icone="chemin-route" couleur="vert" titre="Les orientations par domaine" sous="Selon ce que révèle le bilan de vie" />
      <Rang lien="#/grandir/enseignement/islam-15-accompagner-un-ancien-musulman" icone="musulman" couleur="orange" titre="Tu accompagnes un ancien musulman ?" sous="La méthode, les précautions, les thèmes" />
      <Rang lien="#/accompagner/essai" icone="note" couleur="ardoise" titre="Fiche d'essai des bergers" sous="Pour nous dire ce qui marche, et ce qui manque" />
    </div>
  );
}

// E06 · Avant la rencontre : d'abord les consignes du berger, une fenêtre à la fois, puis la rencontre du thème.
const CLE_CONSIGNES = 'yeshaya:consignes-lues';
const consignesLues = () => { try { return JSON.parse(localStorage.getItem(CLE_CONSIGNES) || '[]'); } catch { return []; } };
const marquerConsignes = (cle) => { try { localStorage.setItem(CLE_CONSIGNES, JSON.stringify([...consignesLues().filter((x) => x !== cle), cle].slice(-60))); } catch {} };
const Liste = ({ l, t: tr = (x) => x }) => <ul class="acn-f__liste">{l.map((t) => <li><TexteRefs texte={tr(t)} /></li>)}</ul>;
// Le guide du berger compte seulement les questions ; l'écran numérote aussi les « Vrai ou faux » placés avant.
export const dureeDe = (l) => { const t = l.reduce((n, x) => n + x.minutes, 0); return t >= 60 ? `environ ${Math.floor(t / 60)} h${t % 60 ? ' ' + String(t % 60).padStart(2, '0') : ''}` : `environ ${t} minutes`; };
const decaler = (n) => (t) => (n ? t.replace(/\b([Qq]uestions?) (\d+)(?:( à | et )(\d+))?/g, (m, w, a, sep, b) => `${w} ${+a + n}${sep ? sep + (+b + n) : ''}`) : t);

export function AvantRencontre({ id }) {
  const d = lireDisciples().find((x) => x.id === id);
  const p = d ? pasDe(d.pas) || pasDe('pas-01-le-salut') : null;
  const etat = useFiche(p?.id || 'pas-01-le-salut'), f = etat.f;
  const cle = (d?.id || '') + ':' + (p?.id || '');
  const [vue, setVue] = useState(() => (d?.accueil && !consignesLues().includes(cle) ? 0 : -1)), [cloture, setCloture] = useState(false);
  if (!d) return <div class="page acn"><p class="acn-sous">Personne introuvable. <a class="acn-lien" href="#/accompagner/encadreur">Mes disciples</a></p></div>;
  if (!f) return <Attente etat={etat} />;
  const a = f.accompagnateur;
  // Où reprendre : là où la dernière rencontre s'est arrêtée (sinon au début du thème).
  const s = d.semaine?.pas === p.id && !d.semaine.fini ? d.semaine : null, debut = Math.min(f.parties.length - 1, (s?.partie ?? -1) + 1);
  const ns = f.seances ? f.seances.findIndex((x) => debut <= x.derniere_partie) + 1 : 0;
  const etapes = ns ? a.deroulement.filter((x) => x.seance === ns) : a.deroulement;
  const duree = (ns ? f.seances[ns - 1].titre + ' sur ' + f.seances.length + ', ' : '') + dureeDe(etapes);
  const { parPartie } = numerotation(f);
  const premiereQ = f.parties.flatMap((x) => x.elements).findIndex((e) => e.type === 'question');
  const tr = decaler(f.parties.flatMap((x) => x.elements).slice(0, premiereQ < 0 ? 0 : premiereQ).filter((e) => e.type === 'vf').reduce((n, e) => n + e.items.length, 0));
  const consignes = [
    { titre: 'Préparer et mener la rencontre', corps: <>
      <p class="acn-sous acn-sous--or">{f.titre} · {duree}</p>
      <h3 class="acn-f__h">Avant la rencontre</h3><Liste l={a.preparation} t={tr} />
      <h3 class="acn-f__h">Le déroulé</h3>
      <ol class="acn-f__deroule">{etapes.map((x) => <li><b>{x.titre}</b> <small>{x.minutes} min</small><Liste l={x.conseils} t={tr} /></li>)}</ol>
      <h3 class="acn-f__h">Points de vigilance</h3><Liste l={a.vigilance} t={tr} />
      <p class="acn-note">Pour chaque question : « Qu'as-tu répondu ? Pourquoi ? » Si la réponse est juste, félicite et passe à la suite. Sinon, explique avec les notes de la réponse attendue. Vise 2 h 30 au plus.</p>
    </> },
    { titre: 'Le but pour toi, berger', corps: <>
      <Visuel n="grandir-planter-arbre" forme="acn-visuel--fenetre" />
      <p class="acn-sous">Ce que tu cherches pendant la rencontre avec {d.prenom} :</p>
      <Liste l={a.but} t={tr} />
    </> },
    { titre: 'À faire pendant la rencontre', corps: <>
      <p class="acn-sous">{ns ? `Ce thème se fait en ${f.seances.length} séances, une par semaine. ` : ''}Une partie par écran. Touche Suivant pour passer à la partie suivante, et « Rencontre terminée » quand vous vous arrêtez.</p>
      <ol class="acn-f__parties">{f.parties.map((x, k) => <li>{f.seances && <Seance f={f} k={k} />}<span class="acn-avatar" aria-hidden="true">{k + 1}</span><span><b>{nomPartie(x.titre)}</b>{parPartie[k] && <small>{parPartie[k][0] === parPartie[k][1] ? `Question ${parPartie[k][0]}` : `Questions ${parPartie[k][0]} à ${parPartie[k][1]}`}</small>}</span></li>)}</ol>
      <p class="acn-note">Si le thème est terminé, {d.prenom} reçoit le thème suivant. Sinon, {d.prenom} reçoit des devoirs chaque jour jusqu'à votre prochaine rencontre.</p>
    </> },
  ];
  const c = consignes[vue];
  return (
    <div class="page acn acn-pas-a-pas">
      <Haut titre={d.prenom} retour="accompagner/encadreur" />
      <Visuel n="grandir-accompagnement" forme="acn-visuel--large" />
      {!d.accueil ? <>
        <h2 class="acn-titre">D'abord, la rencontre d'accueil</h2>
        <p class="acn-sous">Accueillir {d.prenom}, l'encourager et lui présenter le parcours</p>
        <div class="acn-bas acn-bas--seul"><a class="acn-bouton" href={'#/accompagner/encadreur/' + d.id + '/accueil'}>Commencer la rencontre d'accueil</a></div>
      </> : <>
        <h2 class="acn-titre">Rencontre du thème {f.numero}</h2>
        <p class="acn-sous acn-sous--or">{f.titre} · {duree}</p>
        <a class="acn-carte acn-ligne acn-ligne--or" href={`#/accompagner/pas/${p.id}?role=encadreur&disciple=${d.id}&partie=${debut}`}>
          <Ic n="lecture" /><span class="acn-ligne__corps"><b>Thème {f.numero} · {f.titre}</b><small>{debut ? `À reprendre : ${nomPartie(f.parties[debut].titre)}` : `${f.parties.length} parties, une par écran, avec ${d.prenom}`}</small></span><Icone nom="chevron" taille={20} />
        </a>
        <button class="acn-bouton acn-bouton--contour" onClick={() => setVue(0)}><Icone nom="note" taille={18} /> Relire les consignes du berger</button>
        <button class="acn-bouton acn-bouton--contour" onClick={() => setCloture(true)}><Icone nom="verifie" taille={18} /> Rencontre terminée</button>
        <a class="acn-lien acn-lien--bloc" href={'#/accompagner/encadreur/' + d.id}>Le suivi de {d.prenom} : code, rendez-vous, notes</a>
        {cloture && <TerminerRencontre f={f} d={d} id={p.id} k={f.seances ? f.seances[ns - 1].derniere_partie : f.parties.length - 1} fermer={() => setCloture(false)} />}
        <div class="acn-bas acn-bas--seul"><a class="acn-bouton" href={`#/accompagner/pas/${p.id}?role=encadreur&disciple=${d.id}&partie=${debut}`}>{debut ? 'Reprendre la rencontre' : 'Commencer la rencontre'}</a></div>
      </>}
      {c && <Fenetre key={vue} pastille={`Consigne ${vue + 1} sur ${consignes.length}`} titre={c.titre} fermer={() => setVue(-1)}
        pied={(lu) => vue < consignes.length - 1
          ? <button class="acn-bouton" disabled={!lu} onClick={() => setVue(vue + 1)}>Suivant</button>
          : <button class="acn-bouton" disabled={!lu} onClick={() => { marquerConsignes(cle); setVue(-1); }}>J'ai compris : voir la rencontre</button>}>
        {c.corps}
      </Fenetre>}
    </div>
  );
}

// Un thème en plusieurs séances : le titre de la séance au-dessus de sa première partie (« Première séance », « Deuxième séance »).
export const Seance = ({ f, k, semaine }) => { const n = f.seances.findIndex((x, i) => k === (i ? f.seances[i - 1].derniere_partie + 1 : 0)); return n < 0 ? null : <p class="acn-seance">{semaine ? `${['Première', 'Deuxième'][n]} semaine` : f.seances[n].titre}</p>; };

// E07 à E09 · La rencontre, une partie par écran ; E11 · Terminer la rencontre
export function Rencontre({ id, f, d, partie }) {
  const N = f.parties.length, k = Math.max(0, Math.min(N - 1, parseInt(partie, 10) || 0));
  const x = f.parties[k], dernier = k === N - 1, finSeance = !dernier && f.seances?.find((y) => y.derniere_partie === k);
  const [serveur, setServeur] = useState(null), [fin, setFin] = useState(false);
  const charger = () => { if (d.code) etatDuDisciple(d).then(setServeur).catch(() => setServeur({ horsLigne: true })); };
  useEffect(() => { if (!d.code) return; charger(); const t = setInterval(charger, 30000); return () => clearInterval(t); }, [id, d.id]);
  const cv = serveur?.carnets?.[id] || { r: {}, vf: {}, lect: [] };
  const { numeros } = numerotation(f);
  const rep = compteReponses(f, cv);
  const relie = !!d.code && serveur?.rejoint && !serveur.arrete;
  const vers = (n) => { location.hash = `#/accompagner/pas/${id}?role=encadreur&disciple=${d.id}&partie=${n}`; };
  const etatLigne = !d.code ? `${d.prenom} travaille sur papier : demande-lui ses réponses de vive voix.`
    : serveur?.horsLigne ? `Pas de réseau : les réponses de ${d.prenom} s'afficheront plus tard.`
    : !serveur ? `Chargement des réponses de ${d.prenom}…`
    : !serveur.rejoint ? `${d.prenom} n'a pas encore entré son code (${d.code}).`
    : serveur.arrete ? `${d.prenom} a arrêté le lien : ses réponses ne t'arrivent plus.`
    : <>Réponses de {d.prenom} : <b>{rep.fait} sur {rep.total}</b> · <button class="acn-lien" onClick={charger}>Actualiser</button></>;
  return (
    <div class="page acn acn-rencontre">
      <Haut titre={`Rencontre avec ${d.prenom}`} />
      <h2 class="acn-titre">Rencontre avec {d.prenom}</h2>
      <p class="acn-sous acn-sous--or">Thème {f.numero} · {f.titre}</p>
      <Fenetre key={k} grand pastille={`Partie ${k + 1} sur ${N}`} titre={maj(x.titre.replace(/^Pour commencer : /, ''))}
        fermer={() => remplacer('accompagner/encadreur/' + d.id + '/avant')}
        pied={(lu) => <>
          {finSeance && <p class="acn-f__indice acn-f__seance">Fin de la {finSeance.titre.toLowerCase()} : touche « Rencontre terminée ».</p>}
          <div class={dernier ? '' : 'acn-f__deux'}>
            <button class={'acn-bouton' + (dernier || finSeance ? '' : ' acn-bouton--contour')} onClick={() => setFin(true)}>Rencontre terminée</button>
            {!dernier && <button class={'acn-bouton' + (finSeance ? ' acn-bouton--contour' : '')} disabled={!lu} onClick={() => vers(k + 1)}>Suivant <Icone nom="chevron" taille={18} /></button>}
          </div>
        </>}>
        <Barres n={k + 1} total={N} texte={`Thème ${f.numero} · ${f.titre}`} />
        <p class="acn-etat">{etatLigne}</p>
        {x.intro && <p class="acn-intro"><b>Consigne donnée à {d.prenom} :</b> <TexteRefs texte={x.intro} /></p>}
        <PartieBerger x={x} cv={cv} numeros={numeros} qui={d.prenom} relie={relie} bilan={serveur?.carnets?.[PAS_BILAN]?.bilan || cv.bilan} />
        {dernier && <>
          <section class="acn-carte acn-bloc"><h3>Verset à mémoriser</h3><CarteCitation reference={f.verset_memoire} /></section>
          <section class="acn-carte acn-bloc"><h3>{f.lecture.titre}</h3><p class="acn-intro">{lectureCourte(f.lecture.jours)}</p></section>
        </>}
      </Fenetre>
      {fin && <TerminerRencontre f={f} d={d} id={id} k={k} fermer={() => setFin(false)} />}
    </div>
  );
}

// La carte du berger, la même partout : la question, « Réponse de … », puis « Réponse attendue ». L'aide pour expliquer s'ouvre en dessous.
// etat : 'juste' | 'revoir' (Vrai ou faux seulement : une réponse écrite, c'est le berger qui la juge).
function CarteBerger({ n, texte, refs, qui, relie, reponse, etat, attendue, aide }) {
  const autres = (refs || []).filter((r) => !texte.includes(r));
  return (
    <article class="cb">
      <header class="cb-tete">{n && <span class="cb-n">{n}</span>}<p class="cb-q"><TexteRefs texte={texte} /></p></header>
      {autres.length > 0 && <Refs refs={autres} />}
      <div class={'cb-bloc cb-lui' + (relie && !reponse ? ' cb-lui--vide' : '')}>
        <h4><Icone nom="note" taille={17} /> Réponse de {qui}{etat && <em class={'cb-etat cb-etat--' + etat}>{etat === 'juste' ? 'Juste' : 'À revoir ensemble'}</em>}</h4>
        {relie ? <p>{reponse || 'Pas encore écrite'}</p> : <i class="acn-pointilles" aria-hidden="true" />}
      </div>
      {attendue && <div class="cb-bloc cb-attendue">
        <h4><Icone nom="verifie" taille={17} /> Réponse attendue</h4>
        <p>{attendue}</p>
      </div>}
      {aide && <details class="cb-aide"><summary><Icone nom="ampoule" taille={17} /> Pour l'aider à comprendre <Icone nom="chevron" taille={17} /></summary>{aide}</details>}
    </article>
  );
}
function QuestionBerger({ q, n, valeur, qui, relie }) {
  const a = q.accompagnateur || {}, L = ({ t, l }) => (l?.length ? <><b>{t}</b><ul>{l.map((x) => <li><TexteRefs texte={x} /></li>)}</ul></> : null);
  return <CarteBerger n={n} texte={q.texte} refs={q.refs} qui={qui} relie={relie} reponse={String(valeur || '').trim()}
    attendue={a.attendu && <TexteRefs texte={a.attendu} />}
    aide={(a.expliquer?.length || a.erreurs?.length || a.relance) && <><L t="À expliquer" l={a.expliquer} /><L t="Erreurs fréquentes" l={a.erreurs} />{a.relance && <><b>Question à lui poser</b><p><TexteRefs texte={a.relance} /></p></>}</>} />;
}
function VraiFauxBerger({ it, n, v, qui, relie }) {
  return <CarteBerger n={n} texte={it.texte} qui={qui} relie={relie} reponse={v === undefined ? '' : <b>{v ? 'Vrai' : 'Faux'}</b>}
    etat={relie && v !== undefined ? (v === it.reponse ? 'juste' : 'revoir') : null}
    attendue={<><b>{it.reponse ? 'Vrai' : 'Faux'}.</b> <TexteRefs texte={it.explication} /></>} />;
}
// Un encadré où il écrit (son histoire, sa décision, son plan) : pas de réponse attendue, c'est sa vie.
function EncadreBerger({ e, valeur, qui, relie }) {
  if (!e.champ) return <Encadre e={e} valeur="" acc qui={qui} />;
  return (
    <article class="cb">
      <header class="cb-tete"><p class="cb-q">{e.titre}</p></header>
      <div class={'cb-bloc cb-lui' + (relie && !valeur ? ' cb-lui--vide' : '')}><h4><Icone nom="note" taille={17} /> Réponse de {qui}</h4>
        {relie ? <p>{valeur || 'Pas encore écrite'}</p> : <i class="acn-pointilles" aria-hidden="true" />}</div>
      <details class="cb-aide"><summary><Icone nom="info" taille={17} /> Ce qui lui est demandé <Icone nom="chevron" taille={17} /></summary>{e.texte.map((t) => <p><TexteRefs texte={t} /></p>)}</details>
    </article>
  );
}
// Son bilan de vie : ce qu'il a coché, domaine par domaine, avec ce que le berger doit faire.
const ecrit = (v) => (Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && String(v).trim() !== '');
function BilanBerger({ b, qui }) {
  const bil = useFiche('bilan-de-vie').f, lu = bil && lireLeBilan(bil, b);
  return (
    <article class="cb cb--bilan">
      <header class="cb-tete"><p class="cb-q">Son bilan de vie</p></header>
      <p class="cb-note">{qui} te l'a confié : lis-le sans juger, garde-le pour toi, et priez ensemble.</p>
      {!bil ? <p class="cb-note">Chargement du bilan…</p> : lu.sections.length ? <BilanDomaines lu={lu} qui={qui} />
        : <div class="cb-bloc cb-lui cb-lui--vide"><p>Rien d'écrit pour le moment.</p></div>}
      <a class="acn-lien acn-lien--bloc" href="#/accompagner/orientations">Les règles du berger et toutes les orientations</a>
    </article>
  );
}
// Une partie du thème, telle que le berger la lit : pendant la rencontre et dans « Ce que … a écrit ».
function PartieBerger({ x, cv, numeros, qui, relie, bilan }) {
  return x.elements.map((e) => e.type === 'question' ? <QuestionBerger q={e} n={numeros.get(e)} valeur={cv.r?.[e.id] || ''} qui={qui} relie={relie} />
    : e.type === 'vf' ? e.items.map((it) => <VraiFauxBerger it={it} n={numeros.get(it)} v={(cv.vf || {})[it.id]} qui={qui} relie={relie} />)
    : e.type === 'encadre' ? <EncadreBerger e={e} valeur={e.id ? cv.r?.[e.id] || '' : ''} qui={qui} relie={relie} />
    : e.type === 'bilan' ? (relie ? <BilanBerger b={bilan || {}} qui={qui} /> : <BlocBilan e={e} acc qui={qui} bilan={{}} />) : null);
}

// « Je te recommande » : une leçon du thème et un petit mot, toujours facultatifs. Pendant la semaine, ils passent avant les propositions de Yeshaya.
function ChoixRecommande({ pas, v, changer, qui }) {
  const f = useFiche(pas).f, c = f && conseilsSemaine(f, { fini: true, partie: -1 }), choisie = v.lecon && resoudre(v.lecon);
  const groupe = (titre, l) => l?.length > 0 && <optgroup label={titre}>{l.map((x) => <option value={x.ref}>{x.titre}</option>)}</optgroup>;
  const connue = [...(c?.lecons || []), ...(c?.autres || [])].some((x) => x.ref === v.lecon);
  return <>
    <label class="etiquette-champ" style="margin-top:0" for="rec-lecon">Une leçon pour {qui}</label>
    <select id="rec-lecon" class="champ" value={v.lecon || ''} onChange={(e) => changer({ ...v, lecon: e.currentTarget.value })}>
      <option value="">Aucune</option>{choisie && !connue && <option value={v.lecon}>{choisie.titre}</option>}
      {groupe('Pour ce thème', c?.lecons)}{groupe('Dans le même sujet', c?.autres)}
      {NIVEAUX.map((n) => groupe(n.nom, (n.enseignements || []).map((id) => ENSEIGNEMENTS.find((e) => e.id === id)).filter(Boolean).map((e) => ({ ref: e.id, titre: e.titre }))))}
    </select>
    <label class="etiquette-champ" for="rec-mot">Un petit mot</label>
    <textarea id="rec-mot" class="champ champ--zone" rows={2} maxLength={200} value={v.mot || ''} onInput={(e) => changer({ ...v, mot: e.currentTarget.value })} />
  </>;
}
// Entre deux rencontres, depuis la fiche de la personne. Son thème et la date de la dernière rencontre ne bougent pas.
export function Recommander({ d, apres }) {
  const ici = d.semaine?.pas === d.pas ? d.semaine : null, [v, setV] = useState({ lecon: ici?.lecon || '', mot: ici?.mot || '' }), [envoi, setEnvoi] = useState(false);
  const garder = async () => {
    setEnvoi(true);
    try { await fixerSemaine(d, { pas: d.pas, fini: ici ? ici.fini : true, partie: ici?.partie ?? -1, termine: ici?.termine, garder: true, lecon: v.lecon, mot: v.mot.trim() }); notifier(d.code ? `${d.prenom} le verra en ouvrant Yeshaya.` : "C'est gardé."); apres(); }
    catch (err) { notifier(err.message); } setEnvoi(false);
  };
  return <><ChoixRecommande pas={d.pas} v={v} changer={setV} qui={d.prenom} />
    <button class="acn-bouton" style="margin-top:12px" disabled={envoi || ((ici?.lecon || '') === v.lecon && (ici?.mot || '') === v.mot.trim())} onClick={garder}>{envoi ? 'Envoi…' : 'Enregistrer'}</button></>;
}

function TerminerRencontre({ f, d, id, k, fermer }) {
  const N = f.parties.length, vues = (n) => f.parties.map((_, i) => i <= n);
  const [coches, setCoches] = useState(() => vues(k));
  const [envoi, setEnvoi] = useState(false);
  const suivant = pasSuivant(id, d.reste), [reco, setReco] = useState({});
  const premier = coches.indexOf(false), fini = premier === -1;
  const envoyer = async () => {
    setEnvoi(true);
    try {
      if (fini && suivant) await avancerDisciple(d, suivant.id);
      if (fini && !suivant) { await fixerSemaine(d, { pas: id, fini: true, partie: -1, termine: true, ...reco }); compter('suivi-pas-fini', id); remplacer('accompagner/encadreur/' + d.id + '/envoye?fin=parcours'); return; }
      await fixerSemaine(d, { ...(fini ? { pas: suivant.id, fini: true, partie: -1 } : { pas: id, fini: false, partie: premier - 1 }), ...reco });
      compter(fini ? 'suivi-pas-fini' : 'suivi-pas-en-cours', id);
      remplacer('accompagner/encadreur/' + d.id + '/envoye');
    } catch (err) { notifier(err.message); setEnvoi(false); }
  };
  // Deux fins possibles : le thème continue (des devoirs chaque jour), ou il est fini (le thème suivant part).
  const Choix = ({ on, titre, sous, choisir }) => (
    <button type="button" class={'acn-choix' + (on ? ' acn-choix--on' : '')} aria-pressed={on} onClick={choisir}><i aria-hidden="true">{on && <Icone nom="verifie" taille={16} />}</i><span><b>{titre}</b><small>{sous}</small></span></button>);
  return (
    <Fenetre sansIndice pastille="Fin de la rencontre" titre={`Où en êtes-vous, ${d.prenom} et toi ?`} fermer={() => !envoi && fermer()}
      pied={() => <>
        <button class="acn-bouton" disabled={envoi} onClick={envoyer}>{envoi ? 'Enregistrement…' : d.code ? `Terminer et envoyer à ${d.prenom}` : 'Terminer la rencontre'}</button>
        <button class="acn-lien" disabled={envoi} onClick={fermer}>Annuler, je continue</button>
      </>}>
      <Choix on={!fini} titre="Nous continuerons ce thème" choisir={() => fini && setCoches(vues(Math.min(k, N - 2)))}
        sous={`${d.prenom} reçoit des devoirs chaque jour, jusqu'à votre prochaine rencontre.`} />
      <Choix on={fini} titre={`Le thème ${f.numero} est terminé`} choisir={() => setCoches(vues(N - 1))}
        sous={suivant ? `${d.prenom} reçoit le thème ${suivant.numero}, « ${suivant.titre} », à travailler pendant une semaine.` : "C'était le dernier thème. Gloire à Dieu !"} />
      {!fini && <>
        <p class="acn-fenetre__sous">Coche ce que vous avez vu :</p>
        <div class="acn-fenetre__liste">
          {f.parties.map((x, i) => (
            <label class={'acn-fin' + (coches[i] ? ' acn-fin--fait' : '')}>
              <input type="checkbox" checked={coches[i]} onChange={() => setCoches(coches.map((c, j) => (j === i ? !c : c)))} />
              <span>{nomPartie(x.titre)}</span>
              <em>{coches[i] ? 'fait' : 'prochaine fois'}</em>
            </label>))}
        </div>
      </>}
      <Pli titre="Je te recommande" sous="Facultatif : une leçon et un petit mot"><ChoixRecommande pas={fini && suivant ? suivant.id : id} v={reco} changer={setReco} qui={d.prenom} /></Pli>
    </Fenetre>
  );
}

// E12 · C'est envoyé ; E18 · Thème terminé
export function Envoye({ id, fin }) {
  const d = lireDisciples().find((x) => x.id === id);
  const s = d?.semaine;
  const etat = useFiche(s?.pas || d?.pas || 'pas-01-le-salut'), f = etat.f;
  if (!d) return <div class="page acn"><a class="acn-lien" href="#/accompagner/encadreur">Mes disciples</a></div>;
  const fixer = <button class="acn-bouton" onClick={() => aller('accompagner/encadreur/' + d.id + '?voir=rdv')}><Icone nom="calendrier" taille={20} /> Fixer la prochaine rencontre</button>;
  const retourListe = <button class="acn-lien" onClick={() => remplacer('accompagner/encadreur')}>Revenir à mes disciples</button>;
  if (fin === 'parcours') return (
    <div class="page acn acn-pas-a-pas">
      <Haut titre="Parcours terminé" retour="accompagner/encadreur" />
      <Visuel n="partager-marche-village" forme="acn-visuel--large" />
      <h2 class="acn-titre">Parcours terminé !</h2>
      <p class="acn-sous">{d.prenom} a fait tous les thèmes de ce volume. Gloire à Dieu !</p>
      <div class="acn-bas">{retourListe}</div>
    </div>
  );
  if (!f || !s) return <Attente etat={etat} />;
  const { parPartie, total } = numerotation(f);
  const c = conseilsSemaine(f, s);
  const papier = !d.code && <button class="acn-bouton acn-bouton--contour" onClick={() => partager({ titre: 'Pour cette semaine', texte: messageSemaine(d.prenom, f, s, c) })}><Icone nom="partager" taille={18} /> Envoyer par WhatsApp</button>;
  const vu = <p class="acn-note">{d.code ? s.fini ? `${d.prenom} reçoit ce thème en ouvrant Yeshaya, et le travaille pendant une semaine.` : `${d.prenom} reçoit ces devoirs en ouvrant Yeshaya, et chaque jour un geste nouveau à cocher.` : `${d.prenom} n'a pas de code : envoie-lui ce message.`}</p>;
  if (s.fini) {
    const l = tousLesPas(), prec = pasDe(d.dernier) || l[l.findIndex((x) => x.id === s.pas) - 1];
    const Tuile = ({ ic, titre, texte }) => <div class="acn-tuile"><Ic n={ic} t={34} /><b>{titre}</b><small>{texte}</small></div>;
    return (
      <div class="page acn acn-fin-page">
        <Haut titre="Rencontre terminée" retour="accompagner/encadreur" />
        <Visuel n="prier-colline-soleil" forme="acn-visuel--large" />
        <h2 class="acn-titre">Thème {prec?.numero ?? ''} terminé !</h2>
        <p class="acn-sous">{d.prenom} reçoit le thème {f.numero} : {f.titre}</p>
        <div class="acn-tuiles">
          <Tuile ic="bible" titre="Lire la Bible" texte={lectureCourte(f.lecture.jours)} />
          <Tuile ic="question" titre="Répondre aux questions" texte={total ? `Questions 1 à ${total}` : 'Les questions du thème'} />
          <Tuile ic="verset" titre="Apprendre le verset" texte={f.verset_memoire} />
          <Tuile ic="pas-a-pas" titre="Franchir l'étape" texte={c.lecons[0]?.titre || 'L\'enseignement du thème'} />
        </div>
        {vu}{papier}{fixer}{retourListe}
      </div>
    );
  }
  const reste = plage(parPartie, (s.partie ?? -1) + 1), prochaine = f.parties[(s.partie ?? -1) + 1];
  const Carte = ({ ic, titre, texte }) => <div class="acn-carte acn-ligne"><Ic n={ic} t={32} /><span class="acn-ligne__corps"><b>{titre}</b><small>{texte}</small></span></div>;
  return (
    <div class="page acn acn-fin-page">
      <Haut titre="Rencontre terminée" retour="accompagner/encadreur" />
      <Visuel n="plus-bible-cahier" forme="acn-visuel--large" />
      <h2 class="acn-titre acn-titre--bandeau">{d.code ? `C'est envoyé à ${d.prenom}` : `La semaine de ${d.prenom} est prête`}</h2>
      <p class="acn-sous">Prochaine rencontre :<br /><b class="acn-or">thème {f.numero}, à partir de « {prochaine ? nomPartie(prochaine.titre) : 'la suite'} »</b></p>
      <h3 class="ac2-titre">Ses devoirs jusqu'à la prochaine rencontre</h3>
      <Carte ic="lecture" titre="Préparer à la maison" texte={`Lire et répondre ${questionsDe(reste)}`} />
      <Carte ic="bible" titre="Lire la Bible" texte={c.lecture === f.lecture ? lectureCourte(f.lecture.jours) : c.lecture.jours.join(', ')} />
      <Carte ic="verset" titre="Apprendre le verset" texte={f.verset_memoire} />
      {vu}{papier}{fixer}{retourListe}
    </div>
  );
}

// ---------- Tout ce que le disciple a écrit dans un thème, d'un seul tenant (lecture seule) ----------
export function ReponsesDisciple({ id, pas }) {
  const d = lireDisciples().find((x) => x.id === id), p = pasDe(pas) || pasDe('pas-01-le-salut');
  const etat = useFiche(p.id), f = etat.f;
  const [serveur, setServeur] = useState(null);
  const charger = () => { if (d?.code) etatDuDisciple(d).then(setServeur).catch(() => setServeur({ horsLigne: true })); };
  useEffect(charger, [id]);
  if (!d) return <div class="page acn"><p class="acn-sous">Personne introuvable. <a class="acn-lien" href="#/accompagner/encadreur">Mes disciples</a></p></div>;
  if (!f) return <Attente etat={etat} />;
  const c = serveur?.carnets?.[p.id], { numeros } = numerotation(f), rep = compteReponses(f, c);
  const revoir = f.parties.flatMap((x) => x.elements).filter((e) => e.type === 'vf').flatMap((e) => e.items).filter((it) => c?.vf?.[it.id] !== undefined && c.vf[it.id] !== it.reponse).length;
  const semaines = Object.entries(c?.bilan_sem || {}).filter(([, v]) => ecrit(v)).sort().reverse();
  return (
    <div class="page acn acn-reponses">
      <Haut titre={d.prenom} retour={'accompagner/encadreur/' + d.id} />
      <h2 class="acn-titre">Ce que {d.prenom} a écrit</h2>
      <p class="acn-sous acn-sous--or">{nomPas(p)}</p>
      {!d.code ? <p class="acn-note">{d.prenom} travaille sur papier : ses réponses sont sur sa fiche.</p>
        : !serveur ? <p class="acn-note">Chargement de ses réponses…</p>
        : serveur.horsLigne ? <p class="acn-note">Pas de réseau : ses réponses s'afficheront quand tu seras connecté. <button class="acn-lien" onClick={charger}>Réessayer</button></p>
        : !aEcrit(c) ? <p class="acn-note">Rien d'écrit dans ce thème pour le moment.</p>
        : <>
          <p class="acn-sous">{rep.fait} réponse{rep.fait > 1 ? 's' : ''} sur {rep.total} · écrit {ilYA(c.maj)}{revoir ? ` · ${revoir} « vrai ou faux » à revoir` : ''}</p>
          {semaines.length > 0 && <section class="acn-carte acn-bloc"><h3>Ce que Dieu lui a appris</h3>{semaines.map(([k, v]) => <div class="rep-ligne"><p class="rep-q">{'Semaine du ' + new Date(k + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</p><p class="acn-q__rep">{v}</p></div>)}</section>}
          {f.parties.map((x) => <section class="cb-partie"><h3>{nomPartie(x.titre)}</h3><PartieBerger x={x} cv={c} numeros={numeros} qui={d.prenom} relie bilan={c.bilan} /></section>)}
        </>}
    </div>
  );
}

// Le berger arrive sur la fiche d'un disciple pour fixer le rendez-vous : on descend jusqu'au champ.
export function useAllerAuRdv() {
  useEffect(() => {
    if (route.valeur.params?.voir !== 'rdv') return;
    let n = 0; const essai = () => { const el = document.getElementById('fd-rdv'); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.focus?.({ preventScroll: true }); } else if (n++ < 20) setTimeout(essai, 80); };
    setTimeout(essai, 120);
  }, []);
}

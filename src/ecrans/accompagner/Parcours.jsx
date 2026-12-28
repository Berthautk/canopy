import { useEffect, useRef, useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { CarteCitation } from '../../composants/Verset.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { ACCOMPAGNEMENT, NOUVEAU_CONVERTI } from '../../donnees/contenu.js';
import { aller, remplacer, route } from '../../outils/routeur.js';
import { useSignal } from '../../outils/signal.js';
import { compter } from '../../donnees/mesure.js';
import { partager, copier } from '../../outils/partage.js';
import { lireCarnet, ecrireCarnet, lireDisciples, ecrireDisciples, compteReponses } from '../../donnees/carnet.js';
import {
  lienDisciple, etatEnvoi, rejoindre, travaillerSeul, quitterLien, actualiserDisciple, formaterCode, extraireCode,
  etatDuDisciple, avancerDisciple, fixerSemaine, effacerMesDonnees, creerDisciple, repondreDemande,
} from '../../donnees/suivi.js';
import { conseilsSemaine, messageSemaine } from '../../donnees/semaine.js';
import { ProgrammeNC, BilanSemaine } from '../../composants/ProgrammeNC.jsx';
import { Assiduite } from '../../composants/Assiduite.jsx';
import { chargerEtats, carnetsLocaux, assiduite } from '../../donnees/assiduite.js';
import { lireLeBilan } from '../../donnees/bilan.js';
import { BilanDomaines } from './BilanDomaines.jsx';
import { LECONS, leconsLues, formationFinie } from './Formation.jsx';
import {
  tousLesPas, pasDe, pasSuivant, nomPas, lienRef, Refs, useFiche, Attente, Encadre, BlocBilan, messageCode, PAS_BILAN, aEcrit, ilYA,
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
const JOURS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const jourCourt = (iso, k) => { const t = Date.parse(iso); if (isNaN(t)) return 'J' + (k + 1); const d = new Date(t); d.setDate(d.getDate() + k); return JOURS[d.getDay()]; };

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
const enHaut = () => scrollTo({ top: 0 });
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
const maj1 = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// ---------- E01 · Accompagner : l'écran s'adapte à la personne ----------
// Berger : ses disciples. Nouveau converti : son thème et ses gestes du jour. Sinon : « Qui es-tu ? ».
export function AccompagnerMenu() {
  const l = useSignal(lienDisciple);
  if (lireDisciples().length) return <MesDisciples />;
  if (l) return <MaSemaine />;
  const Choix = ({ href, image, titre, texte }) => <a class="ac2-choix" href={href}><img src={image} alt="" /><span><b>{titre}</b><small>{texte}</small><em>Commencer</em></span></a>;
  return (
    <div class="page acn acn-menu">
      <Haut titre="Accompagner" retour="accueil" />
      <Tete texte={<>Un thème<br />par semaine,<br />jamais seul.</>} />
      <Titre>Qui es-tu ?</Titre>
      <Choix href="#/accompagner/disciple" image="/assets/photos/grandir-etude-bureau.webp" titre="Je suis nouveau converti" texte="J'ai un code de mon berger, ou je commence seul" />
      <Choix href={formationFinie() ? '#/accompagner/encadreur' : '#/accompagner/formation'} image="/assets/photos/grandir-groupe-manguier.webp" titre="Je suis berger" texte="J'accompagne une ou plusieurs personnes" />
      <Titre>Comment ça marche</Titre>
      <ol class="ac2-etapes">
        <li>Le berger inscrit la personne et lui envoie un code.</li>
        <li>Chaque semaine, elle travaille un thème dans son carnet.</li>
        <li>Ils se rencontrent, puis le thème suivant arrive.</li>
      </ol>
      <p class="source-mention">{ACCOMPAGNEMENT.source}</p>
    </div>
  );
}

// ---------- Nouveau converti ----------
export function EspaceConverti() {
  const l = useSignal(lienDisciple);
  return l ? <MaSemaine /> : <EntreeConverti />;
}

// E03 · code, E04 · prénom, E17 · code refusé
function EntreeConverti() {
  const [etape, setEtape] = useState('code'), [code, setCode] = useState(''), [prenom, setPrenom] = useState(''), [seul, setSeul] = useState(false);
  const [etat, setEtat] = useState({});
  useEffect(enHaut, [etape]);
  const codeOk = code.replace('-', '').length === 7;
  const coller = async () => {
    try { const t = await navigator.clipboard.readText(); const c = extraireCode(t); if (c) { setCode(c); notifier('Code collé'); } else notifier('Aucun code trouvé. Copie le message de ton berger, puis touche de nouveau « Coller le code ».'); }
    catch { notifier('Ce téléphone ne permet pas de coller ici : écris le code à la main.'); }
  };
  const valider = async () => {
    if (seul) { travaillerSeul(prenom); compter('suivi-seul'); return; }
    setEtat({ envoi: true });
    try { await rejoindre(code, prenom); compter('suivi-rejoint'); notifier(lienDisciple.valeur?.mode === 'attente' ? 'Ta demande est arrivée chez ton berger' : 'Tu es relié à ton berger'); }
    catch (err) {
      if (/code n'existe pas/i.test(err.message)) { setEtat({}); setEtape('refuse'); }
      else setEtat({ erreur: err.message });
    }
  };
  if (etape === 'refuse') return (
    <div class="page acn acn-pas-a-pas">
      <Haut titre="Nouveau converti" />
      <Visuel n="fardeau-message-telephone" forme="acn-visuel--large" />
      <p class="acn-code acn-code--erreur" aria-label={'Code ' + code}>{code}</p>
      <p class="acn-erreur"><Icone nom="info" taille={20} /> <span>Ce code ne marche pas.<br />Vérifie-le avec ton berger.</span></p>
      <div class="acn-bas">
        <button class="acn-bouton" onClick={() => setEtape('code')}>Réessayer</button>
        <button class="acn-bouton acn-bouton--contour" onClick={() => aller('accompagner')}>Retour</button>
      </div>
    </div>
  );
  if (etape === 'code') return (
    <div class="page acn acn-pas-a-pas">
      <Haut titre="Nouveau converti" />
      <Barres n={1} total={2} texte="Étape 1 sur 2" />
      <Visuel n="jouer-quiz-telephone" forme="acn-visuel--large" />
      <h2 class="acn-titre">Colle le code de ton berger</h2>
      <p class="acn-sous">Il te l'a envoyé par WhatsApp</p>
      <label class="sr-only" for="acn-code">Le code de ton berger</label>
      <input id="acn-code" class="acn-code acn-code--champ" value={code} onInput={(e) => { const v = e.currentTarget.value; setCode((v.length > 9 && extraireCode(v)) || formaterCode(v)); }} placeholder="ABC-1234" autocapitalize="characters" autocomplete="off" spellcheck={false} />
      <button class="acn-bouton acn-bouton--contour" onClick={coller}><Ic n="coller" t={22} /> Coller le code</button>
      <details class="acn-plie">
        <summary>Pas encore de berger ? Nouveau téléphone ?</summary>
        <p>Nouveau téléphone ou application réinstallée : entre le <b>même code</b> et le <b>même prénom</b> qu'avant. Ton berger donne son accord, puis tes réponses reviennent.</p>
        <p>Pas encore de berger : tu peux commencer seul et entrer un code plus tard.</p>
        <button class="acn-bouton acn-bouton--contour" onClick={() => { setSeul(true); setEtape('prenom'); }}>Commencer seul</button>
      </details>
      <div class="acn-bas acn-bas--seul">
        <button class="acn-bouton" disabled={!codeOk} onClick={() => { setSeul(false); setEtape('prenom'); }}>Continuer</button>
      </div>
    </div>
  );
  return (
    <div class="page acn acn-pas-a-pas">
      <Haut titre="Nouveau converti" />
      <Barres n={2} total={2} texte="Étape 2 sur 2" />
      <Visuel n="plus-lecture-banc" forme="acn-visuel--large" />
      <h2 class="acn-titre">Écris ton prénom</h2>
      <p class="acn-sous">{seul ? 'Pour que l\'application te parle par ton prénom' : 'Le même que celui donné par ton berger'}</p>
      <label class="sr-only" for="acn-prenom">Ton prénom</label>
      <div class="acn-champ"><Icone nom="groupe" taille={22} /><input id="acn-prenom" value={prenom} onInput={(e) => setPrenom(e.currentTarget.value)} autocomplete="given-name" placeholder="Ton prénom" /></div>
      {!seul && <p class="acn-note"><Icone nom="info" taille={16} /> En continuant, tu acceptes que ton berger voie ce que tu écris dans ton carnet, bilan de vie compris. C'est à deux qu'on avance (Jacques 5:16). Vous vous respectez : pas d'argent demandé, pas de paroles blessantes, pas de rendez-vous caché.</p>}
      {etat.erreur && <p class="acn-erreur acn-erreur--petit"><Icone nom="info" taille={18} /> <span>{etat.erreur}</span></p>}
      <div class="acn-bas">
        <button class="acn-bouton" disabled={prenom.trim().length < 2 || etat.envoi} onClick={valider}>{etat.envoi ? 'Vérification…' : "C'est parti"}</button>
        <button class="acn-lien" onClick={() => { setEtat({}); setEtape('code'); }}>{seul ? 'J\'ai un code finalement' : 'Corriger le code'}</button>
      </div>
    </div>
  );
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
        <button class="acn-bouton acn-bouton--contour" onClick={async () => { if (relie && !confirm('Arrêter le lien avec ton berger ? Il ne verra plus tes réponses.')) return; await quitterLien(relie || attente); if (!relie) aller('accompagner/disciple'); }}>
          {attente ? 'Annuler ma demande' : relie ? 'Arrêter le lien avec mon berger' : 'Entrer le code de mon berger'}</button>
        {relie && <a class="acn-lien" style="display:block;text-align:center" href="#/ecrire?sujet=signaler">Signaler un problème</a>}
        <button class="acn-bouton acn-bouton--contour acn-danger" onClick={async () => { if (confirm('Tout effacer de ce téléphone : ton prénom, tes réponses, ton bilan de vie et le lien avec ton berger ? Cela ne peut pas être annulé.')) { await effacerMesDonnees(); notifier('Tout a été effacé'); } }}>
          <Icone nom="corbeille" taille={18} /> Tout effacer de ce téléphone</button>
      </Pli>
      <Lien href={berger || formationFinie() ? '#/accompagner/encadreur' : '#/accompagner/formation'} titre={berger ? 'Mes disciples' : "J'accompagne quelqu'un"} sous={berger ? 'Les personnes que tu accompagnes' : 'Devenir berger à ton tour'} />
    </div>
  );
}

// ---------- Berger ----------
// E05 · Mes disciples (E16 si personne)
export function MesDisciples({ ajout }) {
  const [l, setL] = useState(lireDisciples), [etats, setEtats] = useState({}), moi = useSignal(lienDisciple);
  useEffect(() => { chargerEtats(l).then((e) => { setEtats(e); setL(lireDisciples()); }).catch(() => {}); }, []);
  if (!l.length) return (
    <div class="page acn acn-pas-a-pas">
      <Haut titre="Mes disciples" retour="accompagner" />
      <Visuel n="partager-conversation-boutique" forme="acn-visuel--large" />
      <h2 class="acn-titre">Aucune personne pour l'instant</h2>
      <p class="acn-sous">Ajoute la personne que tu accompagnes, puis envoie-lui son code par WhatsApp</p>
      <a class="acn-bouton" href="#/accompagner/encadreur/nouveau"><Icone nom="ajouter" taille={20} /> Ajouter une personne</a>
      <Aide />
      {ajout && <Inscrire fermer={() => remplacer('accompagner/encadreur')} />}
    </div>
  );
  return (
    <div class="page acn">
      <Haut titre="Accompagner" retour="accueil" />
      <Tete titre="Mes disciples" texte={l.length === 1 ? <>Une personne<br />à accompagner</> : <>{l.length} personnes<br />à accompagner</>} />
      <AFaire l={l} />
      <Titre>Mes disciples</Titre>
      {l.map((x) => <LigneDisciple d={x} e={etats[x.id]} charge={!!x.code && !(x.id in etats)} />)}
      <a class="acn-bouton acn-bouton--contour" href="#/accompagner/encadreur/nouveau"><Ic n="ajouter-personne" t={22} /> Ajouter une personne</a>
      <Aide />
      {moi && <Lien href="#/accompagner/disciple" titre="Mon propre parcours" sous={'Je suis aussi accompagné · ' + nomPas(pasDe(moi.pas) || pasDe('pas-01-le-salut'))} />}
      {ajout && <Inscrire fermer={() => remplacer('accompagner/encadreur')} />}
    </div>
  );
}

// La carte du haut : la prochaine rencontre ; sinon la rencontre d'accueil à faire ; sinon un rendez-vous à fixer.
function AFaire({ l }) {
  const prevu = l.map((d) => ({ d, r: rdvAVenir(d.rdv) })).filter((x) => x.r).sort((a, b) => a.r - b.r)[0];
  const d = prevu?.d || l.find((x) => !x.accueil) || l[0], p = pasDe(d.pas) || pasDe('pas-01-le-salut'), fiche = '#/accompagner/encadreur/' + d.id;
  return (
    <section class="ac2-carte" aria-label="À faire">
      <small>{prevu ? 'Ta prochaine rencontre' : d.accueil ? 'Rendez-vous à fixer' : "À faire d'abord"}</small>
      <h2>{d.prenom}</h2>
      {prevu && <p>{maj1(jourHeure(prevu.r))}{d.lieu ? ' · ' + d.lieu : ''}</p>}
      <p>{d.accueil ? nomPas(p) : "La rencontre d'accueil"}</p>
      <div class="ac2-boutons">
        <a class="ac2-bouton" href={fiche + '/avant'}>Préparer</a>
        {prevu ? <a class="ac2-bouton ac2-bouton--vide" href={fiche}>Son suivi</a> : <a class="ac2-bouton ac2-bouton--vide" href={fiche + '?voir=rdv'}>Fixer la date</a>}
      </div>
    </section>
  );
}

// Une ligne par disciple : où il en est, ce qu'il a fait cette semaine, et sa prochaine rencontre.
function LigneDisciple({ d, e, charge }) {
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
    <a class="ac2-ligne" href={'#/accompagner/encadreur/' + d.id}>
      <i class="ac2-lettre" aria-hidden="true">{(d.prenom[0] || '?').toUpperCase()}</i>
      <span><b>{d.prenom}</b><small>{!d.accueil ? "Rencontre d'accueil à faire" : nomPas(p) + (enCours ? `, partie ${(d.semaine.partie ?? -1) + 2}` : '')}</small><small>{travail}</small></span>
      {(rdv || !d.accueil) && <em>{rdv ? rdv.toLocaleDateString('fr-FR', proche ? { weekday: 'long' } : { day: 'numeric', month: 'short' }) : 'à faire'}</em>}
      <Icone nom="chevron" taille={20} />
    </a>
  );
}
function Aide() {
  return (
    <>
      <Titre>Pour t'aider</Titre>
      <Lien href="#/accompagner/formation" titre="Ma formation de berger" sous={(() => { const n = leconsLues().filter((x) => LECONS.some((y) => y.id === x)).length; return n === LECONS.length ? 'Toutes les leçons lues · à relire quand tu veux' : `${n} leçon${n > 1 ? 's' : ''} lue${n > 1 ? 's' : ''} sur ${LECONS.length} · à continuer`; })()} />
      <Lien href="#/accompagner/accueil" titre="La rencontre d'accueil" sous="Le déroulé de la toute première rencontre" />
      <Lien href="#/accompagner/volumes" titre="Les volumes et leurs thèmes" sous="Imprimer la fiche vierge de chaque thème" />
      <Lien href="#/accompagner/orientations" titre="Les orientations par domaine" sous="Selon ce que révèle le bilan de vie" />
      <Lien href="#/grandir/enseignement/islam-15-accompagner-un-ancien-musulman" titre="Tu accompagnes un ancien musulman ?" sous="La méthode, les précautions, les thèmes" />
    </>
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

function TerminerRencontre({ f, d, id, k, fermer }) {
  const N = f.parties.length, vues = (n) => f.parties.map((_, i) => i <= n);
  const [coches, setCoches] = useState(() => vues(k));
  const [envoi, setEnvoi] = useState(false);
  const suivant = pasSuivant(id, d.reste);
  const premier = coches.indexOf(false), fini = premier === -1;
  const envoyer = async () => {
    setEnvoi(true);
    try {
      if (fini && suivant) await avancerDisciple(d, suivant.id);
      if (fini && !suivant) { compter('suivi-pas-fini', id); remplacer('accompagner/encadreur/' + d.id + '/envoye?fin=parcours'); return; }
      await fixerSemaine(d, fini ? { pas: suivant.id, fini: true, partie: -1 } : { pas: id, fini: false, partie: premier - 1 });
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
        sous={suivant ? `Les devoirs s'arrêtent. ${d.prenom} reçoit le thème ${suivant.numero}, « ${suivant.titre} », à travailler pendant une semaine.` : "C'était le dernier thème. Gloire à Dieu !"} />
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

// ---------- Inscrire une personne : prénom → son code (créé tout de suite) → volume → thème ----------
export function Inscrire({ fermer }) {
  const [ecran, setEcran] = useState(1), [prenom, setPrenom] = useState(''), [d, setD] = useState(null), [etat, setEtat] = useState({});
  const [vol, setVol] = useState(1), [pas, setPas] = useState('pas-01-le-salut');
  const volume = ACCOMPAGNEMENT.volumes.find((v) => v.numero === vol);
  const nom = prenom.trim();
  // Sans code, l'étape « son code » n'existe pas : 3 étapes au lieu de 4.
  const tot = d && !d.code ? 3 : 4, et = (n) => (d && !d.code && n > 2 ? n - 1 : n);
  const creer = async () => {
    setEtat({ envoi: true });
    try { const n = await creerDisciple(nom); compter('suivi-disciple-inscrit'); setD(n); setEtat({}); setEcran(2); }
    catch (err) { setEtat({ erreur: err.message }); }
  };
  const sansCode = () => {
    const n = { ordre: 2, id: 'd' + Date.now().toString(36), prenom: nom, pas: 'pas-01-le-salut', versets: [], notes: '', rdv: '', accueil: false };
    ecrireDisciples([...lireDisciples(), n]); setD(n); setEtat({}); setEcran(3);
  };
  const terminer = async () => {
    setEtat({ envoi: true });
    try { if (pas && pas !== d.pas) await avancerDisciple(d, pas); remplacer('accompagner/encadreur/' + d.id + '/avant'); }
    catch (err) { setEtat({ erreur: err.message }); }
  };
  const copie = async (quoi, texte) => notifier((await copier(texte)) ? quoi + ' copié' : 'Copie impossible sur ce téléphone');
  const whatsapp = () => { const t = messageCode(d); if (navigator.share) navigator.share({ text: t }).catch(() => {}); else open('https://wa.me/?text=' + encodeURIComponent(t), '_blank'); };
  const pas1 = `Étape ${et(ecran)} sur ${tot}`;
  const quitter = () => { if (!etat.envoi) fermer(); };
  if (ecran === 1) return (
    <Fenetre key={1} pastille="Étape 1 sur 4" titre="Qui accompagnes-tu ?" fermer={quitter}
      pied={() => <>
        <button class="acn-bouton" disabled={nom.length < 2 || etat.envoi} onClick={creer}>{etat.envoi ? 'Création du code…' : 'Suivant : son code'}</button>
        <button class="acn-lien" disabled={nom.length < 2 || etat.envoi} onClick={sansCode}>Il n'a pas de téléphone : continuer sans code</button>
      </>}>
      <Visuel n="grandir-notes-lampe" forme="acn-visuel--fenetre" />
      <p class="acn-sous">Écris son prénom. Il devra l'écrire de la même façon avec son code.</p>
      <label class="sr-only" for="acn-prenom-d">Prénom de la personne</label>
      <div class="acn-champ"><Icone nom="groupe" taille={22} /><input id="acn-prenom-d" value={prenom} onInput={(e) => setPrenom(e.currentTarget.value)} placeholder="Son prénom" autocomplete="off" /></div>
      {etat.erreur && <p class="acn-erreur acn-erreur--petit"><Icone nom="info" taille={18} /> <span>Le code n'a pas pu être créé : {etat.erreur}</span></p>}
    </Fenetre>
  );
  if (ecran === 2) return (
    <Fenetre key={2} pastille="Étape 2 sur 4" titre={`Le code de ${d.prenom}`} fermer={quitter}
      pied={(lu) => <button class="acn-bouton" disabled={!lu} onClick={() => setEcran(3)}>Suivant</button>}>
      <p class="acn-sous">Envoie-le à {d.prenom}. Dans Yeshaya, il touche « Plus », « Accompagner », « Je suis nouveau converti », puis entre ce code et son prénom.</p>
      <button class="acn-code acn-code--grand" onClick={() => copie('Code', d.code)} aria-label={'Copier le code ' + d.code}>{d.code}</button>
      <div class="acn-deux">
        <button class="acn-bouton acn-bouton--contour" onClick={() => copie('Code', d.code)}><Icone nom="copier" taille={18} /> Copier le code</button>
        <button class="acn-bouton acn-bouton--contour" onClick={() => copie('Prénom', d.prenom)}><Icone nom="copier" taille={18} /> Copier le nom</button>
      </div>
      <button class="acn-bouton acn-bouton--whatsapp" onClick={whatsapp}><Icone nom="partager" taille={20} /> Envoyer par WhatsApp</button>
      <button class="acn-lien acn-lien--bloc" onClick={() => copie('Message', messageCode(d))}>Copier tout le message (SMS, Telegram…)</button>
      <p class="acn-note"><Icone nom="info" taille={16} /> Tu retrouves ce code à tout moment dans la fiche de {d.prenom}.</p>
    </Fenetre>
  );
  if (ecran === 3) return (
    <Fenetre key={3} pastille={pas1} titre={`Quel volume pour ${d.prenom} ?`} fermer={quitter}
      pied={(lu) => <button class="acn-bouton" disabled={vol === null || !lu} onClick={() => setEcran(4)}>Suivant</button>}>
      <p class="acn-sous">En général, on commence par le volume 1. Le volume 0 sert à quelqu'un qui n'a pas encore reçu Jésus.</p>
      <div class="acn-pile" role="radiogroup" aria-label="Volume">
        {ACCOMPAGNEMENT.volumes.filter((v) => v.pas.some((x) => x.id)).map((v) => (
          <button type="button" role="radio" aria-checked={vol === v.numero} class={'acn-choix' + (vol === v.numero ? ' acn-choix--on' : '')} onClick={() => { setVol(v.numero); setPas(v.pas.find((x) => x.id)?.id); }}>
            <span class="acn-avatar" aria-hidden="true">{v.numero}</span>
            <span class="acn-choix__corps"><b>{v.titre.replace(/^Volume \d+ · /, '')}</b><small>Volume {v.numero} · {v.pas.length} thèmes</small></span>
            <Coche on={vol === v.numero} />
          </button>))}
      </div>
    </Fenetre>
  );
  return (
    <Fenetre key={4} pastille={pas1} titre="Par quel thème commencer ?" fermer={quitter}
      pied={(lu) => <button class="acn-bouton" disabled={!pas || etat.envoi || !lu} onClick={terminer}>{etat.envoi ? 'Enregistrement…' : `Commencer avec ${d.prenom}`}</button>}>
      <p class="acn-sous">{volume?.titre}</p>
      <div class="acn-pile" role="radiogroup" aria-label="Thème">
        {volume?.pas.map((x) => (
          <button type="button" role="radio" aria-checked={pas === x.id} disabled={!x.id} class={'acn-choix' + (pas === x.id ? ' acn-choix--on' : '')} onClick={() => setPas(x.id)}>
            <span class="acn-avatar" aria-hidden="true">{x.numero}</span>
            <span class="acn-choix__corps"><b>{x.titre}</b>{!x.id && <small>En préparation</small>}</span>
            <Coche on={pas === x.id} />
          </button>))}
      </div>
      {etat.erreur && <p class="acn-erreur acn-erreur--petit"><Icone nom="info" taille={18} /> <span>{etat.erreur}</span></p>}
    </Fenetre>
  );
}

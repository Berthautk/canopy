import { useEffect, useRef, useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { CarteCitation } from '../../composants/Verset.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { ACCOMPAGNEMENT, ENSEIGNEMENTS, chargerFiche, numeroEns } from '../../donnees/contenu.js';
import { lireReference, ecrireReference } from '../../bible/references.js';
import { aller, oublierOrdre, remplacer, retourVers, revenirOuRemplacer, route } from '../../outils/routeur.js';
import { useSignal } from '../../outils/signal.js';
import { compter } from '../../donnees/mesure.js';
import { partager, copier } from '../../outils/partage.js';
import { telechargerAgenda, dateDe, messageRdv, quand } from '../../donnees/rendezVous.js';
import {
  lireCarnet, ecrireCarnet, marquerEnCours, lireBilan, ecrireBilan, effacerBilan,
  lireDisciples, ecrireDisciples, compteReponses,
} from '../../donnees/carnet.js';
import {
  lienDisciple, avancerSeul, rejoindre, travaillerSeul, quitterLien, actualiserDisciple, etatEnvoi, formaterCode,
  creerDisciple, etatDuDisciple, avancerDisciple, retirerDisciple, renommerDisciple, effacerMesDonnees, rouvrirCode, fixerRdv,
} from '../../donnees/suivi.js';
import { lireLeBilan, motsPourToi, sansEffet, texteOrientation } from '../../donnees/bilan.js';
import { BilanDomaines } from './BilanDomaines.jsx';
import { conseilsSemaine, messageSemaine } from '../../donnees/semaine.js';
import { leconRecommandee } from '../../donnees/programme.js';
import { Rencontre, Recommander, Seance, dureeDe, useAllerAuRdv, Fenetre, Haut, Tete, Titre, Pli, rdvAVenir, jourHeure, DemandeTelephone } from './Parcours.jsx';
import { ProgrammeNC, BilanSemaine } from '../../composants/ProgrammeNC.jsx';
import { Assiduite, Pastilles } from '../../composants/Assiduite.jsx';
import { chargerEtats, carnetsLocaux, assiduite } from '../../donnees/assiduite.js';

// Suivi des nouveaux convertis (« Former le chrétien ») : méthode inspirée de La Nouvelle Vie en Christ.
// Deux chemins séparés : le nouveau converti (son carnet) et le berger (ses disciples, ses fiches).

export const tousLesPas = () => ACCOMPAGNEMENT.volumes.flatMap((v) => v.pas.map((p) => ({ ...p, volume: v.numero })));
export const pasDe = (id) => tousLesPas().find((p) => p.id === id);
export const pasSuivant = (id, reste) => { const l = tousLesPas(), r = l.some((p) => p.id === id && p.volume === 1) && (reste || []).filter((x) => x !== id); if (r?.length) return pasDe(r[0]); const i = l.findIndex((p) => p.id === id); const v0 = l[i]?.volume === 0; return l.slice(i + 1).find((p) => p.id && (v0 ? p.volume === 0 : p.volume !== 0)) || null; };
// Les numéros de pas recommencent à 1 dans chaque volume : on dit toujours le volume, sauf pour le volume 1.
export const nomPas = (p) => (!p ? '' : (p.volume != null && p.volume !== 1 ? `Volume ${p.volume} · ` : '') + `Thème ${p.numero} · ${p.titre}`);
// Le message à envoyer au nouveau converti. Le code et le prénom sont seuls sur leur ligne :
// sur WhatsApp, un appui long sélectionne alors la ligne entière, sans le reste de la phrase.
// Le lien ouvre Yeshaya avec le code déjà rempli. Le code est aussi écrit en clair : le lien s'ouvre parfois dans un autre navigateur.
export const lienDuCode = (code) => `${location.origin}/#/accompagner/disciple?code=${code}`;
export const messageCode = (d) => `Bonjour ${d.prenom} !

Commençons ton parcours avec Jésus. Touche ce lien, puis écris ton prénom :
${lienDuCode(d.code)}

Si ton code n'apparaît pas, ouvre Yeshaya et touche « J'ai reçu un code de mon berger ».

Ton code : ${d.code}
Ton prénom à écrire : ${d.prenom}`;

// Le bloc du code : on peut le copier, copier le prénom, copier tout le message, ou l'envoyer.
// Copier est important : sur WhatsApp, recopier un code à la main est pénible et source d'erreurs.
function CarteCode({ d, titre, apres }) {
  const envoyer = () => {
    const texte = messageCode(d);
    if (navigator.share) navigator.share({ text: texte }).catch(() => {});
    else open('https://wa.me/?text=' + encodeURIComponent(texte), '_blank');
  };
  const copie = async (quoi, texte) => notifier((await copier(texte)) ? quoi + ' copié' : 'Copie impossible sur ce téléphone');
  return (
    <section class="carte bloc acc-code-carte">
      {titre && <p class="ligne__desc" style="margin-top:0">{titre}</p>}
      <p class="acc-code-grand" onClick={() => copie('Code', d.code)} title="Toucher pour copier">{d.code}</p>
      <div class="acc-code-boutons">
        <button class="bouton bouton--contour bouton--petit" onClick={() => copie('Code', d.code)}><Icone nom="copier" taille={16} /> Copier le code</button>
        <button class="bouton bouton--contour bouton--petit" onClick={() => copie('Prénom', d.prenom)}><Icone nom="copier" taille={16} /> Copier le prénom</button>
      </div>
      <p class="ligne__desc">Prénom à écrire : <b class="acc-selection">{d.prenom}</b></p>
      <button class="bouton bouton--or" style="width:100%" onClick={envoyer}><Icone nom="partager" taille={18} /> Envoyer son lien par WhatsApp</button>
      <button class="bouton bouton--contour" style="width:100%;margin-top:8px" onClick={() => copie('Message', messageCode(d))}><Icone nom="copier" taille={18} /> Copier le message (SMS, Telegram…)</button>
      {apres}
    </section>
  );
}

export const lienRef = (t) => { const r = lireReference(t); return r ? `#/bible/lire/${r.code}/${r.c}${r.v ? '/' + r.v : ''}` : null; };
export function Refs({ refs }) {
  if (!refs?.length) return null;
  return <span class="acc-refs">{refs.map((t) => { const l = lienRef(t); return l ? <a class="pastille pastille--ref" href={l}>{ecrireReference(lireReference(t))}</a> : <span class="pastille">{t}</span>; })}</span>;
}
// Le bilan de vie est entier dans le thème 1 (« Le salut »), partie « Ma vie avant Christ ».
// Ses réponses sont dans le carnet de ce thème : ceux qui l'ont déjà rempli les retrouvent telles quelles.
export const PAS_BILAN = 'pas-01-le-salut';
export function useFiche(id) {
  const [etat, setEtat] = useState({ chargement: true });
  useEffect(() => { let ok = true; setEtat({ chargement: true }); chargerFiche(id).then((f) => ok && setEtat({ f })).catch(() => ok && setEtat({ erreur: true })); return () => { ok = false; }; }, [id]);
  return etat;
}
export const Attente = ({ etat }) => etat.chargement ? <div class="page"><p class="verset__attente" style="margin-top:16px">Chargement…</p></div>
  : <div class="page"><p class="verset__erreur" style="margin-top:16px">Cette fiche n'est pas encore sur ton téléphone. Connecte-toi une fois pour l'ouvrir.</p></div>;
export const ilYA = (iso) => { if (!iso) return ''; const m = Math.round((Date.now() - Date.parse(iso)) / 60000); return m < 1 ? "à l'instant" : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `le ${new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`; };
const Etapes = ({ n, total }) => <p class="acc-etapes">{Array.from({ length: total }, (_, k) => <i class={k < n ? 'fait' : ''} />)}<span>Étape {n} sur {total}</span></p>;

// ---------- Pour la semaine : ce que le disciple fait jusqu'à la prochaine rencontre ----------
// Les tâches de la semaine se cochent jour après jour ; la coche est gardée dans le carnet du thème
// (champ « sem »), donc elle part toute seule chez le berger, qui voit ce qui est fait.
export function CarteSemaine({ s, fiche, prenom, pourBerger, fait }) {
  const [sem, setSem] = useState(() => (pourBerger ? fait : lireCarnet(s.pas).sem) || {});
  useEffect(() => { if (pourBerger) setSem(fait || {}); }, [fait]);
  const c = conseilsSemaine(fiche, s);
  if (!c) return null;
  const coche = (k) => !!sem[k];
  const basculer = (k) => { if (pourBerger) return; const n = { ...sem, [k]: !sem[k] }; setSem(n); ecrireCarnet(s.pas, { ...lireCarnet(s.pas), sem: n }); };
  const Case = ({ k, children }) => (
    <button type="button" class={'acc-case' + (coche(k) ? ' acc-case--faite' : '')} disabled={pourBerger} aria-pressed={coche(k)} onClick={() => basculer(k)}>
      <i aria-hidden="true">{coche(k) ? '✓' : ''}</i><span>{children}</span>
    </button>);
  const total = c.restantes.length + (c.lecture?.jours?.length || 0) + (c.verset ? 1 : 0) + c.lecons.length;
  const nFaits = Object.entries(sem).filter(([k, v]) => v && !k.startsWith('j:')).length;
  return (
    <section class="carte bloc acc-semaine">
      <h3 style="margin-top:0"><span class="ligne__icone"><Icone nom="calendrier" /></span> {pourBerger ? `Pour ${prenom}, cette semaine` : 'Pour cette semaine'}</h3>
      <p class="ligne__desc" style="margin-top:0">{s.fini ? `Le thème précédent est fini. Nouveau thème : ${fiche.titre}.` : `Vous vous êtes arrêtés en cours de thème. ${pourBerger ? 'Il' : 'Tu'} continue${pourBerger ? '' : 's'} à la maison jusqu'à la prochaine rencontre.`}</p>
      {c.restantes.length > 0 && <>
        <p class="acc-semaine__titre">1. Finir le thème</p>
        <div class="acc-cases">{c.restantes.map((t, k) => <Case k={'R' + k}>{t}</Case>)}</div>
      </>}
      {c.lecture?.jours?.length > 0 && <>
        <p class="acc-semaine__titre">{c.restantes.length ? '2' : '1'}. Lire la Bible chaque jour</p>
        <div class="acc-cases">{c.lecture.jours.map((j, k) => { const l = lienRef(j); return <div class="acc-case-ligne"><Case k={'L' + k}>Jour {k + 1} · {j}</Case>{l && !pourBerger && <a class="chip" href={l}>Lire</a>}</div>; })}</div>
      </>}
      {c.verset && <div class="acc-cases"><Case k="V"><Icone nom="coeur" taille={16} /> Apprendre le verset : <TexteRefs texte={c.verset} /></Case></div>}
      {c.lecons.length > 0 && <>
        <p class="acc-semaine__titre">Enseignements conseillés</p>
        <div class="liste">{c.lecons.map((x, i) => (
          <div class="acc-lecon-ligne"><Case k={'E' + i}>{''}</Case><a class="carte ligne" href={x.lien}>
            <span class="ligne__icone"><Icone nom={x.principal ? 'grandir' : 'lecture'} /></span>
            <span class="ligne__corps"><span class="ligne__titre" style="display:block">{x.titre}</span>
              <span class="ligne__desc">{x.principal ? `L'enseignement de ce thème${x.minutes ? ' · ' + x.minutes + ' min' : ''}` : x.court ? 'Court, pour un jour de la semaine' : 'Pour aller plus loin'}</span></span>
            <Icone nom="chevron" taille={20} />
          </a></div>))}</div>
      </>}
      {total > 0 && <p class="acc-semaine__bilan"><b>{Math.min(nFaits, total)} sur {total}</b> {pourBerger ? `fait${nFaits > 1 ? 's' : ''} par ${prenom}` : 'fait' + (nFaits > 1 ? 's' : '')}</p>}
      {pourBerger && <button class="bouton bouton--contour" style="width:100%;margin-top:10px" onClick={() => partager({ titre: 'Pour cette semaine', texte: messageSemaine(prenom, fiche, s, c) })}>
        <Icone nom="partager" taille={18} /> Envoyer ces conseils à {prenom}</button>}
    </section>
  );
}
// Chez le berger : ce que son disciple a vraiment fait cette semaine (réponses et chapitres cochés dans son carnet).
function SemaineBerger({ s, fiche, prenom, carnet }) {
  const c = conseilsSemaine(fiche, s), rep = compteReponses(fiche, carnet), lus = carnet?.lect || [];
  const lu = (j) => { const k = fiche.lecture.jours.indexOf(j); return k >= 0 && lus.includes(k); };
  const Rang = ({ ok, children }) => <div class={'acc-case' + (ok ? ' acc-case--faite' : '')}><i aria-hidden="true">{ok ? '✓' : ''}</i><span>{children}</span></div>;
  return (
    <section class="carte bloc acc-semaine">
      <h3 style="margin-top:0"><span class="ligne__icone"><Icone nom="calendrier" /></span> Cette semaine, pour {prenom}</h3>
      <p class="ligne__desc" style="margin-top:0">{s.fini ? `Nouveau thème : ${fiche.titre}.` : 'Vous vous êtes arrêtés en cours de thème. La suite se prépare à la maison.'}</p>
      <div class="acc-cases">
        <Rang ok={rep.fait >= rep.total}><b>{rep.fait} réponse{rep.fait > 1 ? 's' : ''} sur {rep.total}</b></Rang>
        <Rang ok={lus.length >= fiche.lecture.jours.length}><b>{lus.length} chapitre{lus.length > 1 ? 's' : ''} coché{lus.length > 1 ? 's' : ''} sur {fiche.lecture.jours.length}</b></Rang>
      </div>
      {c.restantes.length > 0 && <><p class="acc-semaine__titre">Les parties à finir</p><p class="ligne__desc" style="margin:0">{c.restantes.join(' ; ')}.</p></>}
      <p class="acc-semaine__titre">Sa lecture de la Bible</p>
      <p class="ligne__desc" style="margin:0">{c.lecture.jours.map((j) => j + (lu(j) ? ' ✓' : '')).join(' · ')}</p>
      <p class="acc-semaine__titre">Son verset</p>
      <p class="ligne__desc" style="margin:0"><TexteRefs texte={c.verset} /></p>
      <button class="bouton bouton--contour" style="width:100%;margin-top:12px" onClick={() => partager({ titre: 'Pour cette semaine', texte: messageSemaine(prenom, fiche, s, c) })}>
        <Icone nom="partager" taille={18} /> Envoyer ces conseils à {prenom}</button>
    </section>
  );
}
function ConseilsDeLaSemaine({ s, prenom, pourBerger, fait, carnet }) {
  const etat = useFiche(s.pas);
  if (etat.f && pourBerger) return <SemaineBerger s={s} fiche={etat.f} prenom={prenom} carnet={carnet} />;
  return etat.f ? <CarteSemaine s={s} fiche={etat.f} prenom={prenom} pourBerger={pourBerger} fait={fait} /> : null;
}

// ---------- Choisir son chemin ----------
// Un seul choix par écran : « Qui es-tu ? », puis « Suivant ».
export function AccompagnerAccueil() {
  const l = useSignal(lienDisciple), dsc = lireDisciples();
  const [role, setRole] = useState(l ? 'disciple' : dsc.length ? 'berger' : null);
  const pasDisciple = l ? pasDe(l.pas) || pasDe('pas-01-le-salut') : null;
  const Choix = ({ id, icone, titre, texte }) => (
    <button type="button" class={'carte acc-chemin acc-choix' + (role === id ? ' acc-choix--actif' : '')} onClick={() => setRole(id)}>
      <span class="acc-chemin__icone"><Icone nom={icone} taille={28} /></span>
      <span class="ligne__corps"><b>{titre}</b><span>{texte}</span></span>
      {role === id && <Icone nom="verifie" taille={22} />}
    </button>);
  return (
    <div class="page">
      <div class="bandeau-titre">
        <img src="/assets/nouveau-converti/etude-de-la-bible.webp" alt="" />
        <div><h2>Suivi des nouveaux convertis</h2><p>Former le chrétien, pas à pas, avec un berger</p></div>
      </div>
      <p class="acc-question-role">Qui es-tu ?</p>
      <Choix id="disciple" icone="note" titre="Je suis un nouveau converti" texte={pasDisciple ? `Continuer : thème ${pasDisciple.numero} · ${pasDisciple.titre}` : 'Un berger m\'accompagne.'} />
      <Choix id="berger" icone="groupe" titre="Je suis berger" texte={dsc.length ? `Mes disciples : ${dsc.map((x) => x.prenom).join(', ')}` : "J'accompagne un nouveau converti."} />
      <button class="bouton bouton--or" style="width:100%;margin-top:14px" disabled={!role} onClick={() => aller(role === 'disciple' ? 'accompagner/disciple' : 'accompagner/encadreur')}>Suivant <Icone nom="chevron" taille={18} /></button>
      <details class="carte bloc acc-plus" style="margin-top:14px">
        <summary><b>Comment se passe le suivi ?</b></summary>
        {ACCOMPAGNEMENT.presentation.map((t) => <p>{t}</p>)}
        <p>Le berger inscrit son disciple et reçoit un <b>code</b>. Le disciple entre ce code avec son prénom : leurs deux applications sont alors reliées. Tout ce que le disciple écrit dans son carnet, bilan de vie compris, apparaît directement chez son berger, sans rien envoyer.</p>
      </details>
      <p class="source-mention">{ACCOMPAGNEMENT.source} <a class="lien" href={ACCOMPAGNEMENT.lien_source} target="_blank" rel="noopener">Manuel original</a></p>
    </div>
  );
}

// ---------- Chemin du nouveau converti ----------
export function EspaceDisciple() {
  const l = useSignal(lienDisciple), env = useSignal(etatEnvoi);
  const [code, setCode] = useState(''), [prenom, setPrenom] = useState(''), [etat, setEtat] = useState({});
  useEffect(() => { actualiserDisciple(); }, []);
  if (!l) return (
    <div class="page">
      <h2 style="margin:16px 4px 4px">Bienvenue !</h2>
      <p class="ligne__desc" style="margin:0 4px 12px">Entre le <b>code</b> que ton berger t'a donné (comme ABC-1234) et ton prénom, écrit comme il l'a noté.</p>
      <form class="carte bloc acc-form" onSubmit={async (e) => { e.preventDefault(); setEtat({ envoi: true }); try { await rejoindre(code, prenom); compter('suivi-rejoint'); notifier(lienDisciple.valeur?.mode === 'attente' ? 'Ta demande est arrivée chez ton berger' : 'Tu es relié à ton berger'); setEtat({}); } catch (err) { setEtat({ erreur: err.message }); } }}>
        <label class="etiquette-champ" for="acc-code">Le code de ton berger</label>
        <input id="acc-code" class="champ acc-code" value={code} onInput={(e) => setCode(formaterCode(e.currentTarget.value))} placeholder="_ _ _ - _ _ _ _" autocapitalize="characters" autocomplete="off" inputmode="text" />
        <label class="etiquette-champ" for="acc-prenom">Ton prénom</label>
        <input id="acc-prenom" class="champ" value={prenom} onInput={(e) => setPrenom(e.currentTarget.value)} autocomplete="given-name" />
        <p class="ligne__desc acc-accord"><Icone nom="info" taille={16} /> En validant, tu acceptes que ton berger voie ce que tu écris dans ton carnet, bilan de vie compris. C'est à deux qu'on avance : « Confessez vos péchés les uns aux autres… afin que vous soyez guéris » (Jacques 5:16). Vous vous respectez : pas d'argent demandé, pas de paroles blessantes, pas de rendez-vous caché.</p>
        {etat.erreur && <p class="verset__erreur">{etat.erreur}</p>}
        <button class="bouton bouton--or" style="width:100%" disabled={code.replace('-', '').length < 7 || prenom.trim().length < 2 || etat.envoi}>{etat.envoi ? 'Vérification…' : 'Valider'}</button>
      </form>
      <details class="carte bloc" style="margin-top:12px"><summary><b>Nouveau téléphone ou application réinstallée ?</b></summary>
        <p class="ligne__desc" style="margin-bottom:0">Entre le <b>même code</b> et le <b>même prénom</b> qu'avant. Ton berger donne son accord, puis tes réponses reviennent.</p></details>
      <section class="carte bloc" style="margin-top:12px">
        <p class="ligne__desc" style="margin-top:0">Tu n'as pas encore de berger ? Tu peux commencer seul : écris ton prénom ci-dessus, puis touche ce bouton. Tu pourras entrer un code plus tard.</p>
        <button class="bouton bouton--contour" style="width:100%" disabled={prenom.trim().length < 2} onClick={() => travaillerSeul(prenom)}>Commencer seul</button>
      </section>
    </div>
  );
  const p = pasDe(l.pas) || pasDe('pas-01-le-salut');
  // Les thèmes déjà faits : ceux de SON volume qui viennent avant le sien.
  // (Les numéros recommencent à 1 dans chaque volume : sans ce filtre, on mélangeait tout.)
  const liste = tousLesPas().filter((x) => x.id && x.volume === p.volume);
  const faits = liste.slice(0, liste.findIndex((x) => x.id === p.id));
  return (
    <div class="page">
      <h2 style="margin:16px 4px 2px">Bonjour {l.prenom || ''} !</h2>
      <p class={'acc-statut' + (l.mode === 'relie' ? ' acc-statut--ok' : '')}>
        <Icone nom={l.mode === 'relie' ? 'verifie' : 'info'} taille={16} />
        {l.mode === 'relie' ? <span>Relié à ton berger : il voit ce que tu écris dans ton carnet{env.statut === 'attente' ? ' (envoi en attente de réseau)' : ''}</span> : <span>Tu travailles seul pour l'instant</span>}
      </p>

      <a class="carte acc-chemin acc-chemin--fort" href={'#/accompagner/pas/' + p.id}>
        <span class="acc-chemin__icone"><Icone nom="note" taille={28} /></span>
        <span class="ligne__corps"><span class="pastille pastille--or pastille--mini">Mon thème de la semaine</span><b>{nomPas(p)}</b><span>Ouvrir mon carnet et travailler</span></span>
        <Icone nom="chevron" taille={22} />
      </a>
      <ProgrammeNC />
      <Assiduite moi prenom={l.prenom} carnets={carnetsLocaux()} />
      <BilanSemaine />
      {l.semaine?.pas === p.id && <ConseilsDeLaSemaine s={l.semaine} prenom={l.prenom} />}

      {p.id === 'pas-01-le-salut' && <a class="carte ligne" href="#/accompagner/bilan" style="margin-top:10px">
        <span class="ligne__icone"><Icone nom="coeur" /></span>
        <span class="ligne__corps"><span class="ligne__titre" style="display:block">Mon bilan de vie</span><span class="ligne__desc">À remplir cette semaine, puis à reprendre avec ton berger.</span></span>
        <Icone nom="chevron" taille={20} />
      </a>}

      {faits.length > 0 && <>
        <h2 class="titre-section">Mes thèmes déjà faits ({faits.length})</h2>
        <div class="liste">{faits.map((x) => (
          <a class="carte ligne" href={'#/accompagner/pas/' + x.id}>
            <span class="enseignement__num enseignement__num--lu"><Icone nom="verifie" taille={13} /></span>
            <span class="ligne__corps"><span class="ligne__titre">{nomPas(x)}</span></span>
            <Icone nom="chevron" taille={20} />
          </a>))}</div>
      </>}

      <h2 class="titre-section">Mon lien avec mon berger</h2>
      <section class="carte bloc">
        {l.mode === 'relie'
          ? <p style="margin-top:0">Mon code : <b>{l.code}</b>. Ton berger voit ce que tu écris dans ton carnet, et il te remet le thème suivant après votre rencontre.</p>
          : <p style="margin-top:0">Tu n'as pas encore de berger. Quand tu en auras un, il te donnera un code de 7 signes à entrer ici.</p>}
        <button class="bouton bouton--contour" style="width:100%" onClick={async () => { if (l.mode === 'relie' && !confirm('Arrêter le lien avec ton berger ? Il ne verra plus tes réponses.')) return; await quitterLien(l.mode === 'relie'); }}>
          {l.mode === 'relie' ? 'Arrêter le lien avec mon berger' : 'Entrer le code de mon berger'}</button>
        {l.mode === 'relie' && <p style="text-align:center;margin:12px 0 0"><a class="lien" href="#/ecrire?sujet=signaler">Signaler un problème</a></p>}
        <p class="ligne__desc" style="margin-top:14px">Pour repartir à zéro (par exemple après un essai), tu peux tout effacer : ton prénom, tes réponses, ton bilan de vie et ton lien.</p>
        <button class="bouton bouton--contour acc-danger" style="width:100%" onClick={async () => { if (confirm('Tout effacer de ce téléphone : ton prénom, tes réponses, ton bilan de vie et le lien avec ton berger ? Cela ne peut pas être annulé.')) { await effacerMesDonnees(); notifier('Tout a été effacé'); } }}>
          <Icone nom="corbeille" taille={18} /> Tout effacer de ce téléphone</button>
      </section>
    </div>
  );
}

// ---------- Chemin du berger ----------
export function EspaceEncadreur() {
  const [l, setL] = useState(lireDisciples), [etats, setEtats] = useState({});
  useEffect(() => { const x = lireDisciples(); setL(x); chargerEtats(x).then(setEtats); }, []);
  return (
    <div class="page">
      <h2 style="margin:16px 4px 2px">Mes disciples</h2>
      <p class="ligne__desc" style="margin:0 4px 12px">Les nouveaux convertis que tu accompagnes. Touche un prénom pour ouvrir son suivi : son code, où il en est, tes notes.</p>

      {l.length > 0 && <div class="liste">{[...l].sort((x, y) => (etats[y.id] ? assiduite(etats[y.id].carnets).inactif ?? 0 : 0) - (etats[x.id] ? assiduite(etats[x.id].carnets).inactif ?? 0 : 0)).map((d) => { const p = pasDe(d.pas); return (
        <a class="carte acc-chemin" href={'#/accompagner/encadreur/' + d.id}>
          <span class="acc-chemin__icone acc-chemin__icone--lettre">{(d.prenom[0] || '?').toUpperCase()}</span>
          <span class="ligne__corps"><b>{d.prenom}</b>
            <span>{!d.accueil ? "Rencontre d'accueil à faire" : nomPas(p)}</span>
            {d.accueil && p && <span class="acc-prog"><i style={`width:${Math.round((p.numero / (ACCOMPAGNEMENT.volumes.find((v) => v.numero === p.volume)?.pas.length || 1)) * 100)}%`} /><em>{p.numero} sur {ACCOMPAGNEMENT.volumes.find((v) => v.numero === p.volume)?.pas.length} · volume {p.volume}</em></span>}
            {d.code && etats[d.id] && <Pastilles carnets={etats[d.id].carnets} />}
            <span class="ligne__desc">{d.code ? 'Code : ' + d.code : 'Sur papier, sans code'}{d.rdv ? ' · rendez-vous le ' + new Date(d.rdv).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : ''}</span></span>
          <Icone nom="chevron" taille={22} />
        </a>); })}</div>}

      <a class="bouton bouton--or" style="width:100%;margin-top:14px" href="#/accompagner/encadreur/nouveau">
        <Icone nom="groupe" taille={18} /> Inscrire un nouveau converti</a>

      {!l.length && (
        <section class="carte bloc" style="margin-top:14px">
          <h3 style="margin-top:0">Comment ça marche, en 3 temps</h3>
          <ol class="acc-liste-num">
            <li><b>Tu l'inscris.</b> Tu écris son prénom, et l'application te donne un code de 7 signes.</li>
            <li><b>Tu lui donnes le code.</b> Il l'entre dans son téléphone avec le même prénom. Vos deux applications sont alors reliées.</li>
            <li><b>Chaque semaine, vous vous voyez.</b> Il travaille un thème dans son carnet, tu vois ses réponses, puis tu lui remets le thème suivant.</li>
          </ol>
          <p class="ligne__desc" style="margin-bottom:0">S'il n'a pas de téléphone, ce n'est pas grave : tu l'inscris quand même et tu lui imprimes les fiches.</p>
        </section>
      )}

      <h2 class="titre-section">Pour t'aider</h2>
      <div class="liste">
        <a class="carte ligne" href="#/accompagner/volumes">
          <span class="ligne__icone"><Icone nom="lecture" /></span>
          <span class="ligne__corps"><span class="ligne__titre" style="display:block">Les volumes et leurs thèmes</span><span class="ligne__desc">Voir tous les thèmes et imprimer la fiche vierge de chacun.</span></span>
          <Icone nom="chevron" taille={20} />
        </a>
        <a class="carte ligne" href="#/accompagner/orientations">
          <span class="ligne__icone"><Icone nom="ampoule" /></span>
          <span class="ligne__corps"><span class="ligne__titre" style="display:block">Les orientations par domaine</span><span class="ligne__desc">Quoi dire et quoi faire selon ce que le bilan de vie révèle.</span></span>
          <Icone nom="chevron" taille={20} />
        </a>
        <a class="carte ligne" href="#/accompagner/accueil">
          <span class="ligne__icone"><Icone nom="coeur" /></span>
          <span class="ligne__corps"><span class="ligne__titre" style="display:block">La rencontre d'accueil</span><span class="ligne__desc">Le déroulé de la toute première rencontre, minute par minute.</span></span>
          <Icone nom="chevron" taille={20} />
        </a>
        <a class="carte ligne" href="#/grandir/enseignement/islam-15-accompagner-un-ancien-musulman">
          <span class="ligne__icone"><Icone nom="groupe" /></span>
          <span class="ligne__corps"><span class="ligne__titre" style="display:block">Tu accompagnes un ancien musulman ?</span><span class="ligne__desc">Méthode, précautions, thèmes à aborder pas à pas.</span></span>
          <Icone nom="chevron" taille={20} />
        </a>
      </div>
    </div>
  );
}

// Inscrire un nouveau converti : un écran, une chose (prénom → volume → thème → code → rencontre d'accueil).
export function NouveauDisciple() {
  const [prenom, setPrenom] = useState(''), [vol, setVol] = useState(null), [pas, setPas] = useState(null), [ecran, setEcran] = useState(1);
  const [d, setD] = useState(null), [etat, setEtat] = useState({});
  const volume = ACCOMPAGNEMENT.volumes.find((v) => v.numero === vol);
  const choisi = pasDe(pas);
  const creer = async () => {
    setEtat({ envoi: true });
    try {
      let n = await creerDisciple(prenom);
      if (pas && pas !== n.pas) { await avancerDisciple(n, pas); n = { ...n, pas }; }
      compter('suivi-disciple-inscrit'); setD(n); setEtat({});
    } catch (err) { setEtat({ erreur: err.message }); }
  };
  const sansCode = () => { const n = { ordre: 2, id: 'd' + Date.now().toString(36), prenom: prenom.trim(), pas: pas || 'pas-01-le-salut', versets: [], notes: '', rdv: '', accueil: false }; ecrireDisciples([...lireDisciples(), n]); remplacer('accompagner/encadreur/' + n.id + '/accueil'); };
  const retour = (e) => <button type="button" class="lien" style="margin:10px 4px 0" onClick={() => setEcran(e)}>← Retour</button>;
  if (d) return (
    <div class="page">
      <Etapes n={4} total={4} />
      <h2 style="margin:6px 4px 4px">Le code de {d.prenom}</h2>
      <CarteCode d={d} titre={`Donne ce code à ${d.prenom}. Dans Yeshaya, il touche « Accompagner », puis « Suivi des nouveaux convertis », puis « Je suis un nouveau converti », et l'entre avec son prénom.`}
        apres={<p class="ligne__desc" style="margin-bottom:0">Dès qu'il l'aura entré, ses réponses apparaîtront dans ta fiche. Tu retrouves ce code à tout moment dans sa page.</p>} />
      <button class="bouton bouton--or" style="width:100%;margin-top:12px" onClick={() => remplacer('accompagner/encadreur/' + d.id + '/accueil')}>Suivant : la rencontre d'accueil <Icone nom="chevron" taille={18} /></button>
    </div>
  );
  if (ecran === 1) return (
    <div class="page">
      <Etapes n={1} total={4} />
      <h2 style="margin:6px 4px 4px">Qui accompagnes-tu ?</h2>
      <p class="ligne__desc" style="margin:0 4px 12px">Écris le prénom du nouveau converti. Il devra l'écrire de la même façon avec le code.</p>
      <form class="carte bloc acc-form" onSubmit={(e) => { e.preventDefault(); setEcran(2); }}>
        <label class="etiquette-champ" for="acc-prenom-d">Prénom du nouveau converti</label>
        <input id="acc-prenom-d" class="champ" value={prenom} onInput={(e) => setPrenom(e.currentTarget.value)} autofocus />
        <button class="bouton bouton--or" style="width:100%;margin-top:10px" disabled={prenom.trim().length < 2}>Suivant <Icone nom="chevron" taille={18} /></button>
      </form>
    </div>
  );
  if (ecran === 2) return (
    <div class="page">
      <Etapes n={2} total={4} />
      <h2 style="margin:6px 4px 4px">Quel volume pour {prenom.trim()} ?</h2>
      <p class="ligne__desc" style="margin:0 4px 12px">Tu es libre de choisir. En général, on commence par le volume 1 : « Les thèmes de base ».</p>
      <div class="liste">{ACCOMPAGNEMENT.volumes.filter((v) => v.pas.some((x) => x.id)).map((v) => (
        <button type="button" class={'carte acc-chemin acc-choix' + (vol === v.numero ? ' acc-choix--actif' : '')} onClick={() => { setVol(v.numero); setPas(v.pas.find((x) => x.id)?.id); }}>
          <span class="acc-chemin__icone acc-chemin__icone--lettre">{v.numero}</span>
          <span class="ligne__corps"><b>{v.titre.replace(/^Volume \d+ · /, '')}</b><span>Volume {v.numero} · {v.pas.length} thèmes</span></span>
          {vol === v.numero && <Icone nom="verifie" taille={20} />}
        </button>))}</div>
      <button class="bouton bouton--or" style="width:100%;margin-top:12px" disabled={vol === null} onClick={() => setEcran(3)}>Suivant <Icone nom="chevron" taille={18} /></button>
      {retour(1)}
    </div>
  );
  if (ecran === 3) return (
    <div class="page">
      <Etapes n={3} total={4} />
      <h2 style="margin:6px 4px 4px">Par quel thème commencer ?</h2>
      <p class="ligne__desc" style="margin:0 4px 12px">{volume?.titre}. Touche le thème que {prenom.trim()} va travailler en premier.</p>
      <div class="liste">{volume?.pas.map((x) => (
        <button type="button" disabled={!x.id} class={'carte acc-chemin acc-choix' + (pas === x.id ? ' acc-choix--actif' : '')} onClick={() => setPas(x.id)}>
          <span class="acc-chemin__icone acc-chemin__icone--lettre">{x.numero}</span>
          <span class="ligne__corps"><b>{x.titre}</b>{!x.id && <span>En préparation</span>}</span>
          {pas === x.id && <Icone nom="verifie" taille={20} />}
        </button>))}</div>
      {etat.erreur && <p class="verset__erreur">Le code n'a pas pu être créé : {etat.erreur} Tu peux réessayer quand tu auras du réseau, ou continuer sur papier juste en dessous.</p>}
      <button class="bouton bouton--or" style="width:100%;margin-top:12px" disabled={!choisi || etat.envoi} onClick={creer}>{etat.envoi ? 'Création du code…' : 'Créer son code'}</button>
      <section class="carte bloc" style="margin-top:12px">
        <h3 style="margin-top:0">Il n'a pas de téléphone ?</h3>
        <p class="ligne__desc">Inscris-le quand même : tu suivras son avancée dans ton application, et tu lui imprimeras les fiches de chaque thème.</p>
        <button type="button" class="bouton bouton--contour" style="width:100%" disabled={!choisi} onClick={sansCode}>Continuer sur papier, sans code</button>
      </section>
      {retour(2)}
    </div>
  );
}

// Tous les volumes, thème par thème : le berger les parcourt et imprime la fiche vierge de chaque thème.
export function Volumes() {
  const [ouvert, setOuvert] = useState(1);
  return (
    <div class="page">
      <h2 style="margin:16px 4px 2px">Les volumes</h2>
      <p class="ligne__desc" style="margin:0 4px 12px">Touche un volume pour voir ses thèmes. Pour chacun, tu peux imprimer la fiche vierge.</p>
      {ACCOMPAGNEMENT.volumes.map((v) => (
        <section class="carte bloc acc-volume">
          <button type="button" class="acc-volume__tete" aria-expanded={ouvert === v.numero} onClick={() => setOuvert(ouvert === v.numero ? null : v.numero)}>
            <span class="acc-chemin__icone acc-chemin__icone--lettre">{v.numero}</span>
            <span class="ligne__corps"><b>{v.titre.replace(/^Volume \d+ · /, '')}</b><span>{v.pas.length} thèmes</span></span>
            <Icone nom="chevron" taille={20} />
          </button>
          {ouvert === v.numero && <ol class="acc-volume__liste">{v.pas.map((x) => (
            <li class={x.id ? '' : 'a-venir'}>
              <span>{x.titre}{x.id ? '' : ' (en préparation)'}</span>
              {x.id && <button type="button" class="chip" onClick={() => aller(`accompagner/pas/${x.id}?imprimer=vierge`)}><Icone nom="telecharger" taille={14} /> Fiche</button>}
            </li>))}</ol>}
        </section>))}
    </div>
  );
}

// Page d'un disciple : tout son suivi au même endroit.
const plein = (v) => (Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && String(v).trim() !== '');
export const aEcrit = (c) => !!c && (Object.values(c.r || {}).some(plein) || Object.keys(c.vf || {}).length > 0 || Object.values(c.bilan || {}).some(plein) || Object.values(c.bilan_sem || {}).some(plein));
export function FicheDisciple({ id }) {
  useAllerAuRdv();
  const [l, setL] = useState(lireDisciples), [serveur, setServeur] = useState(null), [enregRdv, setEnregRdv] = useState(false);
  const [dater, setDater] = useState(() => route.valeur.params?.voir === 'rdv');
  const d = l.find((x) => x.id === id);
  const maj = (k, v) => { const n = lireDisciples().map((x) => (x.id === id ? { ...x, [k]: v } : x)); setL(n); ecrireDisciples(n); };
  // Le rendez-vous en cours d'écriture : il ne compte qu'une fois enregistré (sinon le disciple ne le voit pas).
  const [saisie, setSaisie] = useState(() => d?.brouillon || { rdv: d?.rdv || '', lieu: d?.lieu || '' });
  const change = !!d && (saisie.rdv !== (d.rdv || '') || saisie.lieu !== (d.lieu || ''));
  const enregistrerRdv = async (rdv, lieu) => {
    setEnregRdv(true);
    try { await fixerRdv(d, rdv, lieu); setL(lireDisciples()); setSaisie({ rdv, lieu }); notifier(!rdv ? 'Rendez-vous annulé.' : d.code ? `Rendez-vous enregistré. ${d.prenom} le verra à l'ouverture de l'application.` : 'Rendez-vous enregistré.'); }
    catch (err) { notifier(err.message); } setEnregRdv(false);
  };
  const fiches = useFiche(d ? d.pas : 'pas-01-le-salut');
  useEffect(() => { if (d?.code) etatDuDisciple(d).then((s) => { setServeur(s); const n = lireDisciples(), x = n.find((y) => y.id === id); setL(n); if (x) { setSaisie(x.brouillon || { rdv: x.rdv || '', lieu: x.lieu || '' }); if (x.brouillon) setDater(true); } if (s.pas && s.pas !== d.pas) maj('pas', s.pas); }).catch(() => setServeur({ horsLigne: true })); }, [id]);
  if (!d) return <div class="page"><p class="ligne__desc" style="margin-top:16px">Disciple introuvable. <a class="lien" href="#/accompagner/encadreur">Mes disciples</a></p></div>;
  const p = pasDe(d.pas) || pasDe('pas-01-le-salut');
  const rep = serveur?.carnets && fiches.f ? compteReponses(fiches.f, serveur.carnets[p.id]) : null;
  const relie = serveur?.rejoint && !serveur.arrete;
  // Tous les thèmes où il a écrit quelque chose, du plus récent au plus ancien : le berger peut tout relire.
  const ecrits = tousLesPas().filter((x) => x.id && aEcrit(serveur?.carnets?.[x.id])).reverse();
  const rdv = rdvAVenir(d.rdv), fiche = '#/accompagner/encadreur/' + d.id;
  const a = serveur?.carnets ? assiduite(serveur.carnets) : null;
  return (
    <div class="page acn acn-fiche">
      <Haut titre={d.prenom} retour="accompagner/encadreur" />
      <Tete titre={d.prenom} texte={nomPas(p)} />
      {serveur?.demande && <DemandeTelephone d={d} demande={serveur.demande} apres={() => etatDuDisciple(d).then(setServeur).catch(() => setServeur({ horsLigne: true }))} />}
      {d.code
        ? <p class={'acc-statut' + (relie ? ' acc-statut--ok' : '')}><Icone nom={relie ? 'verifie' : 'info'} taille={16} />
            <span>{serveur?.horsLigne ? 'Pas de réseau : ses réponses s\'afficheront plus tard.'
              : !serveur ? 'Chargement de ses réponses…'
              : serveur.arrete ? `${d.prenom} a arrêté le lien : ses réponses ne t'arrivent plus. Prends de ses nouvelles ; pour reprendre, il entre de nouveau son code.`
              : serveur.rejoint ? `${d.prenom} est relié${rep ? ` · ${rep.fait} réponse${rep.fait > 1 ? 's' : ''} sur ${rep.total} dans ce thème` : ''}`
              : `${d.prenom} n'a pas encore entré son code.`}</span></p>
        : <p class="acc-statut"><Icone nom="info" taille={16} /><span>Sans code : {d.prenom} travaille sur papier.</span></p>}

      {/* 1. Ce qu'il y a à faire maintenant */}
      <section class="ac2-carte" aria-label="Prochaine rencontre">
        <small>{!d.accueil ? "À faire d'abord" : 'Votre prochaine rencontre'}</small>
        <h2>{!d.accueil ? "La rencontre d'accueil" : rdv ? jourHeure(rdv) : 'Pas encore de rendez-vous'}</h2>
        <p>{!d.accueil ? (rdv ? jourHeure(rdv) + (d.lieu ? ' · ' + d.lieu : '') : "Accueillir, encourager, présenter le parcours") : rdv ? d.lieu || '' : nomPas(p)}</p>
        <div class="ac2-boutons">
          <a class="ac2-bouton" href={fiche + (d.accueil ? '/avant' : '/accueil')}>{d.accueil ? 'Préparer' : 'Commencer'}</a>
          <button class="ac2-bouton ac2-bouton--vide" aria-expanded={dater} onClick={() => setDater(!dater)}>{rdv ? 'Changer la date' : 'Fixer la date'}</button>
        </div>
      </section>
      {dater && <section class="ac2-pli ac2-pli__corps ac2-dater">
        <label class="etiquette-champ" style="margin-top:0" for="fd-rdv">Date et heure du rendez-vous</label>
        <input id="fd-rdv" class="champ" type="datetime-local" value={saisie.rdv} onInput={(e) => setSaisie({ ...saisie, rdv: e.currentTarget.value })} />
        <label class="etiquette-champ" for="fd-lieu">Lieu (facultatif)</label>
        <input id="fd-lieu" class="champ" type="text" maxLength={80} placeholder="Chez moi, à l'église, par téléphone…" value={saisie.lieu} onInput={(e) => setSaisie({ ...saisie, lieu: e.currentTarget.value })} />
        {saisie.rdv && change && <>
          <p class="ac2-attention">Pas encore enregistré{d.code ? ` : ${d.prenom} ne voit pas cette date` : ''}.</p>
          <button class="bouton bouton--plein" style="width:100%" disabled={enregRdv} onClick={() => enregistrerRdv(saisie.rdv, saisie.lieu)}>{enregRdv ? 'Envoi…' : 'Enregistrer ce rendez-vous'}</button>
        </>}
        {d.rdv && !saisie.rdv && <button class="bouton bouton--plein" style="width:100%;margin-top:10px" disabled={enregRdv} onClick={() => enregistrerRdv('', '')}>{enregRdv ? 'Envoi…' : 'Enregistrer : plus de rendez-vous'}</button>}
        {d.rdv && !change && <>
          <p class="ligne__desc">{d.code ? `C'est enregistré. ${d.prenom} voit ce rendez-vous sur l'accueil de son application. Toi aussi, avec un rappel la veille et le jour même.` : `Ce rendez-vous apparaît sur ton accueil. ${d.prenom} n'est pas relié par un code : préviens-le toi-même.`}</p>
          <button class="acn-bouton acn-bouton--contour" onClick={() => telechargerAgenda({ role: 'berger', avec: d.prenom, id: d.id, date: dateDe(d.rdv), lieu: d.lieu })}>Ajouter à mon agenda</button>
          <button class="acn-bouton acn-bouton--contour" onClick={() => partager({ titre: 'Rendez-vous', texte: messageRdv(d.prenom, d.rdv, d.lieu) })}>Prévenir {d.prenom} par WhatsApp</button>
          <button class="acn-lien acn-lien--bloc" disabled={enregRdv} onClick={() => { if (confirm('Annuler ce rendez-vous ?' + (d.code ? ` ${d.prenom} ne le verra plus.` : ''))) enregistrerRdv('', ''); }}>Annuler ce rendez-vous</button>
        </>}
      </section>}

      {/* 2. Ce qui sert moins souvent s'ouvre quand on le touche */}
      <Titre>Le suivi de {d.prenom}</Titre>
      {d.code && <Pli titre={`Ce que ${d.prenom} a écrit`} sous={!serveur ? 'Chargement…' : serveur.horsLigne ? 'Pas de réseau pour le moment' : ecrits.length ? 'Ses réponses, son bilan de vie, thème par thème' : 'Rien d\'écrit pour le moment'} ouvert={ecrits.length > 0}>
        {ecrits.length ? ecrits.map((x) => <a class="acn-rang" href={`#/accompagner/encadreur/${d.id}/reponses?pas=${x.id}`}><span class="acn-rang__texte"><b>{nomPas(x)}</b><small>{'Écrit ' + ilYA(serveur.carnets[x.id].maj)}</small></span><Icone nom="chevron" taille={20} /></a>)
          : <p>{serveur?.horsLigne ? 'Ses réponses s\'afficheront quand tu auras du réseau.' : `Dès que ${d.prenom} écrira dans son carnet, tu pourras tout lire ici.`}</p>}
      </Pli>}
      {d.code && <Pli titre="Son travail et son assiduité" sous={!serveur ? 'Chargement…' : serveur.horsLigne ? 'Pas de réseau pour le moment' : a && !a.sansDonnee ? `Actif ${a.actifs} jour${a.actifs > 1 ? 's' : ''} sur 7` : 'Rien fait pour le moment'}>
      {d.code && <Assiduite prenom={d.prenom} carnets={serveur?.carnets} horsLigne={serveur?.horsLigne || !serveur} />}
      {d.code && (() => { const b = Object.entries(Object.values(serveur?.carnets || {}).reduce((o, c) => ({ ...o, ...(c?.bilan_sem || {}) }), {})).filter(([, v]) => String(v).trim()).sort().slice(-2).reverse(); return b.length ? <section class="carte bloc"><h3 style="margin-top:0">Ce que {d.prenom} a écrit sur sa semaine</h3>{b.map(([k, v]) => <><p class="ligne__desc" style="margin:8px 0 2px">Semaine du {new Date(k).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</p><p style="margin:0;white-space:pre-wrap">{v}</p></>)}</section> : null; })()}
      {d.semaine?.pas === d.pas && <ConseilsDeLaSemaine s={d.semaine} prenom={d.prenom} pourBerger carnet={serveur?.carnets?.[d.pas]} />}

      </Pli>}
      <Pli titre="Je lui recommande" sous={leconRecommandee(d)?.titre || 'Une leçon et un petit mot, si tu veux'}><Recommander d={d} apres={() => setL(lireDisciples())} /></Pli>
      <Pli titre="Mes notes" sous="Points à reprendre, sujets de prière">
        <label class="etiquette-champ" style="margin-top:0" for="fd-notes">Mes notes : points à reprendre, sujets de prière</label>
        <textarea id="fd-notes" class="champ champ--zone" rows={4} value={d.notes} onInput={(e) => maj('notes', e.currentTarget.value)} />
        <p class="ligne__desc" style="margin-bottom:0">Ces notes restent sur ton téléphone. {d.prenom} ne les voit pas.</p>
      </Pli>
      {d.code && <Pli titre={'Son code : ' + d.code} sous="Le copier ou le renvoyer par WhatsApp" ouvert={!!serveur && !serveur.horsLigne && !relie}>
      {d.code && <CarteCode d={d} titre={`Le code de ${d.prenom}, à entrer dans son téléphone avec son prénom`}
        apres={relie && (serveur.ouvert
          ? <p class="ligne__desc" style="margin-bottom:0"><Icone nom="info" taille={15} /> Le code est ouvert : {d.prenom} peut se relier depuis un nouveau téléphone. Il se refermera tout seul après.</p>
          : <><p class="ligne__desc">{d.prenom} s'est relié. S'il change de téléphone ou réinstalle l'application, il entre le même code et son prénom. Tu recevras alors une demande ici, et tu devras l'accepter{serveur.reconnexions > 0 ? ` (${serveur.reconnexions} demande${serveur.reconnexions > 1 ? 's' : ''} ces 30 derniers jours)` : ''}.</p>
            <button class="bouton bouton--contour" style="width:100%" onClick={async () => { try { await rouvrirCode(d); setServeur({ ...serveur, ouvert: true }); notifier('Code rouvert : ' + d.prenom + ' peut se relier une fois. Son ancien téléphone perdra l\'accès.'); } catch (err) { notifier(err.message); } }}>Rouvrir le code pour un nouveau téléphone</button></>)} />}

      </Pli>}
      <Pli titre="Son thème en cours" sous="Changer de thème, imprimer la fiche">
        <label class="etiquette-champ" style="margin-top:0" for="fd-pas">Son thème en cours</label>
        <select id="fd-pas" class="champ" value={d.pas} onChange={async (e) => { try { await avancerDisciple(d, e.currentTarget.value); setL(lireDisciples()); notifier('Thème changé'); } catch (err) { notifier(err.message); } }}>
          {tousLesPas().filter((x) => x.id).map((x) => <option value={x.id}>{nomPas(x)}</option>)}
        </select>
        <p class="ligne__desc">En temps normal, tu n'y touches pas : le thème suivant se remet tout seul à la fin de votre rencontre.</p>
        <button class="bouton bouton--contour" style="width:100%" onClick={() => aller(`accompagner/pas/${p.id}?imprimer=vierge`)}><Icone nom="telecharger" taille={18} /> Imprimer la fiche vierge de ce thème</button>
        {d.accueil && <a class="lien" style="display:inline-block;margin-top:10px" href={'#/accompagner/encadreur/' + d.id + '/accueil'}>Revoir la rencontre d'accueil</a>}
      </Pli>
      <Pli titre="Corriger ou arrêter" sous="Son prénom, arrêter le suivi">
        <label class="etiquette-champ" style="margin-top:0" for="fd-prenom">Corriger son prénom</label>
        <form style="display:flex;gap:8px" onSubmit={async (e) => { e.preventDefault(); const v = e.currentTarget.elements.nouveau.value; try { await renommerDisciple(d, v); setL(lireDisciples()); notifier('Prénom changé'); } catch (err) { notifier(err.message); } }}>
          <input id="fd-prenom" name="nouveau" class="champ" defaultValue={d.prenom} style="flex:1" />
          <button class="bouton bouton--contour">Changer</button>
        </form>
        {d.code && <p class="ligne__desc">Son lien ne bouge pas : seul le prénom affiché change.</p>}
        <button class="bouton bouton--contour acc-danger" style="width:100%;margin-top:12px" onClick={async () => { if (confirm('Arrêter le suivi de ' + d.prenom + ' ? Il disparaîtra de ta liste et ses réponses seront effacées du serveur.')) { await retirerDisciple(d); revenirOuRemplacer('accompagner/encadreur'); } }}>
          <Icone nom="corbeille" taille={18} /> Arrêter le suivi de {d.prenom}</button>
        <p style="text-align:center;margin:12px 0 0"><a class="lien" href="#/ecrire?sujet=signaler">Signaler un problème</a></p>
      </Pli>
    </div>
  );
}

// ---------- Rencontre d'accueil (étape 3 de l'inscription, ou relecture) ----------
export function RencontreAccueil({ disciple }) {
  const etat = useFiche('rencontre-accueil'), f = etat.f;
  const d = disciple ? lireDisciples().find((x) => x.id === disciple) : null;
  if (!f) return <Attente etat={etat} />;
  const fini = () => { if (d) { ecrireDisciples(lireDisciples().map((x) => (x.id === d.id ? { ...x, accueil: true } : x))); remplacer('accompagner/encadreur/' + d.id + '/avant'); } else retourVers('accompagner/encadreur'); };
  return (
    <div class="page">
      {d && !d.accueil && <Etapes n={3} total={3} />}
      <h2 style="margin:10px 4px 2px">{f.titre}{d ? ' avec ' + d.prenom : ''}</h2>
      <p class="ligne__desc" style="margin:0 4px 10px">{f.sous_titre} · {f.duree}</p>
      <section class="carte bloc"><h3 style="margin-top:0">Le but</h3><ul class="acc-liste">{f.but.map((t) => <li>{t}</li>)}</ul></section>
      {f.etapes.map((e) => (
        <section class="carte bloc">
          <h3 style="margin-top:0">{e.titre} <small class="acc-minutes">{e.minutes} min</small></h3>
          <ul class="acc-liste">{e.points.map((t) => <li><TexteRefs texte={t} /></li>)}</ul>
          <Refs refs={e.versets} />
        </section>
      ))}
      <section class="carte bloc acc-vigilance"><h3 style="margin-top:0">Conseils</h3><ul class="acc-liste">{f.conseils.map((t) => <li><TexteRefs texte={t} /></li>)}</ul></section>
      <button class="bouton bouton--or" style="width:100%;margin-top:12px" onClick={fini}>{d ? 'Rencontre d\'accueil faite · Suivant' : 'Terminer'} <Icone nom="chevron" taille={18} /></button>
    </div>
  );
}

// ---------- Un thème : carnet du nouveau converti, ou fiche du berger ----------
export function Pas({ id, role, imprimer, disciple, partie }) {
  const etat = useFiche(id), f = etat.f;
  const [c, setC] = useState(() => lireCarnet(id));
  const vierge = imprimer === 'vierge', acc = (role === 'encadreur' || role === 'accompagnateur') && !vierge;
  const lien = useSignal(lienDisciple), env = useSignal(etatEnvoi);
  const d = acc ? lireDisciples().find((x) => x.id === disciple) : null;
  const [serveur, setServeur] = useState(null);
  const charger = () => { if (d?.code) etatDuDisciple(d).then(setServeur).catch(() => setServeur({ horsLigne: true })); };
  useEffect(() => { setC(lireCarnet(id)); if (!acc && !vierge) marquerEnCours(id); }, [id]);
  useEffect(() => { if (!d?.code) return; charger(); const t = setInterval(charger, 30000); return () => clearInterval(t); }, [id, disciple]);
  useEffect(() => { if (vierge && f) { const t = setTimeout(() => print(), 900); return () => clearTimeout(t); } }, [vierge, !!f]);
  if (!f) return <Attente etat={etat} />;
  // Le berger mène la rencontre partie par partie (écrans E07 à E11).
  if (acc && d) return <Rencontre id={id} f={f} d={d} partie={partie} />;
  const cv = vierge ? { r: {}, vf: {}, lect: [] } : acc ? (serveur?.carnets?.[id] || { r: {}, vf: {}, lect: [] }) : c;
  const maj = (k, v) => { if (vierge || acc) return; const n = { ...c, [k]: v }; setC(n); ecrireCarnet(id, n); };
  const repondre = (qid, v) => maj('r', { ...c.r, [qid]: v });
  const ens = ENSEIGNEMENTS.find((e) => e.id === f.enseignement);
  const suivant = pasSuivant(id, acc ? d?.reste : lien?.pas === id ? lien?.reste : null);
  const questions = f.parties.flatMap((p) => p.elements.filter((e) => e.type === 'question'));
  // Une seule numérotation, de la première à la dernière question du thème (questions et « Vrai ou faux »).
  const numeros = new Map(); let nq = 0;
  f.parties.forEach((p) => p.elements.forEach((e) => { if (e.type === 'question') numeros.set(e, ++nq); else if (e.type === 'vf') e.items.forEach((it) => numeros.set(it, ++nq)); }));
  const faites = questions.filter((q) => (cv.r[q.id] || '').trim()).length;

  // Le nouveau converti : son thème en grands écrans, une partie à la fois, sans réponses attendues.
  if (!acc && !vierge) return <CarnetEcrans {...{ id, f, c, maj, repondre, numeros, questions, faites, lien, env, ens, suivant }} />;
  return (
    <div class={'page acc-pas' + (acc ? ' acc-pas--acc' : '') + (vierge ? ' acc-pas--vierge' : '')}>
      {vierge && <section class="carte bloc acc-sans-impression"><b>Fiche vierge à imprimer</b><p class="ligne__desc">Sans aucune réponse, avec des lignes pour écrire à la main. Choisis « Enregistrer en PDF » pour l'envoyer, ou imprime-la directement.</p>
        <div class="acc-actions"><button class="bouton bouton--or" onClick={() => print()}>Imprimer ou enregistrer en PDF</button><button class="bouton bouton--contour" onClick={() => history.back()}>Retour</button></div></section>}
      <p class="pastille pastille--or" style="display:inline-block;margin-top:10px">{acc && d ? `Rencontre avec ${d.prenom} · ` : ''}Thème {f.numero}</p>
      <h2 style="margin:6px 4px 2px">{f.titre}</h2>
      <p class="ligne__desc" style="margin:0 4px 6px">{f.sous_titre}</p>

      {acc && d && <section class="carte bloc acc-sans-impression acc-suivi-direct">
        {d.code ? (serveur?.horsLigne ? <p style="margin:0">Pas de réseau : les réponses de {d.prenom} s'afficheront dès que possible.</p>
          : !serveur ? <p style="margin:0">Chargement des réponses de {d.prenom}…</p>
          : !serveur.rejoint ? <p style="margin:0">{d.prenom} n'a pas encore entré son code (<b>{d.code}</b>). Ses réponses apparaîtront ici dès qu'il l'aura fait.</p>
          : <p style="margin:0"><Icone nom="verifie" taille={16} /> Réponses de {d.prenom} : <b>{faites} sur {questions.length}</b>{serveur.carnets?.[id]?.maj ? ` · mises à jour ${ilYA(serveur.carnets[id].maj)}` : ''}. <button class="lien" onClick={charger}>Actualiser</button></p>)
          : <p style="margin:0">{d.prenom} travaille sur papier : demande-lui ses réponses de vive voix.</p>}
      </section>}
      {acc && <GuideAccompagnateur a={f.accompagnateur} />}
      {!acc && <section class="carte bloc">{f.introduction.map((t) => <p><TexteRefs texte={t} /></p>)}
        {!vierge && <p class={'ligne__desc acc-sans-impression acc-statut' + (lien?.mode === 'relie' ? ' acc-statut--ok' : '')}>
          {lien?.mode === 'relie' ? <><Icone nom="verifie" taille={16} /><span>{faites} réponse{faites > 1 ? 's' : ''} sur {questions.length} · {env.statut === 'envoi' ? 'envoi…' : env.statut === 'attente' ? 'envoi en attente de réseau' : 'ton berger les voit'}</span></>
            : <span>{faites} réponse{faites > 1 ? 's' : ''} sur {questions.length}, enregistrées sur ce téléphone.</span>}</p>}</section>}

      <section class="carte bloc">
        <h3 style="margin-top:0">Verset à mémoriser</h3>
        <CarteCitation reference={f.verset_memoire} />
        {!acc && <a class="lien" href="#/jouer/memoriser" style="display:inline-block;margin-top:6px">S'entraîner avec le jeu « Mémoriser »</a>}
      </section>

      <section class="carte bloc">
        <h3 style="margin-top:0">{f.lecture.titre}</h3>
        {!acc && <p class="ligne__desc">{f.lecture.conseil}</p>}
        <div class="acc-lectures">{f.lecture.jours.map((j, k) => { const fait = (cv.lect || []).includes(k); const l = lienRef(j); return (
          <div class={'acc-lecture' + (fait ? ' acc-lecture--faite' : '')}>
            <button aria-pressed={fait} disabled={acc} onClick={() => maj('lect', fait ? c.lect.filter((x) => x !== k) : [...c.lect, k])} aria-label={'Jour ' + (k + 1) + ' lu'}>{fait ? <Icone nom="verifie" taille={16} /> : k + 1}</button>
            {l ? <a href={l}>{j}</a> : <span>{j}</span>}
          </div>); })}</div>
      </section>

      {f.parties.map((p) => (
        <section class="acc-partie">
          <h2 class="titre-section">{p.titre}</h2>
          {p.intro && <p class="ligne__desc" style="margin:-4px 4px 10px"><TexteRefs texte={p.intro} /></p>}
          {p.elements.map((e) => e.type === 'question' ? <Question q={e} n={numeros.get(e)} valeur={cv.r[e.id] || ''} repondre={repondre} acc={acc} vierge={vierge} qui={d?.prenom} relie={!!d?.code} />
            : e.type === 'vf' ? <VraiFaux e={e} c={cv} maj={maj} acc={acc} numeros={numeros} />
            : e.type === 'encadre' ? <Encadre e={e} valeur={e.id ? cv.r[e.id] || '' : ''} repondre={repondre} acc={acc} vierge={vierge} qui={d?.prenom} />
            : e.type === 'bilan' ? <BlocBilan e={e} acc={acc} vierge={vierge} qui={d?.prenom} bilan={cv.bilan || {}} majBilan={(k, v) => maj('bilan', { ...(c.bilan || {}), [k]: v })} /> : null)}
        </section>
      ))}

      {!acc && !vierge && (() => {
        // Ici, il n'y a que des questions : l'enseignement et la prière sont à côté, pour aller plus loin.
        const place = ens ? numeroEns(ens.id) : null, sujet = f.titre.replace(/\(.*\)/, '').trim();
        return (
          <section class="acc-suite">
            <h2 class="titre-section">Pour aller plus loin</h2>
            {ens && <a class="carte ligne" href={'#/grandir/enseignement/' + ens.id}>
              <span class="ligne__icone"><Icone nom="grandir" /></span>
              <span class="ligne__corps"><span class="ligne__titre" style="display:block">{place ? `ENS${place.num} · ` : ''}{ens.titre}</span>
                <span class="ligne__desc">Approfondir ce thème avec l'enseignement{place ? ` · ${place.nom}` : ''} · {ens.lecture_minutes} min, à lire ou écouter</span></span>
              <Icone nom="chevron" taille={20} />
            </a>}
            <a class="carte ligne" href={'#/priere/chercher?q=' + encodeURIComponent(sujet)}>
              <span class="ligne__icone"><Icone nom="priere" /></span>
              <span class="ligne__corps"><span class="ligne__titre" style="display:block">Prier sur ce thème</span>
                <span class="ligne__desc">Des sujets de prière sur « {sujet} », un par un, à ton rythme.</span></span>
              <Icone nom="chevron" taille={20} />
            </a>
          </section>
        );
      })()}

      {!vierge && <div class="acc-actions">

        {!acc && lien?.mode === 'relie' && <p class="ligne__desc" style="text-align:center;margin:0">Ton berger te remettra le thème suivant à la fin de votre rencontre.</p>}
        {!acc && lien?.mode !== 'relie' && suivant && <a class="bouton bouton--contour" href={'#/accompagner/pas/' + suivant.id}>Thème suivant : {suivant.titre} <Icone nom="chevron" taille={18} /></a>}
        <button class="bouton bouton--contour" onClick={() => { compter('fiche-imprimee', id); print(); }}><Icone nom="telecharger" taille={18} /> {acc ? 'Imprimer ma fiche' : 'Imprimer mes réponses'}</button>
      </div>}
      <p class="source-mention">{ACCOMPAGNEMENT.source}</p>
    </div>
  );
}

// ---------- Carnet du nouveau converti en grands écrans (19 déc. 2026) ----------
// Rien n'est bloqué : toutes les parties du thème sont ouvertes, dans l'ordre ; Suivant s'active quand la partie est lue.
// Le converti ne voit ni les réponses attendues ni le thème suivant tant que son berger ne l'a pas remis.
function CarnetEcrans({ id, f, c, maj, repondre, numeros, questions, faites, lien, env, ens, suivant }) {
  const [ouvert, setOuvert] = useState(null), pageDemandee = useRef(route.valeur.params?.suite === '1'), [bilAncien] = useState(() => (id === PAS_BILAN ? lireBilan() : {}));
  const ecrans = [{ titre: 'Pour bien commencer', intro: true }, ...f.parties.map((p) => ({ titre: p.titre, p }))];
  const compte = (p) => {
    const qs = p.elements.filter((e) => e.type === 'question'), vf = p.elements.filter((e) => e.type === 'vf').flatMap((e) => e.items);
    return { fait: qs.filter((q) => (c.r?.[q.id] || '').trim()).length + vf.filter((it) => c.vf?.[it.id] !== undefined).length, total: qs.length + vf.length };
  };
  const vus = c.vus || [];
  const tot = f.parties.map(compte).reduce((a, n) => ({ fait: a.fait + n.fait, total: a.total + n.total }), { fait: 0, total: 0 });
  const fini = (k) => { const e = ecrans[k]; if (e.intro) return vus.includes(0); const n = compte(e.p); return n.total ? n.fait >= n.total : vus.includes(k); };
  const prochain = ecrans.findIndex((_, k) => !fini(k));
  // « Répondre », sur l'accueil : le carnet s'ouvre à la page où la personne s'est arrêtée.
  useEffect(() => { if (pageDemandee.current) { pageDemandee.current = false; oublierOrdre('suite'); setOuvert(prochain < 0 ? 0 : prochain); } }, []);
  const voir = (k) => { if (!vus.includes(k)) maj('vus', [...vus, k]); };
  const E = ouvert != null ? ecrans[ouvert] : null;
  const nom = (t) => { const x = t.replace(/^Pour commencer : /, ''); return x.charAt(0).toUpperCase() + x.slice(1); };
  return (
    <div class="page acn acn-pas-a-pas carnet">
      <Haut titre={`Thème ${f.numero}`} />
      <div class="carnet-tete">
        <span class="carnet-tete__pastille">Thème {f.numero}</span>
        <h2 class="acn-titre">{f.titre}</h2>
        <p class="acn-sous">{f.sous_titre}</p>
        <p class={'carnet-tete__etat' + (lien?.mode === 'relie' ? ' carnet-tete__etat--ok' : '')}>
          <Icone nom={lien?.mode === 'relie' ? 'verifie' : 'note'} taille={16} />
          {tot.fait} réponse{tot.fait > 1 ? 's' : ''} sur {tot.total}{lien?.mode === 'relie' ? (env.statut === 'attente' ? ' · envoi en attente de réseau' : ' · ton berger les voit') : ' · gardées sur ce téléphone'}
        </p>
      </div>
      <ol class="frm-liste">
        {ecrans.map((e, k) => { const n = e.p ? compte(e.p) : null, ok = fini(k), actif = k === prochain; return (
          <li>{f.seances && e.p && <Seance f={f} k={k - 1} semaine />}<button class={'frm-lecon' + (ok ? ' frm-lecon--faite' : '') + (actif ? ' frm-lecon--active' : '')} onClick={() => setOuvert(k)}>
            <span class="frm-lecon__n">{ok ? <Icone nom="verifie" taille={20} /> : k + 1}</span>
            <span class="frm-lecon__corps"><b>{nom(e.titre)}</b><small>{e.intro ? 'À lire avant de commencer' : n.total ? `${n.fait} sur ${n.total} répondue${n.total > 1 ? 's' : ''}` : 'À lire et à remplir'}</small></span>
            <span class="frm-lecon__action">{ok ? 'Revoir' : actif ? (k === 0 || !vus.includes(k) ? 'Commencer' : 'Continuer') : 'Ouvrir'}</span>
          </button></li>); })}
      </ol>
      <section class="acn-carte acn-bloc carnet-bloc"><h3>Verset à mémoriser</h3><CarteCitation reference={f.verset_memoire} />
        <a class="acn-lien" href="#/jouer/memoriser">S'entraîner avec le jeu « Mémoriser »</a></section>
      {ens && <a class="acn-carte acn-ligne" href={'#/grandir/enseignement/' + ens.id}>
        <span class="acn-ic"><Icone nom="grandir" taille={24} /></span>
        <span class="acn-ligne__corps"><b>{ens.titre}</b><small>L'enseignement de ce thème · {ens.lecture_minutes} min, à lire ou écouter</small></span>
        <Icone nom="chevron" taille={20} />
      </a>}
      <section class="acn-carte acn-bloc carnet-bloc"><h3>{f.lecture.titre}</h3>
        <div class="acc-lectures">{f.lecture.jours.map((j, k) => { const fait = (c.lect || []).includes(k); const l = lienRef(j); return (
          <div class={'acc-lecture' + (fait ? ' acc-lecture--faite' : '')}>
            <button aria-pressed={fait} onClick={() => maj('lect', fait ? (c.lect || []).filter((x) => x !== k) : [...(c.lect || []), k])} aria-label={'Jour ' + (k + 1) + ' lu'}>{fait ? <Icone nom="verifie" taille={16} /> : k + 1}</button>
            {l ? <a href={l}>{j}</a> : <span>{j}</span>}
          </div>); })}</div>
        {(() => { const s = lien?.mode === 'relie' && lien.semaine?.pas === id && lien.semaine.fini === false ? conseilsSemaine(f, lien.semaine)?.lecture : null; return s && s !== f.lecture ? <p class="acn-note">Depuis votre dernière rencontre, tes lectures du jour sont : {s.jours.join(', ')}.</p> : null; })()}</section>
      {lien?.mode === 'relie' && <p class="acn-note">Ton berger te remettra le thème suivant à la fin de votre rencontre.</p>}
      {lien?.mode !== 'relie' && suivant && <a class="acn-bouton acn-bouton--contour" href={'#/accompagner/pas/' + suivant.id} onClick={() => avancerSeul(suivant.id, tousLesPas().map((x) => x.id))}>Thème suivant : {suivant.titre}</a>}
      <button class="acn-lien acn-lien--bloc" onClick={() => { compter('fiche-imprimee', id); print(); }}>Imprimer mes réponses</button>
      <div class="acn-bas acn-bas--seul">
        <button class="acn-bouton" onClick={() => setOuvert(prochain < 0 ? 0 : prochain)}>{prochain < 0 ? 'Tout est rempli : revoir mon thème' : prochain === 0 ? 'Commencer le thème' : `Continuer : ${nom(ecrans[prochain].titre)}`}</button>
      </div>
      {E && <Fenetre key={ouvert} grand pastille={ouvert === 0 ? `Thème ${f.numero}` : `Partie ${ouvert} sur ${f.parties.length}`} titre={nom(E.titre)} fermer={() => { voir(ouvert); setOuvert(null); }}
        pied={(lu) => <div class={ouvert > 0 ? 'acn-f__deux' : ''}>
          {ouvert > 0 && <button class="acn-bouton acn-bouton--contour" onClick={() => { voir(ouvert); setOuvert(ouvert - 1); }}>Précédent</button>}
          {ouvert < ecrans.length - 1
            ? <button class="acn-bouton" disabled={!lu} onClick={() => { voir(ouvert); setOuvert(ouvert + 1); }}>Suivant <Icone nom="chevron" taille={18} /></button>
            : <button class="acn-bouton" disabled={!lu} onClick={() => { voir(ouvert); setOuvert(null); }}>Terminer</button>}
        </div>}>
        {E.intro ? f.introduction.map((t) => <p class="frm-p"><TexteRefs texte={t} /></p>) : <>
          {E.p.intro && <p class="acn-intro"><TexteRefs texte={E.p.intro} /></p>}
          {E.p.elements.map((e) => e.type === 'question' ? <Question q={e} n={numeros.get(e)} valeur={c.r?.[e.id] || ''} repondre={repondre} />
            : e.type === 'vf' ? <VraiFaux e={e} c={c} maj={maj} numeros={numeros} />
            : e.type === 'encadre' ? <Encadre e={e} valeur={e.id ? c.r?.[e.id] || '' : ''} repondre={repondre} />
            : e.type === 'bilan' ? <BlocBilan e={e} bilan={c.bilan || bilAncien} majBilan={(k, v) => maj('bilan', { ...(c.bilan || bilAncien), [k]: v })} /> : null)}
        </>}
      </Fenetre>}
    </div>
  );
}

export function GuideAccompagnateur({ a }) {
  const n = Math.max(0, ...a.deroulement.map((x) => x.seance || 0));
  return (
    <details class="carte bloc acc-guide acc-plus">
      <summary><b><Icone nom="groupe" taille={18} /> Préparer et mener la rencontre ({n ? `${n} séances de 2 h 30 au plus` : dureeDe(a.deroulement)})</b></summary>
      <h4>Le but de la rencontre</h4><ul class="acc-liste">{a.but.map((t) => <li><TexteRefs texte={t} /></li>)}</ul>
      <h4>Avant la rencontre</h4><ul class="acc-liste">{a.preparation.map((t) => <li><TexteRefs texte={t} /></li>)}</ul>
      <h4>Déroulé</h4>
      <ol class="acc-deroule">{a.deroulement.map((d) => <li><b>{d.seance ? `Séance ${d.seance} · ` : ''}{d.titre}</b> <small class="acc-minutes">{d.minutes} min</small><ul>{d.conseils.map((t) => <li><TexteRefs texte={t} /></li>)}</ul></li>)}</ol>
      <h4>Points de vigilance</h4><ul class="acc-liste">{a.vigilance.map((t) => <li><TexteRefs texte={t} /></li>)}</ul>
      <p class="ligne__desc">Pour chaque question : « Qu'as-tu répondu ? Pourquoi ? », puis explique avec les notes ci-dessous.</p>
    </details>
  );
}

function Question({ q, n, valeur, repondre, acc, vierge, qui, relie }) {
  const a = q.accompagnateur;
  return (
    <div class="carte bloc acc-question">
      <p class="acc-question__texte"><span class="enseignement__num">{n}</span> <TexteRefs texte={q.texte} /></p>
      <Refs refs={q.refs} />
      {!acc && !vierge && <textarea class="champ champ--zone" rows={3} value={valeur} placeholder="Ta réponse, avec tes propres mots…" onInput={(e) => repondre(q.id, e.currentTarget.value)} />}
      {!acc && (valeur && !vierge ? <div class="acc-reponse-imprimee">{valeur}</div> : <div class={'acc-lignes' + (vierge ? ' acc-lignes--visible' : '')} aria-hidden="true" />)}
      {acc && <>
        {qui && relie && <p class={'acc-reponse-disciple' + (valeur ? '' : ' acc-reponse-disciple--vide')}><b>Réponse de {qui} :</b> {valeur || 'pas encore écrite'}</p>}
        <div class="acc-attendu"><b>Réponse attendue</b><p><TexteRefs texte={a.attendu} /></p></div>
        {a.expliquer && <div class="acc-note"><b>À expliquer</b><ul>{a.expliquer.map((t) => <li><TexteRefs texte={t} /></li>)}</ul></div>}
        {a.erreurs && <div class="acc-note acc-note--erreur"><b>Erreurs fréquentes</b><ul>{a.erreurs.map((t) => <li><TexteRefs texte={t} /></li>)}</ul></div>}
        {a.relance && <div class="acc-note acc-note--relance"><b>Question de relance</b><p><TexteRefs texte={a.relance} /></p></div>}
      </>}
    </div>
  );
}

function VraiFaux({ e, c, maj, acc, numeros }) {
  return (
    <div class="carte bloc">
      {e.items.map((it) => { const v = (c.vf || {})[it.id]; return (
        <div class="acc-vf">
          <p class="acc-question__texte acc-vf__texte">{numeros?.get(it) && <span class="enseignement__num">{numeros.get(it)}</span>} {it.texte}</p>
          <div class="segments" role="group">
            <button aria-pressed={v === true} disabled={acc} onClick={() => maj('vf', { ...c.vf, [it.id]: true })}>Vrai</button>
            <button aria-pressed={v === false} disabled={acc} onClick={() => maj('vf', { ...c.vf, [it.id]: false })}>Faux</button>
          </div>
          {acc && <p class={'acc-vf__rep' + (v === undefined ? '' : v === it.reponse ? ' acc-vf__rep--ok' : ' acc-vf__rep--non')}><b>{it.reponse ? 'Vrai' : 'Faux'}.</b> <TexteRefs texte={it.explication} /></p>}
        </div>); })}
      {!acc && <p class="ligne__desc" style="margin-bottom:0">Les réponses seront reprises avec ton berger.</p>}
    </div>
  );
}

export function Encadre({ e, valeur, repondre, acc, vierge, qui }) {
  return (
    <div class={'carte bloc acc-encadre acc-encadre--' + e.style}>
      <h3 style="margin-top:0">{e.titre}</h3>
      {e.texte.map((t) => <p><TexteRefs texte={t} /></p>)}
      {e.champ && (acc ? (valeur ? <p class="acc-reponse-disciple"><b>{qui ? qui + ' · ' : ''}{e.champ} :</b> {valeur}</p> : null)
        : vierge ? <><label class="etiquette-champ">{e.champ}</label><div class="acc-lignes acc-lignes--visible acc-lignes--grand" /></>
        : <><label class="etiquette-champ">{e.champ}</label><textarea class="champ champ--zone" rows={5} value={valeur} onInput={(ev) => repondre(e.id, ev.currentTarget.value)} />{valeur ? <div class="acc-reponse-imprimee">{valeur}</div> : <div class="acc-lignes acc-lignes--grand" aria-hidden="true" />}</>)}
    </div>
  );
}

const compteSection = (s, b) => { const n = s.blocs.flatMap((x) => x.items || [x]).filter((x) => [b[x.id], b[x.id + ':choix']].some((v) => (Array.isArray(v) ? v.length : String(v || '').trim()))).length; return n ? `${n} réponse${n > 1 ? 's' : ''}` : ''; };
export function BlocBilan({ e, acc, vierge, qui, bilan, majBilan }) {
  const etat = useFiche('bilan-de-vie'), f = etat.f;
  const nb = Object.values(bilan || {}).filter((v) => v && (Array.isArray(v) ? v.length : String(v).trim())).length;
  return (
    <div class="carte bloc acc-encadre acc-encadre--bilan">
      <h3 style="margin-top:0"><Icone nom="coeur" taille={18} /> {e.titre}</h3>
      {acc
        ? <p>Ce bilan fait partie du carnet de {qui || 'ton disciple'} : ses réponses arrivent ici comme les autres. Parcourez-le ensemble, sans juger, et priez domaine par domaine.{nb ? ` ${nb} réponse${nb > 1 ? 's' : ''} écrite${nb > 1 ? 's' : ''}.` : ' Rien n\'est encore écrit.'}</p>
        : e.texte.map((t2) => <p>{t2}</p>)}
      {!f ? <p class="ligne__desc">Chargement du bilan…</p> : <>
        <p class="ligne__desc acc-sans-impression">{`${f.sous_titre} · ${f.duree}`}</p>
        {f.sections.map((s, i) => (
          <details class="acc-section" open={vierge || i === 0}>
            <summary><b>{s.titre}</b>{!acc && !vierge && <small class="acc-section__n">{compteSection(s, bilan || {})}</small>}</summary>
            {s.intro && <p class="ligne__desc"><TexteRefs texte={s.intro} /></p>}
            {s.blocs.map((bl) => <BlocChamp bl={bl} b={bilan || {}} maj={majBilan} lecture={acc || vierge} />)}
            {!acc && !vierge && <PourToi mots={motsPourToi(f, s, bilan || {})} />}
          </details>
        ))}
        {acc && <a class="bouton bouton--contour acc-sans-impression" style="width:100%;margin-top:10px" href="#/accompagner/orientations">Les orientations par domaine (pour te préparer)</a>}
        {!acc && !vierge && <a class="bouton bouton--contour acc-sans-impression" style="width:100%;margin-top:10px" href="#/accompagner/bilan/synthese">Voir la synthèse de mon bilan</a>}
      </>}
    </div>
  );
}

// Toutes les orientations, sans données personnelles : pour que le berger se prépare.
export function Orientations() {
  const etat = useFiche('bilan-de-vie'), f = etat.f;
  if (!f) return <Attente etat={etat} />;
  return (
    <div class="page">
      <h2 style="margin:14px 4px 2px">Orientations par domaine</h2>
      <p class="ligne__desc" style="margin:0 4px 10px">Ce ne sont pas des prières à réciter : ce sont des directions. Laisse le Saint-Esprit te conduire dans les mots.</p>
      <section class="carte bloc acc-guide"><h3 style="margin-top:0">Règles du berger</h3><ul class="acc-liste">{f.regles_accompagnateur.map((t) => <li>{t}</li>)}</ul></section>
      {Object.values(f.orientations).map((o) => (
        <details class="carte bloc acc-plus"><summary><b>{o.titre}</b></summary>
          <ul class="acc-liste">{o.orientations.map((t) => <li><TexteRefs texte={texteOrientation(t)} /></li>)}</ul><Refs refs={o.versets} /></details>
      ))}
    </div>
  );
}


// ---------- Fiche d'essai du berger ----------
const cleEssai = 'yeshaya:essai';
const lireEssai = () => { try { return JSON.parse(localStorage.getItem(cleEssai)) || { c: {}, r: {}, f: {} }; } catch { return { c: {}, r: {}, f: {} }; } };
export function Essai() {
  const etat = useFiche('essai-encadreur'), f = etat.f;
  const [e, setE] = useState(lireEssai);
  if (!f) return <Attente etat={etat} />;
  const maj = (cle, sous, v) => { const n = { ...e, [cle]: { ...e[cle], [sous]: v } }; setE(n); try { localStorage.setItem(cleEssai, JSON.stringify(n)); } catch {} };
  const total = f.sections.reduce((s, x) => s + x.items.length, 0), faits = f.sections.reduce((s, x) => s + x.items.filter((_, k) => e.c[x.id + k]).length, 0);
  const texte = () => {
    let s = "Compte rendu de l'essai (Suivi des nouveaux convertis)\n" + faits + ' points testés sur ' + total + '\n';
    f.sections.forEach((x) => { s += '\n' + x.titre + '\n'; x.items.forEach((it, k) => { s += (e.c[x.id + k] ? '[x] ' : '[ ] ') + it + '\n'; }); if ((e.r[x.id] || '').trim()) s += 'Remarques : ' + e.r[x.id].trim() + '\n'; });
    s += '\nBilan\n'; f.questions_finales.forEach((q, k) => { s += q + '\n' + ((e.f[k] || '').trim() || '(sans réponse)') + '\n'; });
    return s;
  };
  const envoyer = async () => { const r = await partager({ titre: "Compte rendu de l'essai", texte: texte() }); if (r === 'whatsapp') notifier('WhatsApp ouvert'); };
  const copierTout = async () => notifier((await copier(texte())) ? 'Compte rendu copié' : 'Copie impossible');
  const zone = { width: '100%', minHeight: '64px', marginTop: '6px', padding: '8px', borderRadius: '10px', border: '1px solid var(--bord)', font: 'inherit', background: 'transparent', color: 'inherit' };
  return (
    <div class="page">
      <h2 style="margin:14px 4px 2px">{f.titre}</h2>
      {f.introduction.map((t) => <p class="ligne__desc" style="margin:0 4px 8px">{t}</p>)}
      <p class="pastille pastille--or" style="display:inline-block;margin:4px">{faits} sur {total} points testés</p>
      {f.sections.map((x) => (
        <section class="carte bloc"><h3 style="margin-top:0">{x.titre}</h3>
          {x.items.map((it, k) => <label style="display:flex;gap:10px;align-items:flex-start;margin:8px 0;line-height:1.35"><input type="checkbox" checked={!!e.c[x.id + k]} onChange={(ev) => maj('c', x.id + k, ev.target.checked)} style="margin-top:3px;width:20px;height:20px;flex:none" /><span>{it}</span></label>)}
          <label class="ligne__desc">Mes remarques</label>
          <textarea style={zone} value={e.r[x.id] || ''} onInput={(ev) => maj('r', x.id, ev.target.value)} placeholder="Ce qui a marché, ce qui a gêné, ce que je changerais" />
        </section>))}
      <section class="carte bloc"><h3 style="margin-top:0">Mon bilan</h3>
        {f.questions_finales.map((q, k) => <div style="margin-bottom:10px"><b>{q}</b><textarea style={zone} value={e.f[k] || ''} onInput={(ev) => maj('f', k, ev.target.value)} /></div>)}
        <p class="ligne__desc">{f.conseil}</p>
        <div class="acc-actions"><button class="bouton bouton--or" onClick={envoyer}>Envoyer mon compte rendu</button><button class="bouton bouton--contour" onClick={copierTout}>Copier le texte</button></div>
      </section>
    </div>
  );
}

// ---------- Bilan de vie ----------
export function Bilan() {
  const etat = useFiche('bilan-de-vie'), f = etat.f;
  const [b, setB] = useState(lireBilan);
  if (!f) return <Attente etat={etat} />;
  const maj = (k, v) => { const n = { ...b, [k]: v }; setB(n); ecrireBilan(n); };
  const nb = Object.values(b).filter((v) => v && (Array.isArray(v) ? v.length : String(v).trim())).length;
  return (
    <div class="page acc-bilan">
      <h2 style="margin:14px 4px 2px">{f.titre}</h2>
      <p class="ligne__desc" style="margin:0 4px 10px">{f.sous_titre} · {f.duree}</p>
      <section class="carte bloc">{f.introduction.map((t) => <p><TexteRefs texte={t} /></p>)}</section>
      <section class="carte bloc acc-partage">
        <h3 style="margin-top:0"><Icone nom="groupe" taille={18} /> Ce bilan se partage avec ton berger</h3>
        <p>{f.confidentialite}</p>
        <ul class="acc-liste">{f.consignes.map((t) => <li>{t}</li>)}</ul>
      </section>
      {f.sections.map((s) => (
        <details class="carte bloc acc-section" open={s.id === 'identite'}>
          <summary><b>{s.titre}</b></summary>
          {s.intro && <p class="ligne__desc"><TexteRefs texte={s.intro} /></p>}
          {s.blocs.map((bl) => <BlocChamp bl={bl} b={b} maj={maj} />)}
          <PourToi mots={motsPourToi(f, s, b)} />
        </details>
      ))}
      <div class="acc-actions">
        <a class="bouton bouton--or" href="#/accompagner/bilan/synthese">Voir la synthèse ({nb} réponse{nb > 1 ? 's' : ''})</a>
        <button class="bouton bouton--contour" onClick={() => { if (confirm('Effacer tout ton bilan de vie ? Il disparaîtra aussi du carnet envoyé à ton berger.')) { effacerBilan(); setB({}); notifier('Bilan effacé'); } }}><Icone nom="corbeille" taille={18} /> Tout effacer</button>
      </div>
      <p class="source-mention">{f.source}</p>
    </div>
  );
}

// Les cases à cocher. « Aucun », « Je ne sais pas »… remplacent les autres choix ; « unique » n'en garde qu'un.
function Cases({ options, v, lecture, unique, garder }) {
  const toucher = (o) => garder(v.includes(o) ? v.filter((x) => x !== o) : unique || sansEffet(o) ? [o] : [...v.filter((x) => !sansEffet(x)), o]);
  return <div class="bc" role="group">{options.map((o) => { const on = v.includes(o); return <button type="button" aria-pressed={on} disabled={lecture} onClick={() => toucher(o)}><i aria-hidden="true">{on && <Icone nom="verifie" taille={14} />}</i>{o}</button>; })}</div>;
}
// Écrire reste possible, mais seulement si on le veut : le champ s'ouvre d'une touche.
function Autre({ valeur, lecture, aide, garder }) {
  const [ouvert, setOuvert] = useState(false);
  if (lecture) return String(valeur || '').trim() ? <p class="acn-q__rep">{valeur}</p> : null;
  return ouvert || valeur ? <textarea class="champ champ--zone" rows={2} placeholder={aide || 'Écris ici'} aria-label={aide || 'Écrire autre chose'} value={valeur || ''} onInput={(e) => garder(e.currentTarget.value)} />
    : <button type="button" class="acc-autre acc-sans-impression" onClick={() => setOuvert(true)}><Icone nom="note" taille={16} /> Écrire autre chose</button>;
}
// Un mot de la Bible pour la personne, selon ce qu'elle vient de cocher.
const PourToi = ({ mots }) => (mots.length ? (
  <div class="acc-pourtoi acc-sans-impression" aria-live="polite"><h4><Icone nom="coeur" taille={17} /> Pour toi</h4>
    {mots.map((m) => <div class={m.priorite ? 'acc-pourtoi__presse' : ''}><p>{m.texte}</p><Refs refs={[m.verset]} /></div>)}</div>) : null);

function BlocChamp({ bl, b, maj, lecture }) {
  const choix = (id) => b[id + ':choix'] || [];
  if (bl.type === 'texte' && bl.propositions) return (
    <div class="acc-cases"><p class="etiquette-champ">{bl.label}</p>
      <Cases options={bl.propositions} v={choix(bl.id)} unique={bl.unique} lecture={lecture} garder={(v) => maj(bl.id + ':choix', v)} />
      <Autre valeur={b[bl.id]} lecture={lecture} garder={(v) => maj(bl.id, v)} />
    </div>);
  // Chez le berger, une réponse écrite s'affiche en entier (un champ fermé en cacherait la fin).
  if (lecture && bl.type === 'texte' && String(b[bl.id] || '').trim()) return <><p class="etiquette-champ">{bl.label}</p><p class="acn-q__rep">{b[bl.id]}</p></>;
  if (bl.type === 'texte') return <><label class="etiquette-champ">{bl.label}</label>{bl.label.length < 60
    ? <input class="champ" value={b[bl.id] || ''} disabled={lecture} onInput={(e) => maj(bl.id, e.currentTarget.value)} />
    : <textarea class="champ champ--zone" rows={2} value={b[bl.id] || ''} disabled={lecture} onInput={(e) => maj(bl.id, e.currentTarget.value)} />}</>;
  if (bl.type === 'choix') return <div class="acc-choix"><p class="etiquette-champ">{bl.label}</p><div class="puces">{bl.options.map((o) => <button aria-pressed={b[bl.id] === o} disabled={lecture} onClick={() => maj(bl.id, b[bl.id] === o ? '' : o)}>{o}</button>)}</div></div>;
  if (bl.type === 'cases') return <div class="acc-cases"><p class="etiquette-champ">{bl.titre}</p><Cases options={bl.options} v={b[bl.id] || []} lecture={lecture} garder={(v) => maj(bl.id, v)} /></div>;
  if (bl.type === 'ouinon') return <div class="acc-ouinon">{bl.items.map((it) => (
    <div class="acc-ouinon__ligne">
      <p>{it.texte}</p>
      <div class="segments" role="group"><button aria-pressed={b[it.id] === 'oui'} disabled={lecture} onClick={() => maj(it.id, b[it.id] === 'oui' ? '' : 'oui')}>Oui</button><button aria-pressed={b[it.id] === 'non'} disabled={lecture} onClick={() => maj(it.id, b[it.id] === 'non' ? '' : 'non')}>Non</button></div>
      {b[it.id] === 'oui' && it.propositions && <div class="acc-suite"><Cases options={it.propositions} v={choix(it.id)} lecture={lecture} garder={(v) => maj(it.id + ':choix', v)} /></div>}
      {b[it.id] === 'oui' && (it.propositions || it.precision) && <Autre valeur={b[it.id + ':precision']} aide={it.precision} lecture={lecture} garder={(v) => maj(it.id + ':precision', v)} />}
    </div>))}</div>;
  return null;
}

// Synthèse pour le berger : ce qui est coché, regroupé par domaine, avec les orientations.
export function BilanSynthese() {
  const etat = useFiche('bilan-de-vie'), f = etat.f;
  if (!f) return <Attente etat={etat} />;
  const b = lireBilan(), lu = lireLeBilan(f, b);
  return (
    <div class="page acn acc-synthese">
      <h2 style="margin:14px 4px 2px">Synthèse du bilan de vie</h2>
      <p class="ligne__desc" style="margin:0 4px 10px">Pour le berger, avec l'accord du disciple. Ce ne sont pas des prières à réciter : ce sont des orientations. Laisse le Saint-Esprit te conduire dans les mots.</p>
      <details class="carte bloc acc-guide"><summary><b>Règles du berger</b></summary><ul class="acc-liste">{f.regles_accompagnateur.map((t) => <li>{t}</li>)}</ul></details>
      {lu.sections.length ? <BilanDomaines lu={lu} qui={b.prenom || 'la personne'} />
        : <p class="ligne__desc">Le bilan n'est pas encore rempli sur ce téléphone. Il se remplit dans le carnet du thème 1, partie « Ma vie avant Christ ». <a class="lien" href="#/accompagner/pas/pas-01-le-salut">Ouvrir mon carnet</a></p>}
      <a class="bouton bouton--contour" style="width:100%;margin-top:10px" href="#/accompagner/pas/pas-01-le-salut">Revenir à mon carnet</a>
    </div>
  );
}


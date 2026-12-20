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
import { lireCarnet, ecrireCarnet, lireDisciples, ecrireDisciples } from '../../donnees/carnet.js';
import {
  lienDisciple, etatEnvoi, rejoindre, travaillerSeul, quitterLien, actualiserDisciple, formaterCode,
  etatDuDisciple, avancerDisciple, fixerSemaine, effacerMesDonnees, creerDisciple,
} from '../../donnees/suivi.js';
import { conseilsSemaine, messageSemaine } from '../../donnees/semaine.js';
import { parcours } from '../../donnees/priere.js';
import { ProgrammeNC, BilanSemaine } from '../../composants/ProgrammeNC.jsx';
import { Assiduite } from '../../composants/Assiduite.jsx';
import { chargerEtats, carnetsLocaux, assiduite } from '../../donnees/assiduite.js';
import { LECONS, leconsLues, formationFinie } from './Formation.jsx';
import {
  tousLesPas, pasDe, pasSuivant, nomPas, lienRef, Refs, useFiche, Attente, Encadre, BlocBilan, messageCode, PAS_BILAN,
} from './Accompagner.jsx';

// Nouvelle rubrique « Accompagner » (écrans E01 à E18, validés le 19 déc. 2026).
// Une chose par écran : Accompagner → Qui es-tu ? → (converti) code, prénom, Ma semaine
//                                                → (berger) mes disciples, avant la rencontre, rencontre partie par partie, fin.
// Les données ne changent pas : mêmes clés de stockage, mêmes appels au serveur que l'ancien suivi.

const IMG = (n) => `/assets/accompagner/${n}-v1.webp`;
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
      <button class="acn-haut__btn" onClick={() => (retour ? remplacer(retour) : history.back())} aria-label="Retour"><Icone nom="retour" taille={22} /></button>
      <span class="acn-haut__titre">{titre}</span>
      <button class="acn-haut__btn" onClick={() => aller('accueil')} aria-label="Quitter Accompagner, revenir à l'accueil"><Icone nom="accueil" taille={20} /></button>
    </div>
  );
}

// ---------- Fenêtre superposée (modèle donné le 19 déc. : carte arrondie au centre, écran assombri) ----------
// Une chose par fenêtre. Le bouton principal ne s'active qu'une fois le contenu lu jusqu'en bas.
// pied(lu) rend les boutons du bas ; « lu » passe à vrai quand on a défilé jusqu'au bout (ou si tout tient à l'écran).
export function Fenetre({ pastille, titre, fermer, pied, grand, children }) {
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
          {!lu && <p class="acn-f__indice" aria-live="polite">Fais défiler jusqu'en bas pour continuer</p>}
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

// ---------- E01 · Accompagner ----------
export function AccompagnerMenu() {
  return (
    <div class="page acn acn-menu">
      <Haut titre="Accompagner" retour="accueil" />
      <a class="acn-grande" href="#/accompagner/suivi">
        <span class="acn-grande__texte">
          <Ic n="berger" t={30} />
          <b>Suivi des nouveaux convertis</b>
          <i class="acn-trait" />
          <small>Un thème par semaine, avec ton berger</small>
        </span>
        <Visuel n="perso-rencontre" forme="acn-visuel--cote" />
      </a>
      <p class="source-mention">{ACCOMPAGNEMENT.source}</p>
    </div>
  );
}

// ---------- E02 · Qui es-tu ? ----------
export function QuiEsTu() {
  const l = useSignal(lienDisciple), dsc = lireDisciples();
  const [role, setRole] = useState(l ? 'disciple' : dsc.length ? 'berger' : null);
  const Choix = ({ id, ic, titre, texte }) => (
    <button type="button" role="radio" aria-checked={role === id} class={'acn-choix' + (role === id ? ' acn-choix--on' : '')} onClick={() => setRole(id)}>
      <Ic n={ic} t={34} /><span class="acn-choix__corps"><b>{titre}</b><small>{texte}</small></span><Coche on={role === id} />
    </button>);
  return (
    <div class="page acn acn-pas-a-pas">
      <Haut titre="Suivi des nouveaux convertis" retour="accompagner" />
      <Barres n={1} total={3} texte="Étape 1" />
      <h2 class="acn-titre">Qui es-tu ?</h2>
      <p class="acn-sous">Choisis, puis touche Continuer</p>
      <div class="acn-pile" role="radiogroup" aria-label="Qui es-tu ?">
        <Choix id="berger" ic="berger" titre="Je suis berger" texte={dsc.length ? `Mes disciples : ${dsc.map((x) => x.prenom).join(', ')}` : "J'accompagne une ou plusieurs personnes"} />
        <Choix id="disciple" ic="converti" titre="Je suis nouveau converti" texte={l ? `Continuer : ${nomPas(pasDe(l.pas) || pasDe('pas-01-le-salut'))}` : "Mon berger m'a donné un code"} />
      </div>
      <div class="acn-bas acn-bas--seul">
        <button class="acn-bouton" disabled={!role} onClick={() => aller(role === 'disciple' ? 'accompagner/disciple' : formationFinie() || dsc.length ? 'accompagner/encadreur' : 'accompagner/formation')}>Continuer</button>
      </div>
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
    try { const t = await navigator.clipboard.readText(); const c = formaterCode((t.match(/[A-Z0-9]{3}-?[A-Z0-9]{4}/i) || [t])[0]); setCode(c); if (c.replace('-', '').length === 7) notifier('Code collé'); }
    catch { notifier('Ce téléphone ne permet pas de coller ici : écris le code à la main.'); }
  };
  const valider = async () => {
    if (seul) { travaillerSeul(prenom); compter('suivi-seul'); return; }
    setEtat({ envoi: true });
    try { await rejoindre(code, prenom); compter('suivi-rejoint'); notifier('Tu es relié à ton berger'); }
    catch (err) {
      if (/code n'existe pas/i.test(err.message)) { setEtat({}); setEtape('refuse'); }
      else setEtat({ erreur: err.message });
    }
  };
  if (etape === 'refuse') return (
    <div class="page acn acn-pas-a-pas">
      <Haut titre="Nouveau converti" />
      <Visuel n="illu-code" forme="acn-visuel--large" />
      <p class="acn-code acn-code--erreur" aria-label={'Code ' + code}>{code}</p>
      <p class="acn-erreur"><Icone nom="info" taille={20} /> <span>Ce code ne marche pas.<br />Vérifie-le avec ton berger.</span></p>
      <div class="acn-bas">
        <button class="acn-bouton" onClick={() => setEtape('code')}>Réessayer</button>
        <button class="acn-bouton acn-bouton--contour" onClick={() => aller('accompagner/suivi')}>Retour</button>
      </div>
    </div>
  );
  if (etape === 'code') return (
    <div class="page acn acn-pas-a-pas">
      <Haut titre="Nouveau converti" />
      <Barres n={2} total={3} texte="Étape 2 sur 3" />
      <Visuel n="illu-code" forme="acn-visuel--large" />
      <h2 class="acn-titre">Colle le code de ton berger</h2>
      <p class="acn-sous">Il te l'a envoyé par WhatsApp</p>
      <label class="sr-only" for="acn-code">Le code de ton berger</label>
      <input id="acn-code" class="acn-code acn-code--champ" value={code} onInput={(e) => setCode(formaterCode(e.currentTarget.value))} placeholder="ABC-1234" autocapitalize="characters" autocomplete="off" spellcheck={false} />
      <button class="acn-bouton acn-bouton--contour" onClick={coller}><Ic n="coller" t={22} /> Coller le code</button>
      <details class="acn-plie">
        <summary>Pas encore de berger ? Nouveau téléphone ?</summary>
        <p>Nouveau téléphone ou application réinstallée : entre le <b>même code</b> et le <b>même prénom</b> qu'avant. Ton berger retrouvera tes réponses.</p>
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
      <Barres n={3} total={3} texte="Étape 3 sur 3" />
      <Visuel n="perso-lecture" forme="acn-visuel--large" />
      <h2 class="acn-titre">Écris ton prénom</h2>
      <p class="acn-sous">{seul ? 'Pour que l\'application te parle par ton prénom' : 'Le même que celui donné par ton berger'}</p>
      <label class="sr-only" for="acn-prenom">Ton prénom</label>
      <div class="acn-champ"><Icone nom="groupe" taille={22} /><input id="acn-prenom" value={prenom} onInput={(e) => setPrenom(e.currentTarget.value)} autocomplete="given-name" placeholder="Ton prénom" /></div>
      {!seul && <p class="acn-note"><Icone nom="info" taille={16} /> En continuant, tu acceptes que ton berger voie ce que tu écris dans ton carnet, bilan de vie compris. C'est à deux qu'on avance (Jacques 5:16).</p>}
      {etat.erreur && <p class="acn-erreur acn-erreur--petit"><Icone nom="info" taille={18} /> <span>{etat.erreur}</span></p>}
      <div class="acn-bas">
        <button class="acn-bouton" disabled={prenom.trim().length < 2 || etat.envoi} onClick={valider}>{etat.envoi ? 'Vérification…' : "C'est parti"}</button>
        <button class="acn-lien" onClick={() => { setEtat({}); setEtape('code'); }}>{seul ? 'J\'ai un code finalement' : 'Corriger le code'}</button>
      </div>
    </div>
  );
}

// E13 · Ma semaine
function MaSemaine() {
  const l = useSignal(lienDisciple), env = useSignal(etatEnvoi), pa = useSignal(parcours);
  useEffect(() => { actualiserDisciple(); }, []);
  const p = pasDe(l.pas) || pasDe('pas-01-le-salut');
  const etat = useFiche(p.id), f = etat.f;
  const [c, setC] = useState(() => lireCarnet(p.id));
  useEffect(() => setC(lireCarnet(p.id)), [p.id]);
  const s = l.semaine?.pas === p.id ? l.semaine : { pas: p.id, fini: true, partie: -1, quand: l.depuis };
  const sem = c.sem || {};
  const basculer = (k) => { const n = { ...c, sem: { ...sem, [k]: !sem[k] } }; setC(n); ecrireCarnet(p.id, n); };
  // Messages d'encouragement : un par jour pendant 30 jours, à partir du premier jour dans le suivi.
  let debut = null; try { debut = localStorage.getItem('yeshaya:messages-debut'); if (!debut) { debut = new Date().toISOString(); localStorage.setItem('yeshaya:messages-debut', debut); } } catch {}
  const jourMsg = debut ? Math.floor((Date.now() - Date.parse(debut)) / 864e5) + 1 : 1;
  const messages = [jourMsg - 1, jourMsg].filter((j) => j >= 1 && j <= 30).map((j) => ({ j, titre: NOUVEAU_CONVERTI.find((x) => x.jour === j)?.titre || 'Message du jour ' + j }));
  const rdv = l.rdv && !isNaN(Date.parse(l.rdv)) ? new Date(l.rdv) : null;
  const liste = tousLesPas().filter((x) => x.id && x.volume === p.volume);
  const faits = liste.slice(0, liste.findIndex((x) => x.id === p.id));
  let preparer = [];
  if (f) {
    const { parPartie } = numerotation(f);
    const de = s.fini ? 0 : (s.partie ?? -1) + 1;
    preparer = f.parties.slice(de).map((x, i) => {
      const k = de + i, qs = x.elements.filter((e) => e.type === 'question'), vf = x.elements.filter((e) => e.type === 'vf').flatMap((e) => e.items);
      const rep = qs.filter((q) => (c.r?.[q.id] || '').trim()).length + vf.filter((it) => c.vf?.[it.id] !== undefined).length;
      return { titre: x.titre, r: parPartie[k], rep, total: qs.length + vf.length };
    });
  }
  const cs = f ? conseilsSemaine(f, s) : null;
  return (
    <div class="page acn acn-semaine">
      <Haut titre="Ma semaine" retour="accompagner" />
      <Visuel n="illu-semaine" forme="acn-visuel--bandeau" />
      <section class="acn-rdv">
        <Ic n="calendrier" t={34} />
        <span class="acn-rdv__corps">
          {l.mode === 'relie'
            ? <><small>Prochaine rencontre :</small><b>{rdv ? rdv.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + rdv.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ') : 'pas encore fixée'}</b>
              <small>Avec ton berger{l.lieu ? ' · ' + l.lieu : ''} · Thème {p.numero}{!s.fini && f?.parties[(s.partie ?? -1) + 1] ? ', ' + f.parties[(s.partie ?? -1) + 1].titre : ''}</small></>
            : <><b>Bonjour {l.prenom || ''} !</b><small>Tu avances seul pour l'instant. Quand tu auras un berger, entre son code.</small></>}
        </span>
      </section>

      {f && f.lecture?.jours?.length > 0 && <section class="acn-groupe">
        <h3 class="acn-groupe__titre">Chaque jour</h3>
        {f.lecture.jours.map((j, k) => { const on = !!sem['L' + k], lien = lienRef(j); return (
          <div class="acn-rang">
            <span class="acn-chip">{jourCourt(s.quand || l.depuis, k)}</span>
            {lien ? <a class="acn-rang__texte" href={lien}>{j}{on ? ' · lu' : ''}</a> : <span class="acn-rang__texte">{j}</span>}
            <button class="acn-rang__coche" aria-pressed={on} aria-label={(on ? 'Lu : ' : 'Marquer comme lu : ') + j} onClick={() => basculer('L' + k)}><Coche on={on} /></button>
          </div>); })}
      </section>}

      <section class="acn-groupe">
        <h3 class="acn-groupe__titre">Prier chaque jour</h3>
        <a class="acn-rang" href="#/priere/jour/aujourdhui">
          <span class="acn-chip"><Icone nom="priere" taille={14} /></span>
          <span class="acn-rang__texte"><b>La prière du jour</b><small>Prier comme Paul : une courte prière guidée, chaque jour</small></span>
          <Icone nom="chevron" taille={18} />
        </a>
        <div class="acn-jours" role="group" aria-label="Jours où j'ai prié">
          {Array.from({ length: 7 }, (_, k) => { const on = !!sem['P' + k]; return (
            <button class={'acn-jour' + (on ? ' acn-jour--fait' : '')} aria-pressed={on} aria-label={(on ? 'Prière faite : ' : 'Marquer la prière faite : ') + jourCourt(s.quand || l.depuis, k)} onClick={() => basculer('P' + k)}>
              <small>{jourCourt(s.quand || l.depuis, k)}</small>{on ? <Icone nom="verifie" taille={16} /> : <i />}
            </button>); })}
        </div>
      </section>

      {f && <section class="acn-groupe">
        <h3 class="acn-groupe__titre">Pour préparer la rencontre</h3>
        {preparer.map((x) => (
          <a class="acn-rang" href={'#/accompagner/pas/' + p.id}>
            <span class="acn-chip">{x.total ? `${x.total} q.` : '·'}</span>
            <span class="acn-rang__texte"><b>{x.r ? (x.r[0] === x.r[1] ? `Question ${x.r[0]}` : `Questions ${x.r[0]} à ${x.r[1]}`) : x.titre}</b><small>{x.titre}{x.total ? ` · ${x.rep} sur ${x.total} répondues` : ''}</small></span>
            <Coche on={x.total > 0 && x.rep >= x.total} />
          </a>))}
        {cs?.verset && <div class="acn-rang">
          <span class="acn-chip"><Icone nom="coeur" taille={14} /></span>
          <span class="acn-rang__texte"><b>Mon verset à apprendre</b><small><TexteRefs texte={cs.verset} /></small></span>
          <button class="acn-rang__coche" aria-pressed={!!sem.V} aria-label="Verset appris" onClick={() => basculer('V')}><Coche on={!!sem.V} /></button>
        </div>}
        {cs?.lecons.map((x, i) => (
          <div class="acn-rang">
            <span class="acn-chip"><Icone nom="grandir" taille={14} /></span>
            <a class="acn-rang__texte" href={x.lien}><b>{x.titre}</b><small>{x.principal ? 'L\'enseignement de ce thème' : 'Pour aller plus loin'}</small></a>
            <button class="acn-rang__coche" aria-pressed={!!sem['E' + i]} aria-label={'Fait : ' + x.titre} onClick={() => basculer('E' + i)}><Coche on={!!sem['E' + i]} /></button>
          </div>))}
      </section>}
      {!f && <p class="acn-note">{etat.chargement ? 'Chargement…' : "Ce thème n'est pas encore sur ton téléphone. Connecte-toi une fois pour l'ouvrir."}</p>}

      {messages.length > 0 && <section class="acn-groupe">
        <h3 class="acn-groupe__titre">Message du jour</h3>
        {messages.map((m) => { const lu = (pa.faits || []).includes(m.j); return (
          <a class="acn-rang" href={'#/grandir/nouveau-converti/' + m.j}>
            <span class="acn-chip">{m.j === jourMsg ? 'Auj.' : 'Hier'}</span>
            <span class="acn-rang__texte"><b>{m.titre}</b><small>Jour {m.j} sur 30</small></span>
            <Coche on={lu} />
          </a>); })}
      </section>}

      <a class="acn-bouton acn-bouton--plein" href={'#/accompagner/pas/' + p.id}><Icone nom="note" taille={20} /> Ouvrir mon carnet : thème {p.numero}</a>

      <details class="acn-plie">
        <summary>Mes gestes d'aujourd'hui et ma régularité</summary>
        <ProgrammeNC compact />
        <Assiduite moi prenom={l.prenom} carnets={carnetsLocaux()} />
        <BilanSemaine />
      </details>
      <details class="acn-plie">
        <summary>Mes thèmes et mon lien avec mon berger</summary>
        {faits.length > 0 && <><p class="acn-plie__titre">Thèmes déjà faits ({faits.length})</p>
          {faits.map((x) => <a class="acn-rang" href={'#/accompagner/pas/' + x.id}><Coche on /><span class="acn-rang__texte">{nomPas(x)}</span></a>)}</>}
        <p>{l.mode === 'relie' ? <>Mon code : <b>{l.code}</b>. Ton berger voit ce que tu écris dans ton carnet{env.statut === 'attente' ? ' (envoi en attente de réseau)' : ''}.</> : 'Tu n\'as pas encore de berger.'}</p>
        <button class="acn-bouton acn-bouton--contour" onClick={async () => { if (l.mode === 'relie' && !confirm('Arrêter le lien avec ton berger ? Il ne verra plus tes réponses.')) return; await quitterLien(l.mode === 'relie'); }}>
          {l.mode === 'relie' ? 'Arrêter le lien avec mon berger' : 'Entrer le code de mon berger'}</button>
        <button class="acn-bouton acn-bouton--contour acn-danger" onClick={async () => { if (confirm('Tout effacer de ce téléphone : ton prénom, tes réponses, ton bilan de vie et le lien avec ton berger ? Cela ne peut pas être annulé.')) { await effacerMesDonnees(); notifier('Tout a été effacé'); } }}>
          <Icone nom="corbeille" taille={18} /> Tout effacer de ce téléphone</button>
      </details>
    </div>
  );
}

// ---------- Berger ----------
// E05 · Avec qui travailles-tu ? (E16 si personne)
export function MesDisciples({ ajout }) {
  const [l] = useState(lireDisciples), [etats, setEtats] = useState({});
  useEffect(() => { chargerEtats(l).then(setEtats).catch(() => {}); }, []);
  if (!l.length) return (
    <div class="page acn acn-pas-a-pas">
      <Haut titre="Mes disciples" retour="accompagner/suivi" />
      <Visuel n="illu-vide" forme="acn-visuel--large" />
      <h2 class="acn-titre">Aucune personne pour l'instant</h2>
      <p class="acn-sous">Ajoute la personne que tu accompagnes, puis envoie-lui son code par WhatsApp</p>
      <a class="acn-bouton" href="#/accompagner/encadreur/nouveau"><Icone nom="ajouter" taille={20} /> Ajouter une personne</a>
      <Aide />
      {ajout && <Inscrire fermer={() => remplacer('accompagner/encadreur')} />}
    </div>
  );
  return (
    <div class="page acn acn-pas-a-pas acn-tableau">
      <Haut titre="Mes disciples" retour="accompagner/suivi" />
      <h2 class="acn-titre">Mes disciples</h2>
      <p class="acn-sous">{l.length === 1 ? 'Une personne' : `${l.length} personnes`} à accompagner. Touche une carte pour préparer la rencontre.</p>
      <div class="acn-pile">
        {l.map((x) => <CarteDisciple d={x} e={etats[x.id]} charge={!!x.code && !(x.id in etats)} />)}
      </div>
      <a class="acn-bouton acn-bouton--contour" href="#/accompagner/encadreur/nouveau"><Ic n="ajouter-personne" t={22} /> Ajouter une personne</a>
      <a class="acn-carte acn-ligne" href="#/accompagner/formation">
        <Ic n="berger" />
        <span class="acn-ligne__corps"><b>Ma formation de berger</b><small>{(() => { const n = leconsLues().filter((x) => LECONS.some((y) => y.id === x)).length; return n === LECONS.length ? 'Toutes les leçons lues · à relire quand tu veux' : `${n} leçon${n > 1 ? 's' : ''} lue${n > 1 ? 's' : ''} sur ${LECONS.length} · à continuer`; })()}</small></span>
        <Icone nom="chevron" taille={20} />
      </a>
      <Aide />
      {ajout && <Inscrire fermer={() => remplacer('accompagner/encadreur')} />}
    </div>
  );
}

// Une carte par disciple : où il en est, ce qu'il a fait cette semaine, ce qui reste, et où vous vous êtes arrêtés.
function CarteDisciple({ d, e, charge }) {
  const p = pasDe(d.pas) || pasDe('pas-01-le-salut');
  const enCours = d.semaine?.pas === d.pas && !d.semaine.fini;
  const c = e?.carnets?.[d.pas];
  const ecrites = c ? Object.values(c.r || {}).filter((v) => (v || '').trim()).length + Object.keys(c.vf || {}).length : 0;
  const a = d.code && e ? assiduite(e.carnets) : null;
  const rdv = d.rdv && !isNaN(Date.parse(d.rdv)) ? new Date(d.rdv) : null;
  const prochaine = !d.accueil ? "La rencontre d'accueil" : enCours ? `Reprendre le thème ${p.numero} à la partie ${(d.semaine.partie ?? -1) + 2}` : `Thème ${p.numero}, depuis le début`;
  const travail = !d.code ? 'Travaille sur papier : tu lui demanderas ses réponses'
    : charge ? 'Chargement de son travail…'
    : !e ? 'Pas de réseau : son travail s\'affichera plus tard'
    : !e.rejoint ? `N'a pas encore entré son code (${d.code})`
    : ecrites ? `${ecrites} réponse${ecrites > 1 ? 's' : ''} écrite${ecrites > 1 ? 's' : ''} dans le thème ${p.numero}` : `Pas encore de réponse dans le thème ${p.numero}`;
  return (
    <a class="acn-carte acn-disciple" href={'#/accompagner/encadreur/' + d.id + '/avant'}>
      <span class="acn-disciple__tete">
        <span class="acn-avatar" aria-hidden="true">{(d.prenom[0] || '?').toUpperCase()}</span>
        <span class="acn-disciple__nom"><b>{d.prenom}</b><small>{d.accueil ? `Thème ${p.numero} · ${p.titre}` : 'Nouveau dans le suivi'}</small></span>
        {a && <em class={'acn-badge' + (a.actifs >= 4 ? ' acn-badge--vert' : '')}>{a.actifs} sur 7 jours</em>}
      </span>
      <span class="acn-disciple__ligne"><Icone nom="note" taille={16} /><span>{travail}</span></span>
      {rdv && <span class="acn-disciple__ligne"><Icone nom="calendrier" taille={16} /><span>Rendez-vous : {rdv.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} à {rdv.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ')}</span></span>}
      <span class="acn-disciple__suite"><span><small>Prochaine étape</small><b>{prochaine}</b></span><Icone nom="chevron" taille={20} /></span>
    </a>
  );
}
function Aide() {
  return (
    <details class="acn-plie">
      <summary>Pour t'aider</summary>
      <a class="acn-rang" href="#/accompagner/volumes"><span class="acn-rang__texte"><b>Les volumes et leurs thèmes</b><small>Imprimer la fiche vierge de chaque thème</small></span><Icone nom="chevron" taille={18} /></a>
      <a class="acn-rang" href="#/accompagner/orientations"><span class="acn-rang__texte"><b>Les orientations par domaine</b><small>Selon ce que révèle le bilan de vie</small></span><Icone nom="chevron" taille={18} /></a>
      <a class="acn-rang" href="#/accompagner/accueil"><span class="acn-rang__texte"><b>La rencontre d'accueil</b><small>Le déroulé de la toute première rencontre</small></span><Icone nom="chevron" taille={18} /></a>
      <a class="acn-rang" href="#/grandir/enseignement/islam-25-suivi"><span class="acn-rang__texte"><b>Tu accompagnes un ancien musulman ?</b><small>Méthode et précautions</small></span><Icone nom="chevron" taille={18} /></a>
    </details>
  );
}

// E06 · Avant la rencontre : d'abord les consignes du berger, une fenêtre à la fois, puis la rencontre du thème.
const CLE_CONSIGNES = 'yeshaya:consignes-lues';
const consignesLues = () => { try { return JSON.parse(localStorage.getItem(CLE_CONSIGNES) || '[]'); } catch { return []; } };
const marquerConsignes = (cle) => { try { localStorage.setItem(CLE_CONSIGNES, JSON.stringify([...consignesLues().filter((x) => x !== cle), cle].slice(-60))); } catch {} };
const Liste = ({ l, t: tr = (x) => x }) => <ul class="acn-f__liste">{l.map((t) => <li><TexteRefs texte={tr(t)} /></li>)}</ul>;
// Le guide du berger compte seulement les questions ; l'écran numérote aussi les « Vrai ou faux » placés avant.
const decaler = (n) => (t) => (n ? t.replace(/\b([Qq]uestions?) (\d+)(?:( à | et )(\d+))?/g, (m, w, a, sep, b) => `${w} ${+a + n}${sep ? sep + (+b + n) : ''}`) : t);

export function AvantRencontre({ id }) {
  const d = lireDisciples().find((x) => x.id === id);
  const p = d ? pasDe(d.pas) || pasDe('pas-01-le-salut') : null;
  const etat = useFiche(p?.id || 'pas-01-le-salut'), f = etat.f;
  const cle = (d?.id || '') + ':' + (p?.id || '');
  const [vue, setVue] = useState(() => (d?.accueil && !consignesLues().includes(cle) ? 0 : -1));
  if (!d) return <div class="page acn"><p class="acn-sous">Personne introuvable. <a class="acn-lien" href="#/accompagner/encadreur">Mes disciples</a></p></div>;
  if (!f) return <Attente etat={etat} />;
  const a = f.accompagnateur, total = a.deroulement.reduce((t, x) => t + x.minutes, 0);
  const duree = total >= 60 ? `environ ${Math.floor(total / 60)} h${total % 60 ? ' ' + String(total % 60).padStart(2, '0') : ''}` : `environ ${total} minutes`;
  const { parPartie } = numerotation(f);
  const premiereQ = f.parties.flatMap((x) => x.elements).findIndex((e) => e.type === 'question');
  const tr = decaler(f.parties.flatMap((x) => x.elements).slice(0, premiereQ < 0 ? 0 : premiereQ).filter((e) => e.type === 'vf').reduce((n, e) => n + e.items.length, 0));
  const consignes = [
    { titre: 'Préparer et mener la rencontre', corps: <>
      <p class="acn-sous acn-sous--or">{f.titre} · {duree}</p>
      <h3 class="acn-f__h">Avant la rencontre</h3><Liste l={a.preparation} t={tr} />
      <h3 class="acn-f__h">Le déroulé</h3>
      <ol class="acn-f__deroule">{a.deroulement.map((x) => <li><b>{x.titre}</b> <small>{x.minutes} min</small><Liste l={x.conseils} t={tr} /></li>)}</ol>
      <h3 class="acn-f__h">Points de vigilance</h3><Liste l={a.vigilance} t={tr} />
      <p class="acn-note">Pour chaque question : « Qu'as-tu répondu ? Pourquoi ? », puis explique avec les notes de la réponse attendue.</p>
    </> },
    { titre: 'Le but pour toi, berger', corps: <>
      <Visuel n="perso-berger" forme="acn-visuel--fenetre" />
      <p class="acn-sous">Ce que tu cherches pendant la rencontre avec {d.prenom} :</p>
      <Liste l={a.but} t={tr} />
    </> },
    { titre: 'À faire pendant la rencontre', corps: <>
      <p class="acn-sous">Une partie par écran. Touche Suivant pour passer à la partie suivante, et « Rencontre terminée » quand vous vous arrêtez.</p>
      <ol class="acn-f__parties">{f.parties.map((x, k) => <li><span class="acn-avatar" aria-hidden="true">{k + 1}</span><span><b>{nomPartie(x.titre)}</b>{parPartie[k] && <small>{parPartie[k][0] === parPartie[k][1] ? `Question ${parPartie[k][0]}` : `Questions ${parPartie[k][0]} à ${parPartie[k][1]}`}</small>}</span></li>)}</ol>
      <p class="acn-note">À la fin, tu coches ce que vous avez vu. Si tout est fait, {d.prenom} reçoit le thème suivant ; sinon il continue ce thème la semaine prochaine.</p>
    </> },
  ];
  const c = consignes[vue];
  return (
    <div class="page acn acn-pas-a-pas">
      <Haut titre={d.prenom} retour="accompagner/encadreur" />
      <Visuel n="perso-rencontre" forme="acn-visuel--large" />
      {!d.accueil ? <>
        <h2 class="acn-titre">D'abord, la rencontre d'accueil</h2>
        <p class="acn-sous">Accueillir {d.prenom}, l'encourager et lui présenter le parcours</p>
        <div class="acn-bas acn-bas--seul"><a class="acn-bouton" href={'#/accompagner/encadreur/' + d.id + '/accueil'}>Commencer la rencontre d'accueil</a></div>
      </> : <>
        <h2 class="acn-titre">Rencontre du thème {f.numero}</h2>
        <p class="acn-sous acn-sous--or">{f.titre} · {duree}</p>
        <a class="acn-carte acn-ligne acn-ligne--or" href={`#/accompagner/pas/${p.id}?role=encadreur&disciple=${d.id}&partie=0`}>
          <Ic n="lecture" /><span class="acn-ligne__corps"><b>Thème {f.numero} · {f.titre}</b><small>{f.parties.length} parties, une par écran, avec {d.prenom}</small></span><Icone nom="chevron" taille={20} />
        </a>
        <button class="acn-bouton acn-bouton--contour" onClick={() => setVue(0)}><Icone nom="note" taille={18} /> Relire les consignes du berger</button>
        <a class="acn-lien acn-lien--bloc" href={'#/accompagner/encadreur/' + d.id}>Le suivi de {d.prenom} : code, rendez-vous, notes</a>
        <div class="acn-bas acn-bas--seul"><a class="acn-bouton" href={`#/accompagner/pas/${p.id}?role=encadreur&disciple=${d.id}&partie=0`}>Commencer la rencontre</a></div>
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

// E07 à E09 · La rencontre, une partie par écran ; E11 · Terminer la rencontre
export function Rencontre({ id, f, d, partie }) {
  const N = f.parties.length, k = Math.max(0, Math.min(N - 1, parseInt(partie, 10) || 0));
  const x = f.parties[k], dernier = k === N - 1;
  const [serveur, setServeur] = useState(null), [fin, setFin] = useState(false);
  const charger = () => { if (d.code) etatDuDisciple(d).then(setServeur).catch(() => setServeur({ horsLigne: true })); };
  useEffect(() => { if (!d.code) return; charger(); const t = setInterval(charger, 30000); return () => clearInterval(t); }, [id, d.id]);
  const cv = serveur?.carnets?.[id] || { r: {}, vf: {}, lect: [] };
  const { numeros } = numerotation(f);
  const questions = f.parties.flatMap((y) => y.elements.filter((e) => e.type === 'question'));
  const faites = questions.filter((q) => (cv.r[q.id] || '').trim()).length;
  const relie = !!d.code && serveur?.rejoint;
  const vers = (n) => { location.hash = `#/accompagner/pas/${id}?role=encadreur&disciple=${d.id}&partie=${n}`; };
  const etatLigne = !d.code ? `${d.prenom} travaille sur papier : demande-lui ses réponses de vive voix.`
    : serveur?.horsLigne ? `Pas de réseau : les réponses de ${d.prenom} s'afficheront plus tard.`
    : !serveur ? `Chargement des réponses de ${d.prenom}…`
    : !serveur.rejoint ? `${d.prenom} n'a pas encore entré son code (${d.code}).`
    : <>Réponses de {d.prenom} : <b>{faites} sur {questions.length}</b> · <button class="acn-lien" onClick={charger}>Actualiser</button></>;
  return (
    <div class="page acn acn-rencontre">
      <Haut titre={`Rencontre avec ${d.prenom}`} />
      <h2 class="acn-titre">Rencontre avec {d.prenom}</h2>
      <p class="acn-sous acn-sous--or">Thème {f.numero} · {f.titre}</p>
      <Fenetre key={k} grand pastille={`Partie ${k + 1} sur ${N}`} titre={maj(x.titre.replace(/^Pour commencer : /, ''))}
        fermer={() => remplacer('accompagner/encadreur/' + d.id + '/avant')}
        pied={(lu) => dernier
          ? <button class="acn-bouton" onClick={() => setFin(true)}>Rencontre terminée</button>
          : <div class="acn-f__deux">
            <button class="acn-bouton acn-bouton--contour" onClick={() => setFin(true)}>Rencontre terminée</button>
            <button class="acn-bouton" disabled={!lu} onClick={() => vers(k + 1)}>Suivant <Icone nom="chevron" taille={18} /></button>
          </div>}>
        <Barres n={k + 1} total={N} texte={`Thème ${f.numero} · ${f.titre}`} />
        <p class="acn-etat">{etatLigne}</p>
        {x.intro && <p class="acn-intro"><b>Consigne donnée à {d.prenom} :</b> <TexteRefs texte={x.intro} /></p>}
        {x.elements.map((e) => e.type === 'question' ? <QuestionBerger q={e} n={numeros.get(e)} valeur={cv.r[e.id] || ''} qui={d.prenom} relie={relie} />
          : e.type === 'vf' ? e.items.map((it) => <VraiFauxBerger it={it} n={numeros.get(it)} v={(cv.vf || {})[it.id]} qui={d.prenom} relie={relie} />)
          : e.type === 'encadre' ? <Encadre e={e} valeur={e.id ? cv.r[e.id] || '' : ''} acc qui={d.prenom} />
          : e.type === 'bilan' ? <BlocBilan e={e} acc qui={d.prenom} bilan={serveur?.carnets?.[PAS_BILAN]?.bilan || cv.bilan || {}} /> : null)}
        {dernier && <>
          <section class="acn-carte acn-bloc"><h3>Verset à mémoriser</h3><CarteCitation reference={f.verset_memoire} /></section>
          <section class="acn-carte acn-bloc"><h3>{f.lecture.titre}</h3><p class="acn-intro">{lectureCourte(f.lecture.jours)}</p></section>
        </>}
      </Fenetre>
      {fin && <TerminerRencontre f={f} d={d} id={id} k={k} fermer={() => setFin(false)} />}
    </div>
  );
}

function QuestionBerger({ q, n, valeur, qui, relie }) {
  const a = q.accompagnateur || {};
  return (
    <div class="acn-q">
      <span class="acn-q__n">{n}</span>
      <div class="acn-q__corps">
        <p class="acn-q__texte"><TexteRefs texte={q.texte} /></p>
        <Refs refs={q.refs} />
        {relie && <p class={'acn-q__rep' + (valeur ? '' : ' acn-q__rep--vide')}><b>{qui} :</b> {valeur || 'pas encore écrite'}</p>}
        {!relie && <i class="acn-pointilles" aria-hidden="true" />}
        <details class="acn-q__aide" open>
          <summary>Réponse attendue</summary>
          <p><TexteRefs texte={a.attendu || ''} /></p>
          {a.expliquer && <><b>À expliquer</b><ul>{a.expliquer.map((t) => <li><TexteRefs texte={t} /></li>)}</ul></>}
          {a.erreurs && <><b>Erreurs fréquentes</b><ul>{a.erreurs.map((t) => <li><TexteRefs texte={t} /></li>)}</ul></>}
          {a.relance && <><b>Question de relance</b><p><TexteRefs texte={a.relance} /></p></>}
        </details>
      </div>
    </div>
  );
}
function VraiFauxBerger({ it, n, v, qui, relie }) {
  return (
    <div class="acn-q">
      <span class="acn-q__n">{n}</span>
      <div class="acn-q__corps">
        <p class="acn-q__texte">{it.texte}</p>
        <div class="acn-vf" aria-label={relie ? 'Réponse de ' + qui : 'Vrai ou faux'}>
          <span class={v === true ? 'on' : ''}><i />Vrai</span><span class={v === false ? 'on' : ''}><i />Faux</span>
          {relie && v === undefined && <small>{qui} n'a pas encore répondu</small>}
        </div>
        <details class="acn-q__aide" open>
          <summary>La bonne réponse</summary>
          <p><b>{it.reponse ? 'Vrai' : 'Faux'}.</b> <TexteRefs texte={it.explication} /></p>
        </details>
      </div>
    </div>
  );
}

function TerminerRencontre({ f, d, id, k, fermer }) {
  const [coches, setCoches] = useState(() => f.parties.map((_, i) => i <= k));
  const [envoi, setEnvoi] = useState(false);
  const suivant = pasSuivant(id);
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
  return (
    <Fenetre pastille="Fin de la rencontre" titre={`Terminer la rencontre avec ${d.prenom} ?`} fermer={() => !envoi && fermer()}
      pied={() => <>
        <button class="acn-bouton" disabled={envoi} onClick={envoyer}>{envoi ? 'Enregistrement…' : d.code ? `Oui, terminer et envoyer à ${d.prenom}` : 'Oui, terminer la rencontre'}</button>
        <button class="acn-bouton acn-bouton--contour" disabled={envoi} onClick={fermer}>Annuler, je continue</button>
      </>}>
      <p class="acn-fenetre__sous">Coche ce que vous avez vu :</p>
      <div class="acn-fenetre__liste">
        {f.parties.map((x, i) => (
          <label class={'acn-fin' + (coches[i] ? ' acn-fin--fait' : '')}>
            <input type="checkbox" checked={coches[i]} onChange={() => setCoches(coches.map((c, j) => (j === i ? !c : c)))} />
            <span>{nomPartie(x.titre)}</span>
            <em>{coches[i] ? 'fait' : 'prochaine fois'}</em>
          </label>))}
      </div>
      <p class="acn-fenetre__texte">{fini
        ? (suivant ? `Le thème ${f.numero} est fini. ${d.prenom} recevra le thème ${suivant.numero} : ${suivant.titre}.` : `C'était le dernier thème. Gloire à Dieu !`)
        : `${d.prenom} continuera le thème ${f.numero} cette semaine. Tu peux corriger les coches si besoin.`}</p>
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
      <Visuel n="illu-theme-termine" forme="acn-visuel--large" />
      <h2 class="acn-titre">Parcours terminé !</h2>
      <p class="acn-sous">{d.prenom} a fait tous les thèmes de ce volume. Gloire à Dieu !</p>
      <div class="acn-bas">{retourListe}</div>
    </div>
  );
  if (!f || !s) return <Attente etat={etat} />;
  const { parPartie, total } = numerotation(f);
  const c = conseilsSemaine(f, s);
  const papier = !d.code && <button class="acn-bouton acn-bouton--contour" onClick={() => partager({ titre: 'Pour cette semaine', texte: messageSemaine(d.prenom, f, s, c) })}><Icone nom="partager" taille={18} /> Envoyer ces activités par WhatsApp</button>;
  const vu = <p class="acn-note">{d.code ? `${d.prenom} voit ces activités dans son application.` : `${d.prenom} n'a pas de code : envoie-lui ces activités.`}</p>;
  if (s.fini) {
    const l = tousLesPas(), prec = l[l.findIndex((x) => x.id === s.pas) - 1];
    const Tuile = ({ ic, titre, texte }) => <div class="acn-tuile"><Ic n={ic} t={34} /><b>{titre}</b><small>{texte}</small></div>;
    return (
      <div class="page acn acn-fin-page">
        <Haut titre="Rencontre terminée" retour="accompagner/encadreur" />
        <Visuel n="illu-theme-termine" forme="acn-visuel--large" />
        <h2 class="acn-titre">Thème {prec?.numero ?? ''} terminé !</h2>
        <p class="acn-sous">{d.prenom} reçoit le thème {f.numero} : {f.titre}</p>
        <div class="acn-tuiles">
          <Tuile ic="bible" titre="Lire la Bible" texte={lectureCourte(f.lecture.jours)} />
          <Tuile ic="question" titre="Répondre aux questions" texte={total ? `Questions 1 à ${total}` : 'Les questions du thème'} />
          <Tuile ic="message" titre="Message du jour" texte="Un par jour, tiré du parcours" />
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
      <Visuel n="illu-envoye" forme="acn-visuel--large" />
      <h2 class="acn-titre acn-titre--bandeau">{d.code ? `C'est envoyé à ${d.prenom}` : `La semaine de ${d.prenom} est prête`}</h2>
      <p class="acn-sous">Prochaine rencontre :<br /><b class="acn-or">thème {f.numero}, à partir de « {prochaine ? nomPartie(prochaine.titre) : 'la suite'} »</b></p>
      <Carte ic="lecture" titre="Préparer à la maison" texte={`Lire et répondre ${questionsDe(reste)}`} />
      <Carte ic="bible" titre="Lire la Bible" texte={lectureCourte(f.lecture.jours)} />
      <Carte ic="verset" titre="Apprendre le verset" texte={f.verset_memoire} />
      <Carte ic="message" titre="Messages d'encouragement" texte="Un par jour, tirés du parcours" />
      {vu}{papier}{fixer}{retourListe}
    </div>
  );
}

// ---------- E15 · Évangéliser ----------
export function Methodes() {
  const Ligne = ({ href, image, titre, texte }) => (
    <a class="acn-carte acn-ligne acn-ligne--image" href={href}>
      <img src={image} alt="" loading="lazy" decoding="async" />
      <span class="acn-ligne__corps"><b>{titre}</b><small>{texte}</small></span>
      <span class="acn-fleche"><Icone nom="chevron" taille={18} /></span>
    </a>);
  return (
    <div class="page acn acn-evang">
      <Visuel n="illu-evangeliser" forme="acn-visuel--bandeau" />
      <h2 class="acn-titre acn-titre--deux">Des méthodes faciles<br /><span class="acn-or">pour parler de Jésus</span></h2>
      <a class="acn-carte acn-ligne acn-ligne--or msga-entree" href="#/evangeliser/message/enfer-libre-choix">
        <span class="acn-ic msga-entree__ic"><Icone nom="lecture" taille={26} /></span>
        <span class="acn-ligne__corps"><b>Dieu ne veut pas que tu ailles en enfer</b><small>Un message de 2 minutes à écouter ou à faire écouter</small></span>
        <span class="acn-fleche"><Icone nom="chevron" taille={18} /></span>
      </a>
      <Ligne href="#/evangeliser/rubrique/presenter" image="/assets/coeur-de-l-homme/3-la-croix.webp" titre="Annoncer l'Évangile pas à pas" texte="Des outils à montrer ou à lire avec la personne, jusqu'à la prière" />
      <Ligne href="#/evangeliser/rubrique/approches" image="/assets/personnages/homme-lunettes-reflexion.webp" titre="Parler à quelqu'un selon sa religion" texte="Comment parler de Jésus à un musulman, un animiste…" />
      <Ligne href="#/islam" image="/assets/plus/islam-v3.webp" titre="Comprendre l'islam" texte="Le Coran et les hadiths en français, regroupés ici" />
      <a class="acn-lien acn-lien--bloc" href="#/evangeliser">Tout voir : témoignages, conversations, questions difficiles</a>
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
    const n = { id: 'd' + Date.now().toString(36), prenom: nom, pas: 'pas-01-le-salut', versets: [], notes: '', rdv: '', accueil: false };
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
      <Visuel n="perso-berger" forme="acn-visuel--fenetre" />
      <p class="acn-sous">Écris son prénom. Il devra l'écrire de la même façon avec son code.</p>
      <label class="sr-only" for="acn-prenom-d">Prénom de la personne</label>
      <div class="acn-champ"><Icone nom="groupe" taille={22} /><input id="acn-prenom-d" value={prenom} onInput={(e) => setPrenom(e.currentTarget.value)} placeholder="Son prénom" autocomplete="off" /></div>
      {etat.erreur && <p class="acn-erreur acn-erreur--petit"><Icone nom="info" taille={18} /> <span>Le code n'a pas pu être créé : {etat.erreur}</span></p>}
    </Fenetre>
  );
  if (ecran === 2) return (
    <Fenetre key={2} pastille="Étape 2 sur 4" titre={`Le code de ${d.prenom}`} fermer={quitter}
      pied={(lu) => <button class="acn-bouton" disabled={!lu} onClick={() => setEcran(3)}>Suivant</button>}>
      <p class="acn-sous">Envoie-le à {d.prenom}. Dans Yeshaya, il touche Accompagner, « Je suis nouveau converti », puis entre ce code et son prénom.</p>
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

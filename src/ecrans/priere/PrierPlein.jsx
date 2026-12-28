import { suggerer } from '../../donnees/suggestions.js';
import { useEffect, useRef, useState } from 'preact/hooks';
import { cocherPas } from '../../donnees/journee.js';
import { numeroDuJour } from '../../donnees/priereDuJour.js';
import { Icone, FlammeJour } from '../../composants/Icone.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { CarteCitation } from '../../composants/Verset.jsx';
import { lireReference } from '../../bible/references.js';
import { voix, lireAVoixHaute, arreterVoix } from '../../audio/voix.js';
import { useSignal } from '../../outils/signal.js';
import { revenirA, remplacerPlein } from '../../outils/routeur.js';
import { lienDisciple } from '../../donnees/suivi.js';
import { cocherPriereDuJour } from '../../donnees/programme.js';
import { noterPriere, noterSujetPrie } from '../../donnees/priere.js';
import { partager } from '../../outils/partage.js';
import { TetePas, FlammeTemps } from '../../composants/Lecteur.jsx';
import { ChoixTemps, Reprendre } from './Temps.jsx';
import { sansPoint } from '../../outils/typographie.js';
import { useRetourFerme, useConcentre, lireProgres, garderProgres, effacerProgres } from '../../composants/PileCartes.jsx';

// Le rythme se choisit AVANT de prier : temps laissé pour chaque sujet, et voix ou non.
export const RYTHMES = [{ s: 0, t: 'À mon rythme', d: 'Je touche « Suivant » quand j\'ai fini' }, { s: 30, t: '30 secondes', d: 'Pour prier vite' }, { s: 60, t: '1 minute', d: 'Le plus courant' }, { s: 120, t: '2 minutes', d: 'Pour prendre son temps' }, { s: 300, t: '5 minutes', d: 'Pour prier longuement' }];
const lire = (cle, defaut) => { try { const v = localStorage.getItem(cle); return v === null ? defaut : JSON.parse(v); } catch { return defaut; } };
const garder = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch {} };

// Bas de l'enseignement : une phrase, un seul bouton. Les choix viennent ensuite, une carte à la fois.
export function DemarrerPriere({ appel, sujets, ouvrir }) {
  const n = sujets.length;
  return (
    <section class="carte demarrer-priere">
      <h3><Icone nom="priere" taille={22} /> Prions maintenant</h3>
      {appel && <p class="demarrer-priere__appel"><TexteRefs texte={appel} /></p>}
      <button class="bouton bouton--or demarrer-priere__go" onClick={() => ouvrir({})}>
        <Icone nom="lecture" taille={20} /><span class="demarrer-priere__go-txt">Commencer la prière<small>{n} sujet{n > 1 ? 's' : ''}, un à la fois</small></span>
      </button>
    </section>
  );
}

// Plein écran en deux temps : une couverture (le temps, la voix, un grand bouton), puis la prière, un sujet par écran.
// sujets = [{ titre?, texte, phase?, phaseTexte?, aide? }]
// rythme et avecVoix donnés d'avance (mode guidé) : on passe directement à la prière.
export function PrierPlein({ id, titre, sujets: sujets0, rythme: rythme0, avecVoix: voix0, depart: depart0 = 0, fermer, suivant, partage, priereFinale, retour = "Revenir à l'enseignement",
  cle, appel, surFin, surProgres, finExtra, versetBas, quitter = fermer, versAccueil, apresFin }) {
  // La prière écrite qui termine un thème se prie comme les autres sujets, à la fin.
  const sujets = priereFinale ? [...sujets0, { phase: 'Pour finir', texte: priereFinale }] : sujets0;
  const cleP = 'priere:' + (cle || id);
  const total = sujets.length;
  const direct = rythme0 !== undefined, v = useSignal(voix);
  // Lu une seule fois à l'ouverture : changer de durée dans les cartes ne doit pas déplacer la pile.
  const [reprise, oublierReprise] = useState(() => { const x = lireProgres(cleP); return !direct && x && x.i > 0 && x.i < total && (x.total === total || x.total === sujets0.length) ? x : null; });
  const [phase, setPhase] = useState(direct ? 'prier' : 'cartes');
  const [rythme, setRythme] = useState(() => { if (direct) return rythme0; const n = lire('yeshaya:pause-priere', 60); return RYTHMES.some((r) => r.s === n) ? n : 60; });
  const [avecVoix] = useState(() => (direct ? !!voix0 : !!lire('yeshaya:voix-priere', false)));
  const [depart, setDepart] = useState(direct ? depart0 : 0);
  useConcentre();
  useRetourFerme(fermer);
  useEffect(() => () => arreterVoix(), []);

  // Un seul choix avant de prier : le temps par sujet. On le touche, et la prière s'ouvre. La voix se règle pendant la prière.
  if (phase === 'cartes') {
    // Un texte long se lit d'abord, seul sur son écran.
    const long = String(appel || '').length > 220;
    if (reprise) return <Reprendre sous={titre} ou={`Tu t'es arrêté au sujet ${reprise.i + 1} sur ${total}`} retour={fermer} recommencer={() => { effacerProgres(cleP); oublierReprise(null); }}
      continuer={() => { if (reprise.rythme !== undefined) setRythme(reprise.rythme); setDepart(reprise.i); setPhase('prier'); }} />;
    const lancer = (n) => { setRythme(n); garder('yeshaya:pause-priere', n); setDepart(0); setPhase(long ? 'lire' : 'prier'); };
    return <ChoixTemps titre="Combien de temps pour chaque sujet ?" sous={titre} retour={fermer} options={[
      { t: 'À mon rythme', d: `${total} sujet${total > 1 ? 's' : ''}, sans minuterie`, faire: () => lancer(0) },
      { t: '1 min', d: `Par sujet, ${total} min en tout`, faire: () => lancer(60) },
      { t: '2 min', d: `Par sujet, ${total * 2} min en tout`, faire: () => lancer(120) },
    ]} />;
  }
  if (phase === 'lire') {
    const dit = v.id === id + '-lire' && v.lecture, ditFini = v.id === id + '-lire' && v.termine, suite = () => { arreterVoix(); setPhase('prier'); };
    return (
      <div class="prier-plein ps pas" role="dialog" aria-modal="true" aria-label={'À lire : ' + titre}>
        <TetePas total={total + 1} n={0} nom="Lis d'abord" sous={titre} retour={() => { arreterVoix(); setPhase('cartes'); }} fermer={quitter} />
        <div class="ps-corps" data-defile><section class="ps-cadre ps-cadre--ouvert">{appel.split('\n').filter(Boolean).map((t) => <p><TexteRefs texte={t} /></p>)}</section></div>
        <div class="pas-bas">
          <button class={'pas-bas__second' + (dit ? ' pas-bas__second--on' : '')} onClick={() => (dit ? arreterVoix() : lireAVoixHaute(id + '-lire', [{ texte: appel }]))}><Icone nom={dit ? 'pause' : ditFini ? 'rejouer' : 'son'} taille={20} /> {dit ? 'Arrêter' : ditFini ? 'Réécouter' : 'Écouter'}</button>
          <button class={'pas-bas__suite' + (ditFini ? ' halo' : '')} onClick={suite}>Suivant <Icone nom="chevron" taille={20} /></button>
        </div>
      </div>);
  }
  return <PrierSujets {...{ id, titre, sujets, rythme, avecVoix, fermer, suivant, partage, retour, cleP, depart, surFin, surProgres, finExtra, versetBas, quitter, versAccueil, apresFin, dureesFixes: sujets.some((x) => x.duree) }} />;
}

// La phase de la prière (adoration, repentance…), en doré, sans numéro et sans durée.
const nomPhase = (t) => String(t || '').replace(/\s*\(\s*\d+\s*(?:min|minutes?|h)[^)]*\)/gi, '').replace(/^Temps\s+\d+\s*·\s*/i, '').trim();
const NomPhase = ({ phase }) => <p class="ps-nom-phase">{nomPhase(phase)}</p>;
// Un texte long s'écrit un peu plus petit ; s'il ne tient pas, il défile et les boutons restent visibles.
const tailleTexte = (n) => (n < 110 ? 'court' : n < 210 ? 'moyen' : n < 380 ? 'long' : 'tres-long');
const court = (t, n = 46) => { const x = String(t || '').replace(/\s+/g, ' ').trim(); return x.length > n ? x.slice(0, n).replace(/\s+\S*$/, '') + '…' : x; };
const cleNote = (c) => 'yeshaya:note-priere:' + c;

// La séance : un sujet par écran, dans le même cadre que les leçons. « Écouter » le fait lire, « Suivant » passe au sujet d'après.
function PrierSujets({ id, titre, sujets, rythme: rythme0, dureesFixes, apresFin, avecVoix, fermer, suivant, partage, retour, cleP, depart, surFin, surProgres, finExtra, versetBas, quitter, versAccueil }) {
  const [i, setI] = useState(depart), [rythme, setRythme] = useState(rythme0), [choixTemps, setChoixTemps] = useState(false);
  const [reste, setReste] = useState(() => (rythme ? (sujets[depart]?.duree ?? rythme) : rythme));
  const [enPause, setEnPause] = useState(false);
  const [voixOn, setVoixOn] = useState(avecVoix);
  const [ecoute, setEcoute] = useState(avecVoix);
  const [ouvertTexte, setOuvertTexte] = useState(false);
  const [onglet, setOnglet] = useState('texte'), [outils, setOutils] = useState(false);
  const [note, setNote] = useState(() => { try { return localStorage.getItem(cleNote(cleP)) || ''; } catch { return ''; } });
  const dejaNote = useRef(false), corps = useRef(null), sujetLu = useRef(-1);   // sujetLu : le sujet déjà lu en entier par la voix
  const v = useSignal(voix);
  const total = sujets.length, fini = i >= total, s = sujets[i];
  const dureeDe = (k) => sujets[k]?.duree ?? rythme;   // la nuit de prière donne un temps propre à chaque sujet
  const dRythme = (k) => (rythme ? dureeDe(k) : 0);
  const vid = id + '-plein';
  const lireSujet = () => lireAVoixHaute(vid, [{ texte: `${s.titre ? s.titre + '\n' : ''}${s.texte}` }]);

  // Nouveau sujet : la voix le lit (si choisie), puis le temps de prière commence. Le progrès est gardé.
  useEffect(() => {
    setOuvertTexte(false);
    if (fini) {
      arreterVoix();
      effacerProgres(cleP);
      if (!dejaNote.current) { dejaNote.current = true; cocherPas('priere'); if (id === 'paul-' + numeroDuJour()) cocherPriereDuJour(lienDisciple.valeur); surFin ? surFin() : noterPriere(id); }
      return;
    }
    if (i > 0) garderProgres(cleP, { i, total, rythme, avecVoix: voixOn });
    surProgres?.(i, total);
    if (voixOn && !enPause) lireSujet();
    corps.current?.scrollTo?.(0, 0);
  }, [i]);
  useEffect(() => { if (ecoute && v.id === vid && v.termine) setEcoute(false); if (v.id === vid && v.termine) sujetLu.current = i; }, [v.termine, v.id]);
  // Si le téléphone n'a pas de voix, ou si elle ne répond pas, le temps de prière commence quand même.
  useEffect(() => {
    if (!ecoute || fini) return;
    if (v.muet) { setEcoute(false); return; }
    const t = setTimeout(() => setEcoute(false), Math.min(45000, 5000 + (s.texte.length + (s.titre || '').length) * 80));
    return () => clearTimeout(t);
  }, [ecoute, i]);
  // Le compte à rebours ne tourne que pendant le temps de prière.
  useEffect(() => {
    if (fini || !rythme || enPause || ecoute) return;
    if (reste <= 0) return;   // le temps est passé : la page reste, on attend « Suivant »
    const t = setTimeout(() => setReste(reste - 1), 1000);
    return () => clearTimeout(t);
  }, [reste, enPause, ecoute, i]);

  const tempsPasse = !!rythme && reste <= 0, sujetEcoute = v.id === vid && v.termine;
  const repeter = () => { arreterVoix(); setOutils(false); setOnglet('texte'); setEnPause(false); setReste(dRythme(i)); if (voixOn) { setEcoute(true); lireSujet(); } corps.current?.scrollTo?.(0, 0); };
  const aller = (n) => { arreterVoix(); setReste(rythme ? dureeDe(n) : rythme); setEcoute(voixOn && !enPause && n < total); setI(n); };
  const avancer = () => { if (!fini) { noterSujetPrie(); aller(i + 1); } };
  const reculer = () => { if (i > 0) aller(i - 1); };
  const jouerPause = () => {
    if (enPause) { setEnPause(false); if (voixOn && sujetLu.current !== i) { setEcoute(true); lireSujet(); } }
    else { setEnPause(true); setEcoute(false); arreterVoix(); }
  };
  const voixParle = v.id === vid && v.lecture;
  const basculerVoix = () => { const couper = voixOn && voixParle; garder('yeshaya:voix-priere', !couper); if (couper) { arreterVoix(); setEcoute(false); setVoixOn(false); } else { setVoixOn(true); if (!enPause) { setEcoute(true); lireSujet(); } } };

  const phaseChange = s?.phase && (i === 0 || sujets[i - 1].phase !== s.phase);
  const voixEnCours = ecoute && v.id === vid && !v.muet;
  const garderNote = (t) => { setNote(t); try { localStorage.setItem(cleNote(cleP), t); } catch { /* stockage indisponible */ } };
  const RE_REF = /\b(?:[123]\s?)?[A-ZÉ][a-zéèêûôîïçà]+(?:\s[A-Za-zéèêûôîïç]+)?\s\d{1,3}[:.]\d{1,3}(?:[-–]\d{1,3})?/g;
  const refs = [...new Set(sujets.flatMap((x) => x.refs || (`${x.titre || ''} ${x.texte}`.match(RE_REF) || [])))].filter((r) => lireReference(r)).slice(0, versetBas ? 80 : 12);
  // Le verset affiché sous le sujet est celui du sujet en cours (sinon le premier de la prière).
  const refSujet = s ? ((`${s.titre || ''} ${s.texte}`.match(RE_REF) || []).find((r) => lireReference(r)) || refs[0]) : refs[0];

  if (fini) return <FinPriere {...{ versetBas, refs, id, titre, sujets, fermer, suivant, finExtra, versAccueil, apresFin, partage, recommencer: () => { setI(0); setReste(dRythme(0)); setEnPause(false); setEcoute(voixOn); dejaNote.current = false; } }} />;

  if (choixTemps) return <ChoixTemps titre="Combien de temps pour chaque sujet ?" sous={titre} retour={() => { setChoixTemps(false); setEnPause(false); }}
    options={RYTHMES.map((r) => ({ or: r.s === rythme, t: r.t, d: r.d, faire: () => { garder('yeshaya:pause-priere', r.s); setRythme(r.s); setReste(r.s); setChoixTemps(false); setEnPause(false); } }))} />;
  return (
    <div class="prier-plein ps pas" role="dialog" aria-modal="true" aria-label={'Prier : ' + titre}>
      <TetePas total={total} n={i} nom={/^Phrase /.test(s?.titre) ? titre : `Sujet ${i + 1} sur ${total}`} retour={i ? reculer : fermer} fermer={quitter}
        menu={[outils ? ['Revenir au sujet', 'priere', () => { setOutils(false); setOnglet('texte'); }] : ['Notes et liste des sujets', 'liste', () => { setOutils(true); setOnglet('sujets'); }], ['Répéter ce sujet', 'rejouer', repeter],
          !dureesFixes && ['Changer le temps par sujet', 'horloge', () => { arreterVoix(); setEcoute(false); setEnPause(true); setChoixTemps(true); }],
          ['Ajouter un sujet à mon journal', 'ajouter', () => { remplacerPlein('priere/journal?nouveau=1'); }], partage && ['Partager', 'partager', () => partager(partage)]].filter(Boolean)} />

      {outils && <nav class="ps-onglets" role="tablist" aria-label="Contenu de la prière">
        {[['texte', 'bible', 'Texte'], ['versets', 'bible', 'Versets'], ['notes', 'note', 'Notes'], ['sujets', 'liste', 'Sujets']].map(([k, ic, l]) => (
          <button role="tab" aria-selected={onglet === k} onClick={() => setOnglet(k)}><Icone nom={ic} taille={20} /><span>{l}</span></button>))}
      </nav>}

      <div class="ps-corps" ref={corps} data-defile>
        {onglet === 'texte' && (
          <>
            {s.phase && <NomPhase phase={s.phase} />}
            {phaseChange && s.phaseTexte && <p class="ps-phase"><TexteRefs texte={s.phaseTexte} /></p>}
            <div class={'ps-texte ps-texte--' + tailleTexte(s.texte.length)} key={i}>
              {s.titre && <h2>{sansPoint(s.titre)}</h2>}
              <p><TexteRefs texte={s.texte} /></p>
              {ouvertTexte && s.aide && <p class="ps-cadre__aide"><b>Comment prier ce temps ?</b> <TexteRefs texte={s.aide} /></p>}
            </div>
            {s.aide && <button class="ps-lien ps-lien--doux" onClick={() => setOuvertTexte(!ouvertTexte)} aria-expanded={ouvertTexte}><Icone nom="ampoule" taille={18} /> {ouvertTexte ? "Fermer l'aide" : 'Comment prier ce temps ?'}</button>}
            {s.refs ? s.refs.filter((r) => lireReference(r)).map((r) => <CarteCitation phrase reference={r} key={i + r} />) : refSujet && <CarteCitation phrase reference={refSujet} key={refSujet} />}
          </>
        )}
        {onglet === 'versets' && (
          <section class="ps-liste">
            {refs.length ? refs.map((r) => <CarteCitation phrase reference={r} />) : <p class="ps-vide">Aucun verset n'est cité dans cette prière.</p>}
          </section>
        )}
        {onglet === 'notes' && (
          <section class="ps-liste">
            <label class="ps-note__label" for="ps-note">Mes notes pour cette prière</label>
            <textarea id="ps-note" class="ps-note" rows="6" value={note} onInput={(e) => garderNote(e.currentTarget.value)} placeholder="Écris ici ce que Dieu te met à cœur…" />
            <a class="ps-lien" href="#/priere/journal?nouveau=1" onClick={fermer}><Icone nom="note" taille={18} /> Écrire dans mon journal</a>
          </section>
        )}
        {onglet === 'sujets' && (
          <section class="ps-liste">
            {sujets.map((x, k) => [
              x.phase && (k === 0 || sujets[k - 1].phase !== x.phase) && <div class="ps-liste__phase"><NomPhase phase={x.phase} /></div>,
              <button class={'ps-sujet' + (k === i ? ' ps-sujet--actif' : '') + (k < i ? ' ps-sujet--fait' : '')} onClick={() => { aller(k); setOnglet('texte'); }}>
                <span class="ps-sujet__num">{k < i ? <Icone nom="verifie" taille={16} /> : k + 1}</span><span>{x.titre || court(x.texte)}</span>
              </button>])}
          </section>
        )}
      </div>
      {onglet === 'texte' && <FlammeTemps part={rythme ? (dRythme(i) - reste) / dRythme(i) : 0} pause={enPause} finie={tempsPasse} basculer={rythme && !tempsPasse ? jouerPause : null}>
        {v.muet && v.id === vid ? "Ton téléphone n'a pas de voix : lis le texte à l'écran. " : ''}{enPause ? 'En pause.' : voixEnCours ? 'La voix lit le sujet…' : tempsPasse ? 'Le temps de ce sujet est passé. Prie encore, ou touche « Suivant ».' : rythme ? 'Prie maintenant, avec tes mots.' : 'Prie avec tes mots, puis touche « Suivant ».'}</FlammeTemps>}
      <div class="pas-bas">
        <button class={'pas-bas__second pas-bas__second--carre' + (voixParle ? ' pas-bas__second--on' : '')} onClick={basculerVoix} aria-pressed={voixParle} aria-label={voixParle ? 'Arrêter la voix' : sujetEcoute ? 'Réécouter' : 'Écouter'}><Icone nom={voixParle ? 'pause' : sujetEcoute ? 'rejouer' : 'son'} taille={24} /></button>
        <button class={'pas-bas__suite' + (tempsPasse || (sujetEcoute && !rythme) ? ' halo' : '')} onClick={avancer}>{i === total - 1 ? 'Amen, terminer' : 'Suivant'} <Icone nom={i === total - 1 ? 'verifie' : 'chevron'} taille={21} trait={2.8} /></button>
      </div>
    </div>
  );
}

// Le verset du jour, tel qu'écrit dans la fiche (texte et référence donnés tels quels).
function VersetBas({ v }) {
  return (
    <blockquote class="passage-cite">
      <p>« {v.texte} »</p>
      <span class="passage-cite__ref"><Icone nom="bible" taille={16} /> {v.reference}</span>
    </blockquote>
  );
}

// Fin de prière : la flamme bouge, « Amen ! », « Terminer ». Ce qu'on peut garder (le verset, la déclaration…) attend derrière un petit lien.
function FinPriere({ versetBas, refs = [], id, titre, sujets, fermer, suivant, finExtra, versAccueil, apresFin, partage, recommencer }) {
  const [garder, setGarder] = useState(false), [tousSujets, setTousSujets] = useState(false);
  const duJour = id === 'paul-' + numeroDuJour();
  const terminer = () => { if (versAccueil) revenirA('accueil'); else (apresFin || fermer)(); };
  if (!garder) return (
    <div class="prier-plein ps pas ps--fin" role="dialog" aria-modal="true" aria-label="Prière terminée">
      <div class="fin-amen">
        <span class="fin-amen__flamme"><FlammeJour taille={190} /></span>
        <h1>Amen !</h1>
        <p>{duJour ? "Ta prière d'aujourd'hui est terminée." : 'Ta prière est terminée.'}</p>
      </div>
      <button type="button" class="fin-amen__lien" onClick={() => setGarder(true)}>Garder le verset</button>
      {partage && <button type="button" class="fin-amen__lien" onClick={() => partager(partage)}>Partager cette prière</button>}
      <div class="pas-bas"><button type="button" class="pas-bas__suite" onClick={terminer}>Terminer</button></div>
    </div>);
  return (
    <div class="prier-plein ps pas ps--fin" role="dialog" aria-modal="true" aria-label="À garder de cette prière">
      <TetePas total={1} n={1} nom="À garder" sous={titre} retour={() => setGarder(false)} fermer={terminer} />
      <div class="ps-defile">
        {versetBas ? <><h2 class="ps-fin-verset-titre">Verset à garder en tête</h2><VersetBas v={versetBas} /></> : refs[0] && <><h2 class="ps-fin-verset-titre">Verset d'encouragement</h2><CarteCitation phrase reference={refs[0]} /></>}
        {finExtra}
        {suivant && <a class="ps-lien ps-lien--centre" href={suivant.lien} onClick={fermer}>Sujet suivant : {suivant.titre}</a>}
        <details class="ps-fin-plus"><summary>Si tu veux aller plus loin <Icone nom="chevron" taille={20} /></summary>
          <button class="ps-lien ps-lien--centre" onClick={recommencer}><Icone nom="rejouer" taille={18} /> Reprendre la prière</button>
          <ul class="ps-fin-sujets">
            {(tousSujets ? sujets : sujets.slice(0, 3)).map((x) => <li><span class="ps-fin-coche"><Icone nom="verifie" taille={14} /></span><span>{x.titre || court(x.texte, 64)}</span></li>)}
          </ul>
          {sujets.length > 3 && <button class="ps-fin-tous" onClick={() => setTousSujets(!tousSujets)}>{tousSujets ? 'Voir moins' : `Voir les ${sujets.length} sujets priés`}</button>}
          <div class="ps-fin-tuiles">
            <a href="#/priere/journal?nouveau=1" onClick={fermer}><img src="/assets/maquette/ic-journal.webp" alt="" /><b>Écrire mes notes ou un sujet</b></a>
            <a href="#/priere/journal" onClick={fermer}><Icone nom="grandir" taille={30} /><b>Noter une réponse de Dieu</b></a>
            <a href="#/evangeliser/temoignage" onClick={fermer}><Icone nom="trophee" taille={30} /><b>Partager un témoignage</b></a>
          </div>
          <PlusLoin titre={titre} id={id} fermer={fermer} />
        </details>
      </div>
    </div>
  );
}

function PlusLoin({ titre, id, fermer }) {
  const { enseignements, prieres } = suggerer(String(titre || '').replace(/^Prière\s*:\s*/, ''), { exclure: [id], max: 1 });
  const e = enseignements[0], p = prieres[0];
  return (
    <nav class="prier-plein__loin" aria-label="Pour aller plus loin">
      <p class="prier-plein__loin-titre">Pour aller plus loin</p>
      {e && <a href={'#/grandir/enseignement/' + e.id} onClick={fermer}><Icone nom="grandir" taille={20} /><span><b>{e.titre}</b><small>Un enseignement</small></span><Icone nom="chevron" taille={18} /></a>}
      {p && <a href={p.lien} onClick={fermer}><Icone nom="priere" taille={20} /><span><b>{p.titre}</b><small>Une autre prière</small></span><Icone nom="chevron" taille={18} /></a>}
      <a href="#/bible" onClick={fermer}><Icone nom="bible" taille={20} /><span><b>Lire la Bible</b><small>Ma lecture, la recherche</small></span><Icone nom="chevron" taille={18} /></a>
    </nav>
  );
}

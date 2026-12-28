import { suggerer } from '../../donnees/suggestions.js';
import { useEffect, useRef, useState } from 'preact/hooks';
import { faitsJour, cocherPas, pasDuJour } from '../../donnees/journee.js';
import { ficheDuJour, numeroDuJour } from '../../donnees/priereDuJour.js';
import { Icone, Embleme } from '../../composants/Icone.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { CarteCitation } from '../../composants/Verset.jsx';
import { lireReference } from '../../bible/references.js';
import { voix, lireAVoixHaute, arreterVoix } from '../../audio/voix.js';
import { useSignal } from '../../outils/signal.js';
import { aller } from '../../outils/routeur.js';
import { lienDisciple } from '../../donnees/suivi.js';
import { programmeActif, cocherPriereDuJour } from '../../donnees/programme.js';
import { noterPriere, noterSujetPrie } from '../../donnees/priere.js';
import { partager } from '../../outils/partage.js';
import { TetePas, Couverture } from '../../composants/Lecteur.jsx';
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
export function PrierPlein({ id, titre, sujets, rythme: rythme0, avecVoix: voix0, depart: depart0 = 0, fermer, suivant, partage, priereFinale, retour = "Revenir à l'enseignement",
  cle, appel, image = '/assets/priere/mains-levees.webp', surFin, surProgres, finExtra, versetBas }) {
  const cleP = 'priere:' + (cle || id);
  const total = sujets.length;
  const direct = rythme0 !== undefined, v = useSignal(voix);
  // Lu une seule fois à l'ouverture : changer de durée dans les cartes ne doit pas déplacer la pile.
  const [reprise] = useState(() => { const x = lireProgres(cleP); return !direct && x && x.i > 0 && x.i < total && x.total === total ? x : null; });
  const [phase, setPhase] = useState(direct ? 'prier' : 'cartes');
  const [rythme, setRythme] = useState(() => { if (direct) return rythme0; const n = lire('yeshaya:pause-priere', 60); return RYTHMES.some((r) => r.s === n) ? n : 60; });
  const [avecVoix, setAvecVoix] = useState(() => (direct ? !!voix0 : !!lire('yeshaya:voix-priere', false)));
  const [depart, setDepart] = useState(direct ? depart0 : 0);
  useConcentre();
  useRetourFerme(fermer);
  useEffect(() => () => arreterVoix(), []);

  if (phase === 'cartes') {
    const choisirR = (n) => { setRythme(n); garder('yeshaya:pause-priere', n); };
    const choisirV = (oui) => { setAvecVoix(oui); garder('yeshaya:voix-priere', oui); };
    // Un texte long se lit d'abord, seul sur son écran ; la couverture reste courte.
    const long = String(appel || '').length > 220;
    const lancer = (i) => { setDepart(i); setPhase(long && !i ? 'lire' : 'prier'); };
    return (
      <div class="prier-plein ps pas" role="dialog" aria-modal="true" aria-label={'Préparer la prière : ' + titre}>
        <TetePas total={1} n={-1} nom="Prière" sous={titre} retour={fermer} fermer={fermer} />
        <div class="pas-defile">
          <Couverture image={image} haut={`${total} sujet${total > 1 ? 's' : ''}, un à la fois`} titre={titre}
            principal={{ t: reprise ? 'Continuer' : 'Commencer', faire: () => lancer(reprise ? reprise.i : 0) }}
            petit={reprise && { t: 'Recommencer au début', faire: () => { effacerProgres(cleP); lancer(0); } }}>
            {appel && !long && <p class="couv__texte"><TexteRefs texte={appel} /></p>}
            <p class="couv__ou">Combien de temps pour chaque sujet ?</p>
            <div class="couv__choix" role="radiogroup" aria-label="Temps pour chaque sujet">
              {[[0, 'Libre', 'à mon rythme'], [60, '1 min', 'par sujet'], [120, '2 min', 'par sujet']].map(([n, t, d]) => <button type="button" role="radio" aria-checked={rythme === n || (n === 60 && ![0, 60, 120].includes(rythme))} onClick={() => choisirR(n)}><b>{t}</b><small>{d}</small></button>)}
            </div>
            <button type="button" class="couv__second" aria-pressed={avecVoix} onClick={() => choisirV(!avecVoix)}><Icone nom={avecVoix ? 'verifie' : 'son'} taille={20} /> {avecVoix ? 'La voix lit chaque sujet' : 'Faire lire par la voix'}</button>
            {reprise && <p class="couv__ou">Tu t'es arrêté au sujet {reprise.i + 1} sur {total}.</p>}
          </Couverture>
        </div>
      </div>
    );
  }
  if (phase === 'lire') {
    const dit = v.id === id + '-lire' && v.lecture, suite = () => { arreterVoix(); setPhase('prier'); };
    return (
      <div class="prier-plein ps pas" role="dialog" aria-modal="true" aria-label={'À lire : ' + titre}>
        <TetePas total={total + 1} n={0} nom="Lis d'abord" sous={titre} retour={() => { arreterVoix(); setPhase('cartes'); }} fermer={fermer} />
        <div class="ps-corps" data-defile><section class="ps-cadre ps-cadre--ouvert">{appel.split('\n').filter(Boolean).map((t) => <p><TexteRefs texte={t} /></p>)}</section></div>
        <div class="pas-bas">
          <button class={'pas-bas__second' + (dit ? ' pas-bas__second--on' : '')} onClick={() => (dit ? arreterVoix() : lireAVoixHaute(id + '-lire', [{ texte: appel }]))}><Icone nom={dit ? 'pause' : 'son'} taille={20} /> {dit ? 'Arrêter' : 'Écouter'}</button>
          <button class="pas-bas__suite" onClick={suite}>Suivant <Icone nom="chevron" taille={20} /></button>
        </div>
      </div>);
  }
  return <PrierSujets {...{ id, titre, sujets, rythme, avecVoix, fermer, suivant, partage, priereFinale, retour, cleP, depart, surFin, surProgres, finExtra, versetBas }} />;
}

// La phase de la prière (adoration, repentance…) : une pastille de couleur différente selon le temps, sans durée.
const sansDuree = (t) => String(t || '').replace(/\s*\(\s*\d+\s*(?:min|minutes?|h)[^)]*\)/gi, '').trim();
const PHASES = [[/remerci/i, 0], [/adorat/i, 1], [/repent|purific|pardon/i, 2], [/r[èe]gne|volont/i, 3], [/combat/i, 4], [/interc/i, 5], [/sceau|amen/i, 6]];
const couleurPhase = (t) => { const n = sansDuree(t).split('·').pop(); const f = PHASES.find(([r]) => r.test(n)); if (f) return f[1]; let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) % 7; return h; };
const PastillePhase = ({ phase }) => <span class={'ps-pastille ps-pastille--' + couleurPhase(phase)}>{sansDuree(phase)}</span>;
const fmt = (n) => { const m = Math.floor(n / 60), x = Math.floor(n % 60); return String(m).padStart(2, '0') + ':' + String(x).padStart(2, '0'); };
const court = (t, n = 46) => { const x = String(t || '').replace(/\s+/g, ' ').trim(); return x.length > n ? x.slice(0, n).replace(/\s+\S*$/, '') + '…' : x; };
const cleNote = (c) => 'yeshaya:note-priere:' + c;

// La séance : un sujet par écran, dans le même cadre que les leçons. « Écouter » le fait lire, « Suivant » passe au sujet d'après.
function PrierSujets({ id, titre, sujets, rythme, avecVoix, fermer, suivant, partage, priereFinale, retour, cleP, depart, surFin, surProgres, finExtra, versetBas }) {
  const [i, setI] = useState(depart);
  const [reste, setReste] = useState(() => (rythme ? (sujets[depart]?.duree ?? rythme) : rythme));
  const [enPause, setEnPause] = useState(false);
  const [voixOn, setVoixOn] = useState(avecVoix);
  const [ecoute, setEcoute] = useState(avecVoix);
  const [ouvertTexte, setOuvertTexte] = useState(false);
  const [onglet, setOnglet] = useState('texte'), [outils, setOutils] = useState(false);
  const [note, setNote] = useState(() => { try { return localStorage.getItem(cleNote(cleP)) || ''; } catch { return ''; } });
  const dejaNote = useRef(false), corps = useRef(null);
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
  useEffect(() => { if (ecoute && v.id === vid && v.termine) setEcoute(false); }, [v.termine, v.id]);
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
    if (reste <= 0) { avancer(); return; }
    const t = setTimeout(() => setReste(reste - 1), 1000);
    return () => clearTimeout(t);
  }, [reste, enPause, ecoute, i]);

  const aller = (n) => { arreterVoix(); setReste(rythme ? dureeDe(n) : rythme); setEcoute(voixOn && !enPause && n < total); setI(n); };
  const avancer = () => { if (!fini) { noterSujetPrie(); aller(i + 1); } };
  const reculer = () => { if (i > 0) aller(i - 1); };
  const jouerPause = () => {
    if (enPause) { setEnPause(false); if (voixOn) { setEcoute(true); lireSujet(); } }
    else { setEnPause(true); setEcoute(false); arreterVoix(); }
  };
  const basculerVoix = () => { garder('yeshaya:voix-priere', !voixOn); if (voixOn) { arreterVoix(); setEcoute(false); setVoixOn(false); } else { setVoixOn(true); if (!enPause) { setEcoute(true); lireSujet(); } } };

  const avant = (n) => sujets.slice(0, n).reduce((t, x) => t + (x.duree ?? rythme), 0);
  const ecoule = rythme ? avant(i) + (dRythme(i) - reste) : 0, duree = rythme ? avant(total) : 0;
  const phaseChange = s?.phase && (i === 0 || sujets[i - 1].phase !== s.phase);
  const voixEnCours = ecoute && v.id === vid && !v.muet;
  const garderNote = (t) => { setNote(t); try { localStorage.setItem(cleNote(cleP), t); } catch { /* stockage indisponible */ } };
  const RE_REF = /\b(?:[123]\s?)?[A-ZÉ][a-zéèêûôîïçà]+(?:\s[A-Za-zéèêûôîïç]+)?\s\d{1,3}[:.]\d{1,3}(?:[-–]\d{1,3})?/g;
  const refs = [...new Set(sujets.flatMap((x) => x.refs || (`${x.titre || ''} ${x.texte}`.match(RE_REF) || [])))].filter((r) => lireReference(r)).slice(0, versetBas ? 80 : 12);
  // Le verset affiché sous le sujet est celui du sujet en cours (sinon le premier de la prière).
  const refSujet = s ? ((`${s.titre || ''} ${s.texte}`.match(RE_REF) || []).find((r) => lireReference(r)) || refs[0]) : refs[0];

  if (fini) return <FinPriere {...{ versetBas, refs, id, titre, sujets, fermer, suivant, partage, priereFinale, retour, finExtra, total, recommencer: () => { setI(0); setReste(dRythme(0)); setEnPause(false); setEcoute(voixOn); dejaNote.current = false; } }} />;

  return (
    <div class="prier-plein ps pas" role="dialog" aria-modal="true" aria-label={'Prier : ' + titre}>
      <TetePas total={total} n={i} nom={`Sujet ${i + 1} sur ${total}`} sous={titre} retour={i ? reculer : fermer} fermer={fermer} />
      <div class="ps-ou">
        {s.phase ? <PastillePhase phase={s.phase} /> : <span />}
        {rythme > 0 && <button type="button" class="ps-chrono" onClick={jouerPause} aria-label={enPause ? 'Reprendre le temps' : 'Mettre le temps en pause'}><Icone nom={enPause ? 'lecture' : 'pause'} taille={18} /> <span class="ps-temps">{fmt(ecoule)}</span> / <span class="ps-temps--fin">{fmt(duree)}</span></button>}
      </div>

      {outils && <nav class="ps-onglets" role="tablist" aria-label="Contenu de la prière">
        {[['texte', 'bible', 'Texte'], ['versets', 'bible', 'Versets'], ['notes', 'note', 'Notes'], ['sujets', 'liste', 'Sujets']].map(([k, ic, l]) => (
          <button role="tab" aria-selected={onglet === k} onClick={() => setOnglet(k)}><Icone nom={ic} taille={20} /><span>{l}</span></button>))}
      </nav>}

      <div class="ps-corps" ref={corps} data-defile>
        {onglet === 'texte' && (
          <>
            {phaseChange && s.phaseTexte && <p class="ps-phase"><TexteRefs texte={s.phaseTexte} /></p>}
            <section class="ps-cadre ps-cadre--ouvert" key={i}>
              <span class="ps-cadre__guillemet" aria-hidden="true">“</span>
              <div class="ps-cadre__texte">
                {s.titre && <h2>{s.titre}</h2>}
                <p><TexteRefs texte={s.texte} /></p>
                {ouvertTexte && s.aide && <p class="ps-cadre__aide"><b>Comment prier ce temps ?</b> <TexteRefs texte={s.aide} /></p>}
              </div>
            </section>
            {s.aide && <button class="ps-lien ps-lien--doux" onClick={() => setOuvertTexte(!ouvertTexte)} aria-expanded={ouvertTexte}><Icone nom="ampoule" taille={18} /> {ouvertTexte ? "Fermer l'aide" : 'Comment prier ce temps ?'}</button>}
            {s.refs ? s.refs.filter((r) => lireReference(r)).map((r) => <CarteCitation reference={r} key={i + r} />) : refSujet && <CarteCitation reference={refSujet} key={refSujet} />}
            <p class="ps-consigne">{v.muet && v.id === vid ? "Ton téléphone n'a pas de voix : lis le texte à l'écran. " : ''}{enPause ? 'En pause.' : voixEnCours ? 'La voix lit le sujet…' : rythme ? 'Prie maintenant, avec tes mots.' : 'Prie avec tes mots, puis touche « Suivant ».'}</p>
            <div class="ps-liens">{!outils && <button class="ps-lien ps-lien--doux" onClick={() => setOutils(true)}><Icone nom="liste" taille={18} /> Notes et liste des sujets</button>}
              {partage && <button class="ps-lien ps-lien--doux" onClick={() => partager(partage)}><Icone nom="partager" taille={18} /> Partager</button>}</div>
          </>
        )}
        {onglet === 'versets' && (
          <section class="ps-liste">
            {refs.length ? refs.map((r) => <CarteCitation reference={r} />) : <p class="ps-vide">Aucun verset n'est cité dans cette prière.</p>}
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
              x.phase && (k === 0 || sujets[k - 1].phase !== x.phase) && <div class="ps-liste__phase"><PastillePhase phase={x.phase} /></div>,
              <button class={'ps-sujet' + (k === i ? ' ps-sujet--actif' : '') + (k < i ? ' ps-sujet--fait' : '')} onClick={() => { aller(k); setOnglet('texte'); }}>
                <span class="ps-sujet__num">{k < i ? <Icone nom="verifie" taille={16} /> : k + 1}</span><span>{x.titre || court(x.texte)}</span>
              </button>])}
          </section>
        )}
      </div>
      <div class="pas-bas">
        <button class={'pas-bas__second' + (voixOn ? ' pas-bas__second--on' : '')} onClick={basculerVoix} aria-pressed={voixOn}><Icone nom={voixOn ? 'pause' : 'son'} taille={20} /> {voixOn ? 'Arrêter' : 'Écouter'}</button>
        <button class="pas-bas__suite" onClick={avancer}>{i === total - 1 ? 'Amen, terminer' : 'Suivant'} <Icone nom={i === total - 1 ? 'verifie' : 'chevron'} taille={20} /></button>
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

// Fin de prière : une seule chose à faire (terminer). Le reste attend, replié, plus bas.
function FinPriere({ versetBas, refs = [], id, titre, sujets, fermer, suivant, partage, priereFinale, finExtra, recommencer }) {
  const [tousSujets, setTousSujets] = useState(false);
  useSignal(faitsJour); useSignal(ficheDuJour);
  // La prière du jour termine « Ma journée avec Dieu » : on le dit clairement, et le seul grand bouton ramène à l'accueil.
  const duJour = id === 'paul-' + numeroDuJour(), suivi = programmeActif(lienDisciple.valeur);   // suivi : son programme à lui est sur l'accueil
  const pas = pasDuJour().pas, finie = !suivi && duJour && pas.length > 0 && pas.every(([x]) => faitsJour.valeur.includes(x));
  const rentrer = () => { fermer(); if (finie || (suivi && duJour)) aller('accueil'); };
  return (
    <div class="prier-plein ps pas ps--fin" role="dialog" aria-modal="true" aria-label="Prière terminée">
      <TetePas total={1} n={1} nom="Terminé" sous={titre} retour={fermer} fermer={fermer} />
      <div class="ps-defile">
        <section class="ps-fin-carte">
          <Embleme carte class="ps-fin-carte__logo" width="66" height="66" />
          <div><b>{finie ? 'Ta journée avec Dieu est terminée.' : 'Ta prière est terminée !'}</b><small>{finie ? "C'est tout pour aujourd'hui. Va en paix, vis ce que tu as prié, et à demain !" : 'Reste dans la paix, vis ce que tu as prié et attends la réponse de Dieu avec foi.'}</small></div>
        </section>
        {priereFinale && <p class="ps-fin-priere"><em>{priereFinale}</em></p>}
        <button class="mq-bouton ps-fin-amen" onClick={rentrer}>{finie || (suivi && duJour) ? "Amen, revenir à l'accueil" : 'Amen, terminer'}</button>
        {!finie && !suivi && duJour && <SuiteJournee fermer={fermer} />}
        {suivant && <a class="ps-lien ps-lien--centre" href={suivant.lien} onClick={fermer}>Sujet suivant : {suivant.titre}</a>}
        {finExtra}
        {versetBas ? <><h2 class="ps-fin-verset-titre">Verset à garder en tête</h2><VersetBas v={versetBas} /></> : refs[0] && <><h2 class="ps-fin-verset-titre">Verset d'encouragement</h2><CarteCitation reference={refs[0]} /></>}
        {/* Tout le reste est facultatif : replié, pour que la fin soit une vraie fin. */}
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

// Après la prière : la suite de « Ma journée avec Dieu », s'il reste un pas à faire.
function SuiteJournee({ fermer }) {
  useSignal(faitsJour); useSignal(ficheDuJour);
  const suite = pasDuJour().pas.find(([id]) => !faitsJour.valeur.includes(id));
  if (!suite) return null;
  return <a class="carte ligne" href={suite[1]} onClick={(e) => { e.preventDefault(); cocherPas(suite[0]); fermer(); aller(suite[1].replace(/^#\//, '')); }}>
    <span class="ligne__icone"><Icone nom={suite[2]} /></span>
    <span class="ligne__corps"><span class="ligne__desc" style="display:block">Suite de ma journée</span><span class="ligne__titre">{suite[3]} : {suite[4]}</span></span>
    <Icone nom="chevron" taille={20} />
  </a>;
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

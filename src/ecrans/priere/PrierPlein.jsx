import { suggerer } from '../../donnees/suggestions.js';
import { useEffect, useRef, useState } from 'preact/hooks';
import { faitsJour, cocherPas, pasDuJour } from '../../donnees/journee.js';
import { ficheDuJour, numeroDuJour } from '../../donnees/priereDuJour.js';
import { Icone, NomLogo } from '../../composants/Icone.jsx';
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
import { PileCartes, useConcentre, lireProgres, garderProgres, effacerProgres } from '../../composants/PileCartes.jsx';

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

// Plein écran en deux temps :
// 1. une pile de cartes (reprendre ?, comment prier, durée, qui lit) ;
// 2. la prière seule, un sujet à la fois, avec un grand bouton Écouter.
// sujets = [{ titre?, texte, phase?, phaseTexte?, aide? }]
// rythme et avecVoix donnés d'avance (mode guidé) : on passe directement à la prière.
export function PrierPlein({ id, titre, sujets, rythme: rythme0, avecVoix: voix0, depart: depart0 = 0, fermer, suivant, partage, priereFinale, retour = "Revenir à l'enseignement",
  cle, appel, cartes = [], surFin, surProgres, finExtra, versetBas }) {
  const cleP = 'priere:' + (cle || id);
  const total = sujets.length;
  const direct = rythme0 !== undefined;
  // Lu une seule fois à l'ouverture : changer de durée dans les cartes ne doit pas déplacer la pile.
  const [reprise] = useState(() => { const x = lireProgres(cleP); return !direct && x && x.i > 0 && x.i < total && x.total === total ? x : null; });
  const [phase, setPhase] = useState(direct ? 'prier' : 'cartes');
  const [rythme, setRythme] = useState(() => { if (direct) return rythme0; const n = lire('yeshaya:pause-priere', 60); return RYTHMES.some((r) => r.s === n) ? n : 60; });
  const [avecVoix, setAvecVoix] = useState(() => (direct ? !!voix0 : !!lire('yeshaya:voix-priere', false)));
  const [depart, setDepart] = useState(direct ? depart0 : 0);
  // La durée et la voix déjà choisies sont gardées : on n'ose plus reposer la question, sauf si la personne veut changer.
  const [changer, setChanger] = useState(false);
  const dejaChoisi = (() => { try { return localStorage.getItem('yeshaya:pause-priere') !== null && !direct; } catch { return false; } })();
  const court = dejaChoisi && !changer;
  useConcentre();
  useEffect(() => () => arreterVoix(), []);

  if (phase === 'cartes') {
    const duree = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}`);
    const minutes = (r) => (r ? ` · environ ${duree(Math.max(1, Math.round((total * (r + 15)) / 60)))} en tout` : '');
    const choisirR = (n) => { setRythme(n); garder('yeshaya:pause-priere', n); };
    const choisirV = (oui) => { setAvecVoix(oui); garder('yeshaya:voix-priere', oui); };
    const lancer = (i) => { setDepart(i); setPhase('prier'); };
    return (
      <PileCartes etiquette={'Préparer la prière : ' + titre} fermer={fermer} terminer={() => lancer(0)} libelleFin="Commencer la prière" cartes={[
        reprise && { cle: 'reprise', icone: 'rejouer', titre: 'Tu avais commencé cette prière',
          texte: `Tu t'étais arrêté au sujet ${reprise.i + 1} sur ${total}. Veux-tu continuer là où tu t'es arrêté, ou recommencer depuis le début ?`,
          actions: [
            { t: 'Recommencer', faire: () => { effacerProgres(cleP); lancer(0); } },
            { t: 'Continuer', principal: true, faire: () => { if (reprise.rythme !== undefined) setRythme(reprise.rythme); if (reprise.avecVoix !== undefined) setAvecVoix(reprise.avecVoix); lancer(reprise.i); } },
          ] },
        { cle: 'comment', icone: 'priere', titre: titre,
          texte: (appel || `${total} sujet${total > 1 ? 's' : ''}. Un seul s'affiche à la fois, sur tout l'écran. Lis-le, puis prie avec tes propres mots.`) + (court ? ` Durée : ${(RYTHMES.find((x) => x.s === rythme) || RYTHMES[2]).t.toLowerCase()} par sujet.` : ''),
          ...(court ? { actions: [{ t: 'Changer la durée', faire: () => setChanger(true) }, { t: 'Prier', principal: true, faire: () => lancer(0) }] } : {}) },
        ...cartes,
        ...(court ? [] : [{ cle: 'rythme', icone: 'calendrier', titre: 'Combien de temps pour chaque sujet ?', texte: 'Le sujet suivant vient tout seul quand le temps est passé. Tu peux toujours mettre en pause.',
          choix: RYTHMES.map((r) => ({ v: r.s, t: r.t, d: r.d + minutes(r.s) })), valeur: rythme, choisir: choisirR },
        { cle: 'voix', icone: 'son', titre: 'Qui lit les sujets ?', texte: 'Si ton téléphone n\'a pas de voix, le texte défile quand même, à ton rythme.',
          choix: [{ v: false, t: 'Je lis moi-même', d: 'Silencieux, idéal en public', icone: 'bible' }, { v: true, t: 'La voix me les lit', d: 'La voix du téléphone lit chaque sujet', icone: 'son' }],
          valeur: avecVoix, choisir: choisirV }]),
      ]} />
    );
  }
  return <PrierSujets {...{ id, titre, sujets, rythme, avecVoix, fermer, suivant, partage, priereFinale, retour, cleP, depart, surFin, surProgres, finExtra, versetBas }} />;
}

// La phase de la prière (adoration, repentance…) : une pastille de couleur différente selon le temps, sans durée.
const sansDuree = (t) => String(t || '').replace(/\s*\(\s*\d+\s*(?:min|minutes?|h)[^)]*\)/gi, '').trim();
const PHASES = [[/remerci/i, 0], [/adorat/i, 1], [/repent|purific|pardon/i, 2], [/r[èe]gne|volont/i, 3], [/combat/i, 4], [/interc/i, 5], [/sceau|amen/i, 6]];
const couleurPhase = (t) => { const n = sansDuree(t).split('·').pop(); const f = PHASES.find(([r]) => r.test(n)); if (f) return f[1]; let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) % 7; return h; };
const PastillePhase = ({ phase }) => <span class={'ps-pastille ps-pastille--' + couleurPhase(phase)}>{sansDuree(phase)}</span>;
const fmt = (n) => { const m = Math.floor(n / 60), x = Math.floor(n % 60); return String(m).padStart(2, '0') + ':' + String(x).padStart(2, '0'); };
const VITESSES = [1, 1.5, 2];
const court = (t, n = 46) => { const x = String(t || '').replace(/\s+/g, ' ').trim(); return x.length > n ? x.slice(0, n).replace(/\s+\S*$/, '') + '…' : x; };
const cleNote = (c) => 'yeshaya:note-priere:' + c;

// La séance de prière, d'après la maquette : photo et titre, barre qu'on peut faire glisser (le texte suit),
// commandes, puis le texte dans son cadre (flèche pour tout voir), les versets, les notes et la liste des sujets.
function PrierSujets({ id, titre, sujets, rythme, avecVoix, fermer, suivant, partage, priereFinale, retour, cleP, depart, surFin, surProgres, finExtra, versetBas }) {
  const [i, setI] = useState(depart);
  const [reste, setReste] = useState(() => (rythme ? (sujets[depart]?.duree ?? rythme) : rythme));
  const [enPause, setEnPause] = useState(false);
  const [voixOn, setVoixOn] = useState(avecVoix);
  const [ecoute, setEcoute] = useState(avecVoix);
  const [aide, setAide] = useState(false);
  const [ouvertTexte, setOuvertTexte] = useState(false);
  const [onglet, setOnglet] = useState('texte');
  const [vitesse, setVitesse] = useState(1);
  const [note, setNote] = useState(() => { try { return localStorage.getItem(cleNote(cleP)) || ''; } catch { return ''; } });
  const dejaNote = useRef(false);
  const glisse = useRef(false);
  const v = useSignal(voix);
  const total = sujets.length, fini = i >= total, s = sujets[i];
  const dureeDe = (k) => sujets[k]?.duree ?? rythme;   // la nuit de prière donne un temps propre à chaque sujet
  const dRythme = (k) => (rythme ? dureeDe(k) : 0);
  const vid = id + '-plein';
  const lireSujet = () => lireAVoixHaute(vid, [{ texte: `${s.titre ? s.titre + '\n' : ''}${s.texte}` }]);

  // Nouveau sujet : la voix le lit (si choisie), puis le temps de prière commence. Le progrès est gardé.
  useEffect(() => {
    setAide(false); setOuvertTexte(false);
    if (fini) {
      arreterVoix();
      effacerProgres(cleP);
      if (!dejaNote.current) { dejaNote.current = true; cocherPas('priere'); if (id === 'paul-' + numeroDuJour()) cocherPriereDuJour(lienDisciple.valeur); surFin ? surFin() : noterPriere(id); }
      return;
    }
    if (i > 0) garderProgres(cleP, { i, total, rythme, avecVoix: voixOn });
    surProgres?.(i, total);
    if (voixOn && !glisse.current && !enPause) lireSujet();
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
    const t = setTimeout(() => setReste(reste - 1), 1000 / vitesse);
    return () => clearTimeout(t);
  }, [reste, enPause, ecoute, i, vitesse]);

  const aller = (n) => { arreterVoix(); setReste(rythme ? dureeDe(n) : rythme); setEcoute(voixOn && !enPause && n < total); setI(n); };
  const avancer = () => { if (!fini) { noterSujetPrie(); aller(i + 1); } };
  const reculer = () => { if (i > 0) aller(i - 1); };
  const repeter = () => { arreterVoix(); setReste(dRythme(i)); setEnPause(false); if (voixOn) { setEcoute(true); lireSujet(); } };
  const jouerPause = () => {
    if (enPause) { setEnPause(false); if (voixOn) { setEcoute(true); lireSujet(); } }
    else { setEnPause(true); setEcoute(false); arreterVoix(); }
  };
  const basculerVoix = () => { garder('yeshaya:voix-priere', !voixOn); if (voixOn) { arreterVoix(); setEcoute(false); setVoixOn(false); } else { setVoixOn(true); if (!enPause) { setEcoute(true); lireSujet(); } } };

  // La barre : position = numéro du sujet + part du temps déjà écoulé. La faire glisser change le sujet affiché, et le texte suit.
  const frac = rythme ? Math.min(1, Math.max(0, (dRythme(i) - reste) / dRythme(i))) : 0;
  const position = Math.min(total, i + (fini ? 0 : frac));
  const glisser = (e) => {
    glisse.current = true;
    const p = Number(e.currentTarget.value) / 1000, n = Math.min(total - 1, Math.floor(p)), f = p - n;
    if (n !== i) { arreterVoix(); setEcoute(false); }
    setI(n); setReste(rythme ? Math.max(1, Math.round(dureeDe(n) * (1 - f))) : rythme);
  };
  const lacher = () => { glisse.current = false; if (voixOn && !enPause && !fini) { setEcoute(true); lireSujet(); } };
  const avant = (n) => sujets.slice(0, n).reduce((t, x) => t + (x.duree ?? rythme), 0);
  const ecoule = rythme ? avant(i) + (dRythme(i) - reste) : 0, duree = rythme ? avant(total) : 0;
  const phaseChange = s?.phase && (i === 0 || sujets[i - 1].phase !== s.phase);
  const voixEnCours = ecoute && v.id === vid && !v.muet;
  const enSon = !enPause;
  const garderNote = (t) => { setNote(t); try { localStorage.setItem(cleNote(cleP), t); } catch { /* stockage indisponible */ } };
  const RE_REF = /\b(?:[123]\s?)?[A-ZÉ][a-zéèêûôîïçà]+(?:\s[A-Za-zéèêûôîïç]+)?\s\d{1,3}[:.]\d{1,3}(?:[-–]\d{1,3})?/g;
  const refs = [...new Set(sujets.flatMap((x) => x.refs || (`${x.titre || ''} ${x.texte}`.match(RE_REF) || [])))].filter((r) => lireReference(r)).slice(0, versetBas ? 80 : 12);
  // Le verset affiché sous le sujet est celui du sujet en cours (sinon le premier de la prière).
  const refSujet = s ? ((`${s.titre || ''} ${s.texte}`.match(RE_REF) || []).find((r) => lireReference(r)) || refs[0]) : refs[0];

  if (fini) return <FinPriere {...{ versetBas, refs, id, titre, sujets, fermer, suivant, partage, priereFinale, retour, finExtra, total, recommencer: () => { setI(0); setReste(dRythme(0)); setEnPause(false); setEcoute(voixOn); dejaNote.current = false; } }} />;

  return (
    <div class="prier-plein ps" role="dialog" aria-modal="true" aria-label={'Prier : ' + titre}>
      <header class="ps-tete">
        <button class="ps-btn" onClick={fermer} aria-label="Fermer"><Icone nom="retour" taille={24} /></button>
        <span class="ps-logo"><b><NomLogo /></b><small>L'ÉTERNEL EST SALUT</small></span>
        <button class={'ps-btn' + (voixOn ? ' ps-btn--on' : '')} onClick={basculerVoix} aria-pressed={voixOn} aria-label={voixOn ? 'Couper la voix' : 'Écouter la voix'}><Icone nom="son" taille={22} /></button>
        {partage ? <button class="ps-btn" onClick={() => partager(partage)} aria-label="Partager"><Icone nom="partager" taille={22} /></button> : <span class="ps-btn" />}
      </header>

      <section class="ps-hero">
        <img src="/assets/maquette/h-seance.webp" alt="" />
        <div class="ps-hero__texte">
          <span class="ps-chip"><Icone nom="priere" taille={18} /> Prière guidée</span>
          <h1>{titre}</h1>
          {s.phase ? <PastillePhase phase={s.phase} /> : <p>{`Sujet ${i + 1} sur ${total}`}</p>}
        </div>
        <div class="ps-lecteur">
          <div class="ps-barre">
            <span class="ps-temps">{rythme ? fmt(ecoule) : (i + 1) + '/' + total}</span>
            <input type="range" min="0" max={total * 1000} step="1" value={Math.round(position * 1000)} onInput={glisser} onChange={lacher} onPointerUp={lacher} onTouchEnd={lacher}
              aria-label="Avancer ou reculer dans la prière" style={{ '--pct': (position / total) * 100 + '%' }} />
            <span class="ps-temps ps-temps--fin">{rythme ? fmt(duree) : ''}</span>
          </div>
          <div class="ps-cmd">
            <button class="ps-cmd__petit" onClick={repeter}><Icone nom="rejouer" taille={26} /><small>Répéter</small></button>
            <button class="ps-cmd__aux" onClick={reculer} disabled={i === 0} aria-label="Sujet précédent"><Icone nom="sautprec" taille={26} /></button>
            <button class="ps-cmd__jouer" onClick={jouerPause} aria-label={enSon ? 'Pause' : 'Lecture'}><Icone nom={enSon ? 'pause' : 'lecture'} taille={34} /></button>
            <button class="ps-cmd__aux" onClick={avancer} aria-label={i === total - 1 ? 'Terminer' : 'Sujet suivant'}><Icone nom="sautsuiv" taille={26} /></button>
            <button class="ps-cmd__petit ps-cmd__vitesse" onClick={() => setVitesse(VITESSES[(VITESSES.indexOf(vitesse) + 1) % VITESSES.length])}><span>{String(vitesse).replace('.', ',')} ×</span><small>Vitesse</small></button>
          </div>
        </div>
      </section>

      <nav class="ps-onglets" role="tablist" aria-label="Contenu de la prière">
        {[['texte', 'bible', 'Texte de la prière'], ['versets', 'bible', 'Versets'], ['notes', 'note', 'Notes'], ['sujets', 'liste', 'Sujets']].map(([k, ic, l]) => (
          <button role="tab" aria-selected={onglet === k} onClick={() => setOnglet(k)}><Icone nom={ic} taille={20} /><span>{k === 'texte' ? 'Texte' : l}</span></button>))}
      </nav>

      <div class="ps-corps">
        {onglet === 'texte' && (
          <>
            {phaseChange && s.phaseTexte && <p class="ps-phase"><TexteRefs texte={s.phaseTexte} /></p>}
            <section class={'ps-cadre' + (ouvertTexte ? ' ps-cadre--ouvert' : '')} key={i}>
              <span class="ps-cadre__guillemet" aria-hidden="true">“</span>
              <div class="ps-cadre__texte">
                {s.titre && <h2>{s.titre}</h2>}
                <p><TexteRefs texte={s.texte} /></p>
                {ouvertTexte && s.aide && <p class="ps-cadre__aide"><b>Comment prier ce temps ?</b> <TexteRefs texte={s.aide} /></p>}
              </div>
              <button class="ps-cadre__fleche" onClick={() => setOuvertTexte(!ouvertTexte)} aria-expanded={ouvertTexte} aria-label={ouvertTexte ? 'Réduire le texte' : 'Voir tout le texte'}><Icone nom="chevron" taille={22} /></button>
            </section>
            {s.refs ? s.refs.filter((r) => lireReference(r)).map((r) => <CarteCitation reference={r} key={i + r} />) : refSujet && <CarteCitation reference={refSujet} key={refSujet} />}
            <a class="ps-sujets-bandeau" href="#/priere/journal?nouveau=1" onClick={fermer}>
              <Icone nom="priere" taille={30} />
              <span><b>Mes sujets de prière</b><small>Ajoute tes sujets pour cette prière.</small></span>
              <span class="ps-sujets-bandeau__btn"><Icone nom="ajouter" taille={18} /> Ajouter un sujet</span>
            </a>
            <p class="ps-consigne">{v.muet && v.id === vid ? "Ton téléphone n'a pas de voix : lis le texte à l'écran. " : ''}{enPause ? 'En pause.' : voixEnCours ? 'La voix lit le sujet…' : rythme ? 'Prie maintenant, avec tes mots.' : 'Prie avec tes mots, puis touche le bouton suivant.'}</p>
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
    <div class="prier-plein ps ps--fin" role="dialog" aria-modal="true" aria-label="Prière terminée">
      <header class="ps-tete">
        <button class="ps-btn" onClick={fermer} aria-label="Fermer"><Icone nom="retour" taille={24} /></button>
        <span class="ps-logo"><b><NomLogo /></b><small>L'ÉTERNEL EST SALUT</small></span>
        {partage ? <button class="ps-btn" onClick={() => partager(partage)} aria-label="Partager"><Icone nom="partager" taille={22} /></button> : <span class="ps-btn" />}
      </header>
      <div class="ps-defile">
        <section class="ps-hero ps-hero--fin">
          <img src="/assets/maquette/h-fin.webp" alt="" />
          <div class="ps-hero__texte">
            <span class="ps-chip"><Icone nom="priere" taille={18} /> Prière terminée</span>
            <h1>{titre}</h1>
            <p>Merci d'avoir pris ce temps devant Dieu.</p>
          </div>
        </section>
        <section class="ps-fin-carte">
          <span class="ps-fin-carte__ok"><Icone nom="verifie" taille={26} /></span>
          <div><b>{finie ? 'Ta journée avec Dieu est terminée.' : 'Ta prière est terminée !'}</b><small>{finie ? "C'est tout pour aujourd'hui. Va en paix, vis ce que tu as prié, et à demain !" : 'Reste dans la paix, vis ce que tu as prié et attends la réponse de Dieu avec foi.'}</small></div>
        </section>
        {priereFinale && <p class="ps-fin-priere"><em>{priereFinale}</em></p>}
        <button class="mq-bouton ps-fin-amen" onClick={rentrer}>{finie || (suivi && duJour) ? "Amen, revenir à l'accueil" : 'Amen, terminer'}</button>
        {!finie && !suivi && <SuiteJournee fermer={fermer} />}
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

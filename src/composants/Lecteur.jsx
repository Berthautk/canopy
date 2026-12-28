import { toChildArray } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icone, FlammeJour } from './Icone.jsx';
import { useConcentre, useRetourFerme, garderProgres, lireProgres, effacerProgres } from './PileCartes.jsx';
import { voix, lireAVoixHaute, pauseVoix, reprendreVoix, arreterVoix, vitesseVoix, VITESSES_VOIX, reprendreDepuisMemoire, positionVoix } from '../audio/voix.js';
import { useSignal } from '../outils/signal.js';
import { useVoixActive } from './Ecouter.jsx';
import { oublierOrdre } from '../outils/routeur.js';

// Où en est-on dans une leçon : l'étape atteinte et la voix (si elle lisait).
export function repriseLecture(id) {
  const p = lireProgres('lecture:' + id), v = positionVoix(id);
  return p?.etape >= 1 || p?.partie >= 2 || v ? { partie: p?.partie || 0, etape: p?.etape, voix: !!v, total: p?.total } : null;
}
export const oublierLecture = (id) => effacerProgres('lecture:' + id);

// La couverture : une photo, un titre, un grand bouton. La même avant une leçon et avant une veille.
export function Couverture({ image, haut, titre, sous, children, principal, second, petit }) {
  return (
    <section class="couv">
      <img class="couv__photo" src={image} alt="" />
      <div class="couv__corps">
        {haut && <p class="couv__haut">{haut}</p>}
        <h1>{titre}</h1>
        {sous && <p class="couv__sous">{sous}</p>}
        {children}
        <button type="button" class="mq-bouton couv__go" onClick={principal.faire}>{principal.t} <Icone nom="chevron" taille={20} /></button>
        {second && <button type="button" class="couv__second" onClick={second.faire}><Icone nom={second.icone || 'son'} taille={20} /> {second.t}</button>}
        {petit && <button type="button" class="couv__petit" onClick={petit.faire}>{petit.t}</button>}
      </div>
    </section>
  );
}

// Le cadre commun à toutes les leçons et à toutes les prières : l'avancement, « Retour », le nom de l'étape, la croix.
// « menu » (facultatif) : [[texte, icône, action]…], ouvert par le bouton rond placé à côté de la croix.
export function TetePas({ total, n, nom, sous, retour, fermer, etiquette = 'Fermer', menu }) {
  const [ouvert, setOuvert] = useState(false);
  return (
    <>
      <div class={'pas-traits' + (total > 24 ? ' pas-traits--barre' : '')} aria-hidden="true">
        {total > 24 ? <b><i style={{ width: ((n + 1) / total) * 100 + '%' }} /></b> : Array.from({ length: total }, (_, k) => <i class={k <= n ? 'on' : ''} />)}</div>
      <div class="pas-tete">
        <button type="button" class="pas-rond" onClick={retour} aria-label="Retour"><Icone nom="retour" taille={22} /></button>
        <span class="pas-tete__ou"><b>{nom}</b>{sous && <small>{sous}</small>}</span>
        {menu?.length > 0 && <button type="button" class="pas-rond" onClick={() => setOuvert(!ouvert)} aria-expanded={ouvert} aria-label="Plus d'options"><Icone nom="points" taille={22} /></button>}
        <button type="button" class="pas-rond" onClick={fermer} aria-label={etiquette}><Icone nom="fermer" taille={22} /></button>
        {ouvert && <>
          <div class="en-menu__fond" onClick={() => setOuvert(false)} />
          <div class="en-menu pas-menu" role="menu">{menu.map(([t, ic, f]) => <button type="button" role="menuitem" onClick={() => { setOuvert(false); f(); }}><Icone nom={ic} taille={20} /> {t}</button>)}</div>
        </>}
      </div>
    </>);
}

// Le temps de prière tourne autour de la flamme. On touche la flamme pour mettre le temps en pause, et encore pour reprendre.
// « part » : le temps déjà passé pour ce sujet, de 0 à 1. Sans temps choisi, l'anneau reste vide.
export function FlammeTemps({ part = 0, pause, basculer, children }) {
  const TOUR = 2 * Math.PI * 54, T = basculer ? 'button' : 'div';
  return (
    <div class="ps-flamme">
      <T class={'ps-flamme__rond' + (pause ? ' ps-flamme__rond--pause' : '')} {...(basculer ? { type: 'button', onClick: basculer, 'aria-label': pause ? 'Reprendre le temps' : 'Mettre le temps en pause' } : { 'aria-hidden': true })}>
        <svg viewBox="0 0 116 116" fill="none" stroke-width="5" aria-hidden="true"><circle cx="58" cy="58" r="54" stroke="rgba(var(--blanc-rgb), .22)" />
          {part > 0 && <circle class="ps-flamme__temps" cx="58" cy="58" r="54" stroke="var(--or-sur-prune)" stroke-linecap="round" stroke-dasharray={TOUR} stroke-dashoffset={TOUR * (1 - Math.min(1, part))} transform="rotate(-90 58 58)" />}</svg>
        <FlammeJour taille={66} />
        {pause && <i><Icone nom="lecture" taille={30} trait={2.6} /></i>}
      </T>
      <p class="ps-consigne" aria-live="polite">{children}</p>
    </div>);
}

// Une leçon, une étape par écran : « Suivant », « Retour », « Écouter », et la croix pour fermer.
// Un enfant qui porte data-partie (un point de la leçon) ou data-etape (le reste) commence un nouvel écran.
// Les enfants portent aussi data-voix (surlignage) : quand la voix passe à l'étape suivante, l'écran la suit.
const debuteEtape = (x) => x?.props && (x.props['data-partie'] || x.props['data-etape']);
export function LecteurConcentre({ id, titre, blocs, fermer, finir, libelleFin = "J'ai fini", depart = {}, nbParties, surPartie, surBas, priere, suivante, surEcran, motFin, finContenu, children }) {
  const corps = useRef(null), v = useSignal(voix), actif = v.id === id;
  const etapes = [];
  toChildArray(children).forEach((x) => { if (!etapes.length || debuteEtape(x)) etapes.push([x]); else etapes[etapes.length - 1].push(x); });
  const partieDe = (k) => +(etapes[k]?.[0]?.props?.['data-partie'] || 0), nomDe = (k) => (k === 0 && !debuteEtape(etapes[0]?.[0]) ? 'Pour commencer' : partieDe(k) ? `Point ${partieDe(k)} sur ${nbParties}` : etapes[k]?.[0]?.props?.['data-etape'] || '');
  const total = etapes.length + 1, fin = total - 1, bornee = (k) => Math.max(0, Math.min(fin, k));   // le dernier écran est la fin
  const [n, setN] = useState(() => bornee(depart.depuisDebut ? 0 : depart.etape ?? Math.max(0, etapes.findIndex((_, k) => depart.partie && partieDe(k) === depart.partie))));
  const [vitesse, setVitesse] = useState(false);
  const ici = useRef(n); ici.current = n;
  useConcentre();
  useRetourFerme(fermer);

  // Les passages lus à voix haute sur un écran, et l'écran où se trouve un passage.
  const passages = (k) => [...(corps.current?.querySelectorAll(`[data-ecran="${k}"] [data-voix]`) || [])].map((el) => +el.dataset.voix);
  const ecranDe = (i) => { const el = corps.current?.querySelector(`[data-voix="${i}"]`)?.closest('[data-ecran]'); return el ? +el.dataset.ecran : -1; };

  useEffect(() => {
    if (depart.voix) setTimeout(() => {
      const p = positionVoix(id), l = passages(ici.current);
      if (depart.depuisDebut || (!p && !l.length)) lireAVoixHaute(id, blocs);
      else if (p && (depart.etape == null || ecranDe(p.index) === ici.current)) reprendreDepuisMemoire(id, blocs);
      else lireAVoixHaute(id, blocs, l[0] ?? 0);
    }, 250);
    return () => { if (voix.valeur.id === id) arreterVoix(); };
  }, []);

  // Chaque écran atteint est retenu : on revient toujours là où l'on s'était arrêté.
  useEffect(() => {
    const c = corps.current; if (c) c.scrollTop = 0;
    if (n >= 1 && n < fin) garderProgres('lecture:' + id, { etape: n, partie: partieDe(n) || lireProgres('lecture:' + id)?.partie || 0, total: nbParties });
    surEcran?.(n, n === fin);
    if (partieDe(n)) surPartie?.(partieDe(n), n / fin);
    if (n > 0 && !partieDe(n) && etapes.some((_, k) => k < n && partieDe(k))) surBas?.();
  }, [n]);

  // La voix arrive à un passage d'un autre écran : on tourne la page avec elle.
  useEffect(() => {
    if (!actif || !v.lecture) return;
    const k = ecranDe(v.index); if (k >= 0 && k !== ici.current) setN(k);
  }, [v.index, v.lecture, actif]);

  const aller = (k) => {
    const cible = bornee(k), l = passages(cible);
    if (actif) { if (v.lecture && l.length) lireAVoixHaute(id, blocs, l[0]); else if (v.lecture) pauseVoix(); }
    setN(cible);
  };
  // « Revoir le point 3 », depuis les questions.
  useEffect(() => {
    const f = (e) => { const k = etapes.findIndex((_, i) => partieDe(i) === +e.detail); if (k >= 0) aller(k); };
    addEventListener('yeshaya:revoir', f); return () => removeEventListener('yeshaya:revoir', f);
  });
  // « Passer les questions » : aller directement à un écran, par son nom.
  useEffect(() => {
    const f = (e) => { const k = etapes.findIndex((_, i) => nomDe(i) === e.detail); if (k >= 0) aller(k); };
    addEventListener('yeshaya:etape', f); return () => removeEventListener('yeshaya:etape', f);
  });
  const enLecture = actif && v.lecture;
  const ecouter = () => {
    if (enLecture) { pauseVoix(); return; }
    const l = passages(n), p = positionVoix(id);
    if (actif && l.includes(v.index)) reprendreVoix();
    else if (p && l.includes(p.index)) reprendreDepuisMemoire(id, blocs);
    else if (l.length) lireAVoixHaute(id, blocs, l[0]);
  };
  const aLire = blocs.length > 0 && n < fin && !!etapes[n]?.length && !/^(As-tu|Ma décision|Question )/.test(etapes[n][0]?.props?.['data-etape'] || '');

  return (
    <div class="lecteur pas" role="dialog" aria-modal="true" aria-label={'Lecture : ' + titre}>
      <TetePas total={total} n={n} nom={n === fin ? 'Terminé' : nomDe(n)} sous={titre} retour={() => (n ? aller(n - 1) : fermer())} fermer={fermer} etiquette="Fermer la lecture" />

      <div class="lecteur__corps" ref={corps} data-defile>
        {etapes.map((l, k) => <div class="pas-ecran" data-ecran={k} hidden={k !== n} key={k}>{l}</div>)}
        <div class="pas-ecran" data-ecran={fin} hidden={n !== fin}>
          <div class="lecteur__fin">
            <span class="lecteur__fin-icone"><Icone nom={priere ? 'priere' : 'verifie'} taille={34} /></span>
            <h2>{motFin || "L'enseignement est terminé !"}</h2>
            <p>{priere ? "Ce que tu viens d'apprendre peut devenir ta prière. Tu peux aussi t'arrêter ici." : 'Garde un seul point de cette leçon, et vis-le aujourd\'hui.'}</p>
            {finContenu}
            {priere && <button class="mq-bouton couv__go" onClick={priere.ouvrir}>Prier maintenant</button>}
            <button class={priere ? 'couv__second' : 'mq-bouton couv__go'} onClick={finir}>{libelleFin}</button>
            {suivante && <a class="couv__petit" href={suivante.lien} onClick={finir}>Leçon suivante : {suivante.titre}</a>}
          </div>
        </div>
      </div>

      {n < fin && <>
        {actif && v.muet && <p class="lecteur__info">Ce téléphone n'a pas de voix : le texte se colore à ton rythme de lecture.</p>}
        {vitesse && enLecture && (
          <div class="lecteur__vitesses" role="group" aria-label="Vitesse de la voix">
            {VITESSES_VOIX.map((x) => <button aria-pressed={v.vitesse === x} onClick={() => vitesseVoix(x)}>{String(x).replace('.', ',')}×</button>)}
          </div>)}
        <div class="pas-bas">
          {aLire && <button class={'pas-bas__second' + (enLecture ? ' pas-bas__second--on' : '')} onClick={ecouter}><Icone nom={enLecture ? 'pause' : 'son'} taille={20} /> {enLecture ? 'Pause' : 'Écouter'}</button>}
          {enLecture && <button class="pas-bas__vitesse" onClick={() => setVitesse(!vitesse)} aria-pressed={vitesse} aria-label="Vitesse de la voix">{String(v.vitesse || 1).replace('.', ',')}×</button>}
          <button class="pas-bas__suite" onClick={() => aller(n + 1)}>Suivant <Icone nom="chevron" taille={20} /></button>
        </div>
      </>}
    </div>
  );
}

// Toute leçon qui n'est pas dans les niveaux (méditation, leçon du jour, chemin du salut, articles…) : même couverture, même lecture.
// etapes = [{ nom, blocs: [{ lire: { texte } | { reference }, rendu: (attributs) => … }], libre: … }] ; « libre » n'est pas lu par la voix.
export function LeconEnEtapes({ id, image, haut, titre, sous, resume, etapes, priere, suivante, finir, surEcran, motFin, finContenu, libelleFin = 'Terminer', direct, reprend, ecouter, fait, autre, reserve, children }) {
  const va = useVoixActive(id), r = repriseLecture(id);
  const [lecture, setLecture] = useState(() => (direct != null ? { etape: (reprend && r?.etape) || direct } : null));
  useEffect(() => { if (ecouter) { oublierOrdre('ecouter'); setLecture(r ? { etape: r.voix ? undefined : r.etape, voix: true } : { voix: true, depuisDebut: true }); } }, []);
  const blocs = [], liste = etapes.filter(Boolean).map((e) => ({ ...e, blocs: (e.blocs || []).map((b) => (b.lire ? { ...b, i: blocs.push(b.lire) - 1 } : b)) }));
  const n = r ? Math.min(r.etape || 0, liste.length - 1) : 0;
  const clore = () => { oublierLecture(id); setLecture(null); scrollTo(0, 0); };
  return (
    <div class="page lecon-etapes">
      <Couverture image={image} haut={haut} titre={titre} sous={sous || `${liste.length} étapes, une à la fois`}
        principal={{ t: r ? 'Continuer' : fait ? 'Relire' : 'Commencer', faire: () => setLecture(r ? { etape: r.etape || 0 } : { depuisDebut: true }) }}
        second={autre || { t: r?.voix ? "Reprendre l'écoute" : 'Écouter', faire: () => setLecture(r ? { etape: r.voix ? undefined : r.etape, voix: true } : { voix: true, depuisDebut: true }) }}
        petit={r && { t: 'Recommencer au début', faire: () => { oublierLecture(id); setLecture({ depuisDebut: true }); } }}>
        {resume && <p class="couv__texte">{resume}</p>}
        {r && <p class="couv__ou">Tu t'es arrêté à l'étape {n + 1} sur {liste.length}.</p>}
        {fait && !r && <p class="couv__ou"><Icone nom="verifie" taille={18} /> {fait === true ? 'Déjà lu' : fait}</p>}
      </Couverture>
      {children}
      {lecture && <LecteurConcentre id={id} titre={titre} blocs={blocs} depart={lecture} fermer={() => setLecture(null)} surEcran={surEcran} motFin={motFin} finContenu={finContenu}
        finir={() => { clore(); finir?.(); }} libelleFin={libelleFin} suivante={suivante} priere={priere && { ouvrir: () => { clore(); priere(); } }}>
        {liste.map((e) => (
          <section data-etape={e.nom} class="section-ens pas-lecon">
            {e.titre !== false && <h2 class="phase__titre">{e.titre || e.nom}</h2>}
            {e.blocs.map((b) => b.rendu(b.i == null ? {} : va(b.i)))}
            {e.libre}
          </section>))}
      </LecteurConcentre>}
      {reserve}
    </div>);
}

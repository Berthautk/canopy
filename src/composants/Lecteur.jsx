import { toChildArray } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Icone, FlammeJour } from './Icone.jsx';
import { useConcentre, useRetourFerme, garderProgres, lireProgres, effacerProgres } from './PileCartes.jsx';
import { voix, lireAVoixHaute, pauseVoix, reprendreVoix, arreterVoix, sauterVoix, vitesseVoix, VITESSES_VOIX, reprendreDepuisMemoire, positionVoix, oublierPosition } from '../audio/voix.js';
import { useSignal } from '../outils/signal.js';
import { useVoixActive } from './Ecouter.jsx';
import { oublierOrdre, quitterVers, remplacerPlein } from '../outils/routeur.js';
import { sansPoint } from '../outils/typographie.js';
import { reglages, modifierReglages } from '../donnees/reglages.js';

// Où en est-on dans une leçon commencée et pas finie : la page atteinte. Finie, il n'en reste rien : elle se rouvre au début.
export function repriseLecture(id) {
  const p = lireProgres('lecture:' + id);
  return p?.etape >= 1 || p?.partie >= 2 ? { partie: p.partie || 0, etape: p.etape, total: p.total, pages: p.pages } : null;
}
// Dans un enseignement, une page est un point entier (« pages » note cette numérotation : le nombre de pages).
// Une place gardée avant ce changement comptait autrement : on rouvre au début du même point.
export const departDe = (r) => (!r ? { depuisDebut: true } : r.pages ? { etape: r.etape } : r.partie ? { partie: r.partie } : { depuisDebut: true });
export const ouEnEst = (r, nb) => (r.pages ? ` à la page ${Math.min(r.etape + 1, r.pages)} sur ${r.pages}` : r.partie ? ` au point ${r.partie} sur ${nb}` : ' au début');
export const oublierLecture = (id) => { effacerProgres('lecture:' + id); oublierPosition(id); };

// La couverture : une photo, un titre, un grand bouton. La même avant une leçon et avant une veille.
export function Couverture({ image, haut, titre, sous, children, principal, second, petit }) {
  return (
    <section class="couv">
      <img class="couv__photo" src={image} alt="" />
      <div class="couv__corps">
        {haut && <p class="couv__haut">{haut}</p>}
        <h1>{sansPoint(titre)}</h1>
        {sous && <p class="couv__sous">{sous}</p>}
        {children}
        <button type="button" class="mq-bouton couv__go" onClick={principal.faire}>{principal.t} <Icone nom="chevron" taille={20} /></button>
        {second && <button type="button" class="couv__second" onClick={second.faire}><Icone nom={second.icone || 'son'} taille={20} /> {second.t}</button>}
        {petit && <button type="button" class="couv__petit" onClick={petit.faire}>{petit.t}</button>}
      </div>
    </section>
  );
}

// Le cadre commun à toutes les leçons et à toutes les prières : l'avancement, « Retour », le titre (toujours le même), la croix.
// Peu de pages : un trait par page ; au-delà de dix, une seule barre continue.
// « menu » (facultatif) : [[texte, icône, action]…], ouvert par le bouton rond placé à côté de la croix.
// « compte » (facultatif) : la page de lecture d'une leçon. Un trait par page, toujours, et « Page 3 sur 14 » à la place du titre.
// « pages » (facultatif) : les noms des pages ; on touche le titre pour avancer ou reculer d'un coup, « allerA » ouvre la page choisie.
export function TetePas({ total, n, nom, sous, retour, fermer, etiquette = 'Fermer', menu, pages, allerA, compte }) {
  const [ouvert, setOuvert] = useState('');
  const barre = total > 10 && !compte;
  return (
    <>
      <div class={'pas-traits' + (barre ? ' pas-traits--barre' : '') + (total > 24 ? ' pas-traits--serres' : '')} role="img" aria-label={`Page ${n + 1} sur ${total}`}>
        {barre ? <b><i style={{ width: ((n + 1) / total) * 100 + '%' }} /></b> : Array.from({ length: total }, (_, k) => <i class={k <= n ? 'on' : ''} />)}</div>
      <div class="pas-tete">
        <button type="button" class="pas-rond" onClick={retour} aria-label="Retour"><Icone nom="retour" taille={22} /></button>
        {compte ? <button type="button" class="pas-tete__ou" onClick={() => setOuvert(ouvert ? '' : 'pages')} aria-expanded={ouvert === 'pages'} aria-label={`Page ${n + 1} sur ${total}. Toutes les pages`}><b>Page {n + 1} sur {total}</b></button>
          : pages ? <button type="button" class="pas-tete__ou" onClick={() => setOuvert(ouvert ? '' : 'pages')} aria-expanded={ouvert === 'pages'} aria-label={sansPoint(nom) + '. Toutes les pages'}><b>{sansPoint(nom)}</b></button>
          : <span class="pas-tete__ou"><b>{sansPoint(nom)}</b>{sous && <small>{sansPoint(sous)}</small>}</span>}
        {menu?.length > 0 && <button type="button" class="pas-rond" onClick={() => setOuvert(ouvert ? '' : 'menu')} aria-expanded={ouvert === 'menu'} aria-label="Plus d'options"><Icone nom="points" taille={22} /></button>}
        <button type="button" class="pas-rond" onClick={fermer} aria-label={etiquette}><Icone nom="fermer" taille={22} /></button>
        {ouvert && <>
          <div class="en-menu__fond" onClick={() => setOuvert('')} />
          {ouvert === 'menu' ? <div class="en-menu pas-menu" role="menu">{menu.map(([t, ic, f]) => <button type="button" role="menuitem" onClick={() => { setOuvert(''); f(); }}><Icone nom={ic} taille={20} /> {t}</button>)}</div>
            : <div class="en-menu pas-menu pas-pages" role="menu" aria-label="Toutes les pages">{pages().map(([pg, t], k, l) => <button type="button" role="menuitem" aria-current={pg <= n && !(l[k + 1]?.[0] <= n) ? 'page' : undefined} onClick={() => { setOuvert(''); allerA(pg); }}><i>{k + 1}</i> <span>{t}</span></button>)}</div>}
        </>}
      </div>
    </>);
}

// Le temps de prière tourne autour de la flamme. On touche la flamme pour mettre le temps en pause, et encore pour reprendre.
// « part » : le temps déjà passé pour ce sujet, de 0 à 1. Sans temps choisi, l'anneau reste vide.
// « finie » : le temps du sujet est passé, la flamme s'illumine et on attend « Suivant ».
// Un texte long : la flamme se fait petite pour lui laisser la place ; s'il reste trop long, il défile. Le texte ne touche jamais la flamme.
export function FlammeTemps({ part = 0, pause, finie, basculer, children }) {
  const moi = useRef(null);
  useEffect(() => {
    const el = moi.current, zone = el?.previousElementSibling; if (!zone || typeof ResizeObserver === 'undefined') return;
    const mesurer = () => { el.classList.remove('ps-flamme--petite'); if (zone.scrollHeight > zone.clientHeight + 1) el.classList.add('ps-flamme--petite'); };
    const r = new ResizeObserver(mesurer), suivre = () => { r.disconnect(); r.observe(zone); [...zone.children].forEach((x) => r.observe(x)); mesurer(); }, m = new MutationObserver(suivre);
    m.observe(zone, { childList: true }); suivre();
    return () => { r.disconnect(); m.disconnect(); };
  }, []);
  const TOUR = 2 * Math.PI * 54, T = basculer ? 'button' : 'div';
  return (
    <div class="ps-flamme" ref={moi}>
      <T class={'ps-flamme__rond' + (pause ? ' ps-flamme__rond--pause' : '') + (finie ? ' ps-flamme__rond--finie' : '') + (pause ? '' : ' ps-flamme__rond--vive')} {...(basculer ? { type: 'button', onClick: basculer, 'aria-label': pause ? 'Reprendre le temps' : 'Mettre le temps en pause' } : { 'aria-hidden': true })}>
        <svg viewBox="0 0 116 116" fill="none" stroke-width="5" aria-hidden="true"><circle cx="58" cy="58" r="54" stroke="rgba(var(--blanc-rgb), .22)" />
          {part > 0 && <circle class="ps-flamme__temps" cx="58" cy="58" r="54" stroke="var(--or-sur-prune)" stroke-linecap="round" stroke-dasharray={TOUR} stroke-dashoffset={TOUR * (1 - Math.min(1, part))} transform="rotate(-90 58 58)" />}</svg>
        <FlammeJour taille={66} />
        {pause && <i><Icone nom="lecture" taille={30} trait={2.6} /></i>}
      </T>
      <p class="ps-consigne" aria-live="polite">{children}</p>
    </div>);
}

// Une page de lecture : le titre en grand, puis une grande carte qui descend jusqu'aux boutons et qui défile.
// attrs : data-partie ou data-etape ; dit : les attributs de la voix pour le titre.
export const pageLecon = ({ attrs, titre, dit, classe = '', corps }) => (
  <section class={'pl' + (classe && ' ' + classe)} {...attrs}>
    {titre && <h2 class="pl-titre" {...dit}>{sansPoint(titre)}</h2>}
    <div class="pl-carte" data-defile>{corps}</div>
  </section>);

// Une leçon, une étape par écran : « Suivant », « Retour », « Écouter », et la croix pour fermer.
// Un enfant qui porte data-partie (un point de la leçon) ou data-etape (le reste) commence un nouvel écran.
// Les enfants portent aussi data-voix : la voix lit les passages de la page ouverte, puis elle s'arrête. Elle ne tourne jamais la page.
// surFin : appelé une fois, quand la dernière page s'ouvre (la leçon est notée comme lue). finir : on quitte la leçon finie. fermer : on s'arrête au milieu.
const debuteEtape = (x) => x?.props && (x.props['data-partie'] || x.props['data-etape']);
// ecranFin : un écran entier à la place de la dernière page (« Enseignement terminé »). fines : un enseignement, une page par point.
// Lecture continue (réglage gardé sur le téléphone, éteint au départ) : quand la voix a fini la page, la page tourne et la voix lit la suivante. continu={false} : jamais ici (la prière).
export function LecteurConcentre({ id, titre, titreCourt, blocs, fermer, finir, libelleFin = "J'ai fini", depart = {}, nbParties, surPartie, surBas, priere, suivante, surEcran, surFin, motFin, finContenu, ecranFin, fines, continu = true, children }) {
  const enContinu = !!useSignal(reglages).lectureContinue && continu;
  const corps = useRef(null), v = useSignal(voix), actif = v.id === id;
  const etapes = [];
  toChildArray(children).forEach((x) => { if (!etapes.length || debuteEtape(x)) etapes.push([x]); else etapes[etapes.length - 1].push(x); });
  const partieDe = (k) => +(etapes[k]?.[0]?.props?.['data-partie'] || 0), nomDe = (k) => (k === 0 && !debuteEtape(etapes[0]?.[0]) ? 'Pour commencer' : partieDe(k) ? `Point ${partieDe(k)} sur ${nbParties}` : etapes[k]?.[0]?.props?.['data-etape'] || '');
  const total = etapes.length + 1, fin = total - 1, bornee = (k) => Math.max(0, Math.min(fin, k));   // le dernier écran est la fin
  const [n, setN] = useState(() => bornee(depart.depuisDebut ? 0 : depart.etape ?? Math.max(0, etapes.findIndex((_, k) => depart.partie && partieDe(k) === depart.partie))));
  const [vitesse, setVitesse] = useState(false), [seLit, setSeLit] = useState(false), [lancee, setLancee] = useState(!!depart.voix);   // lancee : la voix a été lancée, on montre « Lecture continue »
  const attend = !!etapes[n]?.[0]?.props?.['data-attend'];   // la page pose une question : on avance en choisissant une réponse, jamais tout seul
  // Les réponses sont plus bas que l'écran (petit téléphone, texte « Très grande ») : un bouton « Répondre » y conduit.
  const [plusBas, setPlusBas] = useState(false), choixIci = () => corps.current?.querySelector(`[data-ecran="${n}"] .sal-choix`);
  useEffect(() => {
    const c = attend && choixIci(); if (!c || typeof IntersectionObserver === 'undefined') { setPlusBas(false); return; }
    const o = new IntersectionObserver(([x]) => setPlusBas(x.intersectionRatio < .5 && x.boundingClientRect.top > innerHeight * .3), { threshold: [0, .5] });
    o.observe(c); return () => o.disconnect();
  }, [n, attend]);
  const ici = useRef(n); ici.current = n;
  const suite = useRef(!!depart.voix), aLancer = useRef(!!depart.voix), finie = useRef(false);   // suite : la personne a lancé l'écoute, la page suivante se lira après « Suivant »
  const sortir = () => (ici.current === fin ? finir : fermer)();
  useConcentre();
  useRetourFerme(sortir);

  // Les passages d'une page. Un passage sans place à l'écran (un petit intitulé) est lu avec celui qui le précède.
  const passages = (k) => {
    const numeros = (l) => [...new Set([...l].map((el) => +el.dataset.voix))], tous = new Set(numeros(corps.current?.querySelectorAll('[data-voix]') || []));
    const l = numeros(corps.current?.querySelectorAll(`[data-ecran="${k}"] [data-voix]`) || []).flatMap((i) => { const g = [i]; while (i + 1 < blocs.length && !tous.has(i + 1)) g.push(++i); return g; });
    return k === 0 && l.length && !tous.has(0) ? [0, ...l] : l;
  };
  const lirePage = () => { const l = passages(ici.current), p = positionVoix(id); if (!l.length) return; if (p && l.includes(p.index)) reprendreDepuisMemoire(id, blocs, l); else lireAVoixHaute(id, blocs, l[0], 0, l); };
  useEffect(() => () => { if (voix.valeur.id === id) arreterVoix(); }, []);

  // Chaque écran atteint est retenu : on revient toujours là où l'on s'était arrêté. À la dernière page, la leçon est finie : plus rien à reprendre.
  useEffect(() => {
    const c = corps.current; if (c) { c.scrollTop = 0; c.querySelectorAll('.pl-carte').forEach((x) => { x.scrollTop = 0; }); }
    setSeLit(passages(n).length > 0);
    if (n === fin && !finie.current) { finie.current = true; oublierLecture(id); surFin?.(); }
    if (n >= 1 && n < fin && !finie.current) garderProgres('lecture:' + id, { etape: n, pages: fines ? fin : undefined, partie: partieDe(n) || lireProgres('lecture:' + id)?.partie || 0, total: nbParties });
    surEcran?.(n, n === fin);
    if (partieDe(n)) surPartie?.(partieDe(n), n / fin);
    else if (n >= 2 && n < fin && !etapes.some((_, k) => k < n && partieDe(k))) surPartie?.(1, n / fin);   // arrêtée dans les premières pages : l'accueil propose quand même de la reprendre
    if (n > 0 && !partieDe(n) && etapes.some((_, k) => k < n && partieDe(k))) surBas?.();
    if (!aLancer.current) return;
    aLancer.current = false; const t = setTimeout(lirePage, 200); return () => clearTimeout(t);
  }, [n]);

  // Un titre long, un petit téléphone, un texte « Très grande » : si la carte n'a plus assez de place, le titre défile avec elle.
  useLayoutEffect(() => {
    const c = corps.current; if (!c) return;
    const mesurer = () => { c.classList.remove('lecteur__corps--tout'); const x = c.querySelector(`[data-ecran="${n}"] .pl-carte`); if (!x || x.clientHeight < Math.min(330, innerHeight * .46)) c.classList.add('lecteur__corps--tout'); };
    mesurer(); addEventListener('resize', mesurer); return () => removeEventListener('resize', mesurer);
  }, [n]);

  // La voix et la page avancent toujours ensemble. Changer de page arrête la voix ; elle lit la nouvelle page après « Suivant » si l'écoute était lancée,
  // et aussi en revenant en arrière si elle était en train de lire.
  const aller = (k, avance) => {
    const cible = bornee(k), parlait = voix.valeur.id === id && voix.valeur.lecture;
    if (voix.valeur.id === id) arreterVoix(); if (cible === n) return;
    oublierPosition(id); aLancer.current = (!!avance && suite.current) || parlait; setLancee(aLancer.current); setVitesse(false); setN(cible);
  };
  // « Revoir le point 3 », depuis les questions.
  useEffect(() => {
    const f = (e) => { const k = etapes.findIndex((_, i) => partieDe(i) === +e.detail); if (k >= 0) aller(k); };
    addEventListener('yeshaya:revoir', f); return () => removeEventListener('yeshaya:revoir', f);
  });
  // « Passer les questions » : aller directement à un écran, par son nom.
  useEffect(() => {
    const f = (e) => { const k = etapes.findIndex((_, i) => nomDe(i) === e.detail); if (k >= 0) aller(k, true); };
    addEventListener('yeshaya:etape', f); return () => removeEventListener('yeshaya:etape', f);
  });
  const enLecture = actif && v.lecture, ecoutee = actif && v.termine;
  const ecouter = () => {
    if (enLecture) { suite.current = false; pauseVoix(); return; }
    suite.current = true; setLancee(true);
    if (actif && !v.termine) reprendreVoix(); else lirePage();
  };
  // Lecture continue : la page est lue, on tourne. Une page sans rien à lire (des questions à cocher) est passée ; tout s'arrête sur l'écran de la fin.
  useEffect(() => {
    if (!ecoutee || !enContinu || attend || n >= fin) return;
    const t = setTimeout(() => { let k = n + 1; while (k < fin && !passages(k).length) k++; suite.current = true; aller(k, true); }, 650);
    return () => clearTimeout(t);
  }, [ecoutee, enContinu, attend, n]);
  // Tourner la page avec le doigt : vers la gauche, la suivante ; vers la droite, celle d'avant.
  const doigt = useRef(null);
  const poser = (e) => { const t = e.touches[0], c = e.target.closest?.('textarea, input, select, [data-glisse]'); doigt.current = e.touches.length === 1 && !c && t.clientX > 18 && t.clientX < innerWidth - 18 ?   /* le bord : le geste « retour » du téléphone */ { x: t.clientX, y: t.clientY } : null; };
  const lever = (e) => {
    const d = doigt.current, t = e.changedTouches[0]; doigt.current = null; if (!d || String(getSelection?.() || '')) return;
    const x = t.clientX - d.x, y = t.clientY - d.y; if (Math.abs(x) < 56 || Math.abs(x) < 1.8 * Math.abs(y)) return;
    if (x < 0 && n < fin && !attend) aller(n + 1, true); else if (x > 0 && n) aller(n - 1);
  };
  // Les noms des pages, pour en ouvrir une directement. Dans un enseignement, un nom par point, pas un par petite page.
  const nomPage = (k) => sansPoint((!partieDe(k) && k ? '' : corps.current?.querySelector(`[data-ecran="${k}"] :is(h2, h3)`)?.textContent.replace(/^\d+\.?\s*/, '')) || nomDe(k));
  const pages = () => { const l = [...etapes.map((_, k) => [k, nomPage(k)]), [fin, 'Fin']]; return fines ? l.filter(([k]) => k === 0 || k === fin || (partieDe(k) ? partieDe(k) !== partieDe(k - 1) : nomDe(k) !== nomDe(k - 1))) : l; };

  if (ecranFin && n === fin) return <div class="lecteur pas fin-ens" role="dialog" aria-modal="true" aria-label={'Terminé : ' + titre} onTouchStart={poser} onTouchEnd={lever}>{ecranFin({ avant: () => aller(n - 1), fermer: finir })}</div>;
  return (
    <div class="lecteur pas" role="dialog" aria-modal="true" aria-label={'Lecture : ' + titre}>
      <TetePas compte total={ecranFin ? fin : total} n={n} nom={titre} retour={() => (n ? aller(n - 1) : fermer())} fermer={sortir} etiquette="Fermer la lecture" pages={pages} allerA={aller} />

      <div class="lecteur__corps lecteur__corps--pl" ref={corps} data-defile onTouchStart={poser} onTouchEnd={lever}>
        <p class="pl-nom"><span>{sansPoint(titreCourt || titre)}</span></p>
        {etapes.map((l, k) => <div class="pas-ecran" data-ecran={k} hidden={k !== n} key={k}>{l}</div>)}
        <div class="pas-ecran" data-ecran={fin} hidden={n !== fin}>
          <div class="lecteur__fin">
            <span class="lecteur__fin-icone"><Icone nom={priere ? 'priere' : 'verifie'} taille={34} /></span>
            <h2>{motFin || "L'enseignement est terminé !"}</h2>
            <p>{priere ? "Ce que tu viens d'apprendre peut devenir ta prière. Tu peux aussi t'arrêter ici." : 'Garde une seule chose, et vis-la aujourd\'hui.'}</p>
            {finContenu}
            {priere && <button class="mq-bouton couv__go" onClick={priere.ouvrir}>Prier maintenant</button>}
            <button class={priere ? 'couv__second' : 'mq-bouton couv__go'} onClick={finir}>{libelleFin}</button>
            {suivante && <a class="couv__petit" href={suivante.lien} onClick={(e) => { e.preventDefault(); remplacerPlein(suivante.lien.slice(2)); }}>Enseignement suivant : {sansPoint(suivante.titre)}</a>}
          </div>
        </div>
      </div>

      {n < fin && <>
        {actif && v.muet && <p class="lecteur__info">Ce téléphone n'a pas de voix : le texte se colore à ton rythme de lecture.</p>}
        {vitesse && enLecture && (
          <div class="lecteur__vitesses" role="group" aria-label="Vitesse de la voix">
            <button onClick={() => sauterVoix(-1)} aria-label="Passage précédent"><Icone nom="precedent" taille={18} /></button>
            {VITESSES_VOIX.map((x) => <button aria-pressed={v.vitesse === x} onClick={() => vitesseVoix(x)}>{String(x).replace('.', ',')}×</button>)}
            <button onClick={() => sauterVoix(1)} aria-label="Passage suivant"><Icone nom="chevron" taille={18} /></button>
          </div>)}
        {ecoutee && attend ? <p class="page-ecoutee" role="status"><Icone nom="verifie" taille={18} trait={3} /> Touche ta réponse.</p>
          : ecoutee && !enContinu ? <p class="page-ecoutee" role="status"><Icone nom="verifie" taille={18} trait={3} /> Page écoutée. Touche « Suivant ».</p>
          : enContinu && lancee && !attend && (enLecture || ecoutee) ? <p class="page-ecoutee"><Icone nom="son" taille={18} /> La page tourne avec la voix.</p> : null}
        {lancee && seLit && (
          <div class="lect-continue">
            {continu && <button type="button" role="switch" aria-checked={enContinu} onClick={() => modifierReglages({ lectureContinue: !enContinu })}><Icone nom="enchainer" taille={21} /><b>Lecture continue</b><i aria-hidden="true" /></button>}
            {enLecture && <button type="button" class="pas-bas__vitesse" onClick={() => setVitesse(!vitesse)} aria-pressed={vitesse} aria-label="Vitesse de la voix">{String(v.vitesse || 1).replace('.', ',')}×</button>}
          </div>)}
        <div class="pas-bas">
          {seLit && <button class={'pas-bas__second' + (enLecture ? ' pas-bas__second--on' : '')} onClick={ecouter}><Icone nom={enLecture ? 'pause' : ecoutee ? 'rejouer' : 'son'} taille={20} /> {enLecture ? 'Pause' : ecoutee ? 'Réécouter' : 'Écouter'}</button>}
          {attend && plusBas && <button type="button" class="pas-bas__suite pas-bas__repondre" onClick={() => choixIci()?.scrollIntoView({ block: 'end', behavior: 'smooth' })}>Répondre <Icone nom="bas" taille={20} /></button>}
          {!attend && <button class={'pas-bas__suite' + (ecoutee ? ' halo' : '')} onClick={() => aller(n + 1, true)}>Suivant <Icone nom="chevron" taille={20} /></button>}
        </div>
      </>}
    </div>
  );
}

// Toute leçon qui n'est pas dans les niveaux (méditation, leçon du jour, chemin du salut, articles…) : même page de départ, même lecture.
// etapes = [{ nom, blocs: [{ lire: { texte } | { reference }, rendu: (attributs) => … }], libre: … }] ; « libre » n'est pas lu par la voix ; « titre » : ce bloc est l'intitulé de la page.
// direct : la leçon s'ouvre tout de suite à cette page ; avec « reprend », la page de départ ne s'affiche que si elle avait été interrompue.
// surFin : la dernière page est atteinte. finir : où aller ensuite (sinon, là d'où l'on vient).
export function LeconEnEtapes({ id, image, haut, titre, sous, resume, etapes, priere, suivante, surFin, finir, quitter, motFin, finContenu, libelleFin = 'Terminer', direct, reprend, ecouter, fait, autre, reserve, children }) {
  const va = useVoixActive(id), r = repriseLecture(id);
  const [lecture, setLecture] = useState(() => (direct != null && !(reprend && r) ? { etape: direct } : null));
  useEffect(() => { if (ecouter) { oublierOrdre('ecouter'); setLecture(r ? { etape: r.etape || 0, voix: true } : { voix: true, depuisDebut: true }); } }, []);
  const blocs = [], liste = etapes.filter(Boolean).map((e) => ({ ...e, blocs: (e.blocs || []).map((b) => (b.lire ? { ...b, i: blocs.push(b.lire) - 1 } : b)) }));
  const n = r ? Math.min(r.etape || 0, liste.length - 1) : 0;
  const partir = quitter || (() => quitterVers('accueil'));   // la croix : là d'où l'on vient, ou l'endroit demandé
  return (
    <div class="page lecon-etapes">
      <Couverture image={image} haut={haut} titre={titre} sous={sous || `${liste.length} étapes, une à la fois`}
        principal={{ t: r ? 'Continuer' : fait ? 'Relire' : 'Commencer', faire: () => setLecture(r ? { etape: r.etape || 0 } : { depuisDebut: true }) }}
        second={r ? null : autre}
        petit={r && { t: 'Recommencer au début', faire: () => { oublierLecture(id); setLecture({ depuisDebut: true }); } }}>
        {resume && <p class="couv__texte">{resume}</p>}
        {r && <p class="couv__ou">Tu t'es arrêté à l'étape {n + 1} sur {liste.length}.</p>}
        {fait && !r && <p class="couv__ou"><Icone nom="verifie" taille={18} /> {fait === true ? 'Déjà lu' : fait}</p>}
      </Couverture>
      {children}
      {lecture && <LecteurConcentre id={id} titre={titre} blocs={blocs} depart={lecture} fermer={direct != null ? partir : () => setLecture(null)} surFin={surFin} motFin={motFin} finContenu={finContenu}
        finir={finir || partir} libelleFin={libelleFin} suivante={suivante} priere={priere && { ouvrir: priere }}>
        {liste.map((e) => pageLecon({ attrs: { 'data-etape': e.nom }, titre: e.titre !== false && (e.titre || e.nom), dit: e.blocs[0]?.titre ? va(e.blocs[0].i) : {}, corps: <>{e.blocs.map((b) => b.rendu(b.i == null ? {} : va(b.i)))}{e.libre}</> }))}
      </LecteurConcentre>}
      {reserve}
    </div>);
}

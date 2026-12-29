// Un enseignement, du début à la fin : l'ouverture en plein écran, la lecture (une idée par page), l'écran « Enseignement terminé ».
// La même fiche sert aux enseignements écrits, à Découvrir Jésus et aux jours du nouveau converti.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icone, Embleme, FlammeJour } from '../../composants/Icone.jsx';
import { CarteCitation } from '../../composants/Verset.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { LecteurConcentre, repriseLecture, oublierLecture, departDe, ouEnEst } from '../../composants/Lecteur.jsx';
import { useConcentre, useRetourFerme } from '../../composants/PileCartes.jsx';
import { retour, quitterVers, remplacerPlein, oublierOrdre } from '../../outils/routeur.js';
import { sansPoint } from '../../outils/typographie.js';
import { jourTexte } from '../../outils/jour.js';
import { compter } from '../../donnees/mesure.js';
import { useSignal } from '../../outils/signal.js';
import { lectures, marquerOuvert } from '../../donnees/lectures.js';
import { parcours } from '../../donnees/priere.js';
import { estFait, placeEns, apresEns } from '../../donnees/suiteEns.js';
import { chemin, dansMonChemin, finirDansChemin, enPaix, pasEncore } from '../../donnees/paix.js';
import { JaiPrie } from '../../composants/JaiPrie.jsx';
import { PriereSalut, reponses, noterReponse, pageReponse } from '../../composants/DonnerSaVie.jsx';
import { CheminSalut } from '../../composants/CheminSalut.jsx';
import { voix, arreterVoix } from '../../audio/voix.js';
import { PrierPlein } from '../priere/PrierPlein.jsx';
import { useVoixActive } from '../../composants/Ecouter.jsx';

// Séries suivies (bouton « Suivre » du plan) : la recherche et l'accueil montrent d'abord l'enseignement du jour de ces séries.
const CLE_SUIVIES = 'yeshaya:series-suivies';
export const seriesSuivies = () => { try { return JSON.parse(localStorage.getItem(CLE_SUIVIES) || '[]'); } catch { return []; } };
function basculerSerie(niv) {
  const l = seriesSuivies(), n = l.includes(niv) ? l.filter((x) => x !== niv) : [...l, niv];
  try { localStorage.setItem(CLE_SUIVIES, JSON.stringify(n)); } catch { /* stockage indisponible */ }
  return n.includes(niv);
}
// Engagements pris avec « Je m'engage » (« Ma décision aujourd'hui ») : date par enseignement.
const CLE_ENGAGEMENTS = 'yeshaya:engagements';
const engagements = () => { try { return JSON.parse(localStorage.getItem(CLE_ENGAGEMENTS) || '{}'); } catch { return {}; } };

// Une page qui se pose par-dessus l'ouverture ou la fin (le plan, mes notes, les versets…).
function Panneau({ titre, fermer, children }) {
  useRetourFerme(fermer);
  return (
    <div class="ens-panneau" role="dialog" aria-modal="true" aria-label={titre}>
      <div class="ens-panneau__tete"><h2>{titre}</h2><button type="button" class="pas-rond" onClick={fermer} aria-label="Fermer"><Icone nom="fermer" taille={22} /></button></div>
      <div class="ens-panneau__corps">{children}</div>
    </div>);
}

// Mes notes : elles se gardent toutes seules sur le téléphone, à chaque lettre.
function MesNotes({ id }) {
  const cle = 'yeshaya:note-ens:' + id;
  const [note, setNote] = useState(() => { try { return localStorage.getItem(cle) || ''; } catch { return ''; } });
  const garder = (t) => { setNote(t); try { localStorage.setItem(cle, t); } catch { /* stockage indisponible */ } };
  return <>
    <label class="ps-note__label" for="en-note">Écris ce que Dieu te dit. Tes notes restent sur ton téléphone.</label>
    <textarea id="en-note" class="ps-note" rows="9" value={note} onInput={(ev) => garder(ev.currentTarget.value)} placeholder="Ma note…" />
    <button type="button" class="ps-lien" onClick={() => remplacerPlein('priere/journal?nouveau=1')}><Icone nom="note" taille={18} /> Écrire dans mon journal</button>
  </>;
}

// « Ma décision aujourd'hui » : une décision concrète, écrite pour chaque enseignement, et « Je m'engage ».
function Decision({ id, texte }) {
  const [quand, setQuand] = useState(() => engagements()[id] || null);
  const engager = () => {
    const l = engagements(), d = jourTexte();
    if (quand) delete l[id]; else l[id] = d;
    try { localStorage.setItem(CLE_ENGAGEMENTS, JSON.stringify(l)); } catch { /* stockage indisponible */ }
    setQuand(quand ? null : d); if (!quand) compter('engagement', id);
  };
  return <>
    {texte && <p class="section-ens__texte">{texte}</p>}
    <button type="button" class={'ens-page__engage' + (quand ? ' ens-page__engage--pris' : '')} onClick={engager} aria-pressed={!!quand}><Icone nom="verifie" taille={22} trait={2.6} /> {quand ? 'Je suis engagé' : "Je m'engage"}</button>
    {quand && <p class="ligne__desc">Engagé le {new Date(quand + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}. Écris-le dans ton journal pour t'en souvenir.</p>}
  </>;
}

// Une question par page. La réponse juste s'affiche dès qu'on a choisi ; on peut revoir le point, ou recommencer à la fin.
function Question({ d, i, rep, repondre, recommencer }) {
  const q = d.questions[i], ma = rep[i], dit = ma != null, bonnes = d.questions.filter((x, k) => rep[k] === x.reponse).length, fini = Object.keys(rep).length === d.questions.length;
  return (
    <div class="ens-question">
      <p class="ens-question__q" id={`q-${d.id}-${i}`}>{q.question}</p>
      <div role="radiogroup" aria-labelledby={`q-${d.id}-${i}`}>
        {q.choix.map((c, k) => <button type="button" role="radio" aria-checked={ma === k} disabled={dit} class={'choix-ens' + (!dit ? '' : k === q.reponse ? ' choix-ens--bon' : ma === k ? ' choix-ens--faux' : '')} onClick={() => repondre(i, k)}>
          <span>{c}</span>{dit && (k === q.reponse || ma === k) && <Icone nom={k === q.reponse ? 'verifie' : 'fermer'} taille={20} trait={2.8} />}</button>)}
      </div>
      {dit && <p class={'reponse-ens ' + (ma === q.reponse ? 'reponse-ens--bon' : 'reponse-ens--faux')} role="status"><b>{ma === q.reponse ? 'Juste !' : 'Pas tout à fait.'}</b> <TexteRefs texte={q.explication} />
        {ma !== q.reponse && q.section && <> <button type="button" class="lien" onClick={() => dispatchEvent(new CustomEvent('yeshaya:revoir', { detail: q.section }))}>Revoir le point {q.section}</button></>}</p>}
      {fini && i === d.questions.length - 1 && <>
        <p class="score-ens">{bonnes} bonne{bonnes > 1 ? 's' : ''} réponse{bonnes > 1 ? 's' : ''} sur {d.questions.length}. {bonnes === d.questions.length ? "Bravo, tu as compris l'essentiel !" : 'Tu peux revoir les points indiqués, puis réessayer.'}</p>
        <button type="button" class="lien-doux" onClick={recommencer}>Recommencer les questions</button>
        <button type="button" class="lien-doux" onClick={() => remplacerPlein('priere/journal?nouveau=1')}>Noter mes réponses dans mon journal</button>
      </>}
    </div>);
}

// L'écran de la fin (maquette 6) : un verset à garder, la progression, et une seule suite.
function Fin({ d, place, ch, fermer, avant, prier, donner, notes, suite }) {
  const { lus } = useSignal(lectures), p = useSignal(parcours);
  const total = ch ? ch.m.total : place?.etape.l.length || 0, faits = ch ? Math.min(total, ch.m.faits + (ch.x.fait ? 0 : 1)) : place ? Math.min(total, place.etape.l.filter((x) => x === place.moi || estFait(x, lus, p)).length) : 0;
  return <>
    <div class="fin-ens__haut"><button type="button" class="pas-rond" onClick={avant} aria-label="Revenir à la page d'avant"><Icone nom="retour" taille={22} /></button><button type="button" class="pas-rond" onClick={fermer} aria-label="Fermer"><Icone nom="fermer" taille={22} /></button></div>
    <div class="fin-ens__corps">
      <FlammeJour taille={118} />
      <h1>Enseignement terminé</h1>
      <p class="fin-ens__titre">{sansPoint(d.titre)}</p>
      {(ch || place) && <div class="fin-ens__part"><i aria-hidden="true"><u style={{ width: (faits / total) * 100 + '%' }} /></i><span>{ch ? ch.m.titre : sansPoint(place.etape.titre)}, {faits} sur {total}</span></div>}
      {d.verset && <div class="fin-ens__verset"><small>Un verset à garder</small><CarteCitation reference={d.verset} phrase /></div>}
      {prier && <button type="button" class="fin-ens__lien" onClick={prier}><Icone nom="priere" taille={21} /> Prier ce que j'ai appris</button>}
      {donner && <button type="button" class="fin-ens__lien" onClick={donner}><Icone nom="coeur" taille={21} /> Je veux donner ma vie à Jésus maintenant</button>}
    </div>
    <div class="fin-ens__bas">
      <div class="fin-ens__deux"><button type="button" onClick={notes}><Icone nom="note" taille={21} /> Mes notes</button><button type="button" onClick={d.partager}><Icone nom="partager" taille={21} /> Partager</button></div>
      {suite ? <a class="mq-bouton" href={suite.lien} onClick={(e) => { e.preventDefault(); remplacerPlein(suite.lien.slice(2)); }}>{suite.t} <Icone nom="chevron" taille={21} trait={2.6} /></a>
        : <button type="button" class="mq-bouton" onClick={fermer}>Terminer</button>}
    </div>
  </>;
}

// Dans un chemin vers la prière, la suite est la suite du chemin ; à la fin, l'accueil.
const suiteChemin = (ch) => { if (!ch) return null; const l = ch.m.etapes, i = ch.rang - 1, x = l.find((y, k) => k > i && !y.fait) || l.find((y, k) => k !== i && !y.fait); return x ? { t: 'Enseignement suivant', lien: x.lien, titre: x.titre } : ch.m.prie || enPaix() ? { t: "Aller à l'accueil", lien: '#/accueil' } : { t: 'Prier maintenant', lien: '#/recevoir-jesus' }; };

// d = { id, x (sa place dans la suite), titre, image, phrase, minutes, nb, mention, auteur, embleme, verset, versets, objectifs, points: [titre], decision, questions, sujets,
//   ressources (page « Pour aller plus loin »), sources (mentions), lu, chemin, texte, composer(atelier) → ajoute les pages, surPartie, noterFin }
export function FicheEns({ d, composer, ecouter, reprendre }) {
  const va = useVoixActive(d.id), r = repriseLecture(d.id), place = d.x && placeEns(d.x);
  const { lus } = useSignal(lectures), p = useSignal(parcours);
  const [lecture, setLecture] = useState(null), [vue, setVue] = useState(''), [prie, setPrie] = useState(false), [menu, setMenu] = useState(false);
  const [rep, setRep] = useState({}), [suivi, setSuivi] = useState(() => !!place && seriesSuivies().includes(place.niveau.id));
  const ch = dansMonChemin(d.x, useSignal(chemin)), [salut, setSalut] = useState(''), [dit, setDit] = useState(false), montre = useRef(false);   // affiché une fois, « J'ai prié » reste jusqu'à la bienvenue
  const rep0 = useSignal(reponses)[d.id];   // la réponse à « Es-tu en paix avec Dieu ? »
  // « J'ai prié » à la fin : seulement quand la leçon porte elle-même la prière écrite, et que la personne n'a pas répondu « pas maintenant ».
  const invite = (d.priereEcrite || ch?.x.priere) && !dit && rep0 !== 'tard' && (montre.current || !enPaix());
  useEffect(() => { noterReponse(d.id, undefined); }, [d.id]);
  useEffect(() => { if (rep0 === 'tard' && ch?.x.priere) pasEncore(); }, [rep0]);
  const suivait = useRef(false); if (rep0 === 'oui' && voix.valeur.id === d.id && (voix.valeur.lecture || voix.valeur.termine)) suivait.current = true;   // la voix lisait : elle continue avec l'explication
  useEffect(() => { if (rep0 === 'oui' && !suivait.current) arreterVoix(); }, [rep0]);
  const noterFin = () => { d.noterFin(); finirDansChemin(d.x); };
  const partir = () => quitterVers('grandir');   // terminé, ou fermé : on revient là d'où l'on vient
  useConcentre();
  useEffect(() => marquerOuvert(d.id), [d.id]);   // la liste montre où l'on en est, pour tous les enseignements
  const lance = useRef(false);
  useEffect(() => {   // « Continuer » reprend à la page où l'on s'était arrêté ; « Écouter » lance la voix
    if (lance.current) return; lance.current = true;
    if (ecouter) { oublierOrdre('ecouter'); setLecture({ ...departDe(r), voix: true }); } else if (reprendre) { oublierOrdre('reprendre'); if (r) setLecture(departDe(r)); }
  }, []);
  const repondre = (i, k) => {
    const n = { ...rep, [i]: k }; setRep(n);
    if (Object.keys(n).length === d.questions.length) { noterFin(); compter('enseignement-fini', d.id); if (d.questions.every((q, j) => n[j] === q.reponse)) compter('questions-reussies', d.id); }
  };
  const outils = { Decision: (o) => <Decision id={d.id} {...o} />, questions: (d.questions || []).map((_, i) => <Question d={d} i={i} rep={rep} repondre={repondre} recommencer={() => setRep({})} />) };
  const { blocs, pages } = lecture ? composer(va, outils) : { blocs: [], pages: [] };
  const choix = [
    ['Le plan', 'liste', () => setVue('plan')],
    ['Mes notes', 'note', () => setVue('notes')],
    ['Les versets cités', 'bible', () => setVue('versets')],
    d.ressources && ['Pour aller plus loin', 'etoile', () => setVue('ressources')],
    ['Mon journal', 'journal', () => remplacerPlein('priere/journal?nouveau=1')],
    ['Partager', 'partager', d.partager],
    r && ['Recommencer au début', 'rejouer', () => { oublierLecture(d.id); setLecture({ depuisDebut: true }); }],
  ].filter(Boolean);
  const versets = [...new Set((d.versets || []).filter(Boolean))];
  return (
    <div class="ouv" data-ens={d.id}>
      <img class="ouv__photo" src={d.image} alt="" />
      <div class="ouv__haut">
        <button type="button" class="ouv__rond" onClick={() => retour()} aria-label="Retour"><Icone nom="retour" taille={23} /></button>
        <button type="button" class="ouv__rond" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Plus d'options"><Icone nom="points" taille={23} /></button>
        {menu && <><div class="en-menu__fond" onClick={() => setMenu(false)} />
          <div class="en-menu" role="menu">{choix.map(([t, ic, f]) => <button type="button" role="menuitem" onClick={() => { setMenu(false); f(); }}><Icone nom={ic} taille={20} /> {t}</button>)}</div></>}
      </div>
      <div class="ouv__corps">
        <p class="ouv__ou">{ch || place ? <>{ch ? ch.m.titre : sansPoint(place.etape.titre)}, <span class="insecable">{ch ? ch.rang : place.rang} sur {ch ? ch.m.total : place.etape.l.length}</span></> : d.ou || 'Enseignement'}</p>
        <h1>{sansPoint(d.titre)}</h1>
        <p class="ouv__phrase">{d.phrase}</p>
        <p class="ouv__duree">{r ? `Tu t'es arrêté${ouEnEst(r, d.nb)}` : `${d.minutes} min, en ${d.nb} point${d.nb > 1 ? 's' : ''}${d.lu ? '. Déjà terminé' : ''}`}</p>
        <div class="ouv__deux">
          <button type="button" class="ouv__son" onClick={() => setLecture({ ...departDe(r), voix: true })} aria-label="Écouter l'enseignement"><Icone nom="son" taille={26} /></button>
          <button type="button" class="mq-bouton" onClick={() => setLecture(departDe(r))}>{r ? 'Continuer' : d.lu ? 'Relire' : 'Commencer'} <Icone nom="chevron" taille={21} trait={2.6} /></button>
        </div>
      </div>

      {lecture && <LecteurConcentre id={d.id} titre={d.titre} titreCourt={d.titreCourt} blocs={blocs} depart={lecture} nbParties={d.nb} fines fermer={() => setLecture(null)} finir={partir} surFin={noterFin} surBas={d.noterBas} surPartie={d.surPartie}
        ecranFin={({ avant, fermer }) => invite && (montre.current = true) ? <JaiPrie source="enseignement" fermer={() => setDit(true)} /> : <Fin d={d} place={place} ch={ch}
          donner={ch?.m.nom === 'pas-encore' && ch.avantPriere && !enPaix() ? () => { setLecture(null); setSalut('prier'); } : null} avant={avant} fermer={fermer} notes={() => setVue('notes')} suite={suiteChemin(ch) || d.suite || apresEns(place, lus, p)}
          prier={d.sujets?.length ? () => { setLecture(null); setPrie(true); } : null} />}>{pages}</LecteurConcentre>}
      {lecture && rep0 === 'oui' && <CheminSalut source="enseignement" ecoute={suivait.current} fermer={() => { suivait.current = false; noterReponse(d.id, undefined); }}
        tard={() => { suivait.current = false; noterReponse(d.id, 'tard'); setTimeout(pageReponse, 0); }} prie={noterFin} />}
      {prie && <PrierPlein id={'ens-' + d.id} titre={'Prière : ' + d.titre} sujets={d.sujets} appel="L'enseignement est terminé. Maintenant, prie : un sujet à la fois, sur tout l'écran." fermer={() => setPrie(false)} apresFin={partir} retour="Revenir à l'enseignement" />}

      {salut === 'prier' && <PriereSalut id={'direct-' + d.id} fermer={() => setSalut('')} fin={() => setSalut('fait')} />}
      {salut === 'fait' && <JaiPrie source="enseignement" fermer={partir} />}

      {vue === 'plan' && <Panneau titre="Le plan" fermer={() => setVue('')}>
        <div class="en-auteur">
          <span class="en-auteur__rond">{d.embleme ? <Embleme class="en-auteur__logo" /> : d.auteur.replace(/^Pasteur\s+/, '').charAt(0)}</span>
          <span class="ligne__corps"><b>{d.mention}</b><small>{place ? place.niveau.nom + ' : ' + sansPoint(place.etape.titre) : 'Enseignement libre'}{d.droits || ''}</small></span>
          {place && <button type="button" class={'en-suivi' + (suivi ? ' en-suivi--on' : '')} onClick={() => setSuivi(basculerSerie(place.niveau.id))} aria-pressed={suivi} aria-label={(suivi ? 'Ne plus suivre la série ' : 'Suivre la série ') + place.niveau.nom}>{suivi ? <><Icone nom="verifie" taille={18} /> Suivi</> : '+ Suivre'}</button>}
        </div>
        <p class="en-resume">{d.resume}</p>
        {d.objectifs?.length > 0 && <ul class="en-objectifs__liste">{d.objectifs.map((x) => <li><Icone nom="verifie" taille={18} /><span>{x}</span></li>)}</ul>}
        <ol class="en-points">{d.points.map((t, i) => <li><button type="button" onClick={() => { setVue(''); setLecture({ partie: i + 1 }); }}><span class="en-points__num">{i + 1}</span><span>{sansPoint(t)}</span><Icone nom="chevron" taille={18} /></button></li>)}</ol>
        {d.decision && <section class="en-contenu"><h3 class="en-titre">Ma décision aujourd'hui</h3><Decision id={d.id} texte={d.decision} /></section>}
        {place && <button type="button" class="ps-lien" onClick={() => remplacerPlein(`grandir/niveau/${place.niveau.id}/${place.etape.num}`)}><Icone nom="liste" taille={18} /> Tous les enseignements : {sansPoint(place.etape.titre)}</button>}
        {d.sources}
      </Panneau>}
      {vue === 'notes' && <Panneau titre="Mes notes" fermer={() => setVue('')}><MesNotes id={d.id} /></Panneau>}
      {vue === 'versets' && <Panneau titre="Les versets cités" fermer={() => setVue('')}><div class="liste">{versets.length ? versets.map((x) => <CarteCitation reference={x} />) : <p class="ps-vide">Aucun verset dans cet enseignement.</p>}</div></Panneau>}
      {vue === 'ressources' && <Panneau titre="Pour aller plus loin" fermer={() => setVue('')}>{d.ressources}</Panneau>}
    </div>);
}

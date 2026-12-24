import { jourTexte } from '../../outils/jour.js';
import { illustrations } from '../../donnees/illustrations.js';
import { Icone, Embleme, NomLogo } from '../../composants/Icone.jsx';
import { retour } from '../../outils/routeur.js';
import { CarteCitation } from '../../composants/Verset.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { AppelFinal, blocsAppel } from '../../composants/DonnerSaVie.jsx';
import { useVoixActive } from '../../composants/Ecouter.jsx';
import { PileCartes, effacerProgres } from '../../composants/PileCartes.jsx';
import { LecteurConcentre, cartesAvantLecture, repriseLecture, voixLectureAvant } from '../../composants/Lecteur.jsx';
import { LienVideo } from '../../composants/LienVideo.jsx';
import { useEffect, useState, useRef } from 'preact/hooks';
import { chargerEnseignement } from '../../donnees/contenu.js';
import { partager } from '../../outils/partage.js';
import { PrierPlein } from '../priere/PrierPlein.jsx';
import { compter } from '../../donnees/mesure.js';
import { marquerOuvert, marquerLu, retenirPartie, lectures } from '../../donnees/lectures.js';
import { avancer, terminer } from '../../donnees/activites.js';
import { useGardeSortie } from '../../composants/SortieAvantFin.jsx';
import { useSignal } from '../../outils/signal.js';
import { estDeNous, nomAuteur, PRIERES, ENSEIGNEMENTS, NIVEAUX, NOMS_NIVEAUX, suiteDuNiveau, lienDe } from '../../donnees/contenu.js';
import { listeObjectifs } from '../../outils/typographie.js';

// Le niveau qui contient cet enseignement, son numéro (ENS3) et l'enseignement suivant dans la suite du niveau.
function placeDans(id) {
  for (const n of NIVEAUX) {
    const suite = suiteDuNiveau(n), i = suite.findIndex((x) => x.id === id);
    if (i >= 0) {
      const voisins = suite.filter((x) => x.etape === suite[i].etape);
      return { niv: n.id, nom: NOMS_NIVEAUX[n.id] || n.nom, num: suite[i].num, total: suite.length, etape: n.etapes[suite[i].etape]?.titre, rang: voisins.indexOf(suite[i]) + 1, dansEtape: voisins.length, avant: suite[i - 1] || null, suivant: suite[i + 1] || null };
    }
  }
  return null;
}

// Tous les versets cités : le verset de base, ceux des blocs et les références des parties.
function refsEns(e) {
  const t = [];
  const add = (x) => { if (x && !t.includes(x)) t.push(x); };
  add(e.verset_de_base);
  e.sections.forEach((s) => { s.blocs.forEach((b) => add(b.verset)); });
  return t;
}

// Liste ordonnée de tout ce qui se lit à voix haute ; l'index sert aussi au surlignage.
// Un point à la fin de chaque titre et sous-titre : la voix du téléphone s'y arrête.
const avecPoint = (t) => (/[.!?…](\s*»)?$/.test(t.trim()) ? t : t.trim() + '.');

function plan(e) {
  const blocs = [], pos = {};
  const ajout = (cle, b) => { pos[cle] = blocs.length; blocs.push(b); };
  const par = estDeNous(e.auteur) ? '. Par Yeshaya' : e.auteur.startsWith('Pasteur') ? '. Enseignement du ' + e.auteur.replace(/^Pasteur/, 'pasteur') : e.adapte ? '. D\'après ' + e.auteur + ', en français simple' : '. Par ' + e.auteur + (e.traduction ? ', traduit de l\'anglais' : '');
  ajout('titre', { texte: `${avecPoint(e.titre)}\n${par.replace(/^\. /, '')}.` });
  // L'ordre d'une leçon : le titre, l'introduction, le verset de base, les objectifs, puis le déroulé.
  if (e.introduction) ajout('intro', { texte: e.introduction });
  if (e.verset_de_base) ajout('base', { reference: e.verset_de_base });
  if (e.objectifs?.length) ajout('objectifs', { texte: 'Les objectifs de cette leçon.\n' + e.objectifs.join('\n') });
  e.sections.forEach((s, i) => {
    ajout(`s${i}`, { texte: `${s.transition ? s.transition + ' ' : ''}Point ${s.numero}. ${avecPoint(s.titre)}` });
    s.blocs.forEach((b, j) => ajout(`s${i}b${j}`, b.verset ? { reference: b.verset } : { texte: b.texte || avecPoint(b.sous_titre) }));
  });
  // Chaque leçon finit par l'invitation à recevoir Jésus : l'Éternel est salut.
  pos.appel = blocs.length; blocs.push(...blocsAppel(e));
  return { blocs, pos };
}


// Séries suivies (bouton « Suivi » de l'auteur) : l'accueil montre d'abord l'enseignement du jour de ces séries.
const CLE_SUIVIES = 'yeshaya:series-suivies';
export const seriesSuivies = () => { try { return JSON.parse(localStorage.getItem(CLE_SUIVIES) || '[]'); } catch { return []; } };
export function basculerSerie(niv) {
  const l = seriesSuivies(), n = l.includes(niv) ? l.filter((x) => x !== niv) : [...l, niv];
  try { localStorage.setItem(CLE_SUIVIES, JSON.stringify(n)); } catch {}
  return n.includes(niv);
}
// Engagements pris avec « Je m'engage » (carte « Ma décision aujourd'hui ») : date par enseignement.
const CLE_ENGAGEMENTS = 'yeshaya:engagements';
const engagements = () => { try { return JSON.parse(localStorage.getItem(CLE_ENGAGEMENTS) || '{}'); } catch { return {}; } };

// En-tête vert des enseignements (maquette 07) : retour, logo, partager, menu ⋮.
export function EnteteEns({ partage, menu }) {
  const [ouvert, setOuvert] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const maj = () => document.documentElement.style.setProperty('--haut-entete', el.getBoundingClientRect().height + 'px');
    maj(); if (typeof ResizeObserver === 'undefined') return;
    const o = new ResizeObserver(maj); o.observe(el); return () => o.disconnect();
  }, []);
  return (
    <header class="en-tete" ref={ref}>
      <button class="ps-btn" onClick={() => retour()} aria-label="Retour"><Icone nom="retour" taille={26} /></button>
      <a class="en-tete__logo" href="#/accueil" aria-label="Yeshaya, accueil"><Embleme class="en-tete__embleme" /><span><b><NomLogo /></b><small>L'ÉTERNEL EST SALUT</small></span></a>
      {partage ? <button class="ps-btn" onClick={partage} aria-label="Partager cet enseignement"><Icone nom="partager" taille={24} /></button> : <span class="ps-btn" />}
      {menu?.length ? <button class="ps-btn" onClick={() => setOuvert(!ouvert)} aria-expanded={ouvert} aria-label="Plus d'options"><Icone nom="points" taille={24} /></button> : <span class="ps-btn" />}
      {ouvert && <>
        <div class="en-menu__fond" onClick={() => setOuvert(false)} />
        <div class="en-menu" role="menu">
          {menu.map(([t, ic, f]) => <button role="menuitem" onClick={() => { setOuvert(false); f(); }}><Icone nom={ic} taille={20} /> {t}</button>)}
        </div>
      </>}
    </header>
  );
}

// Carte « Ma décision aujourd'hui » : une décision concrète, écrite pour chaque enseignement, et « Je m'engage ».
export function Decision({ e }) {
  const [quand, setQuand] = useState(() => engagements()[e.id] || null);
  const engager = () => {
    const l = engagements(), d = jourTexte();
    if (quand) delete l[e.id]; else l[e.id] = d;
    try { localStorage.setItem(CLE_ENGAGEMENTS, JSON.stringify(l)); } catch {}
    setQuand(quand ? null : d);
    if (!quand) compter('engagement', e.id);
  };
  return (
    <section class={'en-decision' + (quand ? ' en-decision--prise' : '')}>
      <span class="en-decision__icone"><Icone nom="cible" taille={34} /></span>
      <div class="en-decision__corps">
        <h3>Ma décision aujourd'hui</h3>
        <p>{e.decision}</p>
        {quand && <small>Engagé le {new Date(quand + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}. Écris-le dans ton journal pour t'en souvenir.</small>}
      </div>
      <button class="en-decision__btn" onClick={engager} aria-pressed={!!quand}><Icone nom="verifie" taille={20} /> {quand ? 'Engagé' : "Je m'engage"}</button>
    </section>
  );
}

// Enseignement : une page courte (titre, résumé, un seul bouton), puis la lecture seule, sur tout l'écran.
// Avant de lire, des cartes une à la fois : reprendre ou recommencer, le sujet, lire ou écouter.
// Avant la lecture, la page reste légère : les questions et le travail viennent après l'enseignement.
export function AvantLecture({ questions, devoir, pl, retour }) {
  const apres = [questions ? `${questions} question${questions > 1 ? 's' : ''} pour vérifier que tu as compris` : null, devoir ? 'le travail de la semaine' : null].filter(Boolean);
  if (!apres.length) apres.push('tu pourras noter ce que tu as retenu dans l\'onglet Notes');
  return (
    <>
      {apres.length > 0 && <p class="avant-lecture">Après la lecture : {apres.join(', puis ')}.</p>}
      {pl && (pl.avant || pl.suivant) && <nav class="en-voisins" aria-label="Leçons voisines">
        {pl.avant && <a href={lienDe(pl.avant)}><Icone nom="precedent" taille={18} /><span><small>Leçon d'avant</small><b>{pl.avant.titre}</b></span></a>}
        {pl.suivant && <a class="en-voisins__apres" href={lienDe(pl.suivant)}><span><small>Leçon d'après</small><b>{pl.suivant.titre}</b></span><Icone nom="chevron" taille={18} /></a>}
      </nav>}
      {pl && <a class="avant-lecture__retour" href={'#/grandir/niveau/' + pl.niv}>Voir toutes les leçons : {pl.nom}</a>}
      {retour}
    </>
  );
}

export function EnseignementEcrit({ id, ecouter }) {
  const [suivi, setSuivi] = useState(null);
  const [etat, setEtat] = useState({ chargement: true });
  const [pile, setPile] = useState(false);
  const [lecture, setLecture] = useState(null);
  const [priereOuverte, setPriereOuverte] = useState(false);          // { partie, voix } quand la lecture est ouverte
  const [voixChoisie, setVoixChoisie] = useState(voixLectureAvant);
  const l = useSignal(lectures);
  const [onglet, setOnglet] = useState('contenu');
  const cleN = 'yeshaya:note-ens:' + id;
  const [note, setNote] = useState(() => { try { return localStorage.getItem(cleN) || ''; } catch { return ''; } });
  const garderNote = (t) => { setNote(t); try { localStorage.setItem(cleN, t); } catch {} };
  useEffect(() => {
    let actif = true; setEtat({ chargement: true }); setPile(false); setLecture(null); setPriereOuverte(false);
    chargerEnseignement(id).then((e) => actif && setEtat({ e })).catch(() => actif && setEtat({ erreur: true }));
    return () => { actif = false; };
  }, [id]);
  useEffect(() => { if (etat.e) marquerOuvert(id); }, [etat.e, id]);
  const va = useVoixActive(id);
  useGardeSortie(() => {
    const x = lectures.valeur, n = x.parties?.[id] || 0;
    return etat.e && n >= 2 && !x.lus.includes(id) ? { cle: 'ens-' + id, type: 'enseignement', titre: etat.e.titre, libelle: `partie ${n} sur ${etat.e.sections.length}`, lien: '#/grandir/enseignement/' + id } : null;
  });
  const lance = useRef(false);
  const e = etat.e;
  if (etat.chargement) return <><EnteteEns /><div class="page"><p class="verset__attente" style="margin-top:16px">Chargement de l'enseignement…</p></div></>;
  if (etat.erreur) return <><EnteteEns /><div class="page"><p class="verset__erreur" style="margin-top:16px">Cet enseignement n'est pas encore sur ton téléphone. Connecte-toi une fois à Internet pour l'ouvrir : il restera ensuite disponible hors ligne.</p></div></>;
  if (!e) return <><EnteteEns /><div class="page"><p class="ligne__desc">Enseignement introuvable.</p></div></>;
  const { blocs, pos } = plan(e);
  const imgs = illustrations(e);
  const nb = e.sections.length, lu = l.lus.includes(id), r = repriseLecture(id);
  // Lien « écouter » (depuis une autre page) : la lecture s'ouvre directement avec la voix.
  if (ecouter && !lance.current) { lance.current = true; setTimeout(() => setLecture({ partie: 0, voix: true, depuisDebut: true }), 0); }
  const ouvrir = (d) => { setPile(false); setLecture(d); };
  const finir = () => {
    marquerLu(id); terminer('ens-' + id); effacerProgres('lecture:' + id); setLecture(null);
    setTimeout(() => document.getElementById('apres-lecture')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  };
  const pl = placeDans(e.id);
  const estSuivie = pl && (suivi ?? seriesSuivies().includes(pl.niv));
  const partagerEns = () => partager({ titre: e.titre, texte: `${e.titre}\n${e.resume}${e.video ? '\nVidéo : ' + e.video : ''}`, chemin: 'grandir/enseignement/' + e.id });
  const menu = [
    ['Écouter l\'enseignement', 'son', () => ouvrir({ partie: 0, voix: true, depuisDebut: true })],
    ['Mes notes', 'note', () => setOnglet('notes')],
    ['Les versets cités', 'bible', () => setOnglet('versets')],
    pl && ['Tous les enseignements de ' + pl.nom, 'liste', () => { location.hash = '#/grandir/niveau/' + pl.niv; }],
    ['Écrire dans mon journal', 'note', () => { location.hash = '#/priere/journal?nouveau=1'; }],
  ].filter(Boolean);
  const photoResume = imgs.find((x) => x && x !== e.image);
  return (
    <>
    <EnteteEns partage={partagerEns} menu={menu} />
    <div class="page enseignement-ecrit">
      <div class="en-hero"><img src={e.image} alt="" />
        <div class="en-hero__texte">
          <span class="en-chip">Enseignement</span>
          <h1>{e.titre}</h1>
          <p>{e.theme} · {e.lecture_minutes} min de lecture</p>
        </div>
        <div class="en-lecteur">
          <button class="en-play" onClick={() => setPile(true)} aria-label={r ? 'Continuer la lecture' : lu ? "Relire l'enseignement" : "Lire l'enseignement"}><Icone nom={r ? 'rejouer' : 'lecture'} taille={26} /></button>
          <div class="en-barre"><span style={{ width: (lu ? 100 : r?.partie ? Math.min(100, (r.partie / nb) * 100) : 0) + '%' }} /></div>
          <span class="en-temps">{lu ? 'Lu' : r?.partie >= 2 ? `${r.partie}/${nb}` : `${nb} parties`}</span>
        </div>
      </div>
      {(e.auteur || pl) && (
        <div class="en-auteur">
          <span class="en-auteur__rond">{estDeNous(e.auteur) ? <Embleme class="en-auteur__logo" /> : e.auteur.replace(/^Pasteur\s+/, '').charAt(0)}</span>
          <span class="ligne__corps"><b>{nomAuteur(e.auteur)}</b>
            <small>{pl ? pl.etape ? `${pl.etape} · leçon ${pl.rang} sur ${pl.dansEtape}` : `${pl.nom} · leçon ${pl.num} sur ${pl.total}` : !e.autorisation ? 'Enseignement libre' : e.autorisation === 'domaine_public' ? "Domaine public · traduit de l'anglais" : ''}{e.autorisation === 'oui' ? ' · Utilisé avec autorisation' : ''}</small></span>
          {pl && <button class={'en-suivi' + (estSuivie ? ' en-suivi--on' : '')} onClick={() => setSuivi(basculerSerie(pl.niv))} aria-pressed={!!estSuivie}
            aria-label={estSuivie ? 'Ne plus suivre la série ' + pl.nom : 'Suivre la série ' + pl.nom}>{estSuivie ? <><Icone nom="verifie" taille={18} /> Suivi</> : '+ Suivre'}</button>}
        </div>
      )}
      <div class="en-onglets" role="tablist">
        {[['contenu', 'Contenu', 'bible'], ['notes', 'Notes', 'note'], ['versets', 'Versets', 'bible'], ['ressources', 'Ressources', 'telecharger']].map(([k, t, ic]) => (
          <button role="tab" aria-selected={onglet === k} class={onglet === k ? 'on' : ''} onClick={() => setOnglet(k)}><Icone nom={ic} taille={20} /> {t}</button>))}
      </div>

      {onglet === 'contenu' && <div class="en-contenu">
        <div class="en-resume-bloc">
          <div><h2 class="en-titre">Résumé de l'enseignement</h2>
            <p class="en-resume">{e.resume}</p>
            {e.objectifs?.length > 0 && <ul class="en-objectifs__liste">{e.objectifs.map((x) => <li><Icone nom="verifie" taille={18} /><span>{x}</span></li>)}</ul>}</div>
          {photoResume && <img class="en-resume__photo" src={photoResume} alt="" loading="lazy" />}
        </div>
        {e.verset_de_base && <CarteCitation reference={e.verset_de_base} />}
        <h2 class="en-titre">Points clés</h2>
        <ol class="en-points">
          {e.sections.map((x, i) => (
            <li><button onClick={() => ouvrir({ partie: i + 1, voix: voixChoisie })}><span class="en-points__num">{x.numero}</span><span>{x.titre}</span><Icone nom="chevron" taille={18} /></button></li>))}
        </ol>
        {e.decision && <Decision e={e} />}
        {!lu && <AvantLecture questions={e.questions?.length} devoir={e.devoir?.length > 0} pl={pl} />}
      </div>}
      {onglet === 'notes' && <div class="en-contenu">
        <label class="ps-note__label" for="en-note">Mes notes pour cet enseignement</label>
        <textarea id="en-note" class="ps-note" rows="8" value={note} onInput={(ev) => garderNote(ev.currentTarget.value)} placeholder="Écris ici ce que Dieu te dit…" />
        <a class="ps-lien" href="#/priere/journal?nouveau=1"><Icone nom="note" taille={18} /> Écrire dans mon journal</a>
      </div>}
      {onglet === 'versets' && <div class="en-contenu">
        {refsEns(e).length ? refsEns(e).map((x) => <CarteCitation reference={x} />) : <p class="ps-vide">Aucun verset dans cet enseignement.</p>}
      </div>}
      {onglet === 'ressources' && <div class="en-contenu">
        {e.prieres_liees?.length > 0 && <PrieresLiees liens={e.prieres_liees} />}
        {e.ressources?.length > 0 && <Ressources items={e.ressources} />}
        {pl && <a class="bouton bouton--contour" style="width:100%" href={'#/grandir/niveau/' + pl.niv}>Voir tous les enseignements de {pl.nom}</a>}
        {e.video && <LienVideo url={e.video} duree={e.video_duree} auteur={e.auteur} />}
        {!e.prieres_liees?.length && !e.ressources?.length && !e.video && !pl && <p class="ps-vide">Pas de ressource pour cet enseignement.</p>}
      </div>}
      {lu && <p class="hors-ligne-ok" style="justify-content:center;margin-top:8px"><Icone nom="verifie" taille={18} /> Enseignement terminé</p>}
      {lu && <div id="apres-lecture">
        {e.questions?.length > 0 && <Questions e={e} />}
        {e.devoir?.length > 0 && (
          <section class="carte bloc devoir">
            <h3><span class="ligne__icone"><Icone nom="note" /></span> Travail de la semaine</h3>
            <p class="ligne__desc">À faire seul avec ta Bible, puis à partager ou corriger avec ton groupe ou ton responsable.</p>
            <ol>{e.devoir.map((d) => <li><TexteRefs texte={d} /></li>)}</ol>
            <a class="bouton bouton--contour bouton--petit" href="#/priere/journal?nouveau=1">Noter mes réponses dans mon journal</a>
          </section>
        )}
        {e.ressources?.length > 0 && <Ressources items={e.ressources} />}
        {pl && (
          <section class="carte bloc suite-ens">
            <p class="ligne__desc" style="margin-top:0">Enseignement {pl.num} sur {pl.total} · {pl.nom}{pl.etape ? ' · ' + pl.etape : ''}</p>
            {pl.suivant && <a class="mq-bouton" style="width:100%;height:auto;min-height:56px;padding:12px 18px;line-height:1.25;white-space:normal;text-align:center" href={lienDe(pl.suivant)}>Enseignement suivant : {pl.suivant.titre} <Icone nom="chevron" taille={18} /></a>}
            <a class="bouton bouton--contour" style="width:100%;margin-top:8px" href={'#/grandir/niveau/' + pl.niv}>Voir tous les enseignements de {pl.nom}</a>
          </section>)}
        <button class="bouton bouton--contour" style="width:100%;margin-top:16px" onClick={partagerEns}>
          <Icone nom="partager" taille={18} /> Partager cet enseignement</button>
        {e.titre_original && <p class="source-mention"><b>Titre original :</b> {e.titre_original}</p>}
        {e.traduction && <p class="source-mention">{e.traduction}</p>}
        {e.source && <p class="source-mention">{e.source === 'Yeshaya' ? 'Source : Yeshaya' : e.source}</p>}
      </div>}

      {pile && <PileCartes etiquette={'Avant de lire : ' + e.titre} fermer={() => setPile(false)} libelleFin="Commencer la lecture"
        terminer={() => ouvrir({ partie: 0, voix: voixChoisie, depuisDebut: true })}
        cartes={cartesAvantLecture({ id, titre: e.titre, icone: 'grandir', voixChoisie, choisirVoix: setVoixChoisie, ouvrir,
          texte: e.objectifs?.length ? 'Tu vas apprendre : ' + listeObjectifs(e.objectifs) + '.' : e.resume })} />}

      {priereOuverte && e.sujets?.length > 0 && <PrierPlein id={'ens-' + id} titre={'Prière : ' + e.titre} sujets={e.sujets} appel="L'enseignement est terminé. Maintenant, prie : un sujet à la fois, sur tout l'écran." fermer={() => setPriereOuverte(false)} retour="Revenir à l'enseignement" />}
      {lecture && (
        <LecteurConcentre id={id} titre={e.titre} blocs={blocs} depart={lecture} nbParties={nb}
          priere={e.sujets?.length ? { ouvrir: () => { finir(); setPriereOuverte(true); } } : undefined} fermer={() => setLecture(null)} finir={finir} surBas={() => { marquerLu(id); terminer('ens-' + id); }}
          libelleFin={e.questions?.length ? 'J\'ai fini : répondre aux questions' : "J'ai fini de lire"}
          surPartie={(n, ratio) => { retenirPartie(id, n); avancer({ cle: 'ens-' + id, type: 'enseignement', titre: e.titre, lien: '#/grandir/enseignement/' + id, fraction: ratio, libelle: `partie ${n} sur ${nb}` }); }}>
          <div {...va(pos.titre)}>
            <h1 class="lecteur__grand-titre">{avecPoint(e.titre)}</h1>
            <p class="lecteur__resume lecteur__resume--auteur">{estDeNous(e.auteur) ? 'Par Yeshaya' : e.auteur.startsWith('Pasteur') ? 'Enseignement du ' + e.auteur.replace(/^Pasteur/, 'pasteur') : e.adapte ? 'D\'après ' + e.auteur + ', en français simple' : 'Par ' + e.auteur + (e.traduction ? ', traduit de l\'anglais' : '')}</p>
          </div>
          {e.introduction && <div class="ens-intro" {...va(pos.intro)}>{e.introduction.split('\n\n').map((t) => <p class="section-ens__texte"><TexteRefs texte={t} /></p>)}</div>}
          {e.verset_de_base && <div {...va(pos.base)}><CarteCitation reference={e.verset_de_base} /></div>}
          {e.objectifs?.length > 0 && (
            <section class="lecteur__objectifs" {...va(pos.objectifs)}><h3>Les objectifs de cette leçon.</h3>
              <ul class="objectifs">{e.objectifs.map((o) => <li><Icone nom="verifie" taille={16} /><span><TexteRefs texte={o} /></span></li>)}</ul></section>
          )}
          {e.sections.map((s, i) => (
            <section class="section-ens" id={'point-' + s.numero} data-partie={i + 1}>
              {imgs[i] && <img class="section-ens__image" src={imgs[i]} alt="" loading="lazy" />}
              <div {...va(pos[`s${i}`])}>
                {s.transition && <p class="section-ens__transition"><TexteRefs texte={s.transition} /></p>}
                <h2 class="phase__titre ens-point"><span class="phase__num">{s.numero}</span>{avecPoint(s.titre)}</h2>
                {s.references.length > 0 && <p class="section-ens__refs">{s.references.map((x) => <TexteRefs texte={x} />).reduce((a, b) => [a, ' · ', b])}</p>}
              </div>
              {s.blocs.map((b, j) => {
                const attr = va(pos[`s${i}b${j}`]);
                return b.verset ? <div {...attr}><CarteCitation reference={b.verset} /></div>
                  : b.sous_titre ? <h3 class="section-ens__sous" {...attr}>{avecPoint(b.sous_titre)}</h3>
                  : <p class="section-ens__texte" {...attr}><TexteRefs texte={b.texte} /></p>;
              })}
            </section>
          ))}
          <AppelFinal e={e} premier={pos.appel} />
        </LecteurConcentre>
      )}
    </div>
    </>
  );
}

// Questions de compréhension à la fin de l'enseignement : on coche, on vérifie, on voit ce qu'il faut revoir.
export function Questions({ e }) {
  const [rep, setRep] = useState({});
  const [verifie, setVerifie] = useState(false);
  const qs = e.questions, bonnes = qs.filter((q, i) => rep[i] === q.reponse).length;
  const verifier = () => { setVerifie(true); marquerLu(e.id); terminer('ens-' + e.id); compter('enseignement-fini', e.id); if (bonnes === qs.length) compter('questions-reussies', e.id); };
  return (
    <section class="carte bloc questions-ens">
      <h3><span class="ligne__icone"><Icone nom="cible" /></span> As-tu bien compris ?</h3>
      <p class="ligne__desc">Réponds aux {qs.length} questions, puis appuie sur « Voir mes réponses ».</p>
      {qs.map((q, i) => (
        <fieldset class="question-ens">
          <legend><b>{i + 1}.</b> {q.question}</legend>
          {q.choix.map((c, k) => {
            const etat = !verifie ? '' : k === q.reponse ? ' choix-ens--bon' : rep[i] === k ? ' choix-ens--faux' : '';
            return (
              <label class={'choix-ens' + etat}>
                <input type="radio" name={'q' + i} checked={rep[i] === k} disabled={verifie} onChange={() => setRep({ ...rep, [i]: k })} />
                <span>{c}</span>
              </label>
            );
          })}
          {verifie && <p class={'reponse-ens ' + (rep[i] === q.reponse ? 'reponse-ens--bon' : 'reponse-ens--faux')}>
            <b>{rep[i] === q.reponse ? 'Juste !' : 'Pas tout à fait.'}</b> <TexteRefs texte={q.explication} />
            {rep[i] !== q.reponse && q.section && <> <a class="lien" href={'#point-' + q.section} onClick={(ev) => { ev.preventDefault(); document.getElementById('point-' + q.section)?.scrollIntoView({ behavior: 'smooth' }); }}>Revoir le point {q.section}</a></>}</p>}
        </fieldset>
      ))}
      {!verifie
        ? <button class="bouton bouton--plein" style="width:100%" disabled={Object.keys(rep).length < qs.length} onClick={verifier}>Voir mes réponses</button>
        : <>
            <p class="score-ens">{bonnes} bonne{bonnes > 1 ? 's' : ''} réponse{bonnes > 1 ? 's' : ''} sur {qs.length}. {bonnes === qs.length ? 'Bravo, tu as compris l\'essentiel !' : 'Relis les points indiqués, puis réessaie.'}</p>
            <button class="bouton bouton--contour" style="width:100%" onClick={() => { setRep({}); setVerifie(false); }}>Recommencer</button>
          </>}
    </section>
  );
}

// Fin d'enseignement : outils de l'application à utiliser ensuite (parcours, leçons, pas).
function Ressources({ items }) {
  return (
    <section class="carte bloc prieres-liees">
      <h3><span class="ligne__icone"><Icone nom="note" /></span> Pour aller plus loin</h3>
      <p class="ligne__desc">Tout ce qu'il te faut est déjà dans l'application :</p>
      <div class="liste">
        {items.map((it) => (
          <a class="carte ligne" href={it.lien}>
            <span class="ligne__corps"><span class="ligne__titre" style="display:block">{it.titre}</span>{it.desc && <span class="ligne__desc">{it.desc}</span>}</span>
            <Icone nom="chevron" taille={20} />
          </a>
        ))}
      </div>
    </section>
  );
}

// Fin d'enseignement : passer directement à la prière qui correspond (en mode guidé à la voix).
function PrieresLiees({ liens }) {
  const items = liens.map((l) => {
    const [type, id] = l.split(':');
    if (type === 'jeune') return { titre: 'Mon rythme de jeûne', image: '/assets/photos/grandir-notes-lampe.webp', lien: '#/priere/jeune', desc: 'Choisir mon jour de jeûne, les programmes, comment jeûner sans danger' };
    if (type === 'retraite') return { titre: 'Vivre ma retraite', image: '/assets/paysages/chemin-oliviers.webp', lien: '#/priere/retraite', desc: 'Deux heures, une matinée ou une journée, une étape à la fois' };
    if (type === 'pq') return { titre: 'Prier pour un proche', image: '/assets/priere/priere-pour-un-malade.webp', lien: '#/priere/pour-quelqu-un', desc: 'Programmes de prière et de jeûne pour un malade, un foyer, un enfant prodigue, un emploi, un examen' };
    if (type === 'enseignement') { const e = ENSEIGNEMENTS.find((x) => x.id === id); return e && { titre: e.titre, image: e.image, lien: '#/grandir/enseignement/' + id, desc: "L'enseignement suivant" }; }
    const x = type === 'theme' ? PRIERES.find((p) => p.id === id) : null;
    return x && { titre: x.titre, image: x.image, lien: `#/priere/${type}/${id}?guide=1` };
  }).filter(Boolean);
  // Les prières liées qui n'existent plus ne sont plus proposées : on offre à la place la prière du jour.
  if (!items.length) items.push({ titre: 'Prier comme Paul : la prière du jour', image: '/assets/photos/prier-colline-soleil.webp', lien: '#/priere/jour/aujourdhui', desc: 'Une fiche de prière chaque jour, guidée à la voix' });
  return (
    <section class="carte bloc prieres-liees">
      <h3><span class="ligne__icone"><Icone nom="priere" /></span> Et maintenant, passe à la prière</h3>
      <p class="ligne__desc">Ce que tu viens d'entendre doit devenir prière. Choisis un moment de prière guidé à la voix :</p>
      <div class="liste">
        {items.map((it) => (
          <a class="carte theme" href={it.lien}>
            {it.image && <img src={it.image} alt="" loading="lazy" />}
            <span class="ligne__corps"><span class="ligne__titre" style="display:block">{it.titre}</span><span class="ligne__desc">{it.desc || 'Écoute, répète et prie'}</span></span>
            <Icone nom="chevron" taille={20} />
          </a>
        ))}
      </div>
    </section>
  );
}

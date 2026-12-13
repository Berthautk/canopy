import { illustrations } from '../../donnees/illustrations.js';
import { Icone } from '../../composants/Icone.jsx';
import { CarteVerset } from '../../composants/Verset.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { useVoixActive } from '../../composants/Ecouter.jsx';
import { PileCartes, effacerProgres } from '../../composants/PileCartes.jsx';
import { LecteurConcentre, cartesAvantLecture, repriseLecture, voixLectureAvant } from '../../composants/Lecteur.jsx';
import { LienVideo } from '../../composants/LienVideo.jsx';
import { useEffect, useState, useRef } from 'preact/hooks';
import { chargerEnseignement } from '../../donnees/contenu.js';
import { partager } from '../../outils/partage.js';
import { SujetsACocher, blocsSujets } from '../priere/Veille.jsx';
import { compter } from '../../donnees/mesure.js';
import { marquerOuvert, marquerLu, retenirPartie, lectures } from '../../donnees/lectures.js';
import { avancer, terminer } from '../../donnees/activites.js';
import { useGardeSortie } from '../../composants/SortieAvantFin.jsx';
import { useSignal } from '../../outils/signal.js';
import { PRIERES, COMBAT, VEILLES, ENSEIGNEMENTS, NIVEAUX, suiteDuNiveau, lienDe } from '../../donnees/contenu.js';
import { listeObjectifs } from '../../outils/typographie.js';

// Le niveau qui contient cet enseignement, son numéro (ENS3) et l'enseignement suivant dans la suite du niveau.
function placeDans(id) {
  for (const n of NIVEAUX) {
    const suite = suiteDuNiveau(n), i = suite.findIndex((x) => x.id === id);
    if (i >= 0) return { niv: n.id, nom: n.nom, num: suite[i].num, total: suite.length, etape: n.etapes[suite[i].etape]?.titre, suivant: suite[i + 1] || null };
  }
  return null;
}

// Liste ordonnée de tout ce qui se lit à voix haute ; l'index sert aussi au surlignage.
function plan(e) {
  const blocs = [], pos = {};
  const ajout = (cle, b) => { pos[cle] = blocs.length; blocs.push(b); };
  const par = !e.auteur || e.auteur === 'Yeshaya' ? '' : e.auteur.startsWith('Pasteur') ? '. Enseignement du ' + e.auteur.replace(/^Pasteur/, 'pasteur') : '. Par ' + e.auteur + (e.traduction ? ', traduit de l\'anglais' : '');
  ajout('titre', { texte: `${e.titre}. ${e.resume || ''}${par}.` });
  if (e.verset_de_base) ajout('base', { reference: e.verset_de_base });
  if (e.objectifs?.length) ajout('objectifs', { texte: 'Objectifs. ' + e.objectifs.join('. ') });
  if (e.introduction) ajout('intro', { texte: e.introduction });
  e.sections.forEach((s, i) => {
    ajout(`s${i}`, { texte: `${s.transition ? s.transition + ' ' : ''}Point ${s.numero}. ${s.titre}${/[.!?…]$/.test(s.titre) ? '' : '.'}` });
    s.blocs.forEach((b, j) => ajout(`s${i}b${j}`, b.verset ? { reference: b.verset } : { texte: b.texte || (b.sous_titre && /[.!?…:;»)]$/.test(b.sous_titre.trim()) ? b.sous_titre : b.sous_titre + '.') }));
  });
  if (e.sujets?.length) { ajout('sujets', { texte: 'Sujets de prière.' }); blocsSujets(e.sujets).forEach((b) => blocs.push(b)); }
  return { blocs, pos };
}


// Enseignement : une page courte (titre, résumé, un seul bouton), puis la lecture seule, sur tout l'écran.
// Avant de lire, des cartes une à la fois : reprendre ou recommencer, le sujet, lire ou écouter.
// Avant la lecture, la page reste légère : les questions et le travail viennent après l'enseignement.
export function AvantLecture({ questions, devoir, pl, retour }) {
  const apres = [questions ? `${questions} question${questions > 1 ? 's' : ''} pour vérifier que tu as compris` : null, devoir ? 'le travail de la semaine' : null].filter(Boolean);
  return (
    <>
      {apres.length > 0 && <p class="avant-lecture">Après la lecture : {apres.join(', puis ')}.</p>}
      {pl && <a class="lien avant-lecture__retour" href={'#/grandir/niveau/' + pl.niv}>Voir tous les enseignements de {pl.nom}</a>}
      {retour}
    </>
  );
}

export function EnseignementEcrit({ id, ecouter }) {
  const [etat, setEtat] = useState({ chargement: true });
  const [pile, setPile] = useState(false);
  const [lecture, setLecture] = useState(null);          // { partie, voix } quand la lecture est ouverte
  const [voixChoisie, setVoixChoisie] = useState(voixLectureAvant);
  const l = useSignal(lectures);
  useEffect(() => {
    let actif = true; setEtat({ chargement: true }); setPile(false); setLecture(null);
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
  if (etat.chargement) return <div class="page"><p class="verset__attente" style="margin-top:16px">Chargement de l'enseignement…</p></div>;
  if (etat.erreur) return <div class="page"><p class="verset__erreur" style="margin-top:16px">Cet enseignement n'est pas encore sur ton téléphone. Connecte-toi une fois à Internet pour l'ouvrir : il restera ensuite disponible hors ligne.</p></div>;
  if (!e) return <div class="page"><p class="ligne__desc">Enseignement introuvable.</p></div>;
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
  return (
    <div class="page enseignement-ecrit">
      <div class="theme-hero"><img src={e.image} alt="" />
        <div class="theme-hero__texte"><span class="pastille pastille--or">{e.theme} · {e.lecture_minutes} min de lecture</span><h2>{e.titre}</h2></div></div>
      <p class="veille__theme">{e.resume}</p>
      {e.auteur && e.auteur !== 'Yeshaya' && <p class="auteur-ens">{e.auteur}{e.autorisation === 'oui' && <span class="ecouter__autorisation"><Icone nom="verifie" taille={14} /> Utilisé avec autorisation</span>}
        {e.autorisation === 'domaine_public' && <span class="ligne__desc">Domaine public · traduit de l'anglais</span>}</p>}

      <button class="carte ouvrir-lecture" onClick={() => setPile(true)}>
        <span class="ouvrir-lecture__icone"><Icone nom={r ? 'rejouer' : 'lecture'} taille={28} /></span>
        <span class="ligne__corps">
          <span class="ouvrir-lecture__titre">{r ? 'Continuer la lecture' : lu ? 'Relire l\'enseignement' : 'Lire l\'enseignement'}</span>
          <span class="ligne__desc">{r?.partie >= 2 ? `Tu es à la partie ${r.partie} sur ${nb}` : `${nb} partie${nb > 1 ? 's' : ''} · environ ${e.lecture_minutes || 20} min · à lire ou à écouter`}</span>
        </span>
        <Icone nom="chevron" taille={22} />
      </button>
      {lu && <p class="hors-ligne-ok" style="justify-content:center;margin-top:8px"><Icone nom="verifie" taille={18} /> Enseignement lu</p>}
      <LienVideo url={e.video} duree={e.video_duree} auteur={e.auteur} />

      {!lu && <AvantLecture questions={e.questions?.length} devoir={e.devoir?.length > 0} pl={pl} />}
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
        {e.prieres_liees?.length > 0 && <PrieresLiees liens={e.prieres_liees} />}
        {e.ressources?.length > 0 && <Ressources items={e.ressources} />}
        {pl && (
          <section class="carte bloc suite-ens">
            <p class="ligne__desc" style="margin-top:0">ENS{pl.num} sur {pl.total} · {pl.nom}{pl.etape ? ' · ' + pl.etape : ''}</p>
            {pl.suivant && <a class="bouton bouton--or" style="width:100%" href={lienDe(pl.suivant)}>Suite : ENS{pl.suivant.num} · {pl.suivant.titre} <Icone nom="chevron" taille={18} /></a>}
            <a class="bouton bouton--contour" style="width:100%;margin-top:8px" href={'#/grandir/niveau/' + pl.niv}>Voir tous les enseignements de {pl.nom}</a>
          </section>)}
        <button class="bouton bouton--contour" style="width:100%;margin-top:16px" onClick={() => partager({ titre: e.titre, texte: `${e.titre}\n${e.resume}${e.video ? '\nVidéo : ' + e.video : ''}`, chemin: 'grandir/enseignement/' + e.id })}>
          <Icone nom="partager" taille={18} /> Partager cet enseignement</button>
        {e.titre_original && <p class="source-mention"><b>Titre original :</b> {e.titre_original}</p>}
        {e.traduction && <p class="source-mention">{e.traduction}</p>}
        {e.source && <p class="source-mention">{e.source === 'Yeshaya' ? 'Source : Yeshaya' : e.source}</p>}
      </div>}

      {pile && <PileCartes etiquette={'Avant de lire : ' + e.titre} fermer={() => setPile(false)} libelleFin="Commencer la lecture"
        terminer={() => ouvrir({ partie: 0, voix: voixChoisie, depuisDebut: true })}
        cartes={cartesAvantLecture({ id, titre: e.titre, icone: 'grandir', voixChoisie, choisirVoix: setVoixChoisie, ouvrir,
          texte: e.objectifs?.length ? 'Tu vas apprendre : ' + listeObjectifs(e.objectifs) + '.' : e.resume })} />}

      {lecture && (
        <LecteurConcentre id={id} titre={e.titre} blocs={blocs} depart={lecture} nbParties={nb} fermer={() => setLecture(null)} finir={finir} surBas={() => { marquerLu(id); terminer('ens-' + id); }}
          libelleFin={e.questions?.length ? 'J\'ai fini : répondre aux questions' : "J'ai fini de lire"}
          surPartie={(n, ratio) => { retenirPartie(id, n); avancer({ cle: 'ens-' + id, type: 'enseignement', titre: e.titre, lien: '#/grandir/enseignement/' + id, fraction: ratio, libelle: `partie ${n} sur ${nb}` }); }}>
          <h1 class="lecteur__grand-titre" {...va(pos.titre)}>{e.titre}</h1>
          {e.verset_de_base && <div {...va(pos.base)}><CarteVerset reference={e.verset_de_base} /></div>}
          {e.objectifs?.length > 0 && (
            <section class="lecteur__objectifs" {...va(pos.objectifs)}><h3>Dans cet enseignement</h3>
              <ul class="objectifs">{e.objectifs.map((o) => <li><Icone nom="verifie" taille={16} /><span><TexteRefs texte={o} /></span></li>)}</ul></section>
          )}
          {e.introduction && <div class="ens-intro" {...va(pos.intro)}>{e.introduction.split('\n\n').map((t) => <p class="section-ens__texte"><TexteRefs texte={t} /></p>)}</div>}
          {e.sections.map((s, i) => (
            <section class="section-ens" id={'point-' + s.numero} data-partie={i + 1}>
              {imgs[i] && <img class="section-ens__image" src={imgs[i]} alt="" loading="lazy" />}
              <div {...va(pos[`s${i}`])}>
                {s.transition && <p class="section-ens__transition"><TexteRefs texte={s.transition} /></p>}
                <h2 class="phase__titre ens-point"><span class="phase__num">{s.numero}</span>{s.titre}</h2>
                {s.references.length > 0 && <p class="section-ens__refs">{s.references.map((x) => <TexteRefs texte={x} />).reduce((a, b) => [a, ' · ', b])}</p>}
              </div>
              {s.blocs.map((b, j) => {
                const attr = va(pos[`s${i}b${j}`]);
                return b.verset ? <div {...attr}><CarteVerset reference={b.verset} /></div>
                  : b.sous_titre ? <h3 class="section-ens__sous" {...attr}>{b.sous_titre}</h3>
                  : <p class="section-ens__texte" {...attr}><TexteRefs texte={b.texte} /></p>;
              })}
            </section>
          ))}
          {e.sujets?.length > 0 && <><h2 class="titre-section" {...va(pos.sujets)}>Sujets de prière</h2><SujetsACocher sujets={e.sujets} voixId={id} debut={pos.sujets + 1} /></>}
        </LecteurConcentre>
      )}
    </div>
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
    if (type === 'pq') return { titre: 'Prier pour un proche', image: '/assets/priere/priere-pour-un-malade.webp', lien: '#/priere/pour-quelqu-un', desc: 'Programmes de prière et de jeûne pour un malade, un foyer, un enfant prodigue, un emploi, un examen' };
    if (type === 'enseignement') { const e = ENSEIGNEMENTS.find((x) => x.id === id); return e && { titre: e.titre, image: e.image, lien: '#/grandir/enseignement/' + id, desc: "L'enseignement suivant" }; }
    const x = type === 'theme' ? PRIERES.find((p) => p.id === id) : type === 'combat' ? COMBAT.find((c) => c.id === id) : VEILLES.find((v) => v.id === 'veille-' + id);
    return x && { titre: x.titre, image: x.image, lien: `#/priere/${type}/${id}?guide=1` };
  }).filter(Boolean);
  if (!items.length) return null;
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

// Un enseignement écrit : on charge son texte, puis la fiche commune (FicheEns.jsx) l'ouvre, le fait lire et le termine.
import { useEffect, useState } from 'preact/hooks';
import { illustrations } from '../../donnees/illustrations.js';
import { Icone } from '../../composants/Icone.jsx';
import { LienVideo } from '../../composants/LienVideo.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { chapitresAppel } from '../../composants/DonnerSaVie.jsx';
import { useGardeSortie } from '../../composants/SortieAvantFin.jsx';
import { retour } from '../../outils/routeur.js';
import { useSignal } from '../../outils/signal.js';
import { partager } from '../../outils/partage.js';
import { chargerEnseignement, estDeNous, nomAuteur, PRIERES, ENSEIGNEMENTS } from '../../donnees/contenu.js';
import { marquerOuvert, marquerLu, retenirPartie, lectures } from '../../donnees/lectures.js';
import { avancer, terminer } from '../../donnees/activites.js';
import { atelier, avecPoint } from './pagesEns.jsx';
import { FicheEns } from './FicheEns.jsx';

// Une phrase, pas plus : la première du résumé (deux si la première est très courte).
export const premierePhrase = (t) => { const l = (t || '').match(/[^.!?…]+[.!?…]+(\s*»)?/g) || [t || '']; return (l[0].trim().split(' ').length < 6 && l[1] ? l[0] + l[1] : l[0]).trim(); };

// Pendant le chargement, ou si le texte n'est pas encore sur le téléphone.
export const Attente = ({ children, erreur }) => <div class="ouv-attente"><button type="button" class="pas-rond" onClick={() => retour()} aria-label="Retour"><Icone nom="retour" taille={22} /></button><p class={erreur ? 'verset__erreur' : 'verset__attente'}>{children}</p></div>;

const mention = (e) => (estDeNous(e.auteur) ? 'Par Yeshaya' : e.auteur.startsWith('Pasteur') ? 'Enseignement du ' + e.auteur.replace(/^Pasteur/, 'pasteur') : e.adapte ? "D'après " + e.auteur + ', en français simple' : 'Par ' + e.auteur + (e.traduction ? ", traduit de l'anglais" : ''));

// Les pages, dans l'ordre : pour commencer, le passage, les objectifs, les points, l'invitation, les questions, la décision, le travail de la semaine.
const composer = (e) => (va, { Decision, questions }) => {
  const a = atelier(va), imgs = illustrations(e), nb = e.sections.length;
  a.chapitre({ etape: 'Pour commencer', titre: 'Pour commencer', dit: `${avecPoint(e.titre)}\n${mention(e)}.`, items: [a.libre(<p class="ens-page__auteur">{mention(e)}</p>, 4), ...(e.introduction || '').split('\n\n').filter(Boolean).map(a.texte)] });
  if (e.verset_de_base) a.chapitre({ etape: 'Le passage', titre: 'Le passage', items: [a.verset(e.verset_de_base)] });
  if (e.objectifs?.length) a.chapitre({ etape: 'Ce que tu vas apprendre', titre: 'Ce que tu vas apprendre', items: [{ mots: 60, v: () => <ul class="objectifs" {...a.lire({ texte: e.objectifs.join('\n') })}>{e.objectifs.map((o) => <li><Icone nom="verifie" taille={18} /><span><TexteRefs texte={o} /></span></li>)}</ul> }] });
  e.sections.forEach((s, i) => a.chapitre({
    partie: i + 1, sur: `Point ${i + 1} sur ${nb}`, titre: s.titre, avant: s.transition, image: imgs[i], dit: `${s.transition ? s.transition + ' ' : ''}Point ${s.numero}. ${avecPoint(s.titre)}`,
    items: [...s.blocs.map(a.bloc), s.references.length > 0 && a.libre(<p class="section-ens__refs">{s.references.map((x) => <TexteRefs texte={x} />).reduce((x, b) => [x, ' · ', b])}</p>, 5)],
  }));
  chapitresAppel(a, e);
  questions.forEach((q, i) => a.chapitre({ etape: 'As-tu bien compris ?', titre: 'As-tu bien compris ?', muet: true, items: [a.libre(<><p class="ens-page__sur">Question {i + 1} sur {questions.length}</p>{q}</>)] }));
  if (e.decision) a.chapitre({ etape: 'Ma décision', titre: "Ma décision aujourd'hui", items: [a.texte(e.decision), a.libre(<Decision />, 10)] });
  if (e.devoir?.length) a.chapitre({ etape: 'Travail de la semaine', titre: 'Travail de la semaine', muet: true, items: [a.libre(<><p class="ligne__desc">À faire seul avec ta Bible, puis à partager ou corriger avec ton groupe ou ton responsable.</p><ol class="ens-page__devoir">{e.devoir.map((x) => <li><TexteRefs texte={x} /></li>)}</ol></>)] });
  return a;
};

export function EnseignementEcrit({ id, ecouter, reprendre }) {
  const [etat, setEtat] = useState({});
  const l = useSignal(lectures);
  useEffect(() => {
    let actif = true; setEtat({});
    chargerEnseignement(id).then((e) => actif && setEtat({ e })).catch(() => actif && setEtat({ erreur: true }));
    return () => { actif = false; };
  }, [id]);
  const e = etat.e?.id === id ? etat.e : null;
  useEffect(() => { if (e) marquerOuvert(id); }, [!!e, id]);
  useGardeSortie(() => {
    const x = lectures.valeur, n = x.parties?.[id] || 0;
    return e && n >= 2 && !x.lus.includes(id) ? { cle: 'ens-' + id, type: 'enseignement', titre: e.titre, libelle: `partie ${n} sur ${e.sections.length}`, lien: '#/grandir/enseignement/' + id } : null;
  });
  if (etat.erreur) return <Attente erreur>Cet enseignement n'est pas encore sur ton téléphone. Connecte-toi une fois à Internet pour l'ouvrir : il restera ensuite disponible hors ligne.</Attente>;
  if (!e) return <Attente>Chargement de l'enseignement…</Attente>;
  const nb = e.sections.length, noterFin = () => { marquerLu(id); terminer('ens-' + id); };
  const versets = [e.verset_de_base, ...e.sections.flatMap((s) => s.blocs.map((b) => b.verset))];
  const d = {
    id, x: { type: 'ens', id }, invite: e.fin === 'complet', titre: e.titre, image: e.image, phrase: premierePhrase(e.resume), resume: e.resume, minutes: e.lecture_minutes, nb, mention: mention(e), auteur: nomAuteur(e.auteur), embleme: estDeNous(e.auteur),
    verset: e.verset_de_base, versets, objectifs: e.objectifs, points: e.sections.map((s) => s.titre), decision: e.decision, questions: e.questions, sujets: e.sujets, lu: l.lus.includes(id), noterFin, noterBas: noterFin,
    droits: e.autorisation === 'domaine_public' ? " · Domaine public, traduit de l'anglais" : e.autorisation === 'oui' ? ' · Utilisé avec autorisation' : '',
    partager: () => partager({ titre: e.titre, texte: `${e.titre}\n${e.resume}${e.video ? '\nVidéo : ' + e.video : ''}`, chemin: 'grandir/enseignement/' + id }),
    surPartie: (n, ratio) => { retenirPartie(id, n); avancer({ cle: 'ens-' + id, type: 'enseignement', titre: e.titre, lien: '#/grandir/enseignement/' + id, fraction: ratio, libelle: `partie ${n} sur ${nb}` }); },
    ressources: (e.prieres_liees?.length || e.ressources?.length || e.video) ? <>
      {e.prieres_liees?.length > 0 && <PrieresLiees liens={e.prieres_liees} />}
      {e.ressources?.length > 0 && <Ressources items={e.ressources} />}
      {e.video && <LienVideo url={e.video} duree={e.video_duree} auteur={e.auteur} />}</> : null,
    sources: <>
      {e.titre_original && <p class="source-mention"><b>Titre original :</b> {e.titre_original}</p>}
      {e.traduction && <p class="source-mention">{e.traduction}</p>}
      {e.source && <p class="source-mention">{e.source === 'Yeshaya' ? 'Source : Yeshaya' : e.source}</p>}</>,
  };
  return <FicheEns key={id} d={d} composer={composer(e)} ecouter={ecouter} reprendre={reprendre} />;
}

// Fin d'enseignement : outils de l'application à utiliser ensuite (parcours, leçons, pas).
function Ressources({ items }) {
  return (
    <section class="carte bloc prieres-liees">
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

import { useEffect, useRef, useState } from 'preact/hooks';
import { get, set } from 'idb-keyval';
import { Icone } from '../../composants/Icone.jsx';
import { usePassage, CarteCitation } from '../../composants/Verset.jsx';
import { LeconEnEtapes } from '../../composants/Lecteur.jsx';
import { meditationDuJour } from '../../donnees/contenu.js';
import { ecrireReference, lireReference } from '../../bible/references.js';
import { revenirA } from '../../outils/routeur.js';
import { partager } from '../../outils/partage.js';
import { compter } from '../../donnees/mesure.js';
import { SeancePaul, ChoixDuree } from '../priere/PriereDuJour.jsx';
import { cocherPas, placeDuPas } from '../../donnees/journee.js';
import { numeroDuJour, suffixeTour, chargerJour, aLecon, passageMedite } from '../../donnees/priereDuJour.js';
import { PassageCite } from '../priere/Priere.jsx';
import { etapesLecon } from '../priere/LeconPaul.jsx';

const CLE = 'yeshaya:reflexions';
// Les questions de la méditation biblique : on les pose à chaque texte avant de lire le commentaire.
const QUESTIONS = [
  'Qui parle dans ce texte, et à qui ?',
  'Que se passe-t-il ? Quel est le contexte ?',
  'Que m\'apprend ce texte sur Dieu (le Père, Jésus, le Saint-Esprit) ?',
  'Que m\'apprend-il sur moi, sur l\'homme ?',
  'Y a-t-il un ordre à obéir, une promesse à saisir, un péché à éviter, un exemple à suivre ?',
  'Qu\'est-ce que Dieu me dit personnellement aujourd\'hui ?',
  'Que vais-je faire concrètement aujourd\'hui ?',
];

// Une seule chose à l'écran : le texte, puis chaque question, puis l'explication, le défi, le verset, la prière.
// Même format que toutes les leçons (voir LeconEnEtapes).
const IMAGE = '/assets/photos/prier-colline-soleil.webp';
const dateDuJour = () => new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const passer = (nom) => dispatchEvent(new CustomEvent('yeshaya:etape', { detail: nom }));

// Les réponses restent sur le téléphone. Elles se gardent toutes seules, à chaque lettre.
function useReponses(cle, id) {
  const [rep, setRep] = useState({}), ici = useRef({}), note = useRef(false);
  useEffect(() => { get(CLE).then((t) => { const x = (t || {})[cle]; if (x?.reponses) { ici.current = x.reponses; setRep(x.reponses); } }).catch(() => {}); }, [cle]);
  const ecrire = (k, texte) => {
    ici.current = { ...ici.current, [k]: texte }; setRep(ici.current);
    get(CLE).catch(() => ({})).then((t) => set(CLE, { ...(t || {}), [cle]: { reponses: ici.current, date: new Date().toISOString() } })).catch(() => {});
    if (!note.current) { note.current = true; compter('meditation', id); }
  };
  return [rep, ecrire];
}
// Les questions, une par écran.
const etapesQuestions = (questions, rep, ecrire, apres, cleQ = (i) => i) => questions.map((q, i) => ({
  nom: `Question ${i + 1} sur ${questions.length}`, blocs: [{ lire: { texte: q }, rendu: (x) => <p class="meditation__q" {...x}>{q}</p> }],
  libre: <>
    <textarea class="champ champ--zone" rows={5} value={rep[cleQ(i)] || ''} placeholder="Ma réponse (elle reste sur ton téléphone)…" aria-label={q} onInput={(e) => ecrire(cleQ(i), e.currentTarget.value)} />
    <button type="button" class="lien" onClick={() => passer(apres)}>Passer les questions</button>
  </>,
}));

// Quand le jour de « Prier comme Paul » a sa narration, la méditation se fait sur ce même passage (voir MeditationPaul).
// Sinon, la méditation de la liste, comme avant.
export function Meditation({ journee }) {
  const n = numeroDuJour() || 1;
  const [f, setF] = useState(undefined);
  useEffect(() => { let actif = true; chargerJour(n).then((x) => actif && setF(x || null)).catch(() => actif && setF(null)); return () => { actif = false; }; }, [n]);
  if (f === undefined) return <div class="page"><p class="verset__attente">Chargement de la méditation du jour…</p></div>;
  return aLecon(f) ? <MeditationPaul f={f} journee={journee} /> : <MeditationListe />;
}

function MeditationListe() {
  const m = meditationDuJour(), etat = usePassage(m.reference);
  const [rep, ecrire] = useReponses(m.id, m.id);
  const P = (t) => ({ lire: { texte: t }, rendu: (x) => <p class="section-ens__texte" {...x}>{t}</p> });
  const partage = () => partager({ titre: m.titre, texte: `${m.titre}\n« ${etat.texte} » — ${ecrireReference(etat.ref)} (LSG)\n\nDéfi du jour : ${m.defi}`, chemin: 'bible/meditation' });
  return <LeconEnEtapes id={'meditation-' + m.id} image={IMAGE} haut={'Méditation du jour · ' + dateDuJour()} titre={m.titre}
    sous={`Un texte, ${QUESTIONS.length + 1} questions, une explication`} motFin="Ta méditation est terminée !" reprend direct={0} finir={() => revenirA('accueil')}
    etapes={[
      { nom: 'Lire le texte', blocs: [{ lire: { reference: m.reference }, rendu: (x) => <div {...x}><PassageCite reference={m.reference} /></div> }], libre: <p class="ligne__desc">Lis le texte lentement, une ou deux fois.</p> },
      ...etapesQuestions([...QUESTIONS, 'Et pour aller plus loin : ' + m.question], rep, ecrire, "L'explication", (i) => (i < QUESTIONS.length ? i : 'q')),
      { nom: "L'explication", blocs: m.texte.map(P) },
      { nom: 'Le défi du jour', blocs: [P(m.defi)] },
      { nom: 'Le verset à mémoriser', blocs: [{ lire: { reference: m.memoriser }, rendu: (x) => <div {...x}><CarteCitation reference={m.memoriser} /></div> }], libre: <a class="lien" href="#/jouer/memoriser">M'exercer à le mémoriser</a> },
      { nom: 'Prière', blocs: [{ lire: { texte: m.priere }, rendu: (x) => <p class="section-ens__texte" {...x}><em>{m.priere}</em></p> }],
        libre: etat.texte && <button type="button" class="lien" onClick={partage}><Icone nom="partager" taille={18} /> Partager cette méditation</button> },
    ]} />;
}

// Méditation sur le passage du jour de « Prier comme Paul » : le passage (le même que « Ma prière »), les 7 questions,
// la leçon du jour comme explication, le défi, le verset à mémoriser, puis la prière du jour, ici même.
function MeditationPaul({ f, journee }) {
  const id = 'paul-' + f.jour, cle = id + suffixeTour(f.jour);   // cle : ce qui reste sur le téléphone, nouveau à chaque tour
  const titre = f.lecon.titre, passages = passageMedite(f), memoriser = f.verset_du_jour || f.verset?.reference;
  // On vient de lire ce même passage au premier pas de la journée : on ne le fait pas relire, on commence par les questions.
  const net = (r) => { const x = r && lireReference(r); return x ? ecrireReference(x) : r; };
  const dejaLu = journee && passages.length === 1 && net(passages[0]) === net(memoriser);
  const [duree, setDuree] = useState('courte'), [seance, setSeance] = useState(false);
  const [rep, ecrire] = useReponses(cle, id);
  const place = journee ? placeDuPas('meditation') : null;
  const fini = () => { cocherPas('verset'); cocherPas('meditation'); };   // dès l'écran de fin : la flamme de l'accueil monte
  // La méditation est finie : on prie tout de suite, ici même, sans repasser par la fiche du jour.
  const prier = () => { fini(); compter('priere-du-jour', id); setSeance(true); };
  const lecon = etapesLecon(f);
  return <LeconEnEtapes id={'meditation-' + cle} image={IMAGE} haut={place ? `Ma journée avec Dieu · ${place.n} sur ${place.total}` : 'Méditation du jour · ' + dateDuJour()} titre={titre}
    sous={`Un texte, ${QUESTIONS.length} questions, un enseignement`} motFin="Ta méditation est terminée !" surFin={fini} finir={() => revenirA('accueil')} priere={prier}
    finContenu={<><p><b>Maintenant, prie ce passage.</b> Combien de temps as-tu ?</p><ChoixDuree j={f} mode={duree} choisir={setDuree} /></>}
    quitter={journee ? () => revenirA('accueil') : undefined} reprend direct={dejaLu ? 1 : 0}
    etapes={[
      { nom: 'Le passage du jour', blocs: passages.map((r) => ({ lire: { reference: r }, rendu: (x) => <div {...x}><div class="passage-du-jour"><PassageCite reference={r} /></div></div> })), libre: <p class="ligne__desc">Il est court. Lis-le lentement, deux ou trois fois, et arrête-toi sur chaque mot.</p> },
      ...etapesQuestions(QUESTIONS, rep, ecrire, lecon[0].nom),
      ...lecon,
      memoriser && { nom: 'Le verset à mémoriser', blocs: [{ lire: { reference: memoriser }, rendu: (x) => <div {...x}><CarteCitation reference={memoriser} /></div> }],
        libre: <p><a class="lien" href="#/jouer/memoriser">M'exercer à le mémoriser</a> <button type="button" class="lien" onClick={() => partager({ titre, texte: `${titre}\nPassage du jour : ${passages.join(' ; ')}${f.defi ? '\n\nDéfi du jour : ' + f.defi : ''}`, chemin: 'bible/meditation' })}>Partager</button></p> },
    ]}
    reserve={seance && <SeancePaul j={f} mode={duree} fermer={() => setSeance(false)} quitter={() => revenirA('accueil')} retour="Revenir à la méditation" />} />;
}

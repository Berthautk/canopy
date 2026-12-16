import { Banniere } from '../../composants/Banniere.jsx';
import { useEffect, useState } from 'preact/hooks';
import { get, set } from 'idb-keyval';
import { Icone } from '../../composants/Icone.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { usePassage, TextePassage, CarteCitation } from '../../composants/Verset.jsx';
import { meditationDuJour } from '../../donnees/contenu.js';
import { BarreEcoute, useVoixActive } from '../../composants/Ecouter.jsx';
import { ecrireReference } from '../../bible/references.js';
import { partager } from '../../outils/partage.js';
import { compter } from '../../donnees/mesure.js';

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

// Écran 19 : méditation du jour, accordée au verset du jour.
// Une seule étape à l'écran : le texte, puis les questions une par une, puis la méditation, puis le défi et la prière.
const ETAPES = ['Lire le texte', 'Les questions', 'L\'explication', 'Pour aujourd\'hui'];
const cleEtape = (id) => 'yeshaya:meditation-etape:' + id;

export function Meditation() {
  const m = meditationDuJour();
  const etat = usePassage(m.reference);
  const [etape, setEtapeBrute] = useState(() => { try { return +localStorage.getItem(cleEtape(m.id)) || 0; } catch { return 0; } });
  const [q, setQ] = useState(0);
  const idVoix = m.id + ':' + etape;
  const va = useVoixActive(idVoix);
  const [rep, setRep] = useState({});
  useEffect(() => { get(CLE).then((t) => { const x = (t || {})[m.id]; if (x?.reponses) setRep(x.reponses); }).catch(() => {}); }, [m.id]);
  const enregistrer = async (silence) => {
    const t = (await get(CLE).catch(() => ({}))) || {};
    t[m.id] = { reponses: rep, date: new Date().toISOString() };
    await set(CLE, t).catch(() => {}); if (!silence) notifier('Réponses enregistrées'); compter('meditation', m.id);
  };
  const setEtape = (n) => { setEtapeBrute(n); try { localStorage.setItem(cleEtape(m.id), String(n)); } catch {} scrollTo(0, 0); };
  const d = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const date = d.charAt(0).toUpperCase() + d.slice(1);
  const toutes = [...QUESTIONS, 'Et pour aller plus loin : ' + m.question];
  const cleQ = (i) => (i < QUESTIONS.length ? i : 'q');

  // Ce que la voix lit à chaque étape (seulement ce qui est à l'écran).
  const blocs = [
    [{ texte: 'Méditation du jour. ' + m.titre + '.' }, { reference: m.reference }],
    [{ texte: toutes[q] }],
    m.texte.map((t) => ({ texte: t })),
    [{ texte: 'Le défi du jour. ' + m.defi }, { texte: 'Le verset à mémoriser.' }, { texte: 'Prière. ' + m.priere }],
  ][etape];

  return (
    <div class="page meditation">
      <Banniere image="/assets/photos/prier-colline-soleil.webp" titre={m.titre} sous={'Méditation du jour · ' + date} retour="bible" />
      <ol class="meditation__etapes" aria-label="Étapes de la méditation">
        {ETAPES.map((t, i) => <li class={i === etape ? 'actif' : i < etape ? 'fait' : ''} aria-current={i === etape ? 'step' : undefined}><span>{i + 1}</span>{t}</li>)}
      </ol>
      <BarreEcoute id={idVoix} titre={etape === 1 ? 'Écouter la question' : 'Écouter cette étape'} blocs={blocs} />

      {etape === 0 && (
        <section class="carte meditation__verset">
          {etat.ref && <h3 {...va(1)}>{ecrireReference(etat.ref)}</h3>}
          <p class="ligne__desc" style="margin:0">Lis le texte lentement, une ou deux fois.</p>
          <div {...va(1)}><TextePassage etat={etat} /></div>
          <button class="bouton bouton--or meditation__suite" onClick={() => setEtape(1)}>J'ai lu le texte : méditer<Icone nom="chevron" taille={18} /></button>
        </section>
      )}

      {etape === 1 && (
        <section class="carte meditation__bloc meditation__une-question">
          <p class="pastille pastille--or pastille--mini">Question {q + 1} sur {toutes.length}</p>
          <p class="meditation__q" {...va(0)}>{toutes[q]}</p>
          <textarea class="champ champ--zone" rows={4} value={rep[cleQ(q)] || ''} placeholder="Ma réponse (elle reste sur ton téléphone)…"
            onInput={(e) => setRep({ ...rep, [cleQ(q)]: e.currentTarget.value })} />
          <div class="meditation__nav">
            <button class="bouton bouton--contour" onClick={() => (q ? setQ(q - 1) : setEtape(0))}>Précédent</button>
            {q < toutes.length - 1
              ? <button class="bouton bouton--or" onClick={() => setQ(q + 1)}>Suivant</button>
              : <button class="bouton bouton--or" onClick={() => { enregistrer(true); setEtape(2); }}>Continuer</button>}
          </div>
          <button class="lien" onClick={() => { enregistrer(true); setEtape(2); }}>Passer les questions</button>
        </section>
      )}

      {etape === 2 && (
        <section class="carte meditation__bloc meditation__texte">
          {m.texte.map((t, i) => <p {...va(i)}>{t}</p>)}
          <button class="bouton bouton--or meditation__suite" onClick={() => setEtape(3)}>Continuer<Icone nom="chevron" taille={18} /></button>
        </section>
      )}

      {etape === 3 && (
        <>
          <section class="carte meditation__bloc meditation__defi" {...va(0)}>
            <h3><span class="ligne__icone"><Icone nom="verifie" /></span> Le défi du jour</h3>
            <p>{m.defi}</p>
          </section>
          <section class="meditation__bloc" {...va(1)}>
            <h3 style="margin:14px 4px 8px">Le verset à mémoriser</h3>
            <CarteCitation reference={m.memoriser} />
            <a class="lien" href="#/jouer/memoriser" style="display:inline-block;margin:6px 4px 0">M'exercer à le mémoriser</a>
          </section>
          <section class="carte meditation__bloc meditation__priere" {...va(2)}>
            <h3><span class="ligne__icone"><Icone nom="priere" /></span> Prière</h3>
            <p><em>{m.priere}</em></p>
          </section>
          <div class="verset__actions" style="justify-content:center;margin-top:12px">
            <button class="bouton bouton--contour bouton--petit" onClick={() => { setQ(0); setEtape(0); }}><Icone nom="rejouer" taille={18} /> Recommencer</button>
            {etat.texte && <button class="bouton bouton--contour bouton--petit" onClick={() => partager({ titre: m.titre, texte: `${m.titre}\n« ${etat.texte} » — ${ecrireReference(etat.ref)} (LSG)\n\nDéfi du jour : ${m.defi}`, chemin: 'bible/meditation' })}>
              <Icone nom="partager" taille={18} /> Partager</button>}
          </div>
        </>
      )}
    </div>
  );
}

import { useState, useEffect } from 'preact/hooks';
import { Icone } from './Icone.jsx';
import { TetePas } from './Lecteur.jsx';
import { useRetourFerme } from './PileCartes.jsx';
import { voix, lireAVoixHaute, pauseVoix, reprendreVoix, arreterVoix } from '../audio/voix.js';
import { useSignal } from '../outils/signal.js';
import { usePassage, TextePassage } from './Verset.jsx';
import { lireReference, ecrireReference } from '../bible/references.js';

// Présentation illustrée (évangélisation) : une image apparaît, la voix explique ;
// le bouton « Suivant » ne s'active que lorsque la voix a fini. On ne peut pas sauter en avant.
// diapos = [{ image, titre, blocs: [{ texte } | { reference }] }]
export function Presentation({ id, titre, diapos, fermer, finale, surEtape }) {
  const [k, setK] = useState(0);
  useRetourFerme(fermer);
  const vid = id + '-presentation';
  const v = useSignal(voix);
  const d = diapos[k];
  const ici = v.id === vid;
  // « fini » ne vaut que pour la diapo en cours (évite qu'un double appui saute une image).
  const [lue, setLue] = useState(-1);
  useEffect(() => { if (ici && v.termine) setLue(k); }, [v.termine, v.id]);
  const fini = !v.disponible || v.muet || lue === k;   // sans voix sur le téléphone : on lit à son rythme, rien ne bloque
  const derniere = k === diapos.length - 1;

  useEffect(() => { if (v.disponible) lireAVoixHaute(vid, d.blocs); surEtape?.(k); }, [k]);
  useEffect(() => { if (fini) surEtape?.(k + 1); }, [fini, k]);
  useEffect(() => () => arreterVoix(), []);

  const b = ici ? d.blocs[v.index] || {} : {};
  const texte = !v.disponible ? d.blocs.filter((x) => x.texte).map((x) => x.texte).join('\n\n')
    : b.texte || d.titre;

  return (
    <div class="priere-guidee diaporama pas" role="dialog" aria-modal="true" aria-label={'Présentation : ' + titre}>
      <TetePas total={diapos.length} n={k} nom={`Image ${k + 1} sur ${diapos.length}`} sous={titre} retour={() => (k ? setK(k - 1) : fermer())} fermer={fermer} etiquette="Quitter" />
      <img class="diaporama__image" src={d.image} alt="" key={d.image + k} />
      <div class="priere-guidee__corps diaporama__texte">
        {b.reference && <EnteteVerset reference={b.reference} />}
        {ici && v.phrases.length ? <TexteSuivi v={v} verset={!!b.reference} />
          : b.reference ? <VersetDiapo reference={b.reference} /> : <p class="priere-guidee__texte">{texte}</p>}
      </div>
      {fini && derniere && finale}
      <div class="pas-bas">
        {v.disponible && (fini
          ? <button class="pas-bas__second" onClick={() => lireAVoixHaute(vid, d.blocs)}><Icone nom="rejouer" taille={20} /> Réécouter</button>
          : <button class="pas-bas__second" onClick={v.lecture ? pauseVoix : reprendreVoix}><Icone nom={v.lecture ? 'pause' : 'lecture'} taille={20} /> {v.lecture ? 'Pause' : 'Reprendre'}</button>)}
        <button class="pas-bas__suite" disabled={!fini} onClick={() => (derniere ? fermer() : setK(k + 1))}>{!fini ? 'Écoute…' : derniere ? 'Terminer' : 'Suivant'} <Icone nom={derniere ? 'verifie' : 'chevron'} taille={20} /></button>
      </div>
    </div>
  );
}

// Pendant la lecture d'un verset, son texte (Bible LSG) s'affiche à l'écran.
function VersetDiapo({ reference }) {
  const etat = usePassage(reference);
  return <div class="diaporama__verset"><TextePassage etat={etat} /></div>;
}

function EnteteVerset({ reference }) {
  const r = lireReference(reference);
  return <p class="priere-guidee__etape">📖 {r ? ecrireReference(r) : reference}</p>;
}

// Texte lu, coloré au rythme de la voix : phrases déjà lues, phrase en cours (et mot prononcé quand la voix le permet).
function TexteSuivi({ v, verset }) {
  const mot = (p) => {
    const m = v.mot; if (!m) return p;
    let fin = m.longueur ? m.debut + m.longueur : p.slice(m.debut).search(/[\s,.;:!?]/);
    if (!m.longueur) fin = fin < 0 ? p.length : m.debut + fin;
    return <>{p.slice(0, m.debut)}<mark class="suivi__mot">{p.slice(m.debut, fin)}</mark>{p.slice(fin)}</>;
  };
  return (
    <p class={'priere-guidee__texte suivi' + (verset ? ' suivi--verset' : '')}>
      {v.phrases.map((p, i) => <span class={i < v.iPhrase ? 'suivi__lu' : i === v.iPhrase ? 'suivi__encours' : 'suivi__avenir'}>{i === v.iPhrase ? mot(p) : p} </span>)}
    </p>
  );
}

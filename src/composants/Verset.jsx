import { useEffect, useState } from 'preact/hooks';
import { Icone } from './Icone.jsx';
import { lireReference, ecrireReference, cleVerset } from '../bible/references.js';
import { textePassage } from '../bible/bible.js';
import { annotations, basculerFavori } from '../donnees/annotations.js';
import { useSignal } from '../outils/signal.js';
import { partagerVerset } from './PartagerVerset.jsx';
import { citer } from '../outils/typographie.js';

// Charge le texte LSG d'une référence écrite dans un fichier de contenu (« Jn 3:16 »).
// phrase : un verset qui s'arrête au milieu d'une phrase est suivi jusqu'à son point (deux versets de plus, au maximum) ; la référence le dit.
export function usePassage(refTexte, phrase) {
  const [etat, setEtat] = useState({ chargement: true });
  useEffect(() => {
    const r = typeof refTexte === 'string' ? lireReference(refTexte) : refTexte;
    if (!r) { setEtat({ erreur: 'Référence inconnue : ' + refTexte }); return; }
    let actif = true, manque = false; setEtat({ chargement: true, ref: r });
    const charger = () => textePassage(r).then(async (vs) => { manque = false; let ref = r; if (phrase && r.v) [ref, vs] = await finirPhrase(r, vs); if (actif) setEtat({ ref, versets: vs, texte: vs.map((x) => x.texte.replace(/\n/g, ' ')).join(' ') }); })
      .catch(() => { manque = true; if (actif) setEtat({ ref: r, erreur: "Ce verset n'est pas encore sur ton téléphone. Il s'affichera au retour du réseau." }); });
    const relancer = () => { if (manque) charger(); };
    charger(); addEventListener('online', relancer);
    return () => { actif = false; removeEventListener('online', relancer); };
  }, [typeof refTexte === 'string' ? refTexte : JSON.stringify(refTexte)]);
  return etat;
}

const FINI = /[.!?…]\s*[»”"’]?\s*(— Pause\.)?$/;
async function finirPhrase(r, vs) {
  const x = [...vs]; if (!x.length || FINI.test(x[x.length - 1].texte)) return [r, vs];
  for (let n = 1; n <= 2; n++) {
    const de = (r.fin || r.v) + n, [s] = await textePassage({ code: r.code, c: r.c, v: de }); if (!s) break;
    x.push(s); if (FINI.test(s.texte)) return [{ ...r, fin: de }, x];
  }
  return [r, vs];
}

export const cheminMontrer = (r) => `montrer/${r.code}/${r.c}/${r.v}${r.fin ? '-' + r.fin : ''}`;
export const cheminLire = (r) => `bible/lire/${r.code}/${r.c}${r.v ? '/' + r.v : ''}`;

// Texte d'un passage entre guillemets français + référence.
export function TextePassage({ etat, grand }) {
  if (etat.erreur) return <p class="verset__erreur">{etat.erreur}</p>;
  if (etat.chargement) return <p class="verset__attente">Chargement du verset…</p>;
  return <p class={'verset__texte' + (grand ? ' verset__texte--grand' : '')}>«&nbsp;{citer(etat.texte)}&nbsp;»</p>;
}

// Carte de verset (sujets, chemin du salut…) : texte + Montrer / Partager / Favori.
export function CarteVerset({ reference }) {
  const etat = usePassage(reference);
  const notes = useSignal(annotations);
  const r = etat.ref;
  const cle = r ? cleVerset(r.code, r.c, r.v) : null;
  const favori = cle && notes[cle]?.favori;
  return (
    <article class="carte verset">
      <div class="verset__tete">
        <a class="verset__ref" href={r ? '#/' + cheminLire(r) : undefined}><Icone nom="bible" taille={18} /> {r ? ecrireReference(r) : reference}</a>
        {r && <button class={'verset__favori' + (favori ? ' actif' : '')} onClick={() => basculerFavori(cle)} aria-label={favori ? 'Retirer des favoris' : 'Ajouter aux favoris'} aria-pressed={!!favori}><Icone nom="coeur" taille={20} /></button>}
      </div>
      <TextePassage etat={etat} />
      {etat.texte && (
        <div class="verset__actions">
          <a class="bouton bouton--contour bouton--petit" href={'#/' + cheminMontrer(r)}><Icone nom="agrandir" taille={18} /> Montrer</a>
          <button class="bouton bouton--contour bouton--petit" onClick={() => partagerVerset({ r, texte: etat.texte })}>
            <Icone nom="partager" taille={18} /> Partager
          </button>
        </div>
      )}
    </article>
  );
}

// Carte de verset au style des maquettes : fond vert d'eau, grands guillemets dorés, texte en italique, pastille de référence.
// Un toucher sur la carte montre ses actions (Montrer, Partager, Favori) ; la pastille ouvre le passage dans la Bible.
// « dabord » : dans un enseignement, la référence vient en premier, soulignée, puis le verset.
export function CarteCitation({ reference, phrase, dabord }) {
  const etat = usePassage(reference, phrase);
  const notes = useSignal(annotations);
  const [actions, setActions] = useState(false);
  const r = etat.ref;
  const cle = r ? cleVerset(r.code, r.c, r.v) : null;
  const favori = cle && notes[cle]?.favori;
  const ou = <a class="cite__ref" href={r ? '#/' + cheminLire(r) : undefined}>{r ? ecrireReference(r) : reference}</a>;
  return (
    <figure class={'cite' + (dabord ? ' cite--dabord' : '') + (actions ? ' cite--ouverte' : '')}>
      {dabord ? ou : <span class="cite__guillemet" aria-hidden="true">“</span>}
      <blockquote class="cite__texte" onClick={() => etat.texte && setActions(!actions)}>
        {etat.erreur ? etat.erreur : etat.chargement ? 'Chargement du verset…' : '« ' + citer(etat.texte) + ' »'}
      </blockquote>
      {!dabord && ou}
      {actions && etat.texte && (
        <div class="cite__actions">
          <a class="cite__action" href={'#/' + cheminMontrer(r)}><Icone nom="agrandir" taille={16} /> Montrer</a>
          <button class="cite__action" onClick={() => partagerVerset({ r, texte: etat.texte })}><Icone nom="partager" taille={16} /> Partager</button>
          <button class={'cite__action' + (favori ? ' actif' : '')} onClick={() => basculerFavori(cle)} aria-pressed={!!favori}><Icone nom="coeur" taille={16} /> {favori ? 'Dans mes favoris' : 'Ajouter aux favoris'}</button>
        </div>
      )}
    </figure>
  );
}

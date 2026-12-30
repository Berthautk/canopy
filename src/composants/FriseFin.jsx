// Le tableau de la fin des temps (enseignement « La dernière trompette ») : le ciel à gauche, la terre à droite, le temps descend.
// Dans une leçon : { "frise": "fin-des-temps" } montre tout le tableau ; avec « ici », seulement l'étape où l'on se trouve.
import { cheminLire } from './Verset.jsx';
import { lireReference, ecrireReference } from '../bible/references.js';

// ou : ciel | terre | tous ; va : monte | descend, le trajet entre la terre et le ciel.
const ETAPES = [
  { ou: 'terre', titre: "Aujourd'hui", texte: "L'Église annonce Jésus. La porte est ouverte.", ref: 'Matthieu 24:14' },
  { ou: 'ciel', va: 'monte', titre: "L'enlèvement", texte: 'Les croyants montent à la rencontre de Jésus.', ref: '1 Thessaloniciens 4:16-17' },
  { ou: 'ciel', titre: 'Le tribunal de Christ', texte: 'Les œuvres des croyants passent au feu.', ref: '2 Corinthiens 5:10' },
  { ou: 'ciel', titre: "Les noces de l'Agneau", texte: "Jésus et son Église, à la même table.", ref: 'Apocalypse 19:7-9' },
  { ou: 'terre', titre: 'La grande détresse', texte: "L'Antichrist règne. Sept ans, en deux moitiés.", moities: true, ref: 'Apocalypse 13:5' },
  { ou: 'terre', va: 'descend', titre: 'Le retour en gloire', texte: 'Jésus descend avec les siens. Tous le voient.', ref: 'Apocalypse 19:11-16' },
  { ou: 'terre', titre: 'Les mille ans', texte: 'Satan est lié. Jésus règne avec les siens.', ref: 'Apocalypse 20:1-6' },
  { ou: 'terre', titre: 'La dernière révolte', texte: "Satan est relâché, puis jeté dans l'étang de feu.", ref: 'Apocalypse 20:7-10' },
  { ou: 'tous', titre: 'Le grand trône blanc', texte: 'Les morts sont jugés. Le livre de vie est ouvert.', ref: 'Apocalypse 20:11-15' },
  { ou: 'tous', fin: true, titre: 'Nouveau ciel, nouvelle terre', texte: 'Dieu habite avec les hommes. Pour toujours.', ref: 'Apocalypse 21:1-5' },
];
const LIEU = { ciel: 'Au ciel', terre: 'Sur la terre', tous: 'Devant Dieu' };
// La référence ne se coupe jamais au trait d'union (« 19.7-9 »).
const Ref = ({ r }) => <a class="ff-ref" href={'#/' + cheminLire(r)}>{ecrireReference(r).replace('-', '\u2060-\u2060')}</a>;
const nb = ETAPES.length - 1;

// Ce que la voix dit à la place du dessin.
export const ditFrise = (ici) => (ici ? `Étape ${ici} sur ${nb}. ${ETAPES[ici].titre}.`
  : 'Voici le tableau. ' + ETAPES.map((x, n) => `${n ? n + '. ' : ''}${x.titre}. ${x.texte}`).join(' '));

export function FriseFin({ ici, ...voix }) {
  if (ici) return (
    <div class="ff-ici" {...voix}>
      <p><b>Étape {ici} sur {nb}</b><span>{ETAPES[ici].fin ? 'Au ciel et sur la terre' : LIEU[ETAPES[ici].ou]}</span></p>
      <div class="ff-ici__route" aria-hidden="true">{ETAPES.slice(1).map((x, i) => <i class={i + 1 < ici ? 'fait' : i + 1 === ici ? 'ici' : ''} />)}</div>
    </div>);
  const carte = (n) => { const x = ETAPES[n]; return (
    <li class={`ff-carte ff-${x.fin ? 'fin' : x.ou} ff-n${n}`}>
      {x.va && <span class={'ff-va ff-va--' + x.va} aria-hidden="true"><svg viewBox="0 0 64 26"><path d={x.va === 'monte' ? 'M60 22 C44 22 34 5 10 5 M17 0 L9 5 L16 12' : 'M4 4 C20 4 30 21 54 21 M47 14 L55 21 L46 25'} /></svg></span>}
      {x.ou !== 'tous' && <em class="ff-lieu">{LIEU[x.ou]}{x.moities && ', pendant ce temps'}</em>}
      <b>{n > 0 && <i>{n}</i>}{x.titre}</b>
      <span>{x.texte}</span>
      {x.moities && <span class="ff-moities"><u>3 ans et demi</u><u>3 ans et demi</u></span>}
      <small><Ref r={lireReference(x.ref)} /></small>
    </li>); };
  return (
    <div class="ff" {...voix}>
      <div class="ff-tete" aria-hidden="true"><b>Au ciel</b><b>Sur la terre</b></div>
      <ol>{ETAPES.map((_, n) => carte(n))}</ol>
    </div>);
}

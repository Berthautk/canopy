import { Banniere } from '../../composants/Banniere.jsx';
import { LIVRES, PAR_CODE } from '../../bible/references.js';
import { PresentationLivre } from './Presentation.jsx';
import { positionLecture } from '../../donnees/annotations.js';
import { remplacer } from '../../outils/routeur.js';

// Les deux Testaments : une adresse chacun, pour que le retour ramène toujours au bon.
export const TESTAMENTS = [
  { id: 'AT', nom: 'Ancien Testament', livres: LIVRES.slice(0, 39), sous: '39 livres, de la Genèse à Malachie.' },
  { id: 'NT', nom: 'Nouveau Testament', livres: LIVRES.slice(39), sous: "27 livres, de Matthieu à l'Apocalypse." },
];
const testamentDe = (code) => TESTAMENTS.find((t) => t.livres.some((l) => l.code === code));

// Choix du livre (AT / NT), puis du chapitre.
export function Livres({ code }) {
  if (code && PAR_CODE[code]) {
    const l = PAR_CODE[code];
    return (
      <div class="page">
        <Banniere image="/assets/photos/bible-ouverte-table.webp" titre={l.nom} sous={l.chapitres.length + ' chapitres · choisis où lire'} retour={'bible/livres/' + testamentDe(code).id} />
        <PresentationLivre code={code} />
        <div class="grille-chapitres">
          {l.chapitres.map((_, i) => <a class="carte pastille-chapitre" href={`#/bible/lire/${code}/${i + 1}`}>{i + 1}</a>)}
        </div>
      </div>
    );
  }
  // Sans précision : le Testament de la dernière lecture, sinon l'Ancien.
  const t = TESTAMENTS.find((x) => x.id === code) || testamentDe(positionLecture.valeur?.code) || TESTAMENTS[0];
  return (
    <div class="page">
      <Banniere image="/assets/photos/banniere-bible.webp" titre="Livres de la Bible" sous={t.sous} retour="bible" />
      <nav class="ba-onglets" aria-label="Choisir le Testament">
        {TESTAMENTS.map((x) => <button type="button" aria-pressed={x === t} onClick={() => remplacer('bible/livres/' + x.id)}>{x.nom}<small>{x.livres.length} livres</small></button>)}
      </nav>
      <div class="grille-livres">
        {t.livres.map((l) => (
          <a key={l.code} class="carte livre" href={l.chapitres.length === 1 ? `#/bible/lire/${l.code}/1` : `#/bible/livres/${l.code}`}>
            <span class="livre__num" aria-hidden="true">{LIVRES.indexOf(l) + 1}</span>
            <span class="livre__txt"><span class="livre__nom">{l.nom}</span>
              <span class="livre__ch">{l.chapitres.length} chapitre{l.chapitres.length > 1 ? 's' : ''}</span></span>
          </a>
        ))}
      </div>
    </div>
  );
}

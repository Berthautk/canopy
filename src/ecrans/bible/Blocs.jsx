import { useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { LIVRES, PAR_CODE } from '../../bible/references.js';
import { useRetourFerme } from '../../composants/PileCartes.jsx';
import { positionLecture } from '../../donnees/annotations.js';

// Les lots de livres où l'on peut concentrer une recherche (numéros des livres, de 1 à 66).
const entre = (a, b) => LIVRES.filter((l) => l.n >= a && l.n <= b).map((l) => l.code);
export const BLOCS = [
  { id: 'tout', nom: 'Bible entière', sous: 'Genèse – Apocalypse', codes: null, grand: true },
  { id: 'at', nom: 'Ancien Testament', sous: 'Gn – Ml', codes: entre(1, 39), grand: true, couleur: 'var(--livre-at)' },
  { id: 'pentateuque', nom: 'Pentateuque', sous: 'Gn – Dt', codes: entre(1, 5), couleur: 'var(--livre-pentateuque)' },
  { id: 'historiques', nom: 'Livres historiques', sous: 'Jos – Est', codes: entre(6, 17), couleur: 'var(--livre-historiques)' },
  { id: 'poetiques', nom: 'Livres poétiques', sous: 'Job – Ct', codes: entre(18, 22), couleur: 'var(--livre-poetiques)' },
  { id: 'prophetes', nom: 'Prophètes', sous: 'És – Ml', codes: entre(23, 39), couleur: 'var(--livre-prophetes)' },
  { id: 'majeurs', nom: 'Prophètes majeurs', sous: 'És – Dn', codes: entre(23, 27), couleur: 'var(--livre-majeurs)' },
  { id: 'mineurs', nom: 'Prophètes mineurs', sous: 'Os – Ml', codes: entre(28, 39), couleur: 'var(--livre-mineurs)' },
  { id: 'nt', nom: 'Nouveau Testament', sous: 'Mt – Ap', codes: entre(40, 66), grand: true, couleur: 'var(--livre-nt)' },
  { id: 'evangiles', nom: 'Évangiles', sous: 'Mt – Jn', codes: entre(40, 43), couleur: 'var(--livre-evangiles)' },
  { id: 'actes', nom: 'Actes', sous: 'Ac', codes: entre(44, 44), couleur: 'var(--livre-actes)' },
  { id: 'epitres', nom: 'Épîtres', sous: 'Rm – Jd', codes: entre(45, 65), couleur: 'var(--livre-epitres)' },
  { id: 'paul', nom: 'Épîtres de Paul', sous: 'Rm – Phm', codes: entre(45, 57), couleur: 'var(--livre-paul)' },
  { id: 'generales', nom: 'Épîtres générales', sous: 'Hé – Jd', codes: entre(58, 65), couleur: 'var(--livre-generales)' },
  { id: 'apocalypse', nom: 'Apocalypse', sous: 'Ap', codes: entre(66, 66), couleur: 'var(--livre-apocalypse)' },
];
// Couleur du livre, d'après son bloc (comme dans le sélecteur de livres).
const SPECIFIQUES = ['pentateuque', 'historiques', 'poetiques', 'majeurs', 'mineurs', 'evangiles', 'actes', 'paul', 'generales', 'apocalypse'];
export const couleurLivre = (n) => (BLOCS.find((b) => SPECIFIQUES.includes(b.id) && b.codes.includes(LIVRES[n - 1].code)) || { couleur: 'var(--livre-autre)' }).couleur;
// Un seul livre : celui que la personne est en train de lire (« livre:EXO »).
const unLivre = (code) => (PAR_CODE[code] ? { id: 'livre:' + code, nom: PAR_CODE[code].nom, sous: 'Dans ce livre seulement', codes: [code] } : null);
export const blocDe = (id) => (String(id).startsWith('livre:') && unLivre(id.slice(6))) || BLOCS.find((b) => b.id === id) || BLOCS[0];

const CLE = 'yeshaya:bible-bloc';
export const blocChoisi = () => { try { return localStorage.getItem(CLE) || 'tout'; } catch { return 'tout'; } };
const garderBloc = (id) => { try { localStorage.setItem(CLE, id); } catch {} };

// Le bloc choisi, retenu d'une recherche à l'autre.
export function useBloc() {
  const [id, setId] = useState(blocChoisi);
  return [blocDe(id), (x) => { garderBloc(x); setId(x); }];
}

// Bouton « Évangiles · Mt-Jn » sous le champ de recherche.
export function PuceBloc({ bloc, onClick }) {
  return (
    <button type="button" class="bloc-puce" onClick={onClick} aria-label={'Chercher dans : ' + bloc.nom + '. Changer'}>
      <Icone nom="bible" taille={22} />
      <span><b>{bloc.nom}</b><small>{bloc.id === 'tout' ? 'Dans toute la Bible' : bloc.sous}</small></span>
      <Icone nom="chevron" taille={18} />
    </button>
  );
}

// Page « Sélection d'un lot de livres » : on touche un bloc, la recherche se limite à ces livres.
export function ChoixBloc({ choisi, choisir, fermer }) {
  useRetourFerme(fermer);
  const enCours = unLivre(positionLecture.valeur?.code);
  const tuile = (b) => (
    <button class={'bloc-tuile' + (b.grand ? ' bloc-tuile--titre' : '') + (b.id === choisi ? ' bloc-tuile--on' : '')} style={b.couleur && !b.grand ? { background: b.couleur } : undefined}
      onClick={() => { choisir(b.id); fermer(); }} aria-pressed={b.id === choisi}>
      <b>{b.nom}</b>{!b.grand && <small>{b.sous}</small>}
    </button>
  );
  const AT = BLOCS.slice(2, 8), NT = BLOCS.slice(9);
  return (
    <div class="bloc-choix" role="dialog" aria-modal="true" aria-label="Sélection d'un lot de livres">
      <header class="bloc-choix__tete">
        <button class="ps-btn" onClick={fermer} aria-label="Retour"><Icone nom="retour" taille={24} /></button>
        <h2>Sélection d'un lot de livres</h2>
      </header>
      <div class="bloc-choix__corps">
        {enCours && <button class={'bloc-tuile bloc-tuile--livre' + (enCours.id === choisi ? ' bloc-tuile--on' : '')} onClick={() => { choisir(enCours.id); fermer(); }} aria-pressed={enCours.id === choisi}>
          <small>Livre en cours</small><b>{enCours.nom}</b>
        </button>}
        {tuile(BLOCS[0])}
        {tuile(BLOCS[1])}
        <div class="bloc-grille">{AT.map(tuile)}</div>
        {tuile(BLOCS[8])}
        <div class="bloc-grille">{NT.map(tuile)}</div>
      </div>
    </div>
  );
}

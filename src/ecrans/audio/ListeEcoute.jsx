import { useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { ENSEIGNEMENTS, NIVEAUX, suiteDuNiveau, enseignementDuJour } from '../../donnees/contenu.js';
import { THEMES_ENS, dansTheme } from '../grandir/themes.js';
import { MESSAGES_AUDIO } from '../evangeliser/MessageAudio.jsx';

// « Écouter » sans rien en cours : ce que l'on peut écouter dans Yeshaya. Aucun fichier audio ici, sauf le message de 2 minutes :
// les enseignements sont lus par la voix du téléphone.
const PAR_PAGE = 8;
const COURTS = { priere: 'Prière', famille: 'Famille', travail: 'Travail et argent', delivrance: 'Délivrance', foi: 'Foi', eglise: 'Église' };
const AUSSI = [
  ['#/priere/jour/aujourdhui', 'priere', 'La prière du jour', 'Prier comme Paul, avec la voix'],
  ['#/bible/meditation', 'ampoule', 'La méditation du jour', 'Un verset expliqué, puis une prière'],
  ['#/bible/chemin', 'coeur', 'Le chemin du salut', 'La bonne nouvelle en 8 étapes'],
  ['#/bible/lire/JHN/1?ecouter=1', 'bible', 'La Bible à voix haute', "L'Évangile de Jean, depuis le début"],
];
// Dans l'ordre du parcours : Fondations d'abord, puis Maturité 1 à 5, puis le reste.
const RANG = new Map(NIVEAUX.flatMap((n) => suiteDuNiveau(n)).filter((x) => x.type === 'ens').map((x, i) => [x.id, i]));
const TOUS = ENSEIGNEMENTS.filter((e) => e.lecture_minutes).sort((a, b) => (RANG.get(a.id) ?? 1e4) - (RANG.get(b.id) ?? 1e4));
function Lire() { return <span class="btn-lecture ecoute-liste__lire" aria-hidden="true"><Icone nom="lecture" taille={18} /></span>; }

function Ligne({ e }) {
  return (
    <a class="carte ecoute-liste__ligne" href={'#/grandir/enseignement/' + e.id + '?ecouter=1'}>
      <img src={e.image} alt="" loading="lazy" />
      <span class="ligne__corps"><b>{e.titre}</b><small>Environ {e.lecture_minutes} min</small></span>
      <Lire />
    </a>
  );
}

export function ListeEcoute() {
  const [theme, setTheme] = useState(''), [nb, setNb] = useState(PAR_PAGE);
  const tous = TOUS;
  const t = THEMES_ENS.find((x) => x[0] === theme);
  const liste = t ? tous.filter((e) => dansTheme(e, t[4])) : tous;
  const jour = enseignementDuJour(), message = MESSAGES_AUDIO[0];
  const choisir = (id) => { setTheme(id); setNb(PAR_PAGE); };
  return (
    <div class="page cat ecoute-liste">
      <p class="ligne__desc" style="margin:14px 4px 10px">Touche ce que tu veux écouter. La lecture commence tout de suite.</p>
      <a class="ecoute-liste__une" href={'#/evangeliser/message/' + message.id}>
        <img src={`/assets/accompagner/${message.images["1"]}-v1.webp`} alt="" />
        <span class="pastille pastille--or pastille--mini">Message · 2 minutes</span>
        <b>{message.titre}</b>
        <small>À écouter, ou à faire écouter à quelqu'un</small>
        <Lire />
      </a>
      {jour && <><h2 class="titre-section">L'enseignement du jour</h2><Ligne e={jour} /></>}
      <h2 class="titre-section">Choisir un enseignement</h2>
      <div class="puces ecoute-liste__themes">
        <button aria-pressed={!theme} onClick={() => choisir('')}>Tous</button>
        {THEMES_ENS.map(([id, , nom]) => <button aria-pressed={theme === id} onClick={() => choisir(id)}>{COURTS[id] || nom}</button>)}
      </div>
      <div class="liste">{liste.slice(0, nb).map((e) => <Ligne key={e.id} e={e} />)}</div>
      {nb < liste.length && <button class="bouton bouton--contour" style="width:100%;margin-top:10px" onClick={() => setNb(nb + PAR_PAGE)}>Voir plus ({liste.length - nb})</button>}
      <h2 class="titre-section">Aussi à écouter</h2>
      <div class="liste">{AUSSI.map(([lien, icone, titre, texte]) => (
        <a class="carte ligne" href={lien}><span class="ligne__icone"><Icone nom={icone} /></span>
          <span class="ligne__corps"><span class="ligne__titre" style="display:block">{titre}</span><span class="ligne__desc">{texte}</span></span><Icone nom="chevron" taille={20} /></a>))}</div>
      <p class="ligne__desc" style="margin:12px 4px">Les enseignements sont lus par la voix de ton téléphone. Tu peux choisir cette voix dans <a class="lien" href="#/parametres">Paramètres</a>.</p>
    </div>
  );
}

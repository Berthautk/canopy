import { useEffect } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { Banniere } from '../../composants/Banniere.jsx';
import { chemin, rang, serie, totalEtoiles } from '../../jeux/chemin.js';
import { stats, BADGES } from '../../jeux/stats.js';
import { aujourdhui } from '../../jeux/hasard.js';
import { useSignal } from '../../outils/signal.js';
import { route } from '../../outils/routeur.js';
import { ReglageYeux } from './Yeux.jsx';
import { lireAVoixHaute } from '../../audio/voix.js';

// affiches peintes : un nouveau nom de fichier, pour que les téléphones ne gardent pas l'ancienne image
const PEINTES = { berger: 'berger-2', course: 'course-2', moisson: 'moisson-2', muraille: 'muraille-2', david: 'david-2', tempete: 'tempete-2', voyages: 'voyages-2', arche: 'arche-2', montee: 'montee-2', parole: 'parole-2', lanternes: 'lanternes-2', grave: 'grave-2', fil: 'fil-2', mystere: 'mystere-2', duel: 'duel-2', tribunal: 'tribunal-2' };

// Tous les jeux sont des pages à part (public/jeux), en plein écran : [adresse, titre, description].
const J = {
  defi: ['defi', 'Défi du jour', '10 questions, les mêmes pour tous'], montee: ['chemin', 'La Montée', 'Allume les lampes jusqu\'au sommet'], course: ['course', 'La course de la vie', 'Évite le péché, Jésus te relève'], david: ['david', 'David et Goliath', 'Cinq pierres, une fronde et la foi'],
  tempete: ['tempete', 'Paul dans la tempête', 'Tiens la barre jusqu\'à l\'île'], voyages: ['pelerin', 'Les voyages de Paul', 'Retrouve les villes sur la vraie carte'], parole: ['parole', 'La Parole cachée', 'Relie les lettres, retrouve le verset'],
  lanternes: ['complete', 'Les lanternes', 'Rends au verset son mot perdu'], grave: ['memoriser', 'Gravé dans mon cœur', 'Apprends un verset par cœur'], fil: ['ordre', 'Le fil de l\'histoire', 'Remets les scènes dans l\'ordre'],
  canaan: ['canaan', 'Le voyage vers Canaan', 'Trace le chemin de Caleb'],
  manne: ['manne', 'La manne du matin', 'Un mot de la Bible chaque matin'],
  berger: ['berger', 'Le bon berger', 'Ramène tes brebis avant la nuit'], muraille: ['muraille', 'La muraille', 'Rebâtis Jérusalem avec Néhémie'], moisson: ['moisson', 'La terre promise', 'Récolte les sept fruits du pays'],
  mystere: ['qui-suis-je', 'Le témoin mystère', '39 témoins, enquêtes sans fin'], duel: ['duel', 'Face-à-face', 'Deux joueurs, un seul téléphone'], tribunal: ['tribunal', 'Le Tribunal de la Parole', 'De 3 à 8 joueurs, un imposteur'], arche: ['petits', 'L\'arche de Noé', 'Lettres, chiffres et animaux'],
};
export const BLOCS = [
  { id: 'petits', photo: 'jouer-enfants-chantent', titre: 'Petits enfants', age: '2 à 6 ans', lien: 'jouer/petits' },
  { id: 'enfants', photo: 'jouer-cartes-enfants', titre: 'Enfants', age: '6 à 12 ans', jeux: ['berger', 'canaan', 'moisson', 'muraille', 'course', 'david', 'tempete', 'voyages', 'mystere', 'fil', 'lanternes', 'grave'] },
  { id: 'jeunes', photo: 'jouer-quiz-telephone', titre: 'Jeunes et adultes', age: '12 ans et plus', jeux: ['montee', 'defi', 'manne', 'canaan', 'moisson', 'muraille', 'berger', 'parole', 'lanternes', 'grave', 'voyages', 'mystere', 'fil', 'tempete', 'course', 'david'] },
  { id: 'groupe', photo: 'jouer-pere-fille', titre: 'En groupe', age: 'en famille, entre amis', jeux: ['tribunal', 'duel'] },
];
export const TITRES_JEUX = Object.fromEntries(Object.values(J).map(([l, t]) => [l, t]));

// Les anciennes adresses (liens partagés, défis envoyés à un ami) ouvrent le bon jeu, avec leurs informations après le #.
const PAGES = { ...Object.fromEntries(Object.entries(J).map(([p, [l]]) => [l, p])), defi: 'montee', 'quiz-du-jour': 'montee', themes: 'montee' };
export const estUnJeu = (b) => Object.hasOwn(PAGES, b || '');
export function VersJeu({ jeu, id }) {
  useEffect(() => {
    const p = route.valeur.params || {}, h = new URLSearchParams();
    if (jeu === 'chemin' && id) h.set('niveau', id);
    if (jeu === 'defi' || jeu === 'quiz-du-jour') h.set('jour', p.jour || '');
    if (jeu === 'themes') h.set('themes', '1');
    if (p.defi) { h.set('defi', p.defi); h.set('nom', p.nom || ''); }
    const q = h.toString(); location.replace(`/jeux/${PAGES[jeu]}.html${q ? '#' + q : ''}`);
  }, [jeu, id]);
  return <div class="page"><p class="verset__attente" style="margin-top:16px">Ouverture du jeu…</p></div>;
}

const relaisCourse = () => { try { return JSON.parse(localStorage.getItem('course3d:relais')); } catch { return null; } };
const Affiches = ({ jeux }) => (
  <div class="grands-jeux">{jeux.map((k) => { const relais = k === 'course' && relaisCourse(), [l, t, d] = J[k], fait = k === 'defi' && chemin.valeur.etoiles['defi-' + aujourdhui()];
    return <a class="grand-jeu" href={'#/jouer/' + l}><img src={k === 'defi' ? '/assets/photos/jouer-trophee.webp' : `/assets/jeux/affiche-${PEINTES[k] || k}.webp`} alt="" loading="lazy" /><b>{t}</b><span>{relais ? `Reprends au relais de ${Math.round(relais.d * 0.005)} km` : fait ? 'Relevé aujourd\'hui. Tu peux le refaire' : d}</span></a>; })}</div>
);

// Rang, points et progression de « La Montée ».
function CarteRang() {
  const c = useSignal(chemin), r = rang(c.xp), s = serie(c.jours);
  return (
    <div class="carte rang-carte rang-carte--compacte">
      <div class="rang-carte__tete"><span class="ligne__corps"><span class="ligne__titre" style="display:block">{r.nom}</span>
        <span class="ligne__desc">{c.xp} points · {totalEtoiles(c.etoiles)} étoiles{s > 1 ? ` · ${s} jours de suite` : ''}</span></span></div>
      <div class="progression"><span style={{ width: r.progression * 100 + '%' }} /></div>
      <p class="ligne__desc" style="margin:4px 0 0">{r.prochain ? `Encore ${r.prochain - c.xp} points pour devenir « ${r.nomSuivant} »` : 'Rang le plus haut atteint. Bravo !'}</p>
    </div>
  );
}

// Accueil des jeux : seulement les blocs par âge (tous les jeux sont dedans), puis les progrès et les réglages.
export function Jouer() {
  const s = useSignal(stats), obtenus = Object.keys(s.badges).length;
  return (
    <div class="page">
      <Banniere image="/assets/photos/banniere-jeux.webp" titre="Jouer et apprendre" sous="On s'amuse et on retient la Parole." />
      <h2 class="titre-section">Choisis ton âge</h2>
      <nav class="tuiles" aria-label="Choisis ton âge">
        {BLOCS.map((b) => (
          <a class="tuile" href={'#/' + (b.lien || 'jouer/bloc/' + b.id)} onPointerDown={() => lireAVoixHaute('bloc', [{ texte: b.titre }])}>
            <img src={'/assets/photos/' + b.photo + '.webp'} alt="" loading="lazy" /><b>{b.titre}</b><span>{b.age}</span></a>
        ))}
      </nav>
      <h2 class="titre-section">Mes progrès</h2>
      <CarteRang />
      <a class="carte ligne" href="#/jouer/badges" style="margin-top:12px">
        <span class="ligne__icone"><Icone nom="etoile" /></span>
        <span class="ligne__corps"><span class="ligne__titre" style="display:block">Badges obtenus : {obtenus} / {BADGES.length}</span>
          <span class="progression progression--fine"><span style={{ width: (obtenus / BADGES.length) * 100 + '%' }} /></span></span>
        <Icone nom="chevron" taille={20} />
      </a>
      <h2 class="titre-section">Réglages pour les yeux et les enfants</h2>
      <ReglageYeux />
    </div>
  );
}

export function BlocJeux({ id }) {
  const b = BLOCS.find((x) => x.id === id);
  if (!b?.jeux) return <Jouer />;
  return (
    <div class="page">
      <div class="jeux-tete"><img src={'/assets/photos/' + b.photo + '.webp'} alt="" /><p><b>{b.titre}</b><small>{b.age}</small></p></div>
      <Affiches jeux={b.jeux} />
    </div>
  );
}

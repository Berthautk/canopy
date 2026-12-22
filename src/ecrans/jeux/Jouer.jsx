import { useEffect } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { Banniere } from '../../composants/Banniere.jsx';
import { NIVEAUX_CHEMIN } from '../../donnees/contenu.js';
import { chemin, rang, serie, totalEtoiles } from '../../jeux/chemin.js';
import { stats, BADGES } from '../../jeux/stats.js';
import { aujourdhui } from '../../jeux/hasard.js';
import { useSignal } from '../../outils/signal.js';
import { route } from '../../outils/routeur.js';
import { ReglageYeux } from './Yeux.jsx';
import { lireAVoixHaute } from '../../audio/voix.js';

// Tous les jeux sont des pages à part (public/jeux), en plein écran : [adresse, titre, description].
const J = {
  montee: ['chemin', 'La Montée', 'Allume les lampes jusqu\'au sommet'], course: ['course', 'La course de la vie', 'Évite le péché, Jésus te relève'], david: ['david', 'David et Goliath', 'Cinq pierres, une fronde et la foi'],
  tempete: ['tempete', 'Paul dans la tempête', 'Tiens la barre jusqu\'à l\'île'], voyages: ['pelerin', 'Les voyages de Paul', 'Retrouve les villes sur la vraie carte'], parole: ['parole', 'La Parole cachée', 'Relie les lettres, retrouve le verset'],
  lanternes: ['complete', 'Les lanternes', 'Rends au verset son mot perdu'], grave: ['memoriser', 'Gravé dans mon cœur', 'Apprends un verset par cœur'], fil: ['ordre', 'Le fil de l\'histoire', 'Remets les scènes dans l\'ordre'],
  mystere: ['qui-suis-je', 'Le témoin mystère', '39 témoins à découvrir'], duel: ['duel', 'Face-à-face', 'Deux joueurs, un seul téléphone'], tribunal: ['tribunal', 'Le Tribunal de la Parole', 'De 3 à 8 joueurs, un imposteur'], arche: ['petits', 'L\'arche de Noé', 'Lettres, chiffres et animaux'],
};
const RAYONS = [['Les aventures', ['course', 'david', 'tempete', 'voyages']], ['La Parole dans mon cœur', ['parole', 'lanternes', 'grave', 'fil']], ['En famille et entre amis', ['mystere', 'duel', 'tribunal', 'arche']]];
export const BLOCS = [
  { id: 'petits', photo: 'jouer-enfants-chantent', titre: 'Petits enfants', age: '2 à 6 ans', lien: 'jouer/petits' },
  { id: 'enfants', photo: 'jouer-cartes-enfants', titre: 'Enfants', age: '6 à 12 ans', jeux: ['course', 'david', 'tempete', 'mystere', 'fil', 'grave'] },
  { id: 'jeunes', photo: 'jouer-quiz-telephone', titre: 'Jeunes et adultes', age: '12 ans et plus', jeux: ['montee', 'voyages', 'parole', 'lanternes', 'grave', 'mystere', 'tempete', 'course', 'david'] },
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
  <div class="grands-jeux">{jeux.map((k) => { const relais = k === 'course' && relaisCourse(), [l, t, d] = J[k];
    return <a class="grand-jeu" href={'#/jouer/' + l}><img src={`/assets/jeux/affiche-${k}.webp`} alt="" loading="lazy" /><b>{t}</b><span>{relais ? `Reprends au relais de ${Math.round(relais.d * 0.005)} km` : d}</span></a>; })}</div>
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

// Accueil des jeux : reprendre La Montée, le défi du jour, puis tous les jeux et les âges.
export function Jouer() {
  const s = useSignal(stats), c = useSignal(chemin);
  const obtenus = Object.keys(s.badges).length;
  const k = NIVEAUX_CHEMIN.findIndex((n) => !(c.etoiles[n.id] > 0)), niveau = NIVEAUX_CHEMIN[k];
  const defiFait = !!c.etoiles['defi-' + aujourdhui()];
  return (
    <div class="page">
      <Banniere image="/assets/photos/banniere-jeux.webp" titre="Jouer et apprendre" sous="On s'amuse et on retient la Parole." />
      <a class="jeu-suite" href="#/jouer/chemin">
        <img src="/assets/jeux/affiche-montee.webp" alt="" />
        <span class="ligne__corps"><small>{k === 0 ? 'Commencer' : 'Reprendre'}</small><b>La Montée</b><span>{niveau ? `Niveau ${k + 1} sur ${NIVEAUX_CHEMIN.length} · ${niveau.titre}` : 'Les étapes sans fin'}</span></span>
        <em>Jouer</em></a>
      <a class="jeu-suite jeu-suite--claire" href="#/jouer/defi">
        <span class="jeu-suite__ic"><Icone nom="trophee" taille={30} /></span>
        <span class="ligne__corps"><small>Aujourd'hui</small><b>Défi du jour</b><span>{defiFait ? 'Relevé ! Tu peux le refaire' : '10 questions nouvelles'}</span></span>
        <em>Jouer</em></a>
      {RAYONS.map(([t, l]) => <><h2 class="titre-section">{t}</h2><Affiches jeux={l} /></>)}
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

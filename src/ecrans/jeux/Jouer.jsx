import { useEffect } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { Banniere } from '../../composants/Banniere.jsx';
import { QUIZ, NIVEAUX_CHEMIN } from '../../donnees/contenu.js';
import { chemin } from '../../jeux/chemin.js';
import { stats, BADGES } from '../../jeux/stats.js';
import { generateur, melanger, aujourdhui } from '../../jeux/hasard.js';
import { useSignal } from '../../outils/signal.js';
import { PartieQuiz } from './Quiz.jsx';
import { CarteRang } from './Chemin.jsx';

export const TOUTES = () => QUIZ.flatMap((t) => t.questions.map((q) => ({ ...q, theme: t.theme })));
const NIVEAUX = [['facile', 'Facile'], ['moyen', 'Moyen'], ['expert', 'Expert']];

import { ReglageYeux } from './Yeux.jsx';
import { lireAVoixHaute } from '../../audio/voix.js';

// Les jeux rangés par âge : une photo pour les reconnaître, même sans savoir lire. Un jeu : [route, icône, titre, description].
const COURSE = ['jouer/course', 'flamme', 'La course de la vie', 'Esquive le péché, Jésus te relève'], DAVID = ['jouer/david', 'cible', 'David et Goliath', 'Vise juste avec la fronde'],
  TEMPETE = ['jouer/tempete', 'drapeau', 'Paul dans la tempête', 'Tiens la barre du navire'], PAROLE = ['jouer/parole', 'texte', 'La Parole cachée', 'Relie les lettres, retrouve le verset'];
export const BLOCS = [
  { id: 'petits', photo: 'jouer-enfants-chantent', titre: 'Petits enfants', age: '2 à 6 ans', lien: 'jouer/petits' },
  { id: 'enfants', photo: 'jouer-cartes-enfants', titre: 'Enfants', age: '6 à 12 ans', jeux: [COURSE, DAVID, TEMPETE,
    ['jouer/qui-suis-je', 'recherche', 'Qui suis-je ?', 'Trouve le personnage'], ['jouer/ordre', 'liste', 'Remets dans l\'ordre', 'Les grandes histoires'],
    ['jouer/memoriser', 'coeur', 'Mémoriser un verset', 'Cache la Parole dans ton cœur']] },
  { id: 'jeunes', photo: 'jouer-quiz-telephone', titre: 'Jeunes et adultes', age: '12 ans et plus', jeux: [
    ['jouer/chemin', 'croix', 'Le Chemin de la foi', 'De la Genèse à l\'Apocalypse'], ['jouer/defi', 'trophee', 'Défi biblique du jour', '10 questions chaque jour'], PAROLE, TEMPETE, COURSE, DAVID,
    ['jouer/pelerin', 'drapeau', 'Le Pèlerin', 'De Jérusalem à Rome avec Paul'], ['jouer/themes', 'bible', 'Quiz par thème', 'Choisis ton thème et ton niveau'],
    ['jouer/complete', 'texte', 'Complète le verset', 'Les mots manquants']] },
  { id: 'groupe', photo: 'jouer-pere-fille', titre: 'En groupe', age: 'en famille, entre amis', jeux: [
    ['jouer/tribunal', 'balance', 'Le Tribunal de la Parole', 'Démasquez l\'imposteur'], ['jouer/duel', 'groupe', 'Duel à deux', 'Quiz à tour de rôle']] },
];

// Les grands jeux sont des pages à part (public/jeux), en plein écran. On remplace l'adresse : la touche Retour ramène aux jeux.
export function VersJeu3D({ jeu }) {
  useEffect(() => { location.replace(`/jeux/${jeu}.html`); }, [jeu]);
  return <div class="page"><p class="verset__attente" style="margin-top:16px">Ouverture du jeu…</p></div>;
}

const relaisCourse = () => { try { return JSON.parse(localStorage.getItem('course3d:relais')); } catch { return null; } };

// Accueil des jeux : reprendre, le défi du jour, les grands jeux, puis les jeux par âge.
export function Jouer() {
  const s = useSignal(stats), c = useSignal(chemin);
  const obtenus = Object.keys(s.badges).length, relais = relaisCourse();
  const k = NIVEAUX_CHEMIN.findIndex((n) => !(c.etoiles[n.id] > 0)), niveau = NIVEAUX_CHEMIN[k];
  const defiFait = c.jours.includes(aujourdhui());
  return (
    <div class="page">
      <Banniere image="/assets/photos/banniere-jeux.webp" titre="Jouer et apprendre" sous="On s'amuse et on retient la Parole." />
      <a class="jeu-suite" href={niveau ? '#/jouer/chemin/' + niveau.id : '#/jouer/chemin'}>
        <img src={niveau?.image || '/assets/photos/jouer-quiz-telephone.webp'} alt="" />
        <span class="ligne__corps"><small>{k === 0 ? 'Commencer' : 'Reprendre'}</small><b>Le Chemin de la foi</b><span>{niveau ? `Niveau ${k + 1} sur ${NIVEAUX_CHEMIN.length} · ${niveau.titre}` : 'Les étapes sans fin'}</span></span>
        <em>Jouer</em></a>
      <a class="jeu-suite jeu-suite--claire" href="#/jouer/defi">
        <span class="jeu-suite__ic"><Icone nom="trophee" taille={30} /></span>
        <span class="ligne__corps"><small>Aujourd'hui</small><b>Défi du jour</b><span>{defiFait ? '10 questions, un thème par jour' : '10 questions nouvelles'}</span></span>
        <em>Jouer</em></a>
      <h2 class="titre-section">Les grands jeux</h2>
      <div class="grands-jeux">
        <a class="grand-jeu" href="#/jouer/course"><img src="/assets/jeux/affiche-course.webp" alt="" loading="lazy" /><b>La course de la vie</b><span>{relais ? `Reprends au relais de ${Math.round(relais.d * 0.005)} km` : 'Cours, saute, évite le péché. Jésus te relève.'}</span></a>
        <a class="grand-jeu" href="#/jouer/david"><img src="/assets/jeux/affiche-david.webp" alt="" loading="lazy" /><b>David et Goliath</b><span>Cinq pierres, une fronde et la foi.</span></a>
        <a class="grand-jeu" href="#/jouer/tempete"><img src="/assets/jeux/affiche-tempete.webp" alt="" loading="lazy" /><b>Paul dans la tempête</b><span>Tiens la barre jusqu'à l'île.</span></a>
        <a class="grand-jeu" href="#/jouer/parole"><img src="/assets/jeux/affiche-parole.webp" alt="" loading="lazy" /><b>La Parole cachée</b><span>Relie les lettres, retrouve le verset.</span></a>
      </div>
      <h2 class="titre-section">Choisis ton âge</h2>
      <nav class="tuiles" aria-label="Choisis ton âge">
        {BLOCS.map((b) => (
          <a class="tuile" href={'#/' + (b.lien || 'jouer/bloc/' + b.id)} onPointerDown={() => lireAVoixHaute('bloc', [{ texte: b.titre }])}>
            <img src={'/assets/photos/' + b.photo + '.webp'} alt="" loading="lazy" /><b>{b.titre}</b><span>{b.age}</span></a>
        ))}
      </nav>
      <h2 class="titre-section">Mes progrès</h2>
      <CarteRang compacte />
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
      <div class="liste">{b.jeux.map(([l, i, t, d]) => (
        <a class="carte ligne" href={'#/' + l}><span class="ligne__icone"><Icone nom={i} /></span>
          <span class="ligne__corps"><span class="ligne__titre" style="display:block">{t}</span><span class="ligne__desc">{d}</span></span><Icone nom="chevron" taille={20} /></a>))}</div>
    </div>
  );
}

export function QuizDuJour() {
  const alea = generateur('quiz-du-jour-' + aujourdhui());
  const questions = melanger(TOUTES(), alea).slice(0, 10);
  return <PartieQuiz questions={questions} titre="Quiz du jour" duJour chemin="jouer/quiz-du-jour" />;
}

// Écran 29 : thèmes × niveaux, puis partie.
export function QuizThemes({ theme, niveau }) {
  const t = QUIZ.find((x) => x.id === 'quiz-' + theme);
  if (t) {
    const qs = melanger(t.questions.filter((q) => !niveau || niveau === 'tous' || q.niveau === niveau));
    const nom = NIVEAUX.find((n) => n[0] === niveau)?.[1];
    return <PartieQuiz questions={qs} titre={t.theme + (nom ? ' · ' + nom : '')} chemin={`jouer/themes/${theme}/${niveau || 'tous'}`} />;
  }
  return (
    <div class="page">
      <p class="jouer-intro" style="margin-top:12px">Choisis un thème et ton niveau.</p>
      <div class="liste">
        {QUIZ.map((q) => {
          const id = q.id.replace('quiz-', '');
          return (
            <section class="carte theme-quiz">
              <div class="theme-quiz__tete"><span class="ligne__titre">{q.theme}</span><a class="lien" href={`#/jouer/themes/${id}/tous`}>Tout ({q.questions.length})</a></div>
              <div class="theme-quiz__niveaux">
                {NIVEAUX.map(([n, lib]) => {
                  const nb = q.questions.filter((x) => x.niveau === n).length;
                  return nb ? <a class={'niveau niveau--' + n} href={`#/jouer/themes/${id}/${n}`}>{lib}<small>{nb}</small></a>
                    : <span class="niveau niveau--vide">{lib}<small>0</small></span>;
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

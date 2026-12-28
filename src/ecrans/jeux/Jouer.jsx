import { useEffect, useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { chemin, chargerChemin, rang } from '../../jeux/chemin.js';
import { stats, chargerStats, BADGES } from '../../jeux/stats.js';
import { dernier, noter, niveauDe, faitAujourdhui } from '../../jeux/reprise.js';
import { aujourdhui } from '../../jeux/hasard.js';
import { useSignal } from '../../outils/signal.js';
import { route } from '../../outils/routeur.js';
import { ReglageYeux } from './Yeux.jsx';
import { lireAVoixHaute } from '../../audio/voix.js';

// Affiches légères (public/jeux/affiches) : gardées d'avance dans le téléphone, elles s'affichent même sans réseau.

// Tous les jeux sont des pages à part (public/jeux), en plein écran : [adresse, titre, description].
const J = {
  defi: ['defi', 'Défi du jour', '10 questions, les mêmes pour tous'], montee: ['chemin', 'La Montée', 'Allume les lampes jusqu\'au sommet'], course: ['course', 'La course de la vie', 'Évite le péché, Jésus te relève'], char: ['char', 'Le char de l\'Éthiopien', 'Sur la route avec Philippe, Actes 8'], david: ['david', 'David et Goliath', 'Cinq pierres, une fronde et la foi'],
  tempete: ['tempete', 'Paul dans la tempête', 'Tiens la barre jusqu\'à l\'île'], voyages: ['pelerin', 'Les voyages de Paul', 'Retrouve les villes sur la vraie carte'], parole: ['parole', 'La Parole cachée', 'Relie les lettres, retrouve le verset'],
  lanternes: ['complete', 'Les lanternes', 'Rends au verset son mot perdu'], grave: ['memoriser', 'Gravé dans mon cœur', 'Apprends un verset par cœur'], fil: ['ordre', 'Le fil de l\'histoire', 'Remets les scènes dans l\'ordre'],
  canaan: ['canaan', 'Le voyage vers Canaan', 'Trace le chemin de Caleb'],
  manne: ['manne', 'La manne du matin', 'Un mot de la Bible chaque matin'],
  berger: ['berger', 'Le bon berger', 'Ramène tes brebis avant la nuit'], muraille: ['muraille', 'La muraille', 'Rebâtis Jérusalem avec Néhémie'], moisson: ['moisson', 'La terre promise', 'Récolte les sept fruits du pays'],
  mystere: ['qui-suis-je', 'Le témoin mystère', '39 témoins, enquêtes sans fin'], duel: ['duel', 'Face-à-face', 'Deux joueurs, un seul téléphone'], tribunal: ['tribunal', 'Le Tribunal de la Parole', 'De 3 à 8 joueurs, un imposteur'], arche: ['petits', 'L\'arche de Noé', 'Lettres, chiffres et animaux'],
};
// Dans chaque bloc, les jeux sont rangés par envie : [titre, jeux]. « debut » : le jeu proposé à quelqu'un qui n'a encore rien joué.
export const BLOCS = [
  { id: 'enfants', photo: 'plus-telephone', titre: 'Pour commencer', sous: 'Des jeux faciles', debut: 'berger', rayons: [
    ['Action', ['berger', 'course', 'david', 'tempete']], ['Réfléchir', ['moisson', 'canaan', 'muraille']],
    ['Connaître la Bible', ['mystere', 'fil', 'voyages']], ['Apprendre des versets', ['lanternes', 'grave']]] },
  { id: 'jeunes', photo: 'jouer-quiz-telephone', titre: 'Pour aller plus loin', sous: 'Tous les jeux et le défi du jour', debut: 'montee', rayons: [
    ['Chaque jour', ['defi', 'manne', 'montee']], ['Réfléchir', ['moisson', 'canaan', 'muraille']],
    ['Connaître la Bible', ['mystere', 'fil', 'voyages']], ['Apprendre des versets', ['parole', 'lanternes', 'grave']],
    ['Action', ['char', 'berger', 'course', 'david', 'tempete']]] },
  { id: 'petits', photo: 'jouer-pere-fille', titre: 'En famille', sous: 'À faire ensemble, parent et enfant', lien: 'jouer/petits' },
  { id: 'groupe', photo: 'jouer-duel', titre: 'En groupe', sous: 'Entre amis', rayons: [['Jouer ensemble', ['tribunal', 'duel']]] },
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

// Au retour d'un jeu par la touche Retour, le téléphone peut rendre la page telle qu'elle était : on relit les niveaux.
function useRetourDeJeu() {
  const [, revoir] = useState(0);
  useEffect(() => {
    const f = (e) => { if (e.persisted) { chargerChemin(); chargerStats(); revoir((n) => n + 1); } };
    addEventListener('pageshow', f); return () => removeEventListener('pageshow', f);
  }, []);
}

function Affiche({ bloc, k, detail }) {
  const [l, t, d] = J[k], quotidien = k === 'defi' || k === 'manne', fait = quotidien && faitAujourdhui(k), n = quotidien ? (fait ? 'Fait' : 'À faire') : niveauDe(k);
  return (
    <a href={'#/jouer/' + l} onClick={() => noter(bloc, k)} aria-label={`${t}. ${d}${n ? '. ' + n : ''}`}>
      <span class="jx-image"><img src={`/jeux/affiches/${k}.webp`} alt="" />{n && <em class={fait ? 'jx-fait' : ''}>{fait && <Icone nom="verifie" taille={13} />}{n}</em>}</span>
      <b>{t}</b>{detail && <small>{d}</small>}
    </a>);
}

// En haut du bloc : le dernier jeu ouvert dans ce bloc, avec le niveau gardé sur le téléphone.
function MaPartie({ b }) {
  const tous = b.rayons.flatMap(([, l]) => l), vu = dernier().jeux?.[b.id];
  const k = tous.includes(vu) ? vu : tous.find((x) => niveauDe(x)) || b.debut;
  if (!k) return null;
  const [l, t, d] = J[k], n = niveauDe(k, true), deja = k === vu || !!n;
  return (
    <a class="jx-partie" href={'#/jouer/' + l} onClick={() => noter(b.id, k)}>
      <img src={`/jeux/affiches/${k}.webp`} alt="" />
      <span><small>{deja ? 'Continue ta partie' : 'Pour commencer'}</small><b>{t}</b><em>{n || d}</em><i>{deja ? 'Continuer' : 'Jouer'}</i></span>
    </a>);
}

// Accueil des jeux (validé le 24 déc. 2026) : le choix, les progrès, les réglages des parents.
// Les jeux ne sont que dans les blocs : rien ici ne mène directement à un jeu, sauf « En famille » (un seul jeu).
export function Jouer() {
  useRetourDeJeu();
  const s = useSignal(stats), c = useSignal(chemin), r = rang(c.xp), obtenus = Object.keys(s.badges).length, dernierBloc = dernier().bloc;
  return (
    <div class="page mq jx">
      <section class="ac2-tete jx-tete">
        <img src="/assets/photos/banniere-jeux.webp" alt="" />
        <div><h1>Jeux</h1><p>On s'amuse et on<br />retient la Parole.</p></div>
      </section>
      <section class="pj-bloc"><h2 class="mq-titre">Choisis tes jeux</h2>
        <nav class="jx-blocs" aria-label="Choisis tes jeux">
          {BLOCS.map((b) => (
            <a class={b.id === dernierBloc ? 'on' : ''} href={'#/' + (b.lien || 'jouer/bloc/' + b.id)} onClick={() => noter(b.id)} onPointerDown={() => lireAVoixHaute('bloc', [{ texte: b.titre }])}>
              <img src={'/assets/photos/' + b.photo + '.webp'} alt="" />{b.id === dernierBloc && <em>La dernière fois</em>}
              <span><b>{b.titre}</b><small>{b.sous}</small></span></a>))}
        </nav>
      </section>
      <section class="pj-bloc"><h2 class="mq-titre">Mes progrès</h2>
        <a class="mq-ligne" href="#/jouer/badges">
          <i class="vig"><Icone nom="f-badges" taille={27} /></i>
          <span><b>{r.nom} · {c.xp} points</b><small>{obtenus} badge{obtenus > 1 ? 's' : ''} sur {BADGES.length}</small><span class="pj-barre"><i style={{ width: r.progression * 100 + '%' }} /></span></span>
          <Icone nom="chevron" taille={20} />
        </a>
      </section>
      <section class="pj-bloc"><h2 class="mq-titre">Pour les parents</h2>
        <details class="jx-pli">
          <summary class="mq-ligne"><i class="vig"><Icone nom="f-parents" taille={27} /></i>
            <span><b>Yeux et temps de jeu</b><small>Couleurs douces, pause, temps limité</small></span><Icone nom="chevron" taille={20} /></summary>
          <ReglageYeux />
        </details>
      </section>
    </div>
  );
}

export function BlocJeux({ id }) {
  useRetourDeJeu(); useSignal(chemin);
  const b = BLOCS.find((x) => x.id === id);
  if (!b?.rayons) return <Jouer />;
  return (
    <div class="page mq jx">
      <MaPartie b={b} />
      {b.rayons.map(([t, l]) => (
        <section class="pj-bloc"><h2 class="mq-titre">{t}</h2>
          <nav class={'jx-jeux' + (l.length % 3 ? ' jx-jeux--deux' : '')} aria-label={t}>{l.map((k) => <Affiche bloc={b.id} k={k} detail={b.id === 'groupe'} />)}</nav>
        </section>))}
    </div>
  );
}

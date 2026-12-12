import { Banniere } from '../../composants/Banniere.jsx';
import { Icone } from '../../composants/Icone.jsx';
import { CarteVerset } from '../../composants/Verset.jsx';
import { EVANGELISATION, DIALOGUES, OUTILS, APPROCHES, CONVERSATIONS } from '../../donnees/contenu.js';
import { partager } from '../../outils/partage.js';
import { BarreEcoute } from '../../composants/Ecouter.jsx';

// Rubriques d'Évangéliser. L'accueil n'affiche que les blocs ; un clic ouvre la rubrique avec tout son contenu.
const liensArticle = (x) => '#/evangeliser/article/' + x.id;
const EST_TEMOIGNAGE = (x) => x.public === 'Témoignage';
const RUBRIQUES = [
  { id: 'presenter', titre: "Annoncer l'Évangile pas à pas", icone: 'croix', image: '/assets/coeur-de-l-homme/3-la-croix.webp',
    desc: "Des outils à montrer ou à lire avec la personne, du début jusqu'à la prière pour recevoir Jésus : « Le cœur de l'homme », « La route des Romains », « Le pont »…",
    liste: () => [...CONVERSATIONS, ...OUTILS], lien: (x) => '#/evangeliser/' + (x.noeuds ? 'conversation' : 'outil') + '/' + x.id },
  { id: 'approches', titre: "Parler à quelqu'un selon sa religion", icone: 'cible', image: '/assets/personnages/homme-lunettes-reflexion.webp',
    desc: 'Comment parler de Jésus à un musulman, un athée, un bouddhiste, un religieux, un croyant traditionnel, ou à un inconnu dans la rue.',
    liste: () => APPROCHES.filter((x) => !EST_TEMOIGNAGE(x)), lien: (x) => '#/evangeliser/approche/' + x.id },
  { id: 'temoignages', titre: 'Témoignages à écouter, et le mien', icone: 'radio', image: '/assets/evangelisation/temoignage-au-micro.webp',
    desc: "Deux témoignages forts à écouter, chacun avec son appel à donner sa vie à Jésus. Et un outil pour écrire ton propre témoignage en trois minutes.",
    liste: () => APPROCHES.filter(EST_TEMOIGNAGE), lien: (x) => '#/evangeliser/approche/' + x.id,
    plus: [{ titre: 'Mon témoignage en 3 minutes', resume: "Écris ton histoire avec Jésus en trois parties (avant, la rencontre, depuis), écoute-la et partage-la.", image: '/assets/temoignage/temoignage-au-micro.webp', href: '#/evangeliser/temoignage' }] },
  { id: 'dialogues', titre: 'Exemples de conversations', icone: 'groupe', image: '/assets/evangelisation/dialogue-avec-un-ancien.webp',
    desc: 'Des conversations réelles et bienveillantes, à écouter pour apprendre quoi dire à un ami qui souffre ou qui cherche un sens à sa vie.',
    liste: () => DIALOGUES, lien: (x) => '#/evangeliser/dialogue/' + x.id },
  { id: 'motivation', titre: 'Pourquoi partager sa foi', icone: 'coeur', image: '/assets/evangelisation/etreinte.webp',
    desc: "Pourquoi et dans quel esprit parler de Jésus : par amour, pas pour gagner une discussion.",
    liste: () => EVANGELISATION.filter((x) => x.type === 'motivation'), lien: liensArticle },
  { id: 'formation', titre: 'Apprendre à témoigner', icone: 'ampoule', image: '/assets/evangelisation/enseignement-au-tableau.webp',
    desc: 'Des outils simples pour raconter son témoignage et expliquer le salut en quelques phrases.',
    liste: () => EVANGELISATION.filter((x) => x.type === 'formation'), lien: liensArticle },
  { id: 'objection', titre: 'Répondre aux questions difficiles', icone: 'info', image: '/assets/evangelisation/partage-bible-dans-la-rue.webp',
    desc: '« Toutes les religions se valent », « Pourquoi Dieu permet-il la souffrance ? », « Jésus est-il Dieu ? » : des réponses douces et respectueuses.',
    liste: () => EVANGELISATION.filter((x) => x.type === 'objection'), lien: liensArticle },
  { id: 'suite', titre: 'Après la décision : accompagner', icone: 'grandir', image: '/assets/evangelisation/joie-de-la-conversion.webp',
    desc: "Quelqu'un veut connaître Jésus ou vient de lui donner sa vie : les enseignements de base des Fondations, le chemin du salut, et le parcours « Nouveau converti ».",
    liste: () => [], plus: [
      { titre: "Comprendre l'Évangile, pas à pas", resume: 'Les enseignements de base des Fondations, à partager à un ami qui veut connaître Jésus.', image: '/assets/jesus/jesus-main-tendue.webp', href: '#/grandir/niveau/fondations' },
      { titre: 'Le chemin du salut', resume: '8 versets à montrer, un par un.', image: '/assets/evangelisation/don-de-livre.webp', href: '#/bible/chemin' },
      { titre: 'Parcours « Nouveau converti » (30 jours)', resume: 'Pour grandir pas à pas après avoir donné sa vie à Jésus.', image: '/assets/evangelisation/joie-de-la-conversion.webp', href: '#/grandir/nouveau-converti' }] },
];
const nbElements = (r) => r.liste().length + (r.plus?.length || 0);

// Onglet « Accompagner » : d'abord le suivi des nouveaux convertis, puis l'évangélisation.
const SUIVI = [
  ['#/accompagner', '/assets/photos/grandir-accompagnement.webp', 'Suivi des nouveaux convertis', 'Je suis un nouveau converti, ou je suis un berger : un thème par semaine, puis une rencontre à deux. Carnet, bilan de vie, rendez-vous.'],
  ['#/grandir/nouveau-converti', '/assets/nouveau-converti/joie-de-la-rencontre.webp', 'Parcours « Nouveau converti » (30 jours)', 'À faire seul ou avec son berger, un jour à la fois.'],
  ['#/disciple', '/assets/nouveau-converti/liste-de-progres.webp', 'Mes outils de disciple', 'Défi de 21 jours, verset de la semaine, mes témoignages, ma liste des 5.'],
];

// Écran 8 : Évangéliser. Seulement des blocs clairement nommés : un clic ouvre la rubrique.
export function Evangeliser() {
  return (
    <div class="page">
      <Banniere image="/assets/photos/banniere-evangeliser.webp" titre="Accompagner" sous="Aider un nouveau converti à grandir, et parler de Jésus avec amour autour de soi." />
      <h2 class="titre-section">Suivre un nouveau converti</h2>
      <div class="liste">
        {SUIVI.map(([lien, image, t, d]) => (
          <a class="carte niveau-carte" href={lien}>
            <img src={image} alt="" loading="lazy" />
            <span class="ligne__corps">
              <span class="ligne__titre" style="display:block">{t}</span>
              <span class="ligne__desc" style="display:block">{d}</span>
            </span>
            <Icone nom="chevron" taille={20} />
          </a>
        ))}
      </div>
      <h2 class="titre-section">Parler de Jésus</h2>
      <p class="ligne__desc" style="margin:0 4px 4px">Touche un bloc pour voir tout ce qu'il contient. Pour commencer, choisis le premier : « Annoncer l'Évangile pas à pas ».</p>
      <div class="liste" style="margin-top:8px">
        {RUBRIQUES.map((r) => (
          <a class="carte niveau-carte" href={'#/evangeliser/rubrique/' + r.id}>
            <img src={r.image} alt="" loading="lazy" />
            <span class="ligne__corps">
              <span class="ligne__titre" style="display:block">{r.titre}</span>
              <span class="ligne__desc" style="display:block">{r.desc}</span>
              <span class="ligne__desc" style="display:block"><b>{nbElements(r)} élément{nbElements(r) > 1 ? 's' : ''}</b></span>
            </span>
            <Icone nom="chevron" taille={20} />
          </a>
        ))}
        <a class="carte niveau-carte" href="#/islam">
          <img src="/assets/islam/coran-pupitre.webp" alt="" loading="lazy" />
          <span class="ligne__corps">
            <span class="ligne__titre" style="display:block">Comprendre l'islam</span>
            <span class="ligne__desc" style="display:block">Lire le Coran en français et des hadiths, pour parler avec un musulman avec douceur et respect.</span>
          </span>
          <Icone nom="chevron" taille={20} />
        </a>
      </div>
    </div>
  );
}

// Une rubrique ouverte : tous ses éléments.
export function Rubrique({ id }) {
  const r = RUBRIQUES.find((x) => x.id === id);
  if (!r) return <div class="page"><p class="ligne__desc" style="margin-top:16px">Rubrique introuvable.</p><a class="bouton bouton--contour" href="#/evangeliser">Toutes les rubriques</a></div>;
  return (
    <div class="page niveau-page">
      <header class="niveau-page__tete">
        <h1>{r.titre}</h1>
        <p>{r.desc}</p>
        <p class="ligne__desc"><b>{nbElements(r)} élément{nbElements(r) > 1 ? 's' : ''}</b></p>
      </header>
      <div class="liste">
        {r.liste().map((x) => (
          <a class="carte theme" href={r.lien(x)}>
            <img src={x.image} alt="" loading="lazy" />
            <span class="ligne__corps">
              <span class="ligne__titre" style="display:block">{x.titre} {x.exemple && <span class="etiquette-exemple">EXEMPLE</span>}</span>
              <span class="ligne__desc">{x.resume || x.question || x.situation || (x.texte && x.texte[0])}</span>
            </span>
            <Icone nom="chevron" taille={20} />
          </a>
        ))}
        {(r.plus || []).map((x) => (
          <a class="carte theme" href={x.href}>
            <img src={x.image} alt="" loading="lazy" />
            <span class="ligne__corps"><span class="ligne__titre" style="display:block">{x.titre}</span><span class="ligne__desc">{x.resume}</span></span>
            <Icone nom="chevron" taille={20} />
          </a>
        ))}
      </div>
      <a class="bouton bouton--contour" style="width:100%;margin-top:14px" href="#/evangeliser">Toutes les rubriques d'Évangéliser</a>
    </div>
  );
}

// Article de motivation, de formation ou réponse à une objection.
export function Article({ id }) {
  const a = EVANGELISATION.find((x) => x.id === id);
  if (!a) return <div class="page"><p class="ligne__desc">Contenu introuvable.</p></div>;
  return (
    <div class="page">
      <div class="theme-hero">
        <img src={a.image} alt="" />
        <div class="theme-hero__texte"><span class="pastille pastille--or">{RUBRIQUES.find((s) => s.id === a.type)?.titre}</span><h2>{a.titre}</h2></div>
      </div>
      {a.exemple && <p style="margin:8px 4px 0"><span class="etiquette-exemple">EXEMPLE</span> Contenu de démonstration.</p>}
      <BarreEcoute id={a.id} titre="Écouter" blocs={[{ texte: a.titre + (a.question ? '. La question : ' + a.question : '') }, ...a.texte.map((t) => ({ texte: t })), ...a.versets.map((r) => ({ reference: r }))]} />
      {a.question && <section class="carte bloc question"><Icone nom="info" taille={20} /><p><b>La question :</b> {a.question}</p></section>}
      <section class="carte bloc article">
        {a.texte.map((t) => <p>{t}</p>)}
      </section>
      <h2 class="titre-section">Versets</h2>
      <div class="liste">{a.versets.map((r) => <CarteVerset reference={r} />)}</div>
      <button class="bouton bouton--contour" style="width:100%;margin-top:12px" onClick={() => partager({ titre: a.titre, texte: `${a.titre}\n\n${a.texte.join('\n')}`, chemin: 'evangeliser/article/' + a.id })}>
        <Icone nom="partager" taille={18} /> Partager</button>
    </div>
  );
}

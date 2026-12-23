import { Icone } from '../../composants/Icone.jsx';
import { CarteVerset } from '../../composants/Verset.jsx';
import { EVANGELISATION, DIALOGUES, OUTILS, APPROCHES, CONVERSATIONS } from '../../donnees/contenu.js';
import { partager } from '../../outils/partage.js';
import { MESSAGES_AUDIO, partagerMessage } from './MessageAudio.jsx';
import { BarreEcoute } from '../../composants/Ecouter.jsx';

// Rubriques d'Évangéliser : des listes complètes, ouvertes depuis l'accueil, la recherche ou un ancien lien.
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
    desc: "Deux témoignages forts à écouter, les témoignages publiés par l'équipe, et un outil pour écrire ton propre témoignage en trois minutes.",
    liste: () => APPROCHES.filter(EST_TEMOIGNAGE), lien: (x) => '#/evangeliser/approche/' + x.id,
    plus: [{ titre: 'Témoignages de vies changées', resume: 'Les témoignages publiés par l\'équipe de Yeshaya : en vidéo, en audio ou par écrit.', image: '/assets/evangelisation/joie-de-la-conversion.webp', href: '#/temoignages' },
      { titre: 'Mon témoignage en 3 minutes', resume: "Écris ton histoire avec Jésus en trois parties (avant, la rencontre, depuis), écoute-la et partage-la.", image: '/assets/temoignage/temoignage-au-micro.webp', href: '#/evangeliser/temoignage' }] },
  { id: 'dialogues', titre: 'Exemples de conversations', icone: 'groupe', image: '/assets/evangelisation/dialogue-avec-un-ancien.webp',
    desc: 'Des conversations réelles et bienveillantes, à écouter pour apprendre quoi dire à un ami qui souffre ou qui cherche un sens à sa vie.',
    liste: () => DIALOGUES, lien: (x) => '#/evangeliser/dialogue/' + x.id },
  { id: 'motivation', titre: 'Pourquoi partager sa foi', icone: 'coeur', image: '/assets/evangelisation/etreinte.webp',
    desc: "Pourquoi et dans quel esprit parler de Jésus : par amour, pas pour gagner une discussion.",
    liste: () => EVANGELISATION.filter((x) => x.type === 'motivation'), lien: liensArticle },
  { id: 'formation', titre: 'Apprendre à témoigner', icone: 'ampoule', image: '/assets/evangelisation/enseignement-au-tableau.webp',
    desc: 'Des outils simples pour raconter son témoignage et expliquer le salut en quelques phrases.',
    liste: () => EVANGELISATION.filter((x) => x.type === 'formation'), lien: liensArticle },
  { id: 'apprendre', titre: 'Apprendre à témoigner', icone: 'ampoule', image: '/assets/evangelisation/enseignement-au-tableau.webp',
    desc: "Pourquoi partager sa foi, comment raconter son témoignage, expliquer le salut, poser de bonnes questions. Et des conversations à écouter pour apprendre quoi dire.",
    liste: () => [...EVANGELISATION.filter((x) => x.type === 'motivation'), ...EVANGELISATION.filter((x) => x.type === 'formation'), ...APPROCHES.filter((x) => x.id === 'approche-questions-de-jesus'), ...DIALOGUES],
    lien: (x) => (DIALOGUES.includes(x) ? '#/evangeliser/dialogue/' + x.id : APPROCHES.includes(x) ? '#/evangeliser/approche/' + x.id : liensArticle(x)) },
  { id: 'objection', titre: 'Répondre aux questions difficiles', icone: 'info', image: '/assets/evangelisation/partage-bible-dans-la-rue.webp',
    desc: '« Toutes les religions se valent », « Pourquoi Dieu permet-il la souffrance ? », « Jésus est-il Dieu ? » : des réponses douces et respectueuses.',
    liste: () => EVANGELISATION.filter((x) => x.type === 'objection'), lien: liensArticle },
  { id: 'suite', titre: 'Après la décision : accompagner', icone: 'grandir', image: '/assets/evangelisation/joie-de-la-conversion.webp',
    desc: "Quelqu'un veut connaître Jésus ou vient de lui donner sa vie : les enseignements de base des Fondations, le chemin du salut, et le parcours « Nouveau converti ».",
    liste: () => [], plus: [
      { titre: "Comprendre l'Évangile, pas à pas", resume: 'Les enseignements de base des Fondations, à partager à un ami qui veut connaître Jésus.', image: '/assets/jesus/jesus-main-tendue.webp', href: '#/grandir/niveau/fondations' },
      { titre: 'Le chemin du salut', resume: '8 versets à montrer, un par un.', image: '/assets/evangelisation/don-de-livre.webp', href: '#/bible/chemin' },
      { titre: 'Parcours « Nouveau converti » (30 jours)', resume: 'Pour grandir pas à pas après avoir donné sa vie à Jésus.', image: '/assets/evangelisation/joie-de-la-conversion.webp', href: '#/grandir/nouveau-converti/1' }] },
];
// Les outils et les approches, avec un nom court pour les vignettes de l'accueil.
const OUTILS_ACCUEIL = [
  ['conversation/conversation-bonne-personne', '/assets/coeur-de-l-homme/8-l-appel.webp', 'Es-tu une bonne personne\u00a0?'],
  ['conversation/conversation-route-des-romains', '/assets/jesus/jesus-main-tendue.webp', 'La route des Romains'],
  ['outil/outil-coeur-de-l-homme', '/assets/coeur-de-l-homme/1-coeur-pecheur.webp', "Le cœur de l'homme"],
  ['outil/outil-quatre-symboles', '/assets/quatre-symboles/3-croix.svg', 'Les 4 symboles'],
  ['outil/outil-livre-sans-mots', '/assets/livre-sans-mots/3-rouge.svg', 'Le livre sans mots'],
  ['outil/outil-le-pont', '/assets/le-pont/4-croix.svg', 'Le pont'],
];
const A_QUI = [
  ['approche/approche-musulmans', '/assets/personnages/femme-voilee-regard-ciel.webp', 'Musulman'],
  ['approche/approche-athees', '/assets/personnages/homme-lunettes-reflexion.webp', 'Athée'],
  ['approche/approche-traditionnel', '/assets/evangelisation/dialogue-avec-un-ancien.webp', 'Attaché aux traditions'],
  ['approche/approche-religieux', '/assets/vie-chretienne/eglise-batiment.webp', "Va à l'église sans Jésus"],
  ['approche/approche-bouddhistes', '/assets/paysages/coucher-soleil-lac.webp', 'Bouddhiste'],
  ['outil/outil-premier-amour', '/assets/evangelisation/etreinte.webp', "S'est éloigné de Jésus"],
];
const Vignettes = ({ liste, nom }) => (
  <nav class="ba-sujets ev-vignettes" aria-label={nom}>
    {liste.map(([route, image, titre]) => <a href={'#/evangeliser/' + route}><img src={image} alt="" loading="lazy" decoding="async" /><b>{titre}</b></a>)}
  </nav>);
const Ligne = ({ href, image, titre, texte }) => (
  <a class="mq-ligne" href={href}>
    <img src={image} alt="" loading="lazy" decoding="async" />
    <span><b>{titre}</b>{texte && <small>{texte}</small>}</span>
    <Icone nom="chevron" taille={20} />
  </a>);
const Bloc = ({ titre, children }) => <section class="pj-bloc ev-bloc"><h2 class="mq-titre">{titre}</h2>{children}</section>;

// Écran « Évangéliser » (validé le 23 déc. 2026) : un seul écran, dans l'ordre de la rencontre.
// Ce qu'on montre à la personne d'abord, ce qu'on prépare chez soi ensuite, et la suite quand elle dit oui.
export function Evangeliser() {
  const m = MESSAGES_AUDIO[0];
  return (
    <div class="page mq ev-accueil">
      <section class="ac2-tete ev-tete">
        <img src="/assets/photos/partager-conversation-boutique.webp" alt="" />
        <div><h1>Évangéliser</h1><p>Parler de Jésus,<br />avec amour.</p></div>
      </section>
      <section class="ac2-carte">
        <small>À faire écouter · 2 minutes</small>
        <h2>{m.titre}</h2>
        <p>Un message à écouter ou à envoyer</p>
        <div class="ac2-boutons">
          <a class="ac2-bouton" href={`#/evangeliser/message/${m.id}?ecouter=1`}><Icone nom="lecture" taille={20} /> Écouter</a>
          <button class="ac2-bouton ac2-bouton--vide" onClick={() => partagerMessage(m)}><Icone nom="partager" taille={18} /> Partager</button>
        </div>
      </section>
      <Bloc titre="Annoncer Jésus, pas à pas"><Vignettes liste={OUTILS_ACCUEIL} nom="Outils pour annoncer Jésus" /></Bloc>
      <Bloc titre="À qui parles-tu ?"><Vignettes liste={A_QUI} nom="Selon la personne" /></Bloc>
      <Bloc titre="On te pose une question difficile">
        {EVANGELISATION.filter((x) => x.type === 'objection').map((x) => <Ligne href={liensArticle(x)} image={x.image} titre={x.titre} />)}
      </Bloc>
      <Bloc titre="Me préparer">
        <Ligne href="#/priere/section/evangelisation" image="/assets/plus/demander-priere-v3.webp" titre="Prier avant d'y aller" texte="Des prières pour l'évangélisation" />
        <Ligne href="#/evangeliser/temoignage" image="/assets/evangelisation/temoignage-au-micro.webp" titre="Mon témoignage en 3 minutes" texte="L'écrire, l'écouter, le partager" />
        <Ligne href="#/evangeliser/approche/approche-rue" image="/assets/vie-chretienne/evangelisation-dans-la-rue.webp" titre="Dans la rue, pas à pas" texte="Aborder un inconnu" />
        <Ligne href="#/evangeliser/rubrique/apprendre" image="/assets/evangelisation/enseignement-au-tableau.webp" titre="Apprendre à témoigner" texte="Des leçons courtes et des exemples de conversations" />
        <Ligne href="#/evangeliser/rubrique/temoignages" image="/assets/plus/temoignages-v3.webp" titre="Témoignages à écouter" texte="Des vies changées par Jésus" />
        <Ligne href="#/islam" image="/assets/plus/islam-v3.webp" titre="Comprendre l'islam" texte="Le Coran et les hadiths en français" />
      </Bloc>
      <Bloc titre="Il veut suivre Jésus">
        <Ligne href="#/bible/chemin" image="/assets/evangelisation/don-de-livre.webp" titre="Le chemin du salut" texte="8 versets à montrer, un par un" />
        <Ligne href="#/accompagner" image="/assets/photos/grandir-accompagnement.webp" titre="L'accompagner" texte="Un thème par semaine, à deux" />
        <Ligne href="#/grandir/enseignement/islam-15-accompagner-un-ancien-musulman" image="/assets/famille-quotidien/mentorat-jeune.webp" titre="Il était musulman ?" texte="La méthode, les précautions, les thèmes" />
      </Bloc>
    </div>
  );
}

// Une rubrique ouverte : tous ses éléments.
export function Rubrique({ id }) {
  const r = RUBRIQUES.find((x) => x.id === id);
  if (!r) return <div class="page"><p class="ligne__desc" style="margin-top:16px">Rubrique introuvable.</p><a class="bouton bouton--contour" href="#/evangeliser">Revenir à Évangéliser</a></div>;
  return (
    <div class="page mq ev-rubrique">
      <header><h1>{r.titre}</h1><p>{r.desc}</p></header>
      {r.liste().map((x) => <Ligne href={r.lien(x)} image={x.image} titre={x.titre} texte={x.resume || x.question || x.situation || x.texte?.[0]} />)}
      {(r.plus || []).map((x) => <Ligne href={x.href} image={x.image} titre={x.titre} texte={x.resume} />)}
      <a class="bouton bouton--contour" style="width:100%;margin-top:14px" href="#/evangeliser">Tout Évangéliser</a>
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

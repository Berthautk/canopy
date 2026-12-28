import { Icone, Vignette } from '../../composants/Icone.jsx';
import { CarteVerset } from '../../composants/Verset.jsx';
import { EVANGELISATION, DIALOGUES, OUTILS, APPROCHES, CONVERSATIONS } from '../../donnees/contenu.js';
import { partager } from '../../outils/partage.js';
import { MESSAGES_AUDIO } from './MessageAudio.jsx';
import { LeconEnEtapes } from '../../composants/Lecteur.jsx';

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
const Ligne = ({ href, image, titre, texte }) => (
  <a class="mq-ligne" href={href}>
    <Vignette image={image} />
    <span><b>{titre}</b>{texte && <small>{texte}</small>}</span>
    <Icone nom="chevron" taille={20} />
  </a>);
const Rang = ({ href, icone, couleur, titre, texte }) => (
  <a class="mq-ligne mq-ligne--carre" href={href}><i class={'carre carre--' + couleur}><Icone nom={icone} taille={22} /></i><span><b>{titre}</b><small>{texte}</small></span><Icone nom="chevron" taille={22} /></a>);

// Évangéliser (lot 3) : une carte, puis quatre lignes. Tout le reste est rangé dedans.
export function Evangeliser() {
  return (
    <div class="page mq ev-accueil">
      <section class="ev-carte"><small>Pour commencer</small><h2>Annonce Jésus, pas à pas</h2><p>Six façons simples de le faire</p>
        <a class="mq-bouton" href="#/evangeliser/groupe/annoncer">Commencer<Icone nom="chevron" taille={21} trait={2.8} /></a></section>
      <Rang href="#/evangeliser/groupe/a-qui" icone="personnes" couleur="prune" titre="À qui parles-tu ?" texte="Musulman, athée, religieux…" />
      <Rang href="#/evangeliser/groupe/questions" icone="question-bulle" couleur="bleu" titre="Une question difficile" texte="Des réponses à donner" />
      <Rang href="#/evangeliser/groupe/preparer" icone="preparer" couleur="rose" titre="Me préparer" texte="Prier, témoigner, aller dans la rue" />
      <Rang href="#/evangeliser/groupe/suivre" icone="chemin-route" couleur="vert" titre="Il veut suivre Jésus" texte="Le chemin du salut, et après" />
    </div>
  );
}

// Ce que contient chaque ligne.
export const TITRES_GROUPES = { annoncer: 'Annoncer Jésus', 'a-qui': 'À qui parles-tu ?', questions: 'Une question difficile', preparer: 'Me préparer', suivre: 'Il veut suivre Jésus' };
const DESC_OUTILS = { 'conversation/conversation-bonne-personne': 'Des questions, et ses réponses', 'conversation/conversation-route-des-romains': "L'Évangile dans la lettre aux Romains", 'outil/outil-coeur-de-l-homme': 'En images, du péché à la vie nouvelle',
  'outil/outil-quatre-symboles': 'Quatre signes à dessiner', 'outil/outil-livre-sans-mots': 'Des couleurs qui racontent le salut', 'outil/outil-le-pont': 'Un dessin à faire pendant que tu parles' };
export function GroupeEvangeliser({ id }) {
  const m = MESSAGES_AUDIO[0], images = (l) => l.map(([route, image, titre]) => <Ligne href={'#/evangeliser/' + route} image={image} titre={titre} texte={DESC_OUTILS[route]} />);
  return (
    <div class="page mq ev-groupe">
      {id === 'annoncer' && <><p class="ev-mot">Choisis une présentation, et montre-la à la personne.</p>{images(OUTILS_ACCUEIL)}</>}
      {id === 'a-qui' && <>{images(A_QUI)}
        <h2 class="mq-titre">Pour parler avec un musulman</h2>
        <Ligne href="#/islam" image="f-musulman" titre="Lire le Coran et les hadiths" texte="Les textes, en français" />
        <Ligne href="#/grandir/niveau/maturite-5" image="f-enseignements" titre="Comprendre l'islam" texte="20 enseignements pour mieux aimer" /></>}
      {id === 'questions' && EVANGELISATION.filter((x) => x.type === 'objection').map((x) => <Ligne href={liensArticle(x)} image={x.image} titre={x.titre} />)}
      {id === 'preparer' && <>
        <Ligne href="#/priere/section/evangelisation" image="f-priere" titre="Prier avant d'y aller" texte="Des prières pour l'évangélisation" />
        <Ligne href="#/disciple/cinq" image="f-prier-proche" titre="Ma liste des 5" texte="Cinq personnes pour qui prier, et à qui parler de Jésus" />
        <Ligne href="#/evangeliser/temoignage" image="f-temoigner" titre="Mon témoignage en 3 minutes" texte="L'écrire, l'écouter, le partager" />
        <Ligne href="#/evangeliser/approche/approche-rue" image="f-rue" titre="Dans la rue, pas à pas" texte="Aborder un inconnu" />
        <Ligne href="#/evangeliser/rubrique/apprendre" image="f-apprendre" titre="Apprendre à témoigner" texte="Des enseignements courts et des exemples de conversations" />
        <h2 class="mq-titre">À écouter et à partager</h2>
        <Ligne href={`#/evangeliser/message/${m.id}`} image="f-ecouter" titre={m.titre} texte="Un message de 2 minutes, à écouter ou à envoyer" />
        <Ligne href="#/evangeliser/rubrique/temoignages" image="f-temoignages" titre="Témoignages à écouter" texte="Des vies changées par Jésus" />
      </>}
      {id === 'suivre' && <>
        <Ligne href="#/bible/chemin" image="f-salut" titre="Le chemin du salut" texte="8 versets à montrer, un par un" />
        <Ligne href="#/accompagner" image="f-accompagner" titre="L'accompagner" texte="Un thème par semaine, à deux" />
        <Ligne href="#/grandir/enseignement/islam-15-accompagner-un-ancien-musulman" image="f-musulman" titre="Il était musulman ?" texte="La méthode, les précautions, les thèmes" />
      </>}
      {!TITRES_GROUPES[id] && <a class="mq-bouton" href="#/evangeliser">Tout Évangéliser</a>}
    </div>
  );
}

// Une rubrique ouverte : tous ses éléments.
export function Rubrique({ id }) {
  const r = RUBRIQUES.find((x) => x.id === id);
  if (!r) return <div class="page"><p class="ligne__desc" style="margin-top:16px">Rubrique introuvable.</p><a class="bouton bouton--contour" href="#/evangeliser">Revenir à Évangéliser</a></div>;
  return (
    <div class="page mq ev-rubrique">
      <header><p>{r.desc}</p></header>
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
  const V = (r) => ({ lire: { reference: r }, rendu: (x) => <div {...x}><CarteVerset reference={r} /></div> });
  return <LeconEnEtapes key={a.id} id={a.id} image={a.image} haut={RUBRIQUES.find((s) => s.id === a.type)?.titre} titre={a.titre} resume={a.question && 'La question : ' + a.question}
    etapes={[
      { nom: a.question ? 'La réponse' : 'Comprendre', blocs: a.texte.map((t) => ({ lire: { texte: t }, rendu: (x) => <p class="section-ens__texte" {...x}>{t}</p> })) },
      a.versets.length > 0 && { nom: 'Ce que dit la Bible', blocs: a.versets.map(V), libre: <button type="button" class="bouton bouton--contour" style="width:100%;margin-top:12px" onClick={() => partager({ titre: a.titre, texte: `${a.titre}\n\n${a.texte.join('\n')}`, chemin: 'evangeliser/article/' + a.id })}><Icone nom="partager" taille={18} /> Partager</button> },
    ]} />;
}

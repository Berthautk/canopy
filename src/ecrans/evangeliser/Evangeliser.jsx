import { Banniere } from '../../composants/Banniere.jsx';
import { Icone } from '../../composants/Icone.jsx';
import { CarteVerset } from '../../composants/Verset.jsx';
import { EVANGELISATION, DIALOGUES, OUTILS, APPROCHES, CONVERSATIONS } from '../../donnees/contenu.js';
import { partager } from '../../outils/partage.js';
import { BarreEcoute } from '../../composants/Ecouter.jsx';

const SECTIONS = [
  ['presenter', 'Présenter', 'croix', "Des outils pour annoncer l'Évangile, étape par étape, jusqu'à la prière pour recevoir Jésus."],
  ['approches', 'Approches', 'cible', 'Comment parler de Jésus selon la personne : musulman, athée, religieux, traditionnel, bouddhiste, dans la rue…'],
  ['temoignages', 'Témoignages', 'radio', 'Des témoignages à écouter, et le tien à écrire en trois minutes.'],
  ['dialogues', 'Dialogues', 'groupe', 'Exemples de conversations réelles et bienveillantes.'],
  ['motivation', 'Motivation', 'coeur', 'Pourquoi et dans quel esprit partager sa foi.'],
  ['formation', 'Formation', 'ampoule', 'Des outils simples pour témoigner.'],
  ['objection', 'Objections', 'info', 'Répondre avec douceur et respect aux questions difficiles.'],
];
const EST_TEMOIGNAGE = (x) => x.public === 'Témoignage';
const liensArticle = (x) => '#/evangeliser/article/' + x.id;

// Écran 8 : Évangéliser. Tout est visible d'un coup : chaque rubrique avec sa liste, rien n'est caché derrière un onglet.
export function Evangeliser() {
  const rubriques = {
    presenter: { liste: [...CONVERSATIONS, ...OUTILS], lien: (x) => '#/evangeliser/' + (x.noeuds ? 'conversation' : 'outil') + '/' + x.id },
    approches: { liste: APPROCHES.filter((x) => !EST_TEMOIGNAGE(x)), lien: (x) => '#/evangeliser/approche/' + x.id },
    temoignages: { liste: APPROCHES.filter(EST_TEMOIGNAGE), lien: (x) => '#/evangeliser/approche/' + x.id },
    dialogues: { liste: DIALOGUES, lien: (x) => '#/evangeliser/dialogue/' + x.id },
    motivation: { liste: EVANGELISATION.filter((x) => x.type === 'motivation'), lien: liensArticle },
    formation: { liste: EVANGELISATION.filter((x) => x.type === 'formation'), lien: liensArticle },
    objection: { liste: EVANGELISATION.filter((x) => x.type === 'objection'), lien: liensArticle },
  };
  const aller = (id) => document.getElementById('evang-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <div class="page">
      <Banniere image="/assets/photos/banniere-evangeliser.webp" titre="Partager l'espérance" sous="Évangéliser, c'est aimer et partager la bonne nouvelle autour de soi." />
      <h2 class="titre-section" style="margin-top:4px">Commence ici</h2>
      <a class="carte theme" href="#/evangeliser/outil/outil-coeur-de-l-homme">
        <img src={OUTILS.find((o) => o.id === 'outil-coeur-de-l-homme')?.image || '/assets/photos/partager-conversation-boutique.webp'} alt="" loading="lazy" />
        <span class="ligne__corps"><span class="ligne__titre" style="display:block">Présenter l'Évangile : « Le cœur de l'homme »</span>
          <span class="ligne__desc">8 images, une à la fois. L'outil le plus utilisé.</span></span><Icone nom="chevron" taille={20} />
      </a>
      <h2 class="titre-section">Toutes les rubriques</h2>
      <nav class="grille-evang" aria-label="Rubriques">
        {SECTIONS.map(([id, libelle, icone]) => (
          <button class="carte tuile-evang" onClick={() => aller(id)}><Icone nom={icone} taille={26} /><span>{libelle}</span></button>
        ))}
      </nav>
      {SECTIONS.map(([id, libelle, icone, desc]) => {
        const r = rubriques[id];
        return (
          <section id={'evang-' + id} style="scroll-margin-top:70px">
            <h2 class="titre-section" style="display:flex;align-items:center;gap:8px;margin-top:22px"><Icone nom={icone} taille={22} /> {libelle}</h2>
            <p class="ligne__desc" style="margin:0 4px 8px">{desc}</p>
            <div class="liste">
              {r.liste.map((x) => (
                <a class="carte theme" href={r.lien(x)}>
                  <img src={x.image} alt="" loading="lazy" />
                  <span class="ligne__corps">
                    <span class="ligne__titre" style="display:block">{x.titre} {x.exemple && <span class="etiquette-exemple">EXEMPLE</span>}</span>
                    <span class="ligne__desc">{x.resume || x.question || x.situation || (x.texte && x.texte[0])}</span>
                  </span>
                  <Icone nom="chevron" taille={20} />
                </a>
              ))}
              {id === 'temoignages' && <a class="carte theme" href="#/evangeliser/temoignage">
                <img src="/assets/temoignage/temoignage-au-micro.webp" alt="" loading="lazy" />
                <span class="ligne__corps"><span class="ligne__titre" style="display:block">Mon témoignage en 3 minutes</span>
                  <span class="ligne__desc">Écris ton histoire avec Jésus en trois parties (avant, la rencontre, depuis), écoute-la et partage-la.</span></span>
                <Icone nom="chevron" taille={20} />
              </a>}
            </div>
          </section>
        );
      })}
      <h2 class="titre-section" style="margin-top:22px">Pour aller plus loin</h2>
      <a class="carte ligne" href="#/grandir/decouvrir-jesus">
        <span class="ligne__icone"><Icone nom="coeur" /></span>
        <span class="ligne__corps"><span class="ligne__titre" style="display:block">Découvrir Jésus (10 leçons)</span>
          <span class="ligne__desc">À partager à un ami qui veut connaître Jésus.</span></span>
        <Icone nom="chevron" taille={20} />
      </a>
      <a class="carte ligne" href="#/bible/chemin" style="margin-top:8px">
        <span class="ligne__icone"><Icone nom="croix" /></span>
        <span class="ligne__corps"><span class="ligne__titre" style="display:block">Le chemin du salut</span>
          <span class="ligne__desc">8 versets à montrer, un par un.</span></span>
        <Icone nom="chevron" taille={20} />
      </a>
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
        <div class="theme-hero__texte"><span class="pastille pastille--or">{SECTIONS.find((s) => s[0] === a.type)?.[1]}</span><h2>{a.titre}</h2></div>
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

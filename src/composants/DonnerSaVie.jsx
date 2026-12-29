import { useState } from 'preact/hooks';
import { PrierPlein } from '../ecrans/priere/PrierPlein.jsx';
import { Icone } from './Icone.jsx';
import { arreterVoix } from '../audio/voix.js';
import { parcours } from '../donnees/priere.js';
import { compter } from '../donnees/mesure.js';
import { signal, useSignal } from '../outils/signal.js';

// Fin de chaque approche d'évangélisation : « As-tu donné ta vie à Jésus ? »
//  - oui  → vers les enseignements de fondation et un berger ;
//  - non  → la page « Recevoir Jésus » : pourquoi, comment, puis la prière (CheminSalut.jsx).
const QUESTION = 'Et toi, as-tu donné ta vie à Jésus ?';

// Une courte phrase à la fois : la voix la dit, puis la personne la répète. { libre } : elle parle à Dieu avec ses propres mots.
const PHRASES = [
  'Seigneur Jésus, je te demande pardon pour mes péchés.',
  'Je reconnais que j\'ai péché contre toi.',
  { libre: 'Si un péché te revient à l\'esprit et te pèse, dis-le maintenant à Jésus, avec tes mots.' },
  'Je me repens. Je me détourne de mes péchés.',
  'Merci, Seigneur, parce que tu me pardonnes.',
  'Merci d\'être mort à la croix pour moi.',
  'Je crois que Dieu t\'a ressuscité des morts.',
  'Je te reçois. Viens dans ma vie, viens habiter en moi.',
  'Je le déclare de ma bouche : Jésus-Christ est mon Seigneur.',
  'Je le déclare de ma bouche : Jésus-Christ est mon Sauveur.',
  'Je te donne ma vie. Écris mon nom dans le livre de vie.',
  'Merci de m\'avoir sauvé. Au nom de Jésus. Amen.',
];

const versRecevoir = (source) => `#/recevoir-jesus?source=${encodeURIComponent(source)}`;
export function FinEvangile({ source = 'evangelisation', depart = 'question' }) {
  const p = useSignal(parcours);
  const [etat, setEtat] = useState(p.decision && depart === 'question' ? 'oui' : depart);   // question | oui | non
  return (
    <section class="carte bloc fin-evangile" style="margin-top:14px" id="donner-sa-vie">
      {etat === 'question' && <>
        <h3><span class="ligne__icone"><Icone nom="coeur" /></span> {QUESTION}</h3>
        <p class="ligne__desc">Dis la vérité, il n'y a pas de honte. Dieu te regarde avec amour.</p>
        <button class="bouton bouton--plein" style="width:100%" onClick={() => { compter('fin-evangile-oui', source); setEtat('oui'); }}><Icone nom="verifie" taille={20} /> Oui, j'ai donné ma vie à Jésus</button>
        <button class="bouton bouton--or" style="width:100%;margin-top:8px" onClick={() => { compter('fin-evangile-non', source); setEtat('non'); }}>Pas encore</button>
      </>}

      {etat === 'oui' && <>
        <h3><span class="ligne__icone"><Icone nom="verifie" /></span> Merci Seigneur, tu es dans la famille de Dieu !</h3>
        {p.decision && <p class="ligne__desc">Tu as noté le {new Date(p.decision).toLocaleDateString('fr-FR')} que tu as donné ta vie à Jésus.</p>}
        <p>Maintenant, tu as besoin de grandir. Un bébé a besoin de lait chaque jour : toi, tu as besoin de la Parole de Dieu et de la prière. Commence par les enseignements de base, ils sont faits pour toi.</p>
        <a class="bouton bouton--plein" href="#/grandir/enseignement/affermissement-1-le-salut" style="width:100%">Fondations : « Le condamné qui repart libre »</a>
        <a class="bouton bouton--contour" href="#/grandir/niveau/fondations" style="width:100%;margin-top:8px">Tous les enseignements de fondation</a>
        <a class="bouton bouton--contour" href="#/grandir/nouveau-converti" style="width:100%;margin-top:8px">Parcours « Nouveau converti » (30 jours)</a>
        <Berger />
        {!p.decision && <button class="lien" style="display:block;margin:12px auto 0" onClick={() => setEtat('non')}>Je veux prier pour recevoir Jésus maintenant</button>}
      </>}

      {etat === 'non' && <>
        <h3><span class="ligne__icone"><Icone nom="coeur" /></span> Veux-tu recevoir Jésus aujourd'hui ?</h3>
        <p>Nous t'expliquons d'abord pourquoi, simplement, une page à la fois. Puis nous prions avec toi, une phrase à la fois.</p>
        <a class="bouton bouton--or" style="width:100%" href={versRecevoir(source)} onClick={arreterVoix}><Icone nom="priere" taille={20} /> Oui, je veux recevoir Jésus</a>
        <button class="lien" style="display:block;margin:10px auto 0" onClick={() => setEtat('question')}>Pas maintenant</button>
        <a class="lien" style="display:block;margin:8px auto 0;text-align:center" href="#/grandir/decouvrir-jesus/1">Je veux d'abord mieux connaître Dieu et Jésus</a>
      </>}
    </section>
  );
}

function Berger() {
  return (
    <div style="margin-top:14px">
      <p class="ligne__desc">Tu n'es pas seul. Raconte-nous ce que Jésus a fait pour toi. Et si tu veux être accompagné, ou si tu as besoin d'une Bible pour grandir, écris-nous.</p>
      <NousEcrire />
    </div>
  );
}

// La prière pour recevoir Jésus : la même séance que toutes les prières, une phrase à répéter à la fois, sur tout l'écran.
export function PriereSalut({ id, fermer, fin }) {
  const sujets = PHRASES.map((t, k) => ({ titre: `Phrase ${k + 1} sur ${PHRASES.length}`, texte: t.libre || t, phase: t.libre ? 'Prends un moment, seul avec Dieu' : 'Répète après moi, à voix haute ou dans ton cœur' }));
  return <PrierPlein id={id} cle={id} titre="Prière pour recevoir Jésus" sujets={sujets} rythme={0} avecVoix={true}
    appel="Je te donne une phrase à la fois. Tu la répètes, puis tu passes à la suivante. Prends ton temps : Dieu t'écoute."
    fermer={fermer} retour="Revenir" surFin={fin} />;
}

// ---------- La fin de chaque leçon ----------
// Une seule question, puis un seul chemin selon la réponse. On ne montre jamais à quelqu'un la page qui n'est pas pour lui :
//  « oui »  : l'explication, la prière, la bienvenue (CheminSalut.jsx, ouvert par FicheEns.jsx) ;
//  « non », il a déjà reçu Jésus : examiner sa foi, avec les questions propres à la leçon (champ « examen »), et tenir bon ;
//  « tard » : une page douce, sans le forcer.
// Puis, pour tous : ne pas marcher seul. La transition (champ « appel ») vient de l'histoire de la leçon.
// « doux » : leçons sur la détresse, on n'y parle pas de mourir cette nuit.
// La réponse ne sort jamais du téléphone et n'est pas gardée : fermée puis rouverte, la leçon repose la question.
export const reponses = signal({});   // { [leçon]: 'oui' | 'non' | 'tard' }
export const noterReponse = (id, v) => { reponses.valeur = { ...reponses.valeur, [id]: v }; };
const P_QUESTION = 'La paix avec Dieu', P_REPONSE = 'Ta réponse';
export const pageReponse = () => dispatchEvent(new CustomEvent('yeshaya:etape', { detail: P_REPONSE }));

const CERTAIN = {
  doux: "As-tu déjà ouvert ton cœur à Jésus ? Il ne te demande pas d'être fort, ni d'avoir tout compris. Il te demande de venir à lui, tel que tu es.",
  autre: "Si tu mourais cette nuit, as-tu la certitude d'aller au ciel, auprès de Dieu ? Si tu ne le sais pas, ne garde pas ce doute.",
};
function Question({ id }) {
  const r = useSignal(reponses)[id];
  const choisir = (v) => { noterReponse(id, v); if (v !== 'oui') setTimeout(pageReponse, 0); };
  const B = ({ v, classe, icone, children }) => <button type="button" class={classe} aria-pressed={r === v} onClick={() => choisir(v)}>{icone && <Icone nom={icone} taille={22} />}<span>{children}</span></button>;
  return (
    <div class="sal-choix" role="group" aria-label="Ta réponse">
      <B v="oui" classe="mq-bouton" icone="priere">Oui, je veux recevoir Jésus</B>
      <B v="non" classe="ens-page__prier" icone="verifie">Non, j'ai déjà reçu Jésus</B>
      <B v="tard" classe="sal-choix__tard">Pas maintenant</B>
    </div>);
}

// Les trois dernières pages d'un enseignement : la question, la page qui répond, ne pas marcher seul. pages = l'atelier de pagesEns.jsx.
export function chapitresAppel({ chapitre, texte, verset, libre, lire }, e) {
  const r = reponses.valeur[e.id], question = [
    texte(e.fin === 'doux' ? CERTAIN.doux : CERTAIN.autre),
    { v: () => <p class="sal-question" {...lire({ texte: 'Veux-tu prier pour recevoir le Seigneur Jésus ? Choisis ta réponse.' })}>Veux-tu prier pour recevoir le Seigneur Jésus ?</p> },
    libre(<Question id={e.id} />)];
  const attend = !r || r === 'oui';
  chapitre({ etape: P_QUESTION, titre: 'Es-tu en paix avec Dieu ?', attend, items: [e.appel && texte(e.appel), ...question] });

  if (r === 'non') chapitre({ etape: P_REPONSE, titre: 'Examine ta foi, et tiens bon', items: [
    verset('2 Corinthiens 13:5'),
    texte("Tu as déjà reçu Jésus : gloire à Dieu ! Tu n'as pas besoin de le recevoir une deuxième fois. Mais c'est à des chrétiens que Paul écrivait ces mots. Celui qui est à Jésus examine sa foi, souvent."),
    e.examen && texte(e.examen),
    texte("Quand il t'arrive de commettre une faute, ne reste pas loin de Dieu : repens-toi, et reviens vite à lui. Parle-lui maintenant, avec tes mots. Voici sa promesse pour ses enfants :"),
    verset('1 Jean 1:9'),
    texte("Puis tiens bon. Demeure attaché à Jésus, chaque jour, jusqu'au bout. Il a dit :"),
    verset('Matthieu 24:13')] });
  else if (r === 'tard') chapitre({ etape: P_REPONSE, titre: 'La porte reste ouverte', items: [
    verset('Matthieu 11:28'),
    texte("Dieu ne te force pas. Mais il t'appelle, et il t'attend. Tu peux lui parler dès aujourd'hui, avec tes mots, et lui dire même tes doutes et tes questions."),
    libre(<div class="sal-choix"><button type="button" class="ens-page__prier" onClick={() => noterReponse(e.id, 'oui')}><Icone nom="priere" taille={22} /><span>Je veux recevoir Jésus</span></button>
      <a class="sal-choix__tard" href="#/grandir/decouvrir-jesus/1" onClick={arreterVoix}>Mieux connaître Jésus d'abord</a></div>)] });
  else chapitre({ etape: P_REPONSE, titre: 'Es-tu en paix avec Dieu ?', attend, items: question });   // page ouverte sans avoir répondu : on repose la question

  chapitre({ etape: 'Ne marche pas seul', titre: TITRE_SEUL, items: [texte(SEUL), libre(<NousEcrire />)] });
}
const TITRE_SEUL = 'Ne marche pas seul.';
const SEUL = "Si tu as prié, ou si Dieu a fait quelque chose pour toi, raconte-le-nous : ton histoire peut relever quelqu'un d'autre. Et si tu veux grandir, nous sommes là pour toi : pour t'accompagner, te conseiller, prier avec toi, et t'aider à trouver une Bible, un manuel ou un enseignement.";

// Les trois raisons de nous écrire, d'abord pour grandir dans la foi.
export function NousEcrire() {
  return (
    <div class="nous-ecrire">
      <a href="#/ecrire?sujet=temoignage"><Icone nom="etoile" taille={22} /><span><b>Raconter ce que Jésus a fait</b><small>Écrire et envoyer mon témoignage</small></span><Icone nom="chevron" taille={18} /></a>
      <a href="#/ecrire?sujet=accompagnement"><Icone nom="groupe" taille={22} /><span><b>Être accompagné</b><small>Un berger pour prier, conseiller et marcher avec moi</small></span><Icone nom="chevron" taille={18} /></a>
      <a href="#/ecrire?sujet=ressources"><Icone nom="bible" taille={22} /><span><b>Demander une Bible ou un livre</b><small>Ce qu'il me faut pour grandir</small></span><Icone nom="chevron" taille={18} /></a>
    </div>
  );
}

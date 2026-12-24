import { useState, useEffect } from 'preact/hooks';
import { PrierPlein } from '../ecrans/priere/PrierPlein.jsx';
import { Icone } from './Icone.jsx';
import { CarteCitation } from './Verset.jsx';
import { TexteRefs } from './TexteRefs.jsx';
import { BarreEcoute, useVoixActive } from './Ecouter.jsx';
import { voix, lireAVoixHaute, arreterVoix } from '../audio/voix.js';
import { parcours, noterDecision } from '../donnees/priere.js';
import { compter } from '../donnees/mesure.js';
import { notifier } from './Notification.jsx';
import { useSignal } from '../outils/signal.js';

// Fin de chaque approche d'évangélisation : « As-tu donné ta vie à Jésus ? »
//  - oui  → vers les enseignements de fondation et un berger ;
//  - non  → pourquoi et comment donner sa vie à Jésus, puis la prière à répéter phrase par phrase.
const QUESTION = 'Et toi, as-tu donné ta vie à Jésus ?';

const PARTIES = [
  { titre: 'Dieu t\'aime', texte: ['Dieu t\'aime. Il t\'aime tel que tu es, avec ton passé et tes fautes. Il t\'a créé pour vivre avec lui.'], versets: ['Jean 3:16'] },
  { titre: 'Ce que Jésus a fait pour toi à la croix', texte: [
    'Le péché nous sépare de Dieu. Tous, nous avons péché, et le salaire du péché, c\'est la mort. Nous ne pouvons pas nous sauver nous-mêmes.',
    'Alors Jésus est venu. Il a pris ta place sur la croix. Il a porté tes péchés, il a versé son sang pour toi, il est mort, puis Dieu l\'a ressuscité le troisième jour. Il est vivant.'], versets: ['Romains 3:23', 'Romains 5:8', '1 Pierre 2:24'] },
  { titre: 'Pourquoi il faut lui donner ta vie', texte: [
    'Le salut est un cadeau de Dieu. Mais un cadeau, il faut le recevoir. La Bible dit : si tu confesses de ta bouche que Jésus est Seigneur, et si tu crois dans ton cœur que Dieu l\'a ressuscité, tu seras sauvé. Ce que tu crois dans ton cœur, tu le dis de ta bouche.'], versets: ['Romains 10:9-10', 'Éphésiens 2:8-9', 'Jean 1:12'] },
  { titre: 'Ce qui change quand tu donnes ta vie à Jésus', texte: [
    'Jésus vient habiter en toi. Il frappe à la porte de ton cœur, et il attend que tu lui ouvres.',
    'Tu deviens une nouvelle créature : les choses anciennes sont passées, tout est devenu nouveau. Tu deviens enfant de Dieu, et ton nom est écrit dans le livre de vie, au ciel.'], versets: ['Apocalypse 3:20', '2 Corinthiens 5:17', 'Luc 10:20'] },
  { titre: 'Ce que tu vas faire maintenant', texte: [
    'Dans un instant, nous allons prier ensemble. Tu vas te repentir, c\'est-à-dire demander pardon pour tes péchés et te détourner d\'eux. Tu vas accepter Jésus dans ta vie. Tu vas dire de ta bouche qu\'il est ton Seigneur. Et tu vas lui demander d\'écrire ton nom dans le livre de vie.'] },
];

// Une courte phrase à la fois : la voix la dit, puis la personne la répète à voix haute.
const PHRASES = [
  'Seigneur Jésus,',
  'je viens à toi aujourd\'hui.',
  'Je reconnais que je suis pécheur.',
  'Je te demande pardon pour tous mes péchés.',
  'Je me détourne du péché.',
  'Je crois que tu es mort sur la croix pour moi.',
  'Je crois que Dieu t\'a ressuscité des morts.',
  'Je te reçois dans ma vie, Seigneur Jésus.',
  'Viens habiter dans mon cœur.',
  'Je confesse de ma bouche que tu es mon Seigneur et mon Sauveur.',
  'Je te donne ma vie.',
  'Écris mon nom dans le livre de vie.',
  'Merci de m\'avoir sauvé.',
  'Au nom de Jésus. Amen.',
];

export function FinEvangile({ source = 'evangelisation', depart = 'question' }) {
  const p = useSignal(parcours);
  const [etat, setEtat] = useState(p.decision && depart === 'question' ? 'oui' : depart);   // question | oui | non | fait
  const [prie, setPrie] = useState(false);
  const id = 'donner-sa-vie-' + source;
  const va = useVoixActive(id);

  const blocs = []; const idx = [];
  PARTIES.forEach((x) => { const i = [blocs.push({ texte: x.titre + '.' }) - 1]; x.texte.forEach((t) => i.push(blocs.push({ texte: t }) - 1)); idx.push(i); });
  blocs.push({ texte: 'Es-tu d\'accord pour prier maintenant ?' });

  return (
    <>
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
        <a class="bouton bouton--plein" href="#/grandir/enseignement/affermissement-1-le-salut" style="width:100%">Fondations : « Le salut, ce que Dieu a fait pour toi »</a>
        <a class="bouton bouton--contour" href="#/grandir/niveau/fondations" style="width:100%;margin-top:8px">Tous les enseignements de fondation</a>
        <a class="bouton bouton--contour" href="#/grandir/nouveau-converti" style="width:100%;margin-top:8px">Parcours « Nouveau converti » (30 jours)</a>
        <Berger />
        {!p.decision && <button class="lien" style="display:block;margin:12px auto 0" onClick={() => setEtat('non')}>Je veux prier pour recevoir Jésus maintenant</button>}
      </>}

      {etat === 'non' && <>
        <h3><span class="ligne__icone"><Icone nom="coeur" /></span> Donner sa vie à Jésus : pourquoi et comment</h3>
        <BarreEcoute id={id} titre="Écouter l'explication" blocs={blocs} />
        {PARTIES.map((x, k) => <div style="margin-top:14px">
          <h4 {...va(idx[k][0])}>{x.titre}</h4>
          {x.texte.map((t, j) => <p {...va(idx[k][j + 1])}>{t}</p>)}
          {x.versets && <div class="liste">{x.versets.map((r) => <CarteCitation reference={r} />)}</div>}
        </div>)}
        <h4 style="margin-top:16px" {...va(blocs.length - 1)}>Es-tu d'accord pour prier maintenant ?</h4>
        <button class="bouton bouton--or" style="width:100%" onClick={() => { arreterVoix(); compter('priere-salut-debut', source); setPrie(true); }}><Icone nom="priere" taille={20} /> Oui, je veux prier maintenant</button>
        <button class="lien" style="display:block;margin:10px auto 0" onClick={() => { arreterVoix(); setEtat('question'); }}>Pas maintenant</button>
        <a class="lien" style="display:block;margin:8px auto 0;text-align:center" href="#/grandir/decouvrir-jesus/1">Je veux d'abord mieux connaître Dieu et Jésus</a>
      </>}

      {etat === 'fait' && <>
        <h3><span class="ligne__icone"><Icone nom="verifie" /></span> Tu es devenu enfant de Dieu !</h3>
        <p>Si tu as prié du fond du cœur, c'est fait : Dieu l'a promis, et il ne ment pas. « Quiconque invoquera le nom du Seigneur sera sauvé. »</p>
        <p>Maintenant, tu as besoin de grandir. Pour cela, commence à écouter les enseignements, lis la Bible chaque jour, et cherche quelqu'un qui va t'encadrer : un berger.</p>
        <a class="bouton bouton--plein" href="#/grandir/enseignement/affermissement-1-le-salut" style="width:100%">Fondations : « Le salut, ce que Dieu a fait pour toi »</a>
        <a class="bouton bouton--contour" href="#/grandir/nouveau-converti" style="width:100%;margin-top:8px">Parcours « Nouveau converti » (30 jours)</a>
        <Berger />
      </>}

    </section>
      {prie && <PriereSalut id={id + '-priere'} fermer={() => { arreterVoix(); setPrie(false); }}
        fin={() => { noterDecision(source); notifier('Bienvenue dans la famille de Dieu !'); setPrie(false); setEtat('fait'); setTimeout(() => document.getElementById('donner-sa-vie')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80); }} />}
    </>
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
function PriereSalut({ id, fermer, fin }) {
  const sujets = PHRASES.map((t, k) => ({ titre: `Phrase ${k + 1} sur ${PHRASES.length}`, texte: t, phase: 'Répète après moi, à voix haute ou dans ton cœur' }));
  return <PrierPlein id={id} cle={id} titre="Prière pour recevoir Jésus" sujets={sujets} rythme={0} avecVoix={true}
    appel="Je te donne une phrase à la fois. Tu la répètes, puis tu passes à la suivante. Prends ton temps : Dieu t'écoute."
    fermer={fermer} retour="Revenir" surFin={fin} />;
}

// ---------- La fin de chaque leçon ----------
// Tout conduit au salut (Yeshaya, « L'Éternel est salut »). Chacun y trouve sa porte :
//  1. celui qui n'a pas reçu Jésus : la prière ici même (fin « complet »), ou la page « Recevoir Jésus » (fins « court » et « doux ») ;
//  2. celui qui n'est pas sûr de son salut : faire la paix avec Dieu ;
//  3. celui qui est à Jésus : s'examiner, avec les questions propres à la leçon (champ « examen ») ;
//  4. tous : témoigner, être accompagné, recevoir une Bible ou un livre.
// La transition (champ « appel ») vient de l'histoire de la leçon. « doux » : leçons sur la détresse, on n'y parle pas de mourir cette nuit.
const RECEVOIR = { reference: 'Jean 1:12-13' };
const APPEL = {
  complet: { titre: 'Et toi, est-ce que Jésus habite en toi ?', blocs: [
    { texte: "La Bible dit que tous ont péché. Toi aussi, comme nous tous. Et si quelqu'un répond : « Moi, je n'ai pas péché », voici ce que l'apôtre Jean lui dit :" },
    { reference: '1 Jean 1:10' },
    { texte: "Dire que l'on n'a pas péché, c'est donc dire que Dieu ment. Mais si tu es d'accord avec Dieu, il te demande deux choses : te repentir, c'est-à-dire te détourner de ton péché, et recevoir Jésus. Voici ce qu'il donne à ceux qui le reçoivent :" },
    RECEVOIR,
    { texte: "Recevoir Jésus, c'est le laisser venir habiter en toi. Un chrétien, c'est une personne en qui Jésus habite. Comment le recevoir ? Paul l'explique aux Romains :" },
    { reference: 'Romains 10:9' },
    { texte: "Tu le crois dans ton cœur, et tu le dis de ta bouche. Peut-être as-tu déjà prié un jour, et tu te demandes encore : « Si je mourais cette nuit, est-ce que j'irais au ciel ? » Ne garde pas ce doute. Fais la paix avec Dieu maintenant : dis-lui que tu te repens, et demande à Jésus de venir habiter en toi." },
  ] },
  court: { titre: 'Et toi, où en es-tu avec Dieu ?', blocs: [
    { texte: "As-tu donné ta vie à Jésus ? Si tu mourais cette nuit, sais-tu où tu irais ? Si tu ne le sais pas, ne garde pas cette question jusqu'à demain. Repens-toi, c'est-à-dire détourne-toi de ton péché, et reçois Jésus. Voici ce que Dieu promet :" },
    RECEVOIR,
    { texte: "Tu ne sais pas comment faire ? Nous te l'expliquons simplement, puis nous prions avec toi, une phrase à la fois." },
  ] },
  doux: { titre: 'Et toi, où en es-tu avec Dieu ?', blocs: [
    { texte: "As-tu déjà ouvert ton cœur à Jésus ? Il ne te demande pas d'être fort, ni d'avoir tout compris. Il te demande de venir à lui, de lui dire la vérité, et de le recevoir. Voici ce que Dieu promet à ceux qui le font :" },
    RECEVOIR,
    { texte: "Si tu ne sais pas comment faire, nous te l'expliquons simplement, puis nous prions avec toi, une phrase à la fois." },
  ] },
};
const TITRE_EXAMEN = 'Et si tu es déjà à Jésus ?';
const EXAMEN = "Tu n'as pas besoin de recevoir Jésus une deuxième fois. Mais Paul écrivait à des chrétiens : « Examinez-vous vous-mêmes, pour savoir si vous êtes dans la foi » (2 Corinthiens 13:5).";
const PARDON = "Parle à Dieu maintenant, avec tes mots. Voici sa promesse pour ses enfants :";
const TITRE_SEUL = 'Ne marche pas seul.';
const SEUL = "Si tu as prié, ou si Dieu a fait quelque chose pour toi, raconte-le-nous : ton histoire peut relever quelqu'un d'autre. Et si tu veux grandir, nous sommes là pour toi : pour t'accompagner, te conseiller, prier avec toi, et t'aider à trouver une Bible, un manuel ou un enseignement.";

const finDe = (e) => APPEL[e.fin] || APPEL.court;
export const blocsAppel = (e) => [
  { texte: finDe(e).titre }, ...(e.appel ? [{ texte: e.appel }] : []), ...finDe(e).blocs,
  { texte: TITRE_EXAMEN }, { texte: EXAMEN }, ...(e.examen ? [{ texte: e.examen }] : []), { texte: PARDON }, { reference: '1 Jean 1:9' },
  { texte: TITRE_SEUL }, { texte: SEUL },
];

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

export function AppelFinal({ e, premier }) {
  const p = useSignal(parcours);
  const [prie, setPrie] = useState(false), [fait, setFait] = useState(false);
  const va = useVoixActive(e.id), l = blocsAppel(e), complet = e.fin === 'complet';
  const iExamen = l.findIndex((b) => b.texte === TITRE_EXAMEN), iSeul = l.findIndex((b) => b.texte === TITRE_SEUL);
  const rendre = (b, i) => (b.reference ? <div {...va(premier + i)}><CarteCitation reference={b.reference} /></div> : <p class="section-ens__texte" {...va(premier + i)}><TexteRefs texte={b.texte} /></p>);
  const morceau = (de, a) => l.slice(de, a).map((b, k) => rendre(b, de + k));
  return (
    <section class="section-ens appel-final">
      <h2 class="phase__titre" {...va(premier)}>{l[0].texte}</h2>
      {morceau(1, iExamen)}
      {fait
        ? <div class="appel-final__fait" role="status"><p><b>Si tu as prié du fond du cœur, Jésus habite maintenant en toi.</b> Dieu l'a promis, et il ne ment pas. Ne reste pas seul : fais tes premiers pas avec lui.</p>
            <a class="bouton bouton--plein" style="width:100%" href="#/grandir/nouveau-converti">Mes 30 premiers jours avec Jésus</a></div>
        : complet
          ? <button class="bouton bouton--or lecteur__large" onClick={() => { arreterVoix(); compter('priere-salut-debut', 'enseignement'); setPrie(true); }}><Icone nom="priere" taille={20} /> Je veux faire la paix avec Dieu</button>
          : <a class="bouton bouton--or lecteur__large" href="#/recevoir-jesus" onClick={arreterVoix}><Icone nom="priere" taille={20} /> Comment recevoir Jésus ?</a>}
      <h3 class="section-ens__sous" {...va(premier + iExamen)}>{TITRE_EXAMEN}</h3>
      {morceau(iExamen + 1, iSeul)}
      <h3 class="section-ens__sous" {...va(premier + iSeul)}>{TITRE_SEUL}</h3>
      {morceau(iSeul + 1, l.length)}
      <NousEcrire />
      {prie && <PriereSalut id={e.id + '-salut'} fermer={() => { arreterVoix(); setPrie(false); }}
        fin={() => { arreterVoix(); if (!p.decision) noterDecision('enseignement'); notifier('Bienvenue dans la famille de Dieu !'); setPrie(false); setFait(true); }} />}
    </section>
  );
}

// La page « Recevoir Jésus » : pourquoi, comment, puis la prière à répéter.
export function RecevoirJesus() {
  return <div class="page"><FinEvangile source="enseignement" depart="non" /></div>;
}

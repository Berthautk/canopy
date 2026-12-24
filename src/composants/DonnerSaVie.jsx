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
      <p class="ligne__desc">Tu n'as pas encore de berger ? Écris-nous : nous te mettrons en contact avec une personne qui va te suivre et prier avec toi.</p>
      <a class="bouton bouton--contour" href="#/priere/demander?berger=1" style="width:100%"><Icone nom="groupe" taille={20} /> Je veux un berger</a>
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

// La fin de chaque leçon : tout conduit au salut (Yeshaya, « L'Éternel est salut »).
// Celui qui n'a pas encore reçu Jésus est invité à se repentir et à prier ; celui qui l'a reçu, à s'examiner.
const TITRE_APPEL = 'Et toi, est-ce que Jésus habite en toi ?';
const APPEL = [
  { texte: "Yeshaya veut dire « L'Éternel est salut ». Avant de fermer cette leçon, regarde-toi un instant comme Dieu te voit, à la lumière de sa Parole. La Bible dit que tous ont péché. Toi aussi, comme nous tous. Et si quelqu'un répond : « Moi, je n'ai pas péché », voici ce que l'apôtre Jean lui dit :" },
  { reference: '1 Jean 1:10' },
  { texte: "En d'autres termes, dire que l'on n'a pas péché, c'est dire que Dieu ment. Mais si tu es d'accord avec Dieu, si tu reconnais que tu as péché, alors écoute ce qu'il te demande : que tu te repentes, c'est-à-dire que tu te détournes de ton péché, et que tu reçoives Jésus. Et voici ce que Dieu donne à ceux qui le reçoivent :" },
  { reference: 'Jean 1:12' },
  { texte: "Recevoir Jésus, c'est le laisser venir habiter en toi. Plus tard, il dira à ses disciples : « Si vous demeurez en moi, et que mes paroles demeurent en vous » (Jean 15:7). Un chrétien, c'est donc une personne en qui Jésus habite. Mais comment le recevoir ? Paul l'explique aux Romains :" },
  { reference: 'Romains 10:9' },
  { texte: "Tu le crois dans ton cœur, et tu le dis de ta bouche. Si tu es d'accord, ne remets pas cela à demain. Prie maintenant : dis à Dieu que tu te repens, et demande à Jésus de venir habiter en toi." },
];
const DEJA = "Et si tu as déjà reçu Jésus ? Alors examine-toi. Paul écrivait à des chrétiens : « Examinez-vous vous-mêmes, pour savoir si vous êtes dans la foi » (2 Corinthiens 13:5). Cette leçon t'a peut-être montré un péché à quitter, un pardon à donner, un premier amour à retrouver. Dis-le à Dieu maintenant, et reviens vers lui.";

export const blocsAppel = (e) => [{ texte: TITRE_APPEL }, ...(e.appel ? [{ texte: e.appel }] : []), ...APPEL, { texte: DEJA }];

export function AppelFinal({ e, premier }) {
  const p = useSignal(parcours);
  const [prie, setPrie] = useState(false), [fait, setFait] = useState(false);
  const va = useVoixActive(e.id), l = blocsAppel(e);
  return (
    <section class="section-ens appel-final">
      <h2 class="phase__titre" {...va(premier)}>{TITRE_APPEL}</h2>
      {l.slice(1, -1).map((b, i) => (b.reference ? <div {...va(premier + 1 + i)}><CarteCitation reference={b.reference} /></div> : <p class="section-ens__texte" {...va(premier + 1 + i)}><TexteRefs texte={b.texte} /></p>))}
      {fait
        ? <div class="appel-final__fait" role="status"><p><b>Si tu as prié du fond du cœur, Jésus habite maintenant en toi.</b> Dieu l'a promis, et il ne ment pas. Ne reste pas seul : fais tes premiers pas avec lui.</p>
            <a class="bouton bouton--plein" style="width:100%" href="#/grandir/nouveau-converti">Mes 30 premiers jours avec Jésus</a>
            <a class="bouton bouton--contour" style="width:100%;margin-top:8px" href="#/priere/demander?berger=1">Je veux un berger</a></div>
        : <button class="bouton bouton--or lecteur__large" onClick={() => { arreterVoix(); compter('priere-salut-debut', 'enseignement'); setPrie(true); }}><Icone nom="priere" taille={20} /> Je veux prier et recevoir Jésus</button>}
      <p class="section-ens__texte" style="margin-top:18px" {...va(premier + l.length - 1)}><TexteRefs texte={DEJA} /></p>
      {prie && <PriereSalut id={e.id + '-salut'} fermer={() => { arreterVoix(); setPrie(false); }}
        fin={() => { arreterVoix(); if (!p.decision) noterDecision('enseignement'); notifier('Bienvenue dans la famille de Dieu !'); setPrie(false); setFait(true); }} />}
    </section>
  );
}

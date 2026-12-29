// « Oui, je veux recevoir Jésus » : l'explication, une idée par page, puis la prière phrase par phrase, puis la bienvenue.
// Le même chemin sert à la fin de chaque enseignement et à la page « Recevoir Jésus ». Rien de ce que la personne regarde ici n'est gardé ni envoyé.
import { useEffect, useState } from 'preact/hooks';
import { Icone, FlammeJour } from './Icone.jsx';
import { LecteurConcentre, oublierLecture } from './Lecteur.jsx';
import { TexteRefs } from './TexteRefs.jsx';
import { JaiPrie } from './JaiPrie.jsx';
import { PriereSalut } from './DonnerSaVie.jsx';
import { useVoixActive } from './Ecouter.jsx';
import { atelier } from '../ecrans/grandir/pagesEns.jsx';
import { arreterVoix } from '../audio/voix.js';
import { compter } from '../donnees/mesure.js';

const ID = 'recevoir-jesus';
const MIROIR = [
  'Dieu a-t-il la première place dans ta vie ? (Exode 20:3)',
  'As-tu toujours honoré ton père et ta mère ? (Exode 20:12)',
  "As-tu déjà pris ce qui n'est pas à toi ? (Exode 20:15)",
  "As-tu déjà menti, ou accusé quelqu'un à tort ? (Exode 20:16)",
  'As-tu déjà envié ce qui appartient à un autre ? (Exode 20:17)',
  "As-tu déjà regardé quelqu'un avec un mauvais désir ? Jésus dit que c'est déjà un adultère dans le cœur. (Matthieu 5:28)",
  "T'es-tu déjà mis en colère contre ton frère, jusqu'à le haïr ? La Bible dit que celui qui hait son frère est un meurtrier. (Matthieu 5:22 ; 1 Jean 3:15)",
];
const PAR_JOUR = 5, PAR_AN = PAR_JOUR * 365, ANS = [15, 20, 25, 30, 40, 50, 60, 70];
const nombre = (n) => n.toLocaleString('fr-FR');

function Compte() {
  const [ans, setAns] = useState(20);
  return (
    <div class="sal-compte">
      <p id="sal-ans">En combien d'années ?</p>
      <div role="radiogroup" aria-labelledby="sal-ans">{ANS.map((a) => <button type="button" role="radio" aria-checked={a === ans} aria-label={a + ' ans'} onClick={() => setAns(a)}>{a}</button>)}</div>
      <p class="sal-compte__total" role="status"><b>{nombre(PAR_AN * ans)}</b><span>péchés en {ans} ans</span></p>
    </div>);
}

function explication(va) {
  const a = atelier(va), { texte, verset, libre } = a;
  a.chapitre({ etape: 'Le miroir', titre: 'Regarde-toi dans le miroir de Dieu', items: [
    verset('Romains 3:23'),
    texte("Dieu t'aime, et il veut que tu vives avec lui. Mais le péché sépare l'homme de Dieu. Pour voir ton péché, Dieu te tend un miroir : ses commandements. Lis lentement, et réponds dans ton cœur."),
    { v: () => <ul class="sal-miroir" {...a.lire({ texte: MIROIR.map((t) => t.replace(/ \([^)]*\)$/, '')).join('\n') })}>{MIROIR.map((t) => <li><TexteRefs texte={t} /></li>)}</ul> },
    texte("Si une seule de ces questions te touche, tu as péché contre Dieu. C'est vrai pour toi, comme pour nous tous."),
  ] });
  a.chapitre({ etape: 'Le compte', titre: 'Fais le compte', items: [
    texte("Un mensonge. Une colère. Une mauvaise pensée. Une envie. Une journée sans donner à Dieu sa place. Prenons seulement cinq péchés par jour : c'est un exemple, pas un chiffre de la Bible."),
    texte(`Cinq péchés par jour, pendant 365 jours, cela fait ${nombre(PAR_AN)} péchés en un an. Et en vingt ans, ${nombre(PAR_AN * 20)}.`),
    libre(<Compte />),
    texte("L'homme oublie. Dieu, lui, voit tout, même ce que personne ne sait (Psaumes 90:8)."),
  ] });
  a.chapitre({ etape: 'Le juste Juge', titre: 'Devant le juste Juge, peux-tu t\'en sortir ?', items: [
    verset('Hébreux 9:27'),
    texte("Un bon juge condamne le mal qui a été commis. Il ne laisse pas partir un coupable parce que cet homme a aussi fait du bien."),
    texte("Tu as peut-être fait beaucoup de bonnes œuvres. Mais même une planète entière de bonnes œuvres n'efface pas un seul péché. Écoute ce que dit la Bible :"),
    verset('Jacques 2:10'),
    texte("Et le salaire du péché, c'est la mort (Romains 6:23). Par toi-même, tu ne peux pas t'en sortir. Personne ne le peut."),
  ] });
  a.chapitre({ etape: 'La bonne nouvelle', titre: 'La bonne nouvelle : Jésus a pris ta place', items: [
    verset('Romains 5:8'),
    texte("Tu ne pouvais pas payer. Alors Dieu a donné lui-même la solution : son Fils. Jésus est venu, et il n'a jamais péché. Il a pris ta place dans la condamnation, ta place dans le jugement, ta place dans la mort, pour te sauver de l'enfer. Le prophète Ésaïe l'avait annoncé :"),
    verset('Ésaïe 53:5'),
    texte("Jésus est saint, il est juste, il est Dieu : la mort n'a pas pu le garder. Le troisième jour, il est ressuscité (1 Corinthiens 15:3-4). Aujourd'hui, il est vivant."),
  ] });
  a.chapitre({ etape: 'Ce que Dieu te demande', titre: 'Ce que Dieu te demande aujourd\'hui', items: [
    verset('Actes 3:19'),
    texte("Te repentir, c'est reconnaître ton péché devant Dieu, et t'en détourner. Puis viens à Jésus, et reçois-le. Le salut est un cadeau : on ne l'achète pas avec ses œuvres, on le reçoit par la foi (Éphésiens 2:8-9). Comment ? Paul l'explique :"),
    verset('Romains 10:9'),
    texte("À ceux qui le reçoivent, Jésus donne le pouvoir de devenir enfants de Dieu (Jean 1:12). Il vient habiter en toi (Apocalypse 3:20), et il fait de toi une nouvelle créature (2 Corinthiens 5:17)."),
  ] });
  return a;
}

// source : d'où vient la personne (compté sans nom). ecoute : la voix lisait déjà, elle continue ici.
// fermer : la croix, elle s'arrête en route. tard : « Pas maintenant ». prie : elle a dit « J'ai prié ».
export function CheminSalut({ source, ecoute, fermer, tard = fermer, prie }) {
  const va = useVoixActive(ID), { blocs, pages } = explication(va);
  const [etape, setEtape] = useState('lire');   // lire | prier | fait
  useEffect(() => () => oublierLecture(ID), []);
  const plusTard = () => { arreterVoix(); tard(); };
  if (etape === 'fait') return <JaiPrie source={source} fermer={plusTard} prie={prie} />;
  return <>
    <LecteurConcentre id={ID} titre="Recevoir Jésus" blocs={blocs} depart={{ depuisDebut: true, voix: !!ecoute }} fermer={fermer} finir={fermer} fines
      ecranFin={({ avant, fermer: sortir }) => <>
        <div class="fin-ens__haut"><button type="button" class="pas-rond" onClick={avant} aria-label="Revenir à la page d'avant"><Icone nom="retour" taille={22} /></button><button type="button" class="pas-rond" onClick={sortir} aria-label="Fermer"><Icone nom="fermer" taille={22} /></button></div>
        <div class="fin-ens__corps">
          <FlammeJour taille={118} />
          <h1>Veux-tu prier maintenant ?</h1>
          <p class="fin-ens__titre">La prière s'affiche une phrase à la fois. Dis chaque phrase à Dieu, du fond de ton cœur. Ce ne sont pas les mots qui sauvent : c'est Jésus.</p>
        </div>
        <div class="fin-ens__bas">
          <button type="button" class="mq-bouton" onClick={() => { arreterVoix(); compter('priere-salut-debut', source); setEtape('prier'); }}>Oui, je veux prier <Icone nom="chevron" taille={21} trait={2.6} /></button>
          <a class="jai-prie__second sal-lien" href="#/grandir/decouvrir-jesus/1" onClick={arreterVoix}>Mieux connaître Jésus d'abord</a>
          <button type="button" class="sal-tard" onClick={plusTard}>Pas maintenant</button>
        </div>
      </>}>{pages}</LecteurConcentre>
    {etape === 'prier' && <PriereSalut id={ID + '-priere'} fermer={() => { arreterVoix(); setEtape('lire'); }} fin={() => { arreterVoix(); setEtape('fait'); }} />}
  </>;
}

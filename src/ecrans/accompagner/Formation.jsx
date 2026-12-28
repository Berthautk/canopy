import { useEffect, useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { aller, remplacer } from '../../outils/routeur.js';
import { compter } from '../../donnees/mesure.js';
import { useFiche } from './Accompagner.jsx';
import { Haut } from './Parcours.jsx';
import { LecteurConcentre } from '../../composants/Lecteur.jsx';

// « Ta formation de berger » (19 déc. 2026) : six leçons courtes, dans l'ordre, avant le premier disciple.
// Chaque leçon s'ouvre en grand ; « Terminer » s'active quand elle est lue jusqu'en bas,
// la leçon se ferme, se coche, et la suivante s'allume. Le texte reprend le contenu existant
// (rencontre d'accueil, règles du bilan de vie, guide du berger).
const CLE = 'yeshaya:formation-berger';
export const leconsLues = () => { try { return JSON.parse(localStorage.getItem(CLE) || '[]'); } catch { return []; } };
const marquer = (id) => { try { localStorage.setItem(CLE, JSON.stringify([...new Set([...leconsLues(), id])])); } catch {} };
export const formationFinie = () => LECONS.every((l) => leconsLues().includes(l.id));
const Liste = ({ l }) => <ul class="acn-f__liste">{l.map((t) => <li><TexteRefs texte={t} /></li>)}</ul>;
const Etape = ({ n, titre, children }) => <li class="frm-etape"><span class="acn-avatar">{n}</span><span><b>{titre}</b><small>{children}</small></span></li>;

export const LECONS = [
  { id: 'pourquoi', ic: 'converti', titre: 'Pourquoi faire le suivi ?', sous: 'Ce que vit un nouveau converti', minutes: 2,
    corps: () => <>
      <p class="frm-p">Beaucoup de chrétiens annoncent l'Évangile, mais ne savent pas comment suivre ceux qui viennent à Jésus. Ici, tu vas apprendre à le faire, pas à pas.</p>
      <p class="frm-p">Un nouveau converti est comme un nouveau-né : il a besoin de nourriture chaque jour pour grandir, et de quelqu'un qui marche avec lui.</p>
      <div class="frm-encadre"><b>Ton rôle de berger</b><p>Le voir une fois par semaine, l'écouter, reprendre avec lui ce qu'il a lu dans la Bible et prier avec lui, jusqu'à ce qu'il tienne debout dans la foi.</p></div>
      <p class="frm-p">Les leçons suivantes te montrent comment faire, avec l'application, d'une rencontre à l'autre.</p>
    </> },
  { id: 'comment', ic: 'pas-a-pas', titre: 'Comment marche le suivi', sous: "D'une semaine à l'autre dans Yeshaya", minutes: 3,
    corps: () => <>
      <ol class="frm-etapes">
        <Etape n={1} titre="Tu l'inscris">Tu écris son prénom, et l'application te donne un code de 7 signes.</Etape>
        <Etape n={2} titre="Tu lui donnes le code">Par WhatsApp. Il l'entre dans son téléphone avec le même prénom : vos deux applications sont reliées. S'il n'a pas de téléphone, il travaille sur papier.</Etape>
        <Etape n={3} titre="La rencontre d'accueil">La première fois, environ une heure : l'accueillir, l'encourager et lui présenter le parcours.</Etape>
        <Etape n={4} titre="Chaque semaine, un thème">Il le travaille dans son carnet : questions, lecture de la Bible, verset. Le thème 1, avec le bilan de vie, prend deux semaines. Tu vois ses réponses sur ton téléphone avant la rencontre.</Etape>
        <Etape n={5} titre="La rencontre">Vous reprenez le thème partie par partie. À la fin, tu coches ce que vous avez vu.</Etape>
        <Etape n={6} titre="Le thème suivant">Thème fini : le suivant arrive tout seul chez lui. Pas fini : il continue le même thème la semaine suivante.</Etape>
      </ol>
      <p class="frm-p">Entre deux rencontres, son écran « Mon parcours » lui montre son thème et son carnet : les questions, la lecture de la Bible, le verset et l'enseignement. Tant que le thème n'est pas fini, il y trouve aussi ses gestes du jour. Tout ce qu'il écrit dans son carnet, tu peux le lire en entier dans sa fiche.</p>
    </> },
  { id: 'attitude', ic: 'berger', titre: 'Ton attitude de berger', sous: 'Les règles à garder', minutes: 2, fiche: 'bilan-de-vie',
    corps: (b) => <>
      <p class="frm-p">Ce que tu vas entendre est souvent lourd. Voici comment te tenir à côté de la personne :</p>
      {b ? <Liste l={b.regles_accompagnateur} /> : <p class="frm-p">Chargement…</p>}
    </> },
  { id: 'accueil', ic: 'calendrier', titre: 'Préparer la première rencontre', sous: "La rencontre d'accueil, environ 1 heure", minutes: 3, fiche: 'rencontre-accueil',
    corps: (r) => r ? <>
      <h3 class="acn-f__h">Le but</h3><Liste l={r.but} />
      <h3 class="acn-f__h">Le déroulé</h3>
      <ol class="acn-f__deroule">{r.etapes.map((e) => <li><b>{e.titre.replace(/^\d+\.\s*/, '')}</b> <small>{e.minutes} min</small><Liste l={e.points} /></li>)}</ol>
      <h3 class="acn-f__h">Conseils</h3><Liste l={r.conseils} />
      <p class="acn-note">Le jour venu, tu retrouveras ce déroulé sur ton téléphone, écran par écran.</p>
    </> : <p class="frm-p">Chargement…</p> },
  { id: 'rencontre', ic: 'lecture', titre: 'Mener une rencontre de thème', sous: 'Chaque semaine, partie par partie', minutes: 2,
    corps: () => <>
      <h3 class="acn-f__h">Avant</h3>
      <Liste l={["Lis toi-même la fiche du thème, ses passages et son enseignement.", 'Prie pour la personne durant la semaine.', 'Regarde ses réponses sur ton téléphone : tu sauras où elle bute.', 'Au thème 1, son bilan de vie est dans « Ma vie avant Christ ». Lis ses réponses avant la rencontre, avec les orientations par domaine.']} />
      <h3 class="acn-f__h">Pendant</h3>
      <Liste l={['Une partie par écran : le Vrai ou faux, puis les parties I, II, III, puis l\'Affermissement.', 'Pour chaque question : « Qu\'as-tu répondu ? Pourquoi ? », puis explique avec la réponse attendue.', 'Ne prêche pas : pose des questions et laisse la personne trouver dans la Bible.', 'Une rencontre dure 2 h 30 au plus. Réponse juste : félicite et passe à la suite. Garde ton temps pour ce qui n\'est pas compris.', 'Le thème 1 se fait en deux séances ; les autres thèmes, en une seule.']} />
      <h3 class="acn-f__h">À la fin</h3>
      <Liste l={['Touche « Rencontre terminée » et coche ce que vous avez vu.', 'Fixe le jour de la prochaine rencontre.', 'Note dans la fiche de la personne les points à reprendre.']} />
    </> },
  { id: 'premier', ic: 'ajouter-personne', titre: 'Ajoute ta première personne', sous: 'Tu es prêt', minutes: 1,
    corps: () => <>
      <p class="frm-p">Tu as tout ce qu'il faut pour commencer.</p>
      <p class="frm-p">Écris le prénom de la personne que tu accompagnes : l'application crée son code, que tu lui envoies par WhatsApp. Ensuite, tu prépares la rencontre d'accueil.</p>
      <p class="acn-note">Tu pourras relire ces leçons à tout moment depuis « Mes disciples ».</p>
    </> },
];

export function FormationBerger() {
  const [lues, setLues] = useState(leconsLues), [ouverte, setOuverte] = useState(null), [allumee, setAllumee] = useState(null);
  const acc = useFiche('rencontre-accueil'), bil = useFiche('bilan-de-vie');
  const donnees = { 'rencontre-accueil': acc.f, 'bilan-de-vie': bil.f };
  const prochaine = LECONS.findIndex((l) => !lues.includes(l.id)), fini = prochaine === -1;
  useEffect(() => { if (allumee == null) return; const el = document.getElementById('frm-' + allumee); el?.scrollIntoView({ behavior: 'smooth', block: 'center' }); const t = setTimeout(() => setAllumee(null), 2200); return () => clearTimeout(t); }, [allumee]);
  const terminer = (i) => {
    const l = LECONS[i]; marquer(l.id); setLues(leconsLues()); setOuverte(null); compter('formation-berger', l.id);
    if (l.id === 'premier') { aller('accompagner/encadreur/nouveau'); return; }
    setAllumee(Math.min(i + 1, LECONS.length - 1));
  };
  const L = ouverte != null ? LECONS[ouverte] : null;
  return (
    <div class="page acn acn-pas-a-pas frm">
      <Haut titre="Formation du berger" />
      <div class="frm-tete">
        <h2 class="acn-titre">Ta formation de berger</h2>
        <p class="acn-sous">{fini ? 'Toutes les leçons sont lues. Tu peux les relire quand tu veux.' : 'Six leçons courtes, dans l\'ordre. Lis-les avant ta première rencontre.'}</p>
        <div class="frm-avance" aria-label={`${lues.filter((x) => LECONS.some((l) => l.id === x)).length} leçons lues sur ${LECONS.length}`}>
          {LECONS.map((l) => <i class={lues.includes(l.id) ? 'on' : ''} />)}
        </div>
      </div>
      <ol class="frm-liste">
        {LECONS.map((l, i) => {
          const fait = lues.includes(l.id), actif = i === prochaine, ferme = !fait && !actif;
          return (
            <li id={'frm-' + i}>
              <button class={'frm-lecon' + (fait ? ' frm-lecon--faite' : '') + (actif ? ' frm-lecon--active' : '') + (ferme ? ' frm-lecon--fermee' : '') + (allumee === i ? ' frm-lecon--allumee' : '')}
                disabled={ferme} onClick={() => setOuverte(i)} aria-label={`Leçon ${i + 1} : ${l.titre}${fait ? ', lue' : ferme ? ', pas encore ouverte' : ''}`}>
                <span class="frm-lecon__n">{fait ? <Icone nom="verifie" taille={20} /> : ferme ? <Icone nom="cadenas" taille={18} /> : i + 1}</span>
                <span class="frm-lecon__corps"><b>{l.titre}</b><small>{l.sous} · {l.minutes} min</small></span>
                <span class="frm-lecon__action">{fait ? 'Relire' : actif ? 'Lire' : ''}</span>
              </button>
            </li>);
        })}
      </ol>
      <div class="acn-bas acn-bas--seul">
        {fini || lues.includes('premier')
          ? <button class="acn-bouton" onClick={() => remplacer('accompagner/encadreur')}>Voir mes disciples</button>
          : <button class="acn-bouton" onClick={() => setOuverte(prochaine)}>{prochaine === 0 ? 'Commencer la leçon 1' : `Continuer : leçon ${prochaine + 1}`}</button>}
      </div>
      {L && <LecteurConcentre key={ouverte} id={'berger-' + L.id} titre={L.titre} blocs={[]} depart={{}} fermer={() => setOuverte(null)} motFin="Leçon terminée !"
        finir={() => terminer(ouverte)} libelleFin={L.id === 'premier' ? 'Ajouter une personne' : 'Terminer'}>
        <section data-etape={`Leçon ${ouverte + 1} sur ${LECONS.length}`} class="section-ens pas-lecon acn frm"><h2 class="phase__titre">{L.titre}</h2>
          {L.corps(L.fiche ? donnees[L.fiche] : null)}</section>
      </LecteurConcentre>}
    </div>
  );
}

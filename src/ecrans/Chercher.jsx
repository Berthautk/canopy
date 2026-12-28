// La page « Chercher » : une vraie recherche, et en dessous toutes les rubriques de Yeshaya, en listes groupées.
import { useState } from 'preact/hooks';
import { Icone, Vignette } from '../composants/Icone.jsx';
import { lireDisciples } from '../donnees/carnet.js';
import { chercherBesoin } from '../donnees/chercherBesoin.js';
import { simplifier } from '../bible/references.js';
import { VERSION_PLAY } from '../outils/play.js';

// [icône, couleur, libellé, route, mots que la recherche reconnaît en plus du libellé]
const DISCIPLES = 'accompagner/encadreur';
const DEMANDER = ['demander-priere', 'rose', 'Demander la prière', 'priere/demander', 'fardeau aide besoin sujet malade'];
const GROUPES = [
  ['Prier', [
    ['priere', 'prune', 'Prière', 'priere', 'prier jour veilles nuit'],
    DEMANDER,
    ['prier-proche', 'bleu', 'Prier pour un proche', 'priere/pour-quelqu-un', 'priere famille ami malade intercession'],
    ['groupe', 'corail', 'Prier en couple', 'priere/couple', 'priere couple mari femme epoux epouse mariage famille ensemble un jour une priere'],
    ['jeune', 'ardoise', 'Jeûne', 'priere/jeune', 'jeuner priere'],
    ['soleil', 'orange', 'Retraite', 'priere/retraite', 'retraite spirituelle silence seul isoler desert priere'],
  ]],
  ['Lire et grandir', [
    ['bible', 'bleu', 'Bible', 'bible', 'verset lire parole livre'],
    ['plan-bible', 'vert', 'Plan Bible 1\u00a0an', 'bible/plan', 'lecture lire annee'],
    ['meditation', 'orange', 'Méditation', 'bible/meditation', 'mediter parole jour'],
    ['enseignements', 'prune', 'Enseignements', 'grandir', 'lecon formation grandir niveau'],
    ['ecouter', 'rose', 'Écouter', 'ecouter', 'audio son voix'],
    ['jeux', 'vert', 'Jeux bibliques', 'jouer', 'jouer quiz enfants famille badges'],
  ]],
  ['Servir les autres', [
    ['accompagner', 'prune', 'Accompagner', 'accompagner', 'nouveau converti berger suivi disciple affermissement'],
    ['disciples', 'bleu', 'Mes disciples', DISCIPLES, 'berger suivi'],
    ['evangeliser', 'orange', 'Évangéliser', 'evangeliser', 'evangile evangelisation temoigner methodes parler jesus'],
    ['temoignages', 'rose', 'Témoignages à écouter', 'evangeliser/rubrique/temoignages', 'videos vies changees'],
    ['islam', 'vert', 'Lire le Coran et les hadiths', 'islam', 'musulman islam'],
  ]],
  ['Pour moi', [
    ['cle', 'ardoise', "J'ai reçu un code de mon berger", 'accompagner/code', 'code disciple parcours rejoindre'],
    ['mon-espace', 'rose', 'Mon espace', 'plus', 'profil parcours semaine'],
    ['nous-ecrire', 'orange', 'Mes messages', 'messages', 'reponse conversation equipe'],
    ['journal', 'prune', 'Mon journal', 'priere/journal', 'notes ecrire'],
    ['favoris', 'corail', 'Mes favoris', 'bible/ressources', 'versets gardes surlignes notes'],
    ['fidelite', 'bleu', 'Mon historique', 'fidelite', 'fidelite progres commence termine'],
    ['equilibre', 'vert', 'Mon rythme et mes rappels', 'equilibre', 'equilibre emploi temps objectifs notification'],
    ['marche', 'orange', 'Ma paix avec Jésus', 'ma-paix', 'salut donner vie priere questions'],
  ]],
  ["L'application", [
    ['reglages', 'ardoise', 'Réglages et aide', 'parametres', 'aide parametres notifications photo'],
    ['texte', 'orange', 'Affichage', 'parametres/affichage', 'taille texte theme sombre clair nuit grand'],
    ['casque', 'bleu', 'Lecture à voix haute', 'parametres/voix', 'voix lire homme femme couleur'],
    !VERSION_PLAY && ['oeil', 'ardoise', 'Mode discret', 'parametres/discret', 'cacher code calculatrice'],
    ['sauvegarde', 'vert', 'Mes données et sauvegarde', 'parametres/donnees', 'sauvegarder restaurer telephone perdu'],
    ['installer', 'prune', "Installer l'application", 'telechargements', 'telecharger telechargements hors ligne internet'],
    ['nouveautes', 'orange', 'Nouveautés', 'nouveautes', 'cloche'],
    ['annonces', 'corail', 'Annonces', 'annonces', 'nouvelles rendez vous'],
    ['radio', 'bleu', "Témoignages de l'équipe", 'temoignages', 'videos'],
    ['partager', 'rose', 'Partager Yeshaya', 'partager', 'envoyer app application inviter video lien'],
    ['nous-ecrire', 'rose', 'Nous écrire', 'ecrire', 'contact message whatsapp aide berger accompagnement conseil bible livre manuel témoignage'],
    ['a-propos', 'bleu', 'À propos', 'a-propos', 'qui sommes nous version'],
    ['confidentialite', 'prune', 'Confidentialité', 'confidentialite', 'donnees'],
  ].filter(Boolean)],
];

const motsDe = (t) => simplifier(t).replace(/[^a-z0-9 ]/g, ' ').split(' ').filter((m) => m.length > 2);
const visibles = (l) => l.filter((x) => x[3] !== DISCIPLES || lireDisciples().length > 0);

// Les rubriques, puis les versets, prières et enseignements qui répondent au mot écrit.
function chercherPartout(texte) {
  const q = motsDe(texte); if (!q.length) return null;
  const rubriques = visibles(GROUPES.flatMap(([, l]) => l))
    .map((x) => { const t = motsDe(x[2]), m = motsDe(x[2] + ' ' + x[4]); return { x, note: q.reduce((n, w) => n + (t.some((y) => y.startsWith(w)) ? 2 : m.some((y) => y.startsWith(w) || (y.length > 4 && w.startsWith(y))) ? 1 : 0), 0) }; })
    .filter((r) => r.note).sort((a, b) => b.note - a.note).slice(0, 4).map(({ x }) => ({ nom: x[2], lien: '#/' + x[3], icone: x[0], couleur: x[1] }));
  const c = chercherBesoin(texte) || {};
  return [
    ['Rubriques', rubriques],
    ['Dans la Bible', c.versets ? [{ nom: c.versets.objet.titre, aide: 'Des versets sur ce sujet', lien: c.versets.lien, icone: 'bible', couleur: 'bleu' }] : []],
    ['Prières', (c.prieres || []).map((x) => ({ nom: x.objet.nom_court || x.objet.titre, aide: 'Un sujet pour prier', lien: x.lien, icone: 'priere', couleur: 'prune' }))],
    // Les réponses aux mensonges (« Mensonge : … ») viennent après les autres enseignements.
    ['Enseignements', [...(c.enseignements || [])].sort((a, b) => /^Mensonge/.test(a.objet.titre) - /^Mensonge/.test(b.objet.titre)).map((x) => ({ nom: x.objet.titre, aide: 'À lire ou à écouter', lien: x.lien, image: x.objet.image, icone: 'enseignements', couleur: 'prune' }))],
  ].filter(([, l]) => l.length);
}

const Rang = ({ lien, icone, couleur, image, nom, aide }) => (
  <a class="mq-ligne mq-ligne--carre" href={lien}>{image ? <Vignette image={image} /> : <i class={'carre carre--' + couleur}><Icone nom={icone} taille={22} /></i>}
    <span><b>{nom}</b>{aide && <small>{aide}</small>}</span><Icone nom="chevron" taille={22} /></a>);

// Le mot cherché reste là quand on revient d'un résultat.
let garde = '';
export function Chercher() {
  const [q, setQ] = useState(garde), res = chercherPartout(q);
  const ecrire = (v) => { garde = v; setQ(v); };
  return (
    <div class="page mq mn ch">
      <form class="ch-champ" role="search" onSubmit={(e) => { e.preventDefault(); document.activeElement?.blur(); }}>
        <Icone nom="recherche" taille={22} />
        <input type="search" value={q} onInput={(e) => ecrire(e.currentTarget.value)} placeholder="Peur, mariage, jeûne…" aria-label="Chercher dans Yeshaya" enterkeyhint="search" autocomplete="off" />
        {q && <button type="button" onClick={() => ecrire('')} aria-label="Effacer"><Icone nom="fermer" taille={20} /></button>}
      </form>
      {res ? <div class="ch-res" aria-live="polite">
        {!res.length && <p>Rien trouvé pour « {q.trim()} ». Essaie un mot plus simple, par exemple : peur, pardon, famille.</p>}
        {res.map(([t, l]) => <section><h2 class="mn-titre">{t}</h2><div class="mn-bloc">{l.map((x) => <Rang {...x} />)}</div></section>)}
        <div class="mn-bloc"><Rang lien="#/priere/demander" icone={DEMANDER[0]} couleur="rose" nom="Demander la prière" aide="Un fardeau ? Nous prions pour toi" /></div>
      </div> : GROUPES.map(([t, l]) => <section><h2 class="mn-titre">{t}</h2><nav class="mn-bloc" aria-label={t}>{visibles(l).map((x) => <Rang lien={'#/' + x[3]} icone={x[0]} couleur={x[1]} nom={x[2]} />)}</nav></section>)}
    </div>
  );
}

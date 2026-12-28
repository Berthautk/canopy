// Le programme du nouveau converti : ce qu'il fait chaque jour, tant qu'il suit le parcours avec un berger.
// Le thème en cours (donné par le berger) décide de la lecture, du verset et des enseignements ;
// le volume décide des gestes envers le prochain. Rien n'est inventé : ce sont des consignes simples.
import { ACCOMPAGNEMENT } from './contenu.js';
import { conseilsSemaine, resoudre } from './semaine.js';
import { lectures } from './lectures.js';
import { parcours } from './priere.js';
import { faitsJour } from './journee.js';
import { lireCarnet, ecrireCarnet } from './carnet.js';

const JOUR = 864e5;
export const cleJour = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Gestes envers le prochain, par volume : on en propose un par jour, en tournant sur sept jours.
const PROCHAIN = {
  0: [
    'Lis un passage sur Jésus dans l\'Évangile de Jean et note ce qui te frappe.',
    'Remercie Jésus à voix haute pour une chose précise aujourd\'hui.',
    'Dis à ton berger une question que tu te poses sur Jésus.',
    'Raconte à une personne de confiance ce que tu as compris de Jésus cette semaine.',
    'Prends deux minutes de silence pour parler à Jésus avec tes propres mots.',
    'Relis ton verset à apprendre en marchant ou en travaillant.',
    'Demande à Dieu de te montrer qui est Jésus pour toi.',
  ],
  1: [
    'Pense à une personne que Dieu met sur ton cœur et prie pour elle aujourd\'hui.',
    'Envoie un message d\'encouragement à quelqu\'un de ta famille ou de ton quartier.',
    'Raconte en deux phrases à quelqu\'un ce que Jésus a changé pour toi.',
    'Appelle ou visite une personne seule ou malade.',
    'Remercie quelqu\'un qui t\'a aidé, simplement.',
    'Demande pardon à quelqu\'un si tu l\'as blessé, ou pardonne à quelqu\'un.',
    'Invite une personne à venir avec toi à l\'église ou à ta prochaine rencontre.',
  ],
  2: [
    'Prie pour quelqu\'un qui traverse une difficulté, et dis-lui que tu pries pour lui.',
    'Rends service à quelqu\'un aujourd\'hui, sans rien attendre en retour.',
    'Parle de Jésus à une personne : une phrase suffit, avec douceur.',
    'Visite une personne malade, ou prie avec elle par téléphone.',
    'Partage avec quelqu\'un dans le besoin ce que tu peux donner.',
    'Écris à ton berger une prière de remerciement ou une demande.',
    'Choisis une habitude qui te rapproche de Dieu et fais-la aujourd\'hui.',
  ],
  3: [
    'Accueille chaleureusement quelqu\'un de nouveau à l\'église ou dans ton quartier.',
    'Encourage un frère ou une sœur en Christ par un mot gentil.',
    'Invite quelqu\'un chez toi pour un repas ou un moment de partage.',
    'Prie par son nom pour un frère ou une sœur de ton église.',
    'Pardonne à quelqu\'un qui t\'a blessé, et dis-le à Dieu.',
    'Prends des nouvelles d\'un membre de l\'église que tu n\'as pas vu depuis un moment.',
    'Sers à l\'église : propose ton aide pour une tâche simple.',
  ],
  4: [
    'Quand une pensée te décourage, cherche dans la Bible ce que Dieu en dit.',
    'Écris un mensonge que tu as cru, et à côté la vérité de la Bible que tu as apprise.',
    'Aide quelqu\'un à comprendre un verset, avec humilité.',
    'Prie pour une personne qui doute de Dieu.',
    'Redis à voix haute un verset qui répond à ta peur d\'aujourd\'hui.',
    'Pose une question difficile sur la foi à ton berger.',
    'Dis la vérité à quelqu\'un avec douceur, sans le juger.',
  ],
  6: [
    'Prie pour un peuple ou un pays qui n\'a pas encore entendu l\'Évangile.',
    'Parle de Jésus à une personne autour de toi.',
    'Prie pour les missionnaires et les évangélistes que tu connais.',
    'Donne quelque chose pour soutenir l\'annonce de l\'Évangile.',
    'Invite une personne à écouter un témoignage.',
    'Demande à Dieu comment tu peux servir sa mission cette semaine.',
    'Propose à un ami d\'étudier la Bible avec toi.',
  ],
};
PROCHAIN[5] = PROCHAIN[4];

export const volumeDuPas = (pasId) => ACCOMPAGNEMENT.volumes.find((v) => v.pas.some((p) => p.id === pasId))?.numero ?? 1;

// Où en est la semaine : « jour » depuis la dernière rencontre (ou le début), et si la rencontre tarde.
export function etatSemaine(l) {
  const ref = (l.semaine && l.semaine.pas === l.pas && l.semaine.quand) || l.depuis || null;
  const t = ref ? Date.parse(ref) : NaN;
  const jours = isNaN(t) ? 0 : Math.max(0, Math.floor((Date.now() - t) / JOUR));
  const rdv = l.rdv && !isNaN(Date.parse(l.rdv)) ? Date.parse(l.rdv) : null;
  const enAttente = jours >= 7 && !(rdv && rdv > Date.now());
  return { jours, jour: jours + 1, enAttente, retard: Math.max(0, jours - 6) };
}

// Le programme du jour est toujours là : si une semaine passe sans rencontre, la personne garde son thème et continue de lire. Jamais d'écran vide.
export const programmeActif = (l) => !!l;

// La prière du jour est terminée jusqu'au bout : le geste « Prier » se coche tout seul (la clé est celle de tachesDuJour).
export function cocherPriereDuJour(l) {
  if (!programmeActif(l) || !l.pas) return;
  const c = lireCarnet(l.pas), cle = 'j:' + cleJour() + ':priere';
  if (!c.sem?.[cle]) ecrireCarnet(l.pas, { ...c, sem: { ...(c.sem || {}), [cle]: true } });
}

// La leçon que le berger a recommandée, tant qu'elle n'est pas lue.
export const leconRecommandee = (l) => (l?.semaine?.lecon && resoudre(l.semaine.lecon)) || null;
function recommandation(l) {
  const r = leconRecommandee(l); if (!r) return null;
  const m = /^(nc|dj)(\d+)$/.exec(r.ref), p = parcours.valeur;
  return (m ? (p[m[1] === 'nc' ? 'faits' : 'dj'] || []).includes(+m[2]) : lectures.valeur.lus.includes(r.ref)) ? null : r;
}

// Les tâches du jour. Chaque tâche a une clé stable, cochée dans le carnet du thème (le berger la voit).
export function tachesDuJour(l, fiche, date = new Date(), devoir = []) {
  const { jours } = etatSemaine(l);
  const v = volumeDuPas(l.pas);
  const s = l.semaine && l.semaine.pas === l.pas ? l.semaine : { fini: true, partie: -1 };
  const c = fiche ? conseilsSemaine(fiche, s) : null;
  const t = [];
  const lect = c?.lectureDuJour || c?.lecture?.jours || [];
  if (lect.length) { const r = lect[jours % lect.length]; t.push({ cat: 'parole', titre: 'Lire la Parole', texte: r, lien: '#/bible/lire/' + refLien(r) }); }
  else t.push({ cat: 'parole', titre: 'Lire la Parole', texte: 'Lis un chapitre de ta Bible, lentement.', lien: '#/bible' });
  t.push({ cat: 'priere', titre: 'Prier', texte: 'La prière du jour : prier comme Paul, avec des mots simples.', lien: '#/priere/temps' });
  devoir = devoir.filter((d) => !/^Lis\b/.test(d));
  // Ce que le berger recommande passe avant les propositions, même si le thème n'est pas fini.
  const reco = recommandation(l), lecons = [...(c?.lecons || []), ...(c?.autres || [])];
  if (reco || lecons.length) { const x = reco || lecons[jours % lecons.length]; t.push({ cat: 'enseignement', reco: !!reco, titre: 'Écouter ou lire un enseignement', texte: x.titre, lien: x.lien }); }
  const liste = PROCHAIN[v] || PROCHAIN[1];
  // L'activité du jour : le devoir de la semaine, un point par jour ; à défaut, un geste simple envers son prochain.
  if (devoir.length) t.push({ cat: 'prochain', titre: 'Mon activité du jour', texte: devoir[jours % devoir.length], lien: null });
  else t.push({ cat: 'prochain', titre: 'Mon activité du jour', texte: liste[(jours + date.getDate()) % liste.length], lien: null });
  return t.map((x) => ({ ...x, cle: 'j:' + cleJour(date) + ':' + x.cat }));
}
// L'accueil du nouveau converti : quatre activités, dans l'ordre. [id, verbe, icône, lien, fait]
// « Répondre » se coche quand la personne a écrit dans son carnet aujourd'hui ; un carnet déjà rempli se relit. « Prier » se coche à la fin de la prière.
export function activitesDuJour(l, fiche, carnetRempli) {
  const sem = lireCarnet(l.pas).sem || {}, t = Object.fromEntries(tachesDuJour(l, fiche).map((x) => [x.cat, x])), jour = 'j:' + cleJour() + ':';
  return {
    lecture: t.parole.lien === '#/bible' ? '' : t.parole.texte, reco: !!t.enseignement?.reco,
    pas: [
      ['parole', 'Lire', 'bible', t.parole.lien, !!sem[jour + 'parole']],
      t.enseignement && ['enseignement', 'Apprendre', 'casque', t.enseignement.lien, !!sem[jour + 'enseignement']],
      ['carnet', carnetRempli ? 'Relire' : 'Répondre', 'crayon', `#/accompagner/pas/${l.pas}?suite=1`, !!sem[jour + 'carnet']],
      ['priere', 'Prier', 'priere', '#/priere/temps', !!sem[jour + 'priere'] || faitsJour.valeur.includes('priere')],
    ].filter(Boolean),
  };
}
export function cocherActivite(l, id) {
  const c = lireCarnet(l.pas), cle = 'j:' + cleJour() + ':' + id;
  if (!c.sem?.[cle]) ecrireCarnet(l.pas, { ...c, sem: { ...(c.sem || {}), [cle]: true } });
}

// « Jean 3:16-18 » → « JHN/3/16 » pour ouvrir la Bible (repli : Bible).
import { lireReference } from '../bible/references.js';
function refLien(txt) { const r = lireReference(txt); return r ? `${r.code}/${r.c}${r.v ? '/' + r.v : ''}` : ''; }

// Clé de la semaine (lundi de la semaine), pour le bilan de fin de semaine.
export const semaineCle = (d = new Date()) => { const x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return cleJour(x); };

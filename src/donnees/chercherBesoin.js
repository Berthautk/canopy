// Recherche du panneau « Plus » : on rapproche ce que la personne écrit des contenus qui existent déjà
// (versets par sujet, prières, enseignements). Tout se fait sur le téléphone, sans connexion.
import { SUJETS, PRIERES, ENSEIGNEMENTS } from './contenu.js';
import { simplifier } from '../bible/references.js';
import { sujetDe } from './sujetDe.js';

const VIDES = new Set('je j me m ma mon mes tu te ta ton tes il elle on nous vous ils elles le la les l un une des du de d et ou a au aux en dans pour par sur avec sans ce cet cette ces ca cela qui que qu quoi est suis es sont ai as avons avez ont etre avoir fait faire tres trop plus moins pas ne n plus rien tout tous toute toutes aussi encore deja bien mal peu beaucoup vraiment quand comme si mais donc car alors y'.split(' '));

// Mots de tous les jours -> mots que l'on trouve dans les titres et résumés.
const PROCHES = {
  peur: ['peur', 'crainte', 'angoisse'], angoiss: ['angoisse', 'peur', 'paix'], stress: ['angoisse', 'paix', 'peur'], inquiet: ['angoisse', 'peur', 'paix'], anxi: ['angoisse', 'paix'],
  triste: ['deuil', 'esperance', 'courage'], deprim: ['esperance', 'courage', 'angoisse'], decourag: ['courage', 'esperance', 'foi'], fatigu: ['courage', 'repos', 'force'],
  mort: ['deuil'], deces: ['deuil'], decede: ['deuil'], perdu: ['deuil', 'enfant prodigue'], enterr: ['deuil'], veuv: ['veuves', 'deuil'], orphelin: ['orphelins', 'deuil'],
  malad: ['malades', 'maladie', 'guerison'], hopital: ['malades', 'maladie'], douleur: ['malades', 'maladie'], sante: ['maladie', 'malades'], gueri: ['guerison', 'malades'], operation: ['malades', 'maladie'],
  argent: ['finances', 'chomeurs'], dette: ['finances'], pauvre: ['finances'], loyer: ['finances'], factur: ['finances'],
  travail: ['chomeurs', 'professionnels', 'travail'], emploi: ['chomeurs', 'emploi'], chomag: ['chomeurs'], boulot: ['chomeurs', 'professionnels'], patron: ['professionnels'],
  examen: ['examens', 'etudiants', 'eleves'], concours: ['examens', 'etudiants'], ecole: ['eleves', 'etudiants'], etud: ['etudiants', 'examens'], bac: ['examens', 'eleves'],
  mari: ['mariage', 'maris', 'couple'], femme: ['femmes', 'mariage', 'couple'], epou: ['mariage', 'couple'], couple: ['mariage', 'couple'], divorc: ['mariage en crise', 'mariage'], dispute: ['mariage en crise', 'pardon', 'famille'],
  celibat: ['celibataires', 'mariage'], fiance: ['fiances', 'mariage'], conjoint: ['celibataires', 'fiances'],
  enfant: ['enfants', 'parents', 'famille'], fils: ['enfants', 'enfant prodigue'], fille: ['enfants', 'enfant prodigue'], sterili: ['sansenfants', 'sans enfants'], grossesse: ['sansenfants', 'enfants'],
  famille: ['famille', 'foyer'], parent: ['parents', 'famille'], maison: ['famille', 'foyer'],
  seul: ['seul', 'solitude', 'connaitre', 'courage'], solitude: ['solitude', 'courage'], abandon: ['solitude', 'courage'], rejet: ['blessures', 'pardon'],
  colere: ['pardon', 'aimer et pardonner'], pardon: ['pardon', 'repentance'], vengean: ['pardon', 'injustice'], injust: ['injustice'], trahi: ['pardon', 'blessures'], blesse: ['blessures', 'pardon'],
  peche: ['repentance', 'pardon', 'saintete'], coupab: ['repentance', 'pardon'], honte: ['repentance', 'pardon', 'grace'],
  porno: ['tentation', 'dependances', 'purete'], sex: ['tentation', 'purete', 'saintete'], tent: ['tentation', 'saintete'], alcool: ['dependances'], drogue: ['dependances'], tabac: ['dependances'], addict: ['dependances'], dependan: ['dependances'],
  sorcel: ['occultisme', 'combat'], marabout: ['occultisme', 'combat'], cauchemar: ['occultisme', 'combat', 'paix'], attaque: ['combat', 'occultisme'], envout: ['occultisme', 'combat'], demon: ['occultisme', 'combat'],
  doute: ['foi', 'foi et confiance'], foi: ['foi', 'foi et confiance'], loin: ['connaitre', 'repentance'], froid: ['rempli du saint esprit', 'aimer la parole'], tiede: ['rempli du saint esprit', 'saintete'],
  priere: ['prier sans cesse', 'priere'], prier: ['prier sans cesse', 'priere'], bible: ['aimer la parole'], esprit: ['rempli du saint esprit'],
  eglise: ['mon eglise', 'serviteurs'], pasteur: ['serviteurs', 'mon eglise'], pays: ['nation', 'autorites'], guerre: ['nation', 'paix'], persecut: ['persecutes'],
  temoign: ['temoigner', 'evangelisation'], evangel: ['evangelisation', 'temoigner', 'ames'], musulman: ['musulmans'], salut: ['salut', 'ames'], convert: ['salut', 'ames'],
  merci: ['louange', 'reconnaissance'], reconnaiss: ['louange', 'reconnaissance'], joie: ['louange', 'joie'], heureu: ['louange', 'joie'],
};

const mots = (t) => simplifier(t || '').replace(/[^a-z0-9 ]/g, ' ').split(' ').filter((m) => m.length > 2 && !VIDES.has(m));

// Pour chaque mot écrit : le mot lui-même et ses mots proches. Chaque mot écrit compte une seule fois,
// pour qu'un mot qui a beaucoup de proches (« mari ») n'écrase pas les autres (« malade », « hôpital »).
function cles(texte) {
  return mots(texte).map((m) => {
    const groupe = new Set([m]);
    for (const [racine, liste] of Object.entries(PROCHES)) if (m.startsWith(racine)) liste.forEach((x) => mots(x).forEach((y) => groupe.add(y)));
    return [...groupe];
  });
}

// Deux mots « se rejoignent » s'ils commencent pareil (malade / maladie, enfant / enfants).
const rejoint = (a, b) => {
  if (a === b) return true;
  const n = Math.min(a.length, b.length);
  if (n < 5) return a + 's' === b || b + 's' === a;   // mots courts : seulement le pluriel (mari / maris, pas Marie)
  return a.slice(0, Math.min(n, 6)) === b.slice(0, Math.min(n, 6));
};

let INDEX = null;
function index() {
  if (INDEX) return INDEX;
  const entree = (type, objet, lien, titre, reste) => ({ type, objet, lien, titre: mots(titre), reste: mots(reste) });
  INDEX = [
    ...SUJETS.map((s) => entree('versets', s, '#/bible/sujets/' + s.id, s.titre + ' ' + s.id, s.description)),
    ...PRIERES.map((p) => entree('priere', p, '#/priere/theme/' + p.id, (p.nom_court || '') + ' ' + p.titre + ' ' + p.id.replace('priere-', '').replace(/-/g, ' '), (p.resume || '') + ' ' + (p.categorie || ''))),
    ...ENSEIGNEMENTS.map((e) => entree('enseignement', e, '#/grandir/enseignement/' + e.id, e.titre + ' ' + sujetDe(e.id), (e.resume || '') + ' ' + (e.theme || ''))),
  ];
  return INDEX;
}

function note(e, q) {
  let s = 0;
  for (const groupe of q) {
    if (groupe.some((m) => e.titre.some((t) => rejoint(m, t)))) s += 3 + (groupe.some((m) => e.reste.some((t) => rejoint(m, t))) ? 0.5 : 0);
    else if (groupe.some((m) => e.reste.some((t) => rejoint(m, t)))) s += 1;
    // Le mot même que la personne a écrit passe devant ses mots proches (« célibat » avant « mariage »).
    if (e.type === 'enseignement' && e.titre.some((t) => rejoint(groupe[0], t))) s += 0.75;
  }
  return s;
}

// Rend { versets: sujet ou null, prieres: [], enseignements: [] } pour le texte donné.
export function chercherBesoin(texte) {
  const q = cles(texte);
  if (!q.length) return null;
  const notes = index().map((e) => ({ e, s: note(e, q) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
  const de = (type, n, min = 1) => notes.filter((x) => x.e.type === type && x.s >= min).slice(0, n).map((x) => x.e);
  const versets = de('versets', 1)[0] || null;
  const prieres = [...de('besoin', 1, 3), ...de('priere', 3)].slice(0, 3);
  const enseignements = de('enseignement', 2, 3);
  if (!versets && !prieres.length && !enseignements.length) return null;
  return { versets, prieres, enseignements };
}

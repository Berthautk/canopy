// Noms lisibles pour l'espace administrateur et le rapport : chaque compteur reçoit le nom
// qui s'affiche AUJOURD'HUI dans l'application (barre du bas, menus, titres des pages).
// Ce qui n'existe plus est marqué « (retiré) » avec son ancien titre, retrouvé dans l'historique.
import { ENSEIGNEMENTS, PRIERES, OUTILS, APPROCHES, EVANGELISATION, DIALOGUES, CONVERSATIONS, NOUVEAU_CONVERTI, DECOUVRIR_JESUS, DJ_FONDUS, MEDITATIONS } from '../../donnees/contenu.js';
import { PAR_CODE } from '../../bible/references.js';
import { theme as themePaul, dateLongue } from '../../donnees/priereDuJour.js';
import RETIRES from './retires.json';

export const propre = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');

// Grandes parties de l'application (première partie de l'adresse), avec leur nom affiché.
export const SECTIONS = {
  accueil: 'Accueil', priere: 'Prière', bible: 'Bible', grandir: 'Enseignements', evangeliser: 'Évangéliser',
  accompagner: 'Accompagner', jouer: 'Jouer et apprendre', ecouter: 'Écouter', islam: 'Comprendre l\'islam',
  disciple: 'Mes outils de disciple', equilibre: 'Mon équilibre', fidelite: 'Ma fidélité', orizon: 'Vaincre en 90 jours',
  temoignages: 'Témoignages', annonces: 'Annonces', nouveautes: 'Nouveautés', plus: 'Mon espace', parametres: 'Réglages',
  telechargements: 'Installer l\'application', confidentialite: 'Confidentialité', 'a-propos': 'À propos de Yeshaya',
};

export const JEUX = {
  petits: 'Petits enfants', bloc: 'Jouer : choix par âge (Enfants, Jeunes et adultes, En groupe)', themes: 'Quiz par thème', course: 'La course de la vie', berger: 'Le bon berger', muraille: 'La muraille', moisson: 'La terre promise', manne: 'La manne du matin', canaan: 'Le voyage vers Canaan',
  chemin: 'Le Chemin de la foi', 'qui-suis-je': 'Qui suis-je ?', ordre: 'Remets dans l\'ordre', complete: 'Complète le verset',
  memoriser: 'Mémoriser un verset', duel: 'Duel à deux', pelerin: 'Le Pèlerin', badges: 'Mes badges', defi: 'Défi biblique du jour',
  tribunal: 'Le Tribunal de la Parole', 'quiz-du-jour': 'Quiz du jour', yeux: '(retiré) Ouvre les yeux',
};

// Pages de chaque partie (deuxième partie de l'adresse).
const PAGES = {
  priere: { jour: 'Prière du jour (Prier comme Paul)', maintenant: 'Prière du jour (Prier comme Paul)', veille: 'Prière du jour (Prier comme Paul)', veilles: 'Prière du jour (Prier comme Paul)',
    jours: 'Prier comme Paul : tous les jours', chercher: 'Prière sur mesure', demander: 'Demander la prière', journal: 'Mon journal de prière',
    theme: 'Prier pour l\'évangélisation : une fiche de prière', evangelisation: 'Prier pour l\'évangélisation : sujets de prière', combat: 'Prier pour l\'évangélisation : sujets de prière', besoin: 'Prière',
    'pour-quelqu-un': 'Prier pour un proche', proche: 'Prier pour un proche', jeune: 'Jeûne', nuit: 'Nuit de prière', retraite: 'Retraite spirituelle', sommeil: 'Nuit de prière' },
  bible: { lire: 'Bible : lire un chapitre', livres: 'Bible : livres de la Bible', recherche: 'Bible : rechercher', sujets: 'Bible : versets par sujet',
    chemin: 'Bible : chemin du salut', ressources: 'Bible : mes favoris', plan: 'Bible en un an (plan de lecture)', meditation: 'Bible : méditation du jour' },
  grandir: { enseignements: 'Enseignements : par niveau', tous: 'Enseignements : tous les enseignements', niveau: 'Enseignements : un niveau (Fondations, Maturité…)',
    serie: 'Enseignements : une série', enseignement: 'Enseignements : lecture d\'un enseignement', formation: 'Enseignements : formation',
    'nouveau-converti': 'Mes 30 premiers jours avec Christ', 'decouvrir-jesus': 'Découvrir Jésus' },
  evangeliser: { methodes: 'Évangéliser : méthodes faciles', rubrique: 'Évangéliser : une rubrique (Annoncer l\'Évangile, Conversations, Questions difficiles…)',
    outil: 'Annoncer l\'Évangile : une méthode', article: 'Évangéliser : un article', approche: 'Selon sa religion : une approche', dialogue: 'Conversations : un dialogue',
    conversation: 'Conversations : une conversation guidée', temoignage: 'Mon témoignage en 3 minutes', message: 'Évangéliser : message à écouter' },
  accompagner: { suivi: 'Suivi : « Qui es-tu ? »', pas: 'Suivi : un thème (carnet du converti ou fiche du berger)', disciple: 'Suivi : Mon programme (nouveau converti)',
    encadreur: 'Suivi : Mes disciples (berger)', disciples: 'Suivi : Mes disciples (berger)', formation: 'Suivi : formation du berger', bilan: 'Suivi : synthèse du bilan de vie',
    volumes: 'Suivi : les volumes', orientations: 'Suivi : orientations par domaine', accueil: 'Suivi : rencontre d\'accueil', essai: 'Suivi : fiche d\'essai' },
  disciple: { defi: 'Défi de 21 jours', verset: 'Le verset de la semaine', temoignages: 'Mes témoignages', cinq: 'Ma liste des 5' },
  equilibre: { rappels: 'Mon équilibre : mes rappels', modifier: 'Mon équilibre : modifier mon rythme' },
  orizon: { jour: 'Vaincre en 90 jours : un jour', doc: 'Vaincre en 90 jours : un document' },
  islam: { coran: 'Comprendre l\'islam : le Coran', hadiths: 'Comprendre l\'islam : les hadiths', hadith: 'Comprendre l\'islam : un hadith' },
  jouer: JEUX,
};
const PAGES_A_ID = { temoignages: 'Témoignages : un témoignage', annonces: 'Annonces : une annonce', ecouter: 'Écouter : une piste' };

// « priere-jour » → « Prière du jour (Prier comme Paul) ».
export function nomRubrique(k) {
  const a = Object.keys(SECTIONS).find((s) => k.startsWith(s + '-')); if (!a) return k.replace(/-/g, ' › ');
  const b = k.slice(a.length + 1);
  if (PAGES_A_ID[a]) return PAGES_A_ID[a];
  return PAGES[a]?.[b] || SECTIONS[a] + ' › ' + b.replace(/-/g, ' ');
}

// Contenus : nom actuel, ou « (retiré) ancien titre ».
const titreRetire = (id) => RETIRES[id] || RETIRES['enseignement-' + id] || null;
export function nomDe(liste, id, AUTRES = {}) {
  const x = (liste || []).find((e) => propre(e.id) === id);
  if (x) return x.titre || x.nom;
  if (AUTRES[id]) return AUTRES[id];
  const r = titreRetire(id); if (r) return '(retiré) ' + r;
  return (liste && liste.length > 5 && id.length > 12) ? '(retiré) ' + id : id;
}

// Les jours des deux parcours, pour les nommer partout où un compteur porte leur identifiant.
export const JOURS_PARCOURS_LISTE = [
  ...NOUVEAU_CONVERTI.map((j) => ({ id: j.id, titre: `Mes 30 premiers jours avec Christ · jour ${j.jour} : ${j.titre}` })),
  ...DECOUVRIR_JESUS.map((j) => ({ id: j.id, titre: `Découvrir Jésus · leçon ${j.jour} : ${j.titre}` })),
];
export const nomParcours = (k) => {
  const m = k.match(/^(decouvrir-jesus|nouveau-converti)(?:-(\d+))?$/); if (!m) return k;
  if (m[1] === 'nouveau-converti') { const j = NOUVEAU_CONVERTI.find((x) => x.jour === +m[2]); return 'Mes 30 premiers jours avec Christ · ' + (m[2] ? `jour ${m[2]}${j ? ' : ' + j.titre : ''}` : 'page d\'accueil'); }
  if (!m[2]) return 'Découvrir Jésus · page d\'accueil';
  const f = DJ_FONDUS[m[2]], j = DECOUVRIR_JESUS.find((x) => x.jour === +m[2]);
  const t = f ? ENSEIGNEMENTS.find((e) => e.id === f)?.titre : j?.titre;
  return `Découvrir Jésus · leçon ${m[2]}${t ? ' : ' + t : ''}`;
};

export const livreBible = (code) => PAR_CODE[String(code).toUpperCase()]?.nom || code;
// « paul-9 » : la méditation faite sur le passage d'un jour de « Prier comme Paul » (jour qui a sa narration).
export const nomMeditation = (id) => { const p = String(id).match(/^paul-(\d+)$/); if (p) { const t = themePaul(+p[1]); return 'Prier comme Paul · ' + dateLongue(+p[1]) + (t ? ' · ' + t.titre : ''); } return MEDITATIONS.find((m) => propre(m.id) === id)?.titre || id; };
export { ENSEIGNEMENTS, PRIERES, OUTILS, APPROCHES, EVANGELISATION, DIALOGUES, CONVERSATIONS };

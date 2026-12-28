import { urlAudio } from './config.js';
import { sansPoint } from '../outils/typographie.js';

// Contenus éditoriaux (dossier /content) : ajoutés sans toucher au code, simplement en déposant un fichier JSON.
// Ces fichiers ne contiennent que des RÉFÉRENCES bibliques : le texte est toujours lu dans la Bible LSG 1910.
import INDEX_ENSEIGNEMENTS from 'virtual:enseignements-index';
// Les enseignements ne sont pas chargés ici (voir INDEX_ENSEIGNEMENTS et chargerEnseignement) : seuls les autres contenus le sont.
const fichiers = import.meta.glob(['/content/**/*.json', '!/content/_modeles/**', '!/content/enseignements/**', '!/content/programmes/**', '!/content/accompagnement/**', '!/content/islam/**', '!/content/prieres-lecons/**', '!/content/priere-paul/**', '!/content/quiz/**', '!/content/jeux/qui-suis-je.json', '!/content/jeux/remets-dans-l-ordre.json'], { eager: true, import: 'default' });
const corpsEnseignements = import.meta.glob('/content/enseignements/**/*.json', { import: 'default' });   // un fichier séparé par enseignement
const dossier = (d) => Object.entries(fichiers).filter(([k]) => k.startsWith(`/content/${d}/`)).map(([, v]) => v);

export const THEMES_BIBLE = dossier('themes-bible').sort((a, b) => a.ordre - b.ordre);
export const SUJETS = dossier('sujets-versets').sort((a, b) => (a.ordre ?? 99) - (b.ordre ?? 99) || a.titre.localeCompare(b.titre));
export const MEDITATIONS = dossier('meditations').sort((a, b) => (a.numero ?? 0) - (b.numero ?? 0));
export const CHEMIN_DU_SALUT = fichiers['/content/chemin-du-salut.json'];
export const VERSETS_DU_JOUR = fichiers['/content/versets-du-jour.json']?.versets ?? [];
export const PLANS = fichiers['/content/plans/plans.json']?.plans ?? [];
// Les exemples de démonstration (faux audios) ne sont plus affichés.
// Un enseignement avec « visible_des » (heure du téléphone, ex. 2027-01-01T06:00) reste invisible jusqu'à cette heure, puis s'ouvre tout seul, même sans réseau.
// Avant l'heure, seule son adresse directe permet de le relire.
export const estOuvert = (x, d = new Date()) => !x.visible_des || d >= new Date(x.visible_des);
export const ENSEIGNEMENTS = [...INDEX_ENSEIGNEMENTS].filter((e) => !e.exemple && estOuvert(e)).sort((a, b) => (b.date_ajout || '').localeCompare(a.date_ajout || '') || a.titre.localeCompare(b.titre));
const EN_ATTENTE = INDEX_ENSEIGNEMENTS.filter((e) => !estOuvert(e));
// Si l'application est restée ouverte pendant l'heure prévue : on ajoute l'enseignement à la liste. Renvoie vrai si quelque chose s'est ouvert.
export function ouvrirProgrammes() {
  let ouvert = false;
  for (let i = EN_ATTENTE.length - 1; i >= 0; i--) if (estOuvert(EN_ATTENTE[i])) { ENSEIGNEMENTS.unshift(...EN_ATTENTE.splice(i, 1)); ouvert = true; }
  return ouvert;
}
// Le message de l'année : en tête de l'accueil jusqu'à la date prévue, puis il reste dans les enseignements.
export const messageDeLAn = (d = new Date()) => ENSEIGNEMENTS.find((e) => e.visible_accueil_jusqu_au && d <= new Date(e.visible_accueil_jusqu_au));
// Nos propres enseignements sont signés « Par Yeshaya ».
export const estDeNous = (a) => !a || /Yeshaya$/.test(a);
export const nomAuteur = (a) => (estDeNous(a) ? 'Par Yeshaya' : a);
export const AUTEURS = fichiers['/content/auteurs.json']?.auteurs ?? [];
const parOrdre = (a, b) => (a.ordre ?? 99) - (b.ordre ?? 99) || a.titre.localeCompare(b.titre);
export const PRIERES = dossier('prieres').sort(parOrdre);
// Enseignement complet d'un sujet de prière (modèle UB David), chargé seulement à l'ouverture du sujet.
const corpsLeconsPriere = import.meta.glob('/content/prieres-lecons/*.json', { import: 'default' });
export const A_UNE_LECON = new Set(Object.keys(corpsLeconsPriere).map((k) => k.split('/').pop().replace('.json', '')));
export const chargerLeconPriere = (id) => (corpsLeconsPriere[`/content/prieres-lecons/${id}.json`]?.() ?? Promise.resolve(null));
export const NOUVEAU_CONVERTI = dossier('nouveau-converti').sort((a, b) => a.jour - b.jour);
export const EVANGELISATION = dossier('evangelisation').sort(parOrdre);
export const DIALOGUES = dossier('dialogues').sort(parOrdre);
export const OUTILS = dossier('outils-evangelisation').sort(parOrdre);
export const CONVERSATIONS = dossier('conversations').sort(parOrdre);
export const APPROCHES = dossier('approches').sort(parOrdre);
export const JOURS_PARCOURS = 30;
// Les leçons « Découvrir Jésus » ne forment plus un bloc à part : elles sont rangées dans Fondations (niveaux.json).
// Quatre d'entre elles doublaient un enseignement et y ont été fondues (« fondu_dans ») : leur ancienne adresse mène à cet enseignement.
export const DECOUVRIR_JESUS = dossier('decouvrir-jesus').sort((a, b) => a.jour - b.jour);
export const DJ_FONDUS = Object.fromEntries(DECOUVRIR_JESUS.filter((d) => d.fondu_dans).map((d) => [d.jour, d.fondu_dans]));
export const VEILLES = dossier('veilles').filter((v) => Array.isArray(v.phases)).sort((a, b) => a.ordre - b.ordre);
export const GUIDE_PHASES = fichiers['/content/veilles/guide-des-phases.json'];
export const ADORATION = fichiers['/content/veilles/adoration.json'] || { psaumes: [], cantiques: [] };
export const NUIT_PRIERE = fichiers['/content/nuit-de-priere.json'] || { intro: [], phases: {} };
export const JEUNE_PRIERE = fichiers['/content/jeune-priere.json'] || { paliers: [], types: [], precautions: [], jour: [], convertis: [], pourquoi: [], conges: {} };
export const RETRAITE = fichiers['/content/retraite.json'] || { durees: [], etapes: [], fiches: {} };
export const CYCLE_VEILLES = fichiers['/content/veilles/cycle.json']?.jours ?? [];   // le thème de chaque jour de la semaine
export const COMBAT = dossier('combat').sort((a, b) => a.ordre - b.ordre);
export const PLAN_THEMATIQUE = fichiers['/content/plans/thematique.json'];
// Les veilles restent cachées tant que leur contenu n'est pas validé : aucun lien, aucune page. Rien n'est effacé
// (ni les fichiers, ni ce que les gens ont déjà prié). Pour les remettre : passer cette ligne à true.
export const VEILLES_OUVERTES = false;
// Veille du moment selon l'heure : aube (3h-11h), midi (11h-18h), soir (18h-3h).
export function veilleDuMoment(d = new Date()) {
  const h = d.getHours(); const k = h >= 3 && h < 11 ? 'aube' : h >= 11 && h < 18 ? 'midi' : 'soir';
  return VEILLES.find((v) => v.id === 'veille-' + k) || VEILLES[0];
}
export const DEFIS = dossier('defis').sort(parOrdre);
export const FORMATION = fichiers['/content/series/former-le-disciple.json'];
export const NIVEAUX = fichiers['/content/series/niveaux.json']?.niveaux ?? [];
// Le vrai nom de chaque niveau : il dit de quoi il parle.
export const NOMS_NIVEAUX = { fondations: 'Les fondations', 'maturite-1': 'Marcher avec Dieu', 'maturite-2': 'Le caractère de Christ', 'maturite-3': 'La sainteté', 'maturite-4': "L'enseignement des apôtres", 'maturite-5': "Comprendre l'islam" };
// Chaque niveau est une suite d'enseignements numérotés ENS1, ENS2… rangés en étapes. Sans « etapes » écrites à la main,
// les séries du niveau deviennent ses étapes, dans l'ordre.
for (const n of NIVEAUX) n.etapes ||= (n.groupes?.length ? n.groupes : [{ titre: null, enseignements: n.enseignements }])
  .map((g) => ({ titre: g.titre, description: g.description, items: g.enseignements.map((id) => ({ id })) }));
// La suite numérotée d'un niveau : [{ num, id, titre (renommé ou d'origine), etape }], limitée aux enseignements qui existent.
export const suiteDuNiveau = (n) => {
  const existe = new Set(ENSEIGNEMENTS.map((e) => e.id)), titreDe = Object.fromEntries(ENSEIGNEMENTS.map((e) => [e.id, e.titre]));
  let num = 0;
  // Un élément est un enseignement (par défaut), une leçon de « Découvrir Jésus » (dj) ou un jour de « Nouveau converti » (nc).
  return n.etapes.flatMap((et, ei) => et.items.filter((x) => x.type || existe.has(x.id)).map((x) => ({ num: ++num, id: x.id, type: x.type || 'ens', n: x.n, titre: (x.type === 'nc' ? NOUVEAU_CONVERTI.find((j) => j.jour === x.n)?.titre : x.type === 'dj' ? DECOUVRIR_JESUS.find((j) => j.jour === x.n)?.titre : null) || x.titre || titreDe[x.id], etape: ei })));
};
// Où se trouve un enseignement : son niveau et son numéro (ENS3).
export const numeroEns = (id) => { for (const n of NIVEAUX) { const s = suiteDuNiveau(n).find((x) => x.id === id); if (s) return { niv: n.id, nom: n.nom, num: s.num }; } return null; };
// Le nom sous lequel un enseignement est gardé sur le téléphone (la page où l'on s'est arrêté, le dernier ouvert).
export const cleEns = (x) => (x.type === 'nc' ? 'nouveau-converti-' + x.n : x.type === 'dj' ? 'decouvrir-jesus-' + x.n : x.id);
export const lienDe = (x) => (x.type === 'nc' ? '#/grandir/nouveau-converti/' + x.n : x.type === 'dj' ? '#/grandir/decouvrir-jesus/' + x.n : '#/grandir/enseignement/' + x.id);
export const ORIGINE_ENS = { nc: 'Nouveau converti · jour', dj: null };
// Où se trouve un élément (leçon, jour…) dans la suite d'un niveau : { niveau, suite, i }.
export const placeDans = (type, n) => { for (const niv of NIVEAUX) { const suite = suiteDuNiveau(niv), i = suite.findIndex((x) => x.type === type && x.n === n); if (i >= 0) return { niveau: niv, suite, i }; } return null; };
export const POUR_QUELQUUN = fichiers['/content/programmes-index.json'];
const corpsProgrammes = import.meta.glob('/content/programmes/*.json', { import: 'default' });   // textes des programmes, chargés à l'ouverture
export const chargerProgramme = (id) => corpsProgrammes[`/content/programmes/${id}.json`]?.().then((d) => ({ ...d, jours: d.jours?.map((j) => ({ ...j, titre: sansPoint(j.titre) })) })) ?? Promise.reject(new Error('introuvable'));
export const ACCOMPAGNEMENT = fichiers['/content/series/accompagnement.json'];
const corpsAccompagnement = import.meta.glob('/content/accompagnement/*.json', { import: 'default' });   // fiches d'accompagnement, chargées à l'ouverture
export const chargerFiche = (id) => corpsAccompagnement[`/content/accompagnement/${id}.json`]?.() ?? Promise.reject(new Error('introuvable'));

// Catalogue de tous les contenus qui ont un audio : id -> piste prête pour le lecteur.
const TYPES = { enseignements: 'Enseignement', meditations: 'Méditation', prieres: 'Prière', dialogues: 'Dialogue', evangelisation: 'Évangélisation', 'nouveau-converti': 'Nouveau converti' };
export const AUDIOS = Object.fromEntries([...Object.entries(fichiers), ...INDEX_ENSEIGNEMENTS.map((e) => [e.chemin, e])]
  .filter(([, v]) => v && v.audio && v.id)
  .map(([k, v]) => [v.id, {
    id: v.id, titre: v.titre, auteur: v.auteur || 'Auteur inconnu', autorisation: v.autorisation === 'oui',
    url: urlAudio(v.audio), image: v.image || '/assets/audio/casque-et-bible.webp', duree: v.duree || null,
    type: TYPES[k.split('/')[2]] || 'Audio', exemple: !!v.exemple,
  }]));
// Enseignement du jour : un enseignement écrit, lu à voix haute par l'application.
export const enseignementDuJour = (d) => { const l = ENSEIGNEMENTS.filter((e) => e.lecture_minutes && !e.audio); return l.length ? l[(jourDeLAnnee(d) * 7) % l.length] : null; };
export const audioDuJour = (d) => { const l = ENSEIGNEMENTS.filter((e) => AUDIOS[e.id]); return l.length ? AUDIOS[l[(jourDeLAnnee(d) - 1) % l.length].id] : null; };

// Numéro du jour dans l'année (1 à 366), pour faire tourner versets et méditations.
export function jourDeLAnnee(d = new Date()) {
  return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5);
}
export const versetDuJour = (d) => VERSETS_DU_JOUR[(jourDeLAnnee(d) - 1) % VERSETS_DU_JOUR.length];
export const meditationDuJour = (d) => MEDITATIONS[(jourDeLAnnee(d) - 1) % MEDITATIONS.length];

// Texte complet d'un enseignement (téléchargé à la première ouverture, puis lu depuis le téléphone).
export async function chargerEnseignement(id) {
  const e = INDEX_ENSEIGNEMENTS.find((x) => x.id === id);
  if (!e || !corpsEnseignements[e.chemin]) return null;
  return corpsEnseignements[e.chemin]();
}

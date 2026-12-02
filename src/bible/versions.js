// Versions de la Bible proposées dans la lecture. Toutes sont dans le DOMAINE PUBLIC : libres et gratuites.
// (Les versions modernes comme la Semeur, la Bible en français courant ou la Bible de Jérusalem sont protégées :
//  il faudrait l'accord de leurs éditeurs pour les proposer.)
// Les citations de l'application (versets du jour, enseignements, jeux) restent toujours en Louis Segond 1910.
import { reglages } from '../donnees/reglages.js';

export const VERSIONS = [
  { id: 'LSG', nom: 'Louis Segond', annee: '1910', langue: 'fr', dossier: '', note: 'La version de l\'application, très répandue en Afrique francophone.' },
  { id: 'DBY', nom: 'Darby', annee: 'XIXe siècle', langue: 'fr', dossier: 'DBY/', note: 'Traduction très littérale, appréciée pour l\'étude.' },
  { id: 'MAR', nom: 'David Martin', annee: '1744', langue: 'fr', dossier: 'MAR/', note: 'Une des plus anciennes Bibles protestantes en français.' },
  { id: 'PGR', nom: 'Perret-Gentil et Rilliet', annee: '1872', langue: 'fr', dossier: 'PGR/', note: 'Traduction suisse, claire et fidèle.' },
  { id: 'KJV', nom: 'King James', annee: '1769', langue: 'en', dossier: 'KJV/', note: 'La grande Bible anglaise (en anglais).' },
];
export const PAR_ID = Object.fromEntries(VERSIONS.map((v) => [v.id, v]));
export const versionActive = () => (PAR_ID[reglages.valeur.versionBible] ? reglages.valeur.versionBible : 'LSG');

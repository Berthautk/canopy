// « As-tu fait la paix avec Jésus ? » : le nouveau départ de Yeshaya et les trois chemins qui mènent à la prière.
// Tout reste sur ce téléphone : rien n'est envoyé à l'équipe, ni au berger, ni compté.
import { signal } from '../outils/signal.js';
import { ENSEIGNEMENTS, DECOUVRIR_JESUS, NOUVEAU_CONVERTI, DJ_FONDUS, lienDe } from './contenu.js';
import { ouEnEsTu, repondre } from './ouEnEsTu.js';
import { parcours, noterDecision } from './priere.js';
import { lectures } from './lectures.js';
import { choisirReponse } from './monAccueil.js';

const lireJ = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, v); } catch { /* stockage indisponible */ } };

// Le nouveau départ : ouverture, vision, confidentialité, puis les questions. Une seule fois pour tout le monde, même pour les anciens.
// '' (rien vu) | 'questions' (il reste les questions) | '2' (terminé). Fermé pendant les questions : elles reviennent à la prochaine ouverture.
const CLE_DEPART = 'yeshaya:depart';
export const depart = signal((() => { try { return localStorage.getItem(CLE_DEPART) || ''; } catch { return '2'; } })());
export const avancerDepart = (v) => { ecrire(CLE_DEPART, v); depart.valeur = v; };

// Les trois chemins validés le 28 décembre 2026. « priere » : l'enseignement qui se termine par la prière du chemin.
const E = (id) => ({ type: 'ens', id }), D = (n) => (DJ_FONDUS[n] ? { type: 'ens', id: DJ_FONDUS[n] } : { type: 'dj', n });
const PRIERE = { ...D(8), priere: true };
export const CHEMINS = {
  'pas-sur': { titre: 'Être sûr de mon salut', etapes: [E('enseignement-nouvelle-naissance'), E('enseignement-religieux-ou-chretien'), E('affermissement-1-le-salut'), PRIERE, E('affermissement-2-assurance-du-salut')] },
  'pas-encore': { titre: 'Découvrir Jésus', etapes: DECOUVRIR_JESUS.map((d) => (d.jour === 8 ? PRIERE : D(d.jour))) },
  eloigne: { titre: 'Revenir à Jésus', etapes: [E('jesus-03-bon-berger'), E('mensonges-09-dieu-ne-pardonnera-pas'), E('affermissement-1-le-salut'), PRIERE, E('mensonges-21-suis-je-encore-sauve')] },
};
// Après « Pas encore » dans Découvrir Jésus : un enseignement de plus, qui contient aussi la prière.
const PLUS_TARD = { ...E('mensonges-22-questions-avant-de-recevoir-christ'), priere: true };
// Dans le chemin « éloigné » : pour celui qui traverse un deuil ou une grande peine. Les trois méditations s'ouvrent dès maintenant, elles paraîtront aussi à leur date.
export const CONSOLATION = [E('mensonges-10-je-ne-peux-pas-supporter'), E('jesus-bon-berger-2-gardien'), { type: 'nc', n: 8 },
  { type: 'med', n: 339, titre: 'Le père qui courait' }, { type: 'med', n: 131, titre: 'Pleurer avec une fenêtre ouverte' }, { type: 'med', n: 19, titre: 'Celui qui console ceux qui consoleront' }];
export const MEDITATIONS_OUVERTES = CONSOLATION.filter((x) => x.type === 'med').map((x) => x.n);

const cleDe = (x) => (x.type === 'ens' ? x.id : x.type + '-' + x.n);
const titreDe = (x) => x.titre || (x.type === 'ens' ? ENSEIGNEMENTS.find((e) => e.id === x.id) : (x.type === 'dj' ? DECOUVRIR_JESUS : NOUVEAU_CONVERTI).find((d) => d.jour === x.n))?.titre || '';
const complet = (x) => ({ ...x, cle: cleDe(x), titre: titreDe(x), lien: x.type === 'med' ? '#/priere/lecon/' + x.n : lienDe(x) });
export const consolation = () => CONSOLATION.map(complet);

// { nom, faits: [clés terminées dans un chemin], prie: true après « J'ai prié », encore: true après « Pas encore », peine: true dès que le chemin « éloigné » a été ouvert }
const CLE = 'yeshaya:chemin-evangile';
export const chemin = signal({ nom: '', faits: [], prie: false, encore: false, peine: false, ...lireJ(CLE, {}) });
const garder = (n) => { chemin.valeur = { ...chemin.valeur, ...n }; ecrire(CLE, JSON.stringify(chemin.valeur)); };

// Où en est la personne dans son chemin : { nom, titre, etapes: [{…, fait}], suivante, rang, faits, total, prie } ou null.
export function monChemin(c = chemin.valeur) {
  const d = CHEMINS[c.nom]; if (!d) return null;
  let l = d.etapes; if (c.nom === 'pas-encore' && c.encore) { const i = l.findIndex((x) => x.priere) + 1; l = [...l.slice(0, i), PLUS_TARD, ...l.slice(i)]; }
  const etapes = l.map(complet).map((x) => ({ ...x, fait: c.faits.includes(x.cle) })), suivante = etapes.find((x) => !x.fait) || null;
  return { nom: c.nom, titre: d.titre, etapes, suivante, rang: suivante ? etapes.indexOf(suivante) + 1 : etapes.length, faits: etapes.filter((x) => x.fait).length, total: etapes.length, prie: c.prie };
}
// La place d'un enseignement dans le chemin en cours, ou null. x = { type, id, n }.
export function dansMonChemin(x, c = chemin.valeur) {
  const m = monChemin(c), i = m ? m.etapes.findIndex((y) => y.cle === cleDe(x)) : -1;
  return i < 0 ? null : { m, x: m.etapes[i], rang: i + 1, avantPriere: i < m.etapes.findIndex((y) => y.priere) };
}
export const finirDansChemin = (x) => { const k = cleDe(x); if (dansMonChemin(x) && !chemin.valeur.faits.includes(k)) garder({ faits: [...chemin.valeur.faits, k] }); };

// Celui qui marche déjà avec Jésus : l'écran « J'ai prié » ne s'affiche pas pour lui.
export const enPaix = () => ouEnEsTu.valeur === 'marche' || ouEnEsTu.valeur === 'nouveau';
export const revient = () => chemin.valeur.nom === 'eloigne' && !chemin.valeur.prie;

// La réponse aux questions : 'pas-sur' | 'pas-encore' | 'eloigne' | 'nouveau' | 'marche'. Changer de réponse n'efface rien.
export async function repondrePaix(rep) {
  if (CHEMINS[rep]) {
    // Les enseignements de Découvrir Jésus déjà lus restent lus ; celui de la prière se refait.
    const p = parcours.valeur, lus = lectures.valeur.lus || [];
    const deja = rep === 'pas-encore' ? CHEMINS[rep].etapes.filter((x) => !x.priere && (x.type === 'ens' ? lus.includes(x.id) : (p.dj || []).includes(x.n))).map(cleDe) : [];
    const k = cleDe(PRIERE);
    garder({ nom: rep, prie: false, encore: false, peine: chemin.valeur.peine || rep === 'eloigne', faits: [...new Set([...chemin.valeur.faits.filter((x) => x !== k && x !== cleDe(PLUS_TARD)), ...deja])] });
    repondre('decouvre');
  } else {
    if (!chemin.valeur.prie || rep === 'marche') garder({ nom: '' });
    await choisirReponse(rep);
  }
}
// « J'ai prié » : la décision est notée, et l'accueil du nouveau converti s'active aussitôt. Ce qui reste du chemin y passe en premier.
export async function aPrie(source) { noterDecision(source); garder({ prie: true }); await choisirReponse('nouveau'); }
export const pasEncore = () => garder({ encore: true });

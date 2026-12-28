// Journal de prière, « J'ai prié » et parcours Nouveau converti : tout reste sur le téléphone.
import { flammeVive } from '../outils/flamme.js';
import { jourTexte } from '../outils/jour.js';
import { get, set, del } from 'idb-keyval';
import { signal } from '../outils/signal.js';
import { compter } from './mesure.js';
import { PRIERES } from './contenu.js';

const CLE_JOURNAL = 'yeshaya:journal';       // [{ id, titre, detail, date, exaucee: null | { date, temoignage } }]
const CLE_PRIE = 'yeshaya:j-ai-prie';         // { themeId: [dates ISO] }
const CLE_PARCOURS = 'yeshaya:parcours-nc';
const CLE_STATS = 'yeshaya:statistiques';     // { sujets: { 'AAAA-MM-JJ': nombre de sujets priés ce jour-là } }   // { faits: [jours Nouveau converti], dj: [leçons Découvrir Jésus], decision: date ISO }

export const journal = signal([]);
export const aiPrie = signal({});
export const parcours = signal({ faits: [], dj: [], decision: null });
export const statistiques = signal({ sujets: {} });

// Nouvelle rubrique Prière (« Prier comme Paul ») : une seule fois, les compteurs de l'ancienne rubrique repartent de zéro
// (« J'ai prié », sujets priés, séries de veilles, prières commencées). Le journal et les notes de la personne ne sont pas touchés.
const CLE_REMISE = 'yeshaya:remise-priere-v2';
async function remettreAZero() {
  try {
    if (localStorage.getItem(CLE_REMISE)) return;
    await Promise.all([del(CLE_PRIE), del(CLE_STATS)]);
    for (const k of Object.keys(localStorage)) if (k === 'yeshaya:veille-en-cours' || k.startsWith('yeshaya:progres:priere:')) localStorage.removeItem(k);
    localStorage.setItem(CLE_REMISE, String(Date.now()));
  } catch {}
}

// À chaque ouverture : on enlève les progrès gardés pour des prières qui n'existent plus.
function nettoyerProgres() {
  try {
    localStorage.removeItem('yeshaya:veille-en-cours');
    const bons = new Set(PRIERES.map((p) => p.id));
    for (const k of Object.keys(localStorage)) {
      const m = k.match(/^yeshaya:progres:priere:(.+)$/);
      if (m && (/^(veille|combat|besoin)/.test(m[1]) || (/^priere-/.test(m[1]) && !bons.has(m[1])))) localStorage.removeItem(k);
    }
  } catch {}
}

export async function chargerPriere() {
  await remettreAZero();
  nettoyerProgres();
  try {
    journal.valeur = (await get(CLE_JOURNAL)) || [];
    aiPrie.valeur = (await get(CLE_PRIE)) || {};
    parcours.valeur = { faits: [], dj: [], decision: null, ...((await get(CLE_PARCOURS)) || {}) };
    statistiques.valeur = { sujets: {}, ...((await get(CLE_STATS)) || {}) };
  } catch {}
}
const sauver = (cle, sig, v) => { sig.valeur = v; return set(cle, v).catch(() => {}); };

// ----- Journal -----
export function ajouterRequete(titre, detail) {
  const r = { id: Date.now().toString(36), titre: titre.trim().slice(0, 80), detail: detail.trim().slice(0, 1000), date: new Date().toISOString(), exaucee: null };
  return sauver(CLE_JOURNAL, journal, [r, ...journal.valeur]);
}
export const marquerExaucee = (id, temoignage = '') =>
  sauver(CLE_JOURNAL, journal, journal.valeur.map((r) => (r.id === id ? { ...r, exaucee: { date: new Date().toISOString(), temoignage: temoignage.trim().slice(0, 1000) } } : r)));
export const remettreEnPriere = (id) => sauver(CLE_JOURNAL, journal, journal.valeur.map((r) => (r.id === id ? { ...r, exaucee: null } : r)));
export const supprimerRequete = (id) => sauver(CLE_JOURNAL, journal, journal.valeur.filter((r) => r.id !== id));

// ----- « J'ai prié » -----
export const noterPriere = (themeId) => (flammeVive(), compter('j-ai-prie', themeId), sauver(CLE_PRIE, aiPrie, { ...aiPrie.valeur, [themeId]: [...(aiPrie.valeur[themeId] || []), new Date().toISOString()] }));

// Un sujet du journal : noté sur le téléphone seulement, rien n'est envoyé.
export const cleSujet = (id) => 'sujet-' + id;
export const noterSujetPerso = (id) => (flammeVive(), sauver(CLE_PRIE, aiPrie, { ...aiPrie.valeur, [cleSujet(id)]: [...(aiPrie.valeur[cleSujet(id)] || []), new Date().toISOString()] }));

// ----- Statistiques personnelles (restent sur le téléphone) -----
const aujourdhui = () => jourTexte();
export function noterSujetPrie(n = 1) {
  compter('sujet-prie');
  const j = aujourdhui(), st = statistiques.valeur;
  return sauver(CLE_STATS, statistiques, { ...st, sujets: { ...st.sujets, [j]: (st.sujets[j] || 0) + n } });
}

// ----- Parcours Nouveau converti : un jour se débloque quand le précédent est terminé -----
export const terminerJour = (n, cle = 'faits') => (flammeVive(), sauver(CLE_PARCOURS, parcours, { ...parcours.valeur, [cle]: [...new Set([...(parcours.valeur[cle] || []), n])].sort((a, b) => a - b) }));
export const jourDebloque = (n, faits = parcours.valeur.faits) => n === 1 || faits.includes(n - 1);
export const noterDecision = (source = 'app') => (parcours.valeur.decision || compter('decision', source), sauver(CLE_PARCOURS, parcours, { ...parcours.valeur, decision: parcours.valeur.decision || new Date().toISOString() }));
export const dateCourte = (iso) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

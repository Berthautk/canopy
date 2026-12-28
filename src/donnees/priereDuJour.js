// « Prier comme Paul » : une fiche de prière par jour. Le texte vient de /content/priere-paul/ (un fichier par mois de 30 jours).
// Jour 1 = mardi 15 décembre 2026. À minuit, heure de Douala (UTC+1), la fiche du lendemain remplace celle de la veille.
// Les 365 jours sont écrits (mois-1 à mois-13) : le 15 décembre 2027, le parcours recommence au jour 1. Le calcul est dans anneePaul.js.
// Ajouter un mois : déposer mois-2.json et index-2.json dans content/priere-paul/ (jours 31 à 60, et ainsi de suite jusqu'à 365).
import { signal } from '../outils/signal.js';
import { lireReference } from '../bible/references.js';
import { sansPoint } from '../outils/typographie.js';
import { rangDe, ficheDuRang, rangDeFiche, dateDuRang, prieeAuRang, suffixeDuRang } from './anneePaul.js';
const index = import.meta.glob('/content/priere-paul/index-*.json', { eager: true, import: 'default' });
const mois = import.meta.glob('/content/priere-paul/mois-*.json', { import: 'default' });

export const THEMES = Object.values(index).flatMap((m) => m.jours).map((x) => ({ ...x, titre: sansPoint(x.titre) })).sort((a, b) => a.jour - b.jour);
export const DERNIER_JOUR = THEMES.length ? THEMES[THEMES.length - 1].jour : 0;

// Numéro de la fiche du jour (0 si le parcours n'a pas encore commencé). Après le jour 365, on repart du jour 1.
export const joursEcoules = (t = Date.now()) => rangDe(t);
export const numeroDuJour = (t = Date.now()) => ficheDuRang(rangDe(t), DERNIER_JOUR);
export const avantLeDebut = (t = Date.now()) => rangDe(t) < 1;
export const rangFiche = (n, t = Date.now()) => rangDeFiche(n, rangDe(t), DERNIER_JOUR);
export const ficheDeRang = (r) => ficheDuRang(r, DERNIER_JOUR);
export const dejaPriee = (faits, n, r = rangFiche(n)) => prieeAuRang(faits['paul-' + n], r);
export const suffixeTour = (n) => suffixeDuRang(rangFiche(n));

const ecrireDate = (r) => dateDuRang(r).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const majuscule = (d) => d.charAt(0).toUpperCase() + d.slice(1);
export const dateDuJour = (n) => ecrireDate(rangFiche(n));
export const dateLongue = (n) => majuscule(dateDuJour(n));   // « Mardi 15 décembre »
export const dateLongueDuRang = (r) => majuscule(ecrireDate(r));
export const jourDuMois = (n) => dateDuRang(rangFiche(n)).getUTCDate();
export const jourDuMoisDuRang = (r) => dateDuRang(r).getUTCDate();
export const theme = (n) => THEMES.find((x) => x.jour === n) || null;
export const themeDuJour = (t = Date.now()) => theme(numeroDuJour(t) || 1);

const cache = {};
export async function chargerJour(n) {
  const m = Math.floor((n - 1) / 30) + 1;
  const chemin = `/content/priere-paul/mois-${m}.json`;
  if (!mois[chemin]) return null;
  cache[m] ||= mois[chemin]();
  const d = await cache[m];
  const j = d.jours.find((x) => x.jour === n);
  return j ? { ...j, titre: sansPoint(j.titre), ...(j.lecon ? { lecon: { ...j.lecon, titre: sansPoint(j.lecon.titre) } } : {}) } : null;   // aucun titre ne finit par un point
}

// ----- Le jour comme base unique : verset du jour, leçon et méditation -----
// Champs facultatifs d'un jour dans mois-N.json (voir GUIDE_CONTENU.md, « Prier comme Paul : verset, leçon, défi ») :
//   verset_du_jour : « Romains 8.37 » (un verset ou quelques versets, pris dans le passage du jour)
//   lecon          : { titre, paragraphes: [ … ] }  (la narration du passage : c'est « Ma leçon » et l'explication de la méditation)
//   defi           : « … »  (une phrase : ce que je fais aujourd'hui)
// Quand un jour n'a pas ces champs, l'app garde son comportement d'avant (verset de la liste, parcours par niveau, méditation de la liste).
export const ficheDuJour = signal(null);
const enCharge = {};
// La fiche d'aujourd'hui si elle est déjà chargée (sinon null, et on la charge : ficheDuJour prévient les écrans).
export function ficheAujourdhui(t = Date.now()) {
  const n = numeroDuJour(t) || 1;
  const f = ficheDuJour.valeur;
  if (f && f.jour === n) return f;
  if (!enCharge[n]) enCharge[n] = chargerJour(n).then((x) => { if (x && (numeroDuJour() || 1) === n) ficheDuJour.valeur = x; }).catch(() => {});
  return null;
}
// La leçon du jour (narration) et le verset du jour, s'ils sont écrits pour ce jour.
// « Psaume 32.1-7 ; Romains 4.6-8 (Habacuc 2.4) » → les morceaux qui se lisent seuls dans la Bible de l'app.
export const passagesLisibles = (p) => String(p || '').split(';').map((x) => x.replace(/\(.*?\)/g, '').trim()).filter((x) => x && lireReference(x));
// Dans une leçon, un paragraphe qui commence par « ## » est un sous-titre. Pour la voix, on enlève le signe.
export const estSousTitre = (t) => t.startsWith('## ');
export const texteLecon = (t) => (estSousTitre(t) ? t.slice(3) : t);
// On médite un court passage (1 à 3 versets) : le verset du jour. La prière garde le passage entier.
export const passageMedite = (f) => (f.verset_du_jour && lireReference(f.verset_du_jour) ? [f.verset_du_jour] : passagesLisibles(f.passage));
export const aLecon = (f) => !!(f && f.lecon && f.lecon.titre && Array.isArray(f.lecon.paragraphes) && f.lecon.paragraphes.length);

// ----- Références des points -----
// Dans les données, chaque point garde ses références à la fin (« (v. 4) », « (Gal 3.13-14) »…). À l'affichage on les retire du texte
// et on les range à part : le verset montré en bas de l'écran est celui du point, lu dans la Bible de l'app.
const LIVRES = { Rom: 'Romains', Éph: 'Éphésiens', Gal: 'Galates', '2 Cor': '2 Corinthiens', '1 Cor': '1 Corinthiens', Ps: 'Psaume', Col: 'Colossiens', Phil: 'Philippiens', És: 'Ésaïe', Gen: 'Genèse', Hab: 'Habacuc', 'Joël': 'Joël' };
// « Psaume 32.1-7 ; Romains 4.6-8 (Habacuc 2.4) » -> [{ livre, c, de, a }]
const passagesDe = (texte) => {
  const out = []; let livre = null;
  for (const x of texte.replace(/\(.*?\)/g, '').split(/;| et /).map((y) => y.trim()).filter(Boolean)) {
    let m = x.match(/^(.+?)\s(\d+)(?:\.(\d+)(?:-(\d+))?)?$/);
    if (!m) { const b = x.match(/^(\d+)(?:\.(\d+)(?:-(\d+))?)?$/); if (b && livre) m = [x, livre, b[1], b[2], b[3]]; }
    if (!m) continue;
    livre = m[1];
    out.push({ livre: m[1], c: m[2], de: m[3] ? +m[3] : 1, a: m[4] ? +m[4] : m[3] ? +m[3] : 999 });
  }
  return out;
};
const verset = (livre, c, v) => `${livre} ${c}:${v}`;
function lireRefs(groupe, passages) {
  const refs = []; let dernier = null;
  for (const tok0 of groupe.split(';')) {
    const tok = tok0.trim(); let m;
    if ((m = tok.match(/^vv?\.\s*(.+)$/))) {
      const nums = m[1].split(',').map((x) => x.trim());
      const n0 = parseInt(nums[0]);
      const base = passages.find((p) => n0 >= p.de && n0 <= p.a) || passages[0];
      if (!base) continue;
      dernier = base;
      for (const x of nums) refs.push(verset(base.livre, base.c, x));
    } else if ((m = tok.match(/^((?:\d\s)?[A-Za-zÉéÈèëï]+)\s(\d+)\.(.+)$/))) {
      const livre = LIVRES[m[1]] || m[1];
      dernier = { livre, c: m[2] };
      for (const x of m[3].split(',').map((y) => y.trim())) refs.push(verset(livre, m[2], x));
    } else if ((m = tok.match(/^(\d+)\.(.+)$/))) {
      const b = dernier || passages[0]; if (!b) continue;
      for (const x of m[2].split(',').map((y) => y.trim())) refs.push(verset(b.livre, m[1], x));
    }
  }
  return refs;
}
const FIN_REF = /\s*\(([^)]*\d[^)]*)\)(?=\s*[.!?]?\s*$)/;
export function pointSansRefs(texte, passage) {
  const passages = passagesDe(passage); let t = texte; const groupes = [];
  for (let k = 0; k < 4; k++) { const m = t.match(FIN_REF); if (!m) break; groupes.unshift(m[1]); t = t.replace(FIN_REF, ''); }
  return { texte: t.replace(/\s+([.!?])$/, '$1').trim(), refs: [...new Set(groupes.flatMap((g) => lireRefs(g, passages)))] };
}

// Les points d'une fiche, un par carte : [{ texte, refs, phase }]. « Temps k · titre » (sans durée).
// La prière courte garde le premier point de chaque temps : aucun texte nouveau.
export const sujetsCourts = (j) => sujetsDe({ ...j, temps: j.temps.map((t) => ({ ...t, points: t.points.slice(0, 1) })) });
export const sujetsDe = (j) => j.temps.flatMap((t, k) => t.points.map((p) => ({ ...pointSansRefs(p, j.passage), phase: `Temps ${k + 1} · ${t.titre}` })));

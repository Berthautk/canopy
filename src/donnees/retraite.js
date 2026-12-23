// Retraite spirituelle : le jour choisi, la retraite en cours, et ce que la personne a noté. Tout reste sur ce téléphone.
import { signal } from '../outils/signal.js';
import { jourTexte } from './jeune.js';
import { avancer, terminer } from './activites.js';
import { RETRAITE as R } from './contenu.js';
import { chargerLivre } from '../bible/bible.js';
import { lireReference } from '../bible/references.js';

const CLE = 'yeshaya:retraite';
const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch { return {}; } };
export const retraite = signal(lire());   // { choisi:'AAAA-MM-JJ', duree, enCours:{ duree, depuis, n, tEtape, sonner, notes:{}, decisions:[] }, faites:[{ jour, duree, notes, decisions }] }
export function modifierRetraite(patch) {
  const n = { ...retraite.valeur, ...patch };
  retraite.valeur = n;
  try { localStorage.setItem(CLE, JSON.stringify(n)); } catch { /* stockage plein ou bloqué */ }
}

export const dureeDe = (id) => R.durees.find((d) => d.id === id) || R.durees[0];
export const etapesDe = (id) => dureeDe(id).etapes.map(([k, minutes, titre]) => { const e = R.etapes.find((x) => x.id === k); return { ...e, minutes, titre: titre || e.titre }; });
export const minutesDe = (id) => etapesDe(id).reduce((n, e) => n + e.minutes, 0);

export const jourDeRetraite = (r, auj = jourTexte(new Date())) => (r.choisi && r.choisi >= auj ? r.choisi : null);
export function commencerRetraite(duree) {
  const t = Date.now(), auj = jourTexte(new Date());
  modifierRetraite({ duree, choisi: retraite.valeur.choisi > auj ? retraite.valeur.choisi : null, enCours: { duree, depuis: t, n: 0, tEtape: t, sonner: false, notes: {}, decisions: ['', '', ''] } });
}
export const modifierEnCours = (patch) => modifierRetraite({ enCours: { ...retraite.valeur.enCours, ...patch } });
export const allerEtape = (n) => modifierEnCours({ n, tEtape: Date.now() });

// À la fin, les notes et les trois décisions sont gardées dans « Mes retraites ».
export function garderRetraite() {
  const e = retraite.valeur.enCours; if (!e) return;
  const notes = etapesDe(e.duree).filter((x) => e.notes?.[x.id]?.trim()).map((x) => ({ titre: x.titre, texte: e.notes[x.id].trim() }));
  const faite = { jour: jourTexte(new Date(e.depuis)), duree: e.duree, notes, decisions: (e.decisions || []).map((d) => d.trim()).filter(Boolean) };
  modifierRetraite({ enCours: null, faites: [faite, ...(retraite.valeur.faites || [])].slice(0, 40) });
  const cle = 'retraite-' + e.depuis;
  avancer({ cle, type: 'retraite', titre: 'Retraite spirituelle', lien: '#/priere/retraite', fraction: 1 }); terminer(cle);
}

// Les livres de la Bible du programme (et Jean, Philippiens, conseillés pour la lecture) : gardés d'avance, pour lire en mode avion.
export async function garderLivres(duree) {
  const codes = new Set(['JHN', 'PHP', ...etapesDe(duree).flatMap((e) => e.blocs.map((b) => b.verset && lireReference(b.verset)?.code)).filter(Boolean)]);
  for (const c of codes) { try { await chargerLivre(c); } catch { return false; } }   // sans réseau : on réessaiera
  return true;
}

// Sur l'accueil : la retraite en cours, ou le jour choisi (la veille et le jour même).
export function rappelRetraite(r, d = new Date()) {
  const auj = jourTexte(d), demain = jourTexte(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1));
  return r.enCours ? 'enCours' : r.choisi === auj ? 'aujourdhui' : r.choisi === demain ? 'demain' : null;
}

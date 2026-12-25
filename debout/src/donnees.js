// Le parcours et les réponses : tout reste sur le téléphone, rien n'est envoyé.
import { get, set, del } from 'idb-keyval';
import { useEffect, useState } from 'preact/hooks';
import index from '../content/index.json';

export const DOCS = index.documents, JOURS = index.jours, CONTACT = index.contact;
export const doc = (id) => DOCS.find((d) => d.id === id);
export const redige = (j) => JOURS.find((x) => x.jour === j);
export const PHASES = { 1: "Le sevrage et les fondations", 2: "L'enracinement", 3: 'La consolidation et le service' };
const textes = import.meta.glob('../content/textes/*.json', { import: 'default' });
export const charger = (nom) => textes[`../content/textes/${nom}.json`]?.() ?? Promise.reject(new Error('introuvable'));
export const nomJour = (n) => 'jour-' + String(n).padStart(2, '0');

const VIDE = { debut: null, faits: [], journal: {}, chutes: [], lus: [], dates: {}, ami: { nom: '', tel: '' } };
const CLE = 'debout:parcours';
let etat = VIDE; const abonnes = new Set();
const poser = (v) => { etat = v; abonnes.forEach((f) => f(v)); };
const changer = (c) => { poser({ ...etat, debut: etat.debut || new Date().toISOString(), ...c }); return set(CLE, etat).catch(() => {}); };
export async function demarrer() { try { poser({ ...VIDE, ...((await get(CLE)) || {}) }); } catch {} }
export function useParcours() { const [v, f] = useState(etat); useEffect(() => { f(etat); abonnes.add(f); return () => abonnes.delete(f); }, []); return v; }

export const PREALABLES = ['avant-propos', 'avertissement', 'introduction', 'chapitre-1', 'chapitre-2', 'chapitre-3', 'chapitre-4'];
const jourLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const estLu = (id, o) => o.lus.includes(id) || o.faits.length > 0;
export const pretes = (o) => PREALABLES.every((x) => estLu(x, o));
export const prochainTexte = (o) => PREALABLES.find((x) => !estLu(x, o));
export const docOuvert = (id, o) => { const i = PREALABLES.indexOf(id); return i < 0 || PREALABLES.slice(0, i).every((x) => estLu(x, o)); };
export const jourCourant = (o) => { for (let j = 1; j <= 90; j++) if (!o.faits.includes(j)) return j; return 90; };
export const phaseDe = (j) => (j <= 30 ? 1 : j <= 60 ? 2 : 3);
export const typeJour = (j) => (redige(j) || j <= 30 ? 'texte' : (j - 31) % 7 === 6 ? 'repos' : 'pratique');
// « ouvert », « demain » (le jour d'avant a été vécu aujourd'hui) ou « ferme ».
export function etatJour(j, o) {
  if (o.faits.includes(j)) return 'ouvert';
  if (!pretes(o)) return 'ferme';
  if (j === 1) return 'ouvert';
  if (!o.faits.includes(j - 1)) return 'ferme';
  const d = o.dates[j - 1]; return d && d >= jourLocal() ? 'demain' : 'ouvert';
}
export const commencer = () => changer({});
export const marquerLu = (id) => changer({ lus: [...new Set([...etat.lus, id])] });
export const vivreJour = (j) => changer({ faits: [...new Set([...etat.faits, j])].sort((a, b) => a - b), dates: { ...etat.dates, [j]: jourLocal() } });
export const noter = (j, k, texte) => changer({ journal: { ...etat.journal, [j]: { ...(etat.journal[j] || {}), [k]: texte.slice(0, 4000) } } });
// Une chute ne remet pas à zéro : on la note, et on reprend au jour suivant.
export const noterChute = () => changer({ chutes: [...etat.chutes, new Date().toISOString()] });
export const garderAmi = (ami) => changer({ ami });
export async function toutEffacer() { poser(VIDE); await del(CLE).catch(() => {}); }

// Sauvegarde : un fichier que la personne garde. On sait aussi lire une sauvegarde de Yeshaya (l'ancien parcours).
const fichier = () => new File([JSON.stringify({ format: 'debout-parcours', version: 1, date: new Date().toISOString(), parcours: etat })], `debout-${jourLocal()}.json`, { type: 'application/json' });
export function telecharger() {
  const f = fichier(), a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
export async function reprendre(f) {
  let s; try { s = JSON.parse(await f.text()); } catch { throw new Error("Ce fichier n'est pas une sauvegarde."); }
  const p = s?.format === 'debout-parcours' ? s.parcours : s?.format === 'yeshaya-sauvegarde' ? s.donnees?.orizon : null;
  if (!p || typeof p !== 'object') throw new Error("Ce fichier ne contient pas de parcours de 90 jours.");
  const jours = (Array.isArray(p.faits) ? p.faits : []).filter((j) => Number.isInteger(j) && j >= 1 && j <= 90);
  const journal = {};
  for (const [j, r] of Object.entries(objet(p.journal))) if (+j >= 1 && +j <= 90) journal[+j] = Object.fromEntries(Object.entries(objet(r)).filter(([k, v]) => /^\d{1,3}$/.test(k) && typeof v === 'string').map(([k, v]) => [k, v.slice(0, 4000)]));
  const dates = Object.fromEntries(Object.entries(objet(p.dates)).filter(([j, d]) => +j >= 1 && +j <= 90 && /^\d{4}-\d\d-\d\d$/.test(d)));
  const ami = objet(p.ami);
  await changer({ debut: typeof p.debut === 'string' ? p.debut : new Date().toISOString(), faits: [...new Set(jours)].sort((a, b) => a - b), journal, dates,
    chutes: (Array.isArray(p.chutes) ? p.chutes : []).filter((x) => typeof x === 'string').slice(0, 500), lus: (Array.isArray(p.lus) ? p.lus : []).filter((x) => PREALABLES.includes(x)),
    ami: { nom: String(ami.nom || '').slice(0, 40), tel: String(ami.tel || '').slice(0, 20) } });
  return jours.length;
}

// Réglages d'affichage.
const lire = () => { try { return JSON.parse(localStorage.getItem('debout:reglages')) || {}; } catch { return {}; } };
export const reglages = { theme: 'auto', taille: 1, ...lire() };
export function appliquer(c = {}) {
  Object.assign(reglages, c); try { localStorage.setItem('debout:reglages', JSON.stringify(reglages)); } catch {}
  const sombre = reglages.theme === 'sombre' || (reglages.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = sombre ? 'sombre' : 'clair'; document.documentElement.style.fontSize = 16 * reglages.taille + 'px';
}

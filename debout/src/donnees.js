// Le parcours et les réponses : tout reste sur le téléphone, rien n'est envoyé.
import { get, set, del } from 'idb-keyval';
import { useEffect, useState } from 'preact/hooks';
import index from '../content/index.json';
import V from '../content/voie.json';
import { annotations, reprendreAnnotations, chargerAnnotations, chargerPosition } from './bible/annotations.js';

// Les combats que l'on peut choisir. Pornographie et masturbation suivent la même voie.
export const COMBATS = { porno: { nom: 'La pornographie', voie: 'purete', sans: 'sans pornographie' }, masturbation: { nom: 'La masturbation', voie: 'purete', sans: 'sans masturbation' }, tabac: { nom: 'Le tabac et la chicha', voie: 'tabac', sans: 'sans tabac' }, alcool: { nom: "L'alcool", voie: 'alcool', sans: 'sans alcool' }, drogue: { nom: 'La drogue et les comprimés', voie: 'drogue', sans: 'sans drogue' } };
export const VOIES = { purete: 'la pureté', tabac: 'le tabac', alcool: "l'alcool", drogue: 'la drogue' };
export const combats = (o) => (o.combats?.length ? o.combats : ['porno', 'masturbation']);
export const voies = (o) => [...new Set(combats(o).map((c) => COMBATS[c].voie))];
export const purete = (o) => voies(o)[0] === 'purete';
export const DOCS = [...index.documents, ...V.docs], JOURS = index.jours, CONTACT = index.contact;
export const doc = (id) => DOCS.find((d) => d.id === id);
export const redige = (j, o) => (purete(o) ? JOURS : V.jours).find((x) => x.jour === j);
export const pratique = (j) => V.pratiques[j];
export const PHASES = { 1: "Le sevrage et les fondations", 2: "L'enracinement", 3: 'La consolidation et le service' };
const textes = import.meta.glob('../content/textes/*.json', { import: 'default' });
const voie = import.meta.glob('../content/voie/*.json', { import: 'default' });
export const chargerPurete = (nom) => textes[`../content/textes/${nom}.json`]?.() ?? Promise.reject(new Error('introuvable'));
export const chargerVoie = (nom) => voie[`../content/voie/${nom}.json`]?.() ?? Promise.reject(new Error('introuvable'));
// Un texte de lecture : dans la voie nouvelle s'il y est, sinon dans le parcours de pureté.
export const charger = (nom) => (voie[`../content/voie/${nom}.json`] && !nom.startsWith('jour-') ? chargerVoie(nom) : chargerPurete(nom));
export const nomJour = (n) => 'jour-' + String(n).padStart(2, '0');

const VIDE = { debut: null, faits: [], journal: {}, chutes: [], lus: [], dates: {}, ami: { nom: '', tel: '' },
  combats: [], produits: [], alertes: [], soignant: false, bilans: {}, petits: {}, envies: [], raisons: [], plans: [], argent: { semaine: 0, but: '' }, arrets: {} };
const CLE = 'debout:parcours';
let etat = VIDE, relecture = false; const abonnes = new Set();
const poser = (v) => { etat = v; abonnes.forEach((f) => f(v)); };
const changer = (c) => { poser({ ...etat, debut: etat.debut || new Date().toISOString(), ...c }); return relecture ? Promise.resolve() : set(CLE, etat).catch(() => {}); };
// Relecture : parcourir toute l'application sans toucher au vrai parcours. Rien n'est enregistré tant qu'elle dure.
export const enRelecture = () => relecture;
export function relire(l) { relecture = true; poser(l ? { ...VIDE, debut: new Date().toISOString(), combats: l, faits: Array.from({ length: 90 }, (_, i) => i + 1) } : { ...VIDE }); }
export async function quitterRelecture() { let v = VIDE; try { v = { ...VIDE, ...((await get(CLE)) || {}) }; } catch {} relecture = false; poser(v); }
export async function demarrer() { try { poser({ ...VIDE, ...((await get(CLE)) || {}) }); } catch {} await Promise.all([chargerAnnotations(), chargerPosition()]); }
export function useParcours() { const [v, f] = useState(etat); useEffect(() => { f(etat); abonnes.add(f); return () => abonnes.delete(f); }, []); return v; }

const PURETE = ['avant-propos', 'avertissement', 'introduction', 'chapitre-1', 'chapitre-2', 'chapitre-3', 'chapitre-4'];
// Avant le jour 1 : la sécurité d'abord, puis les textes de fond et le bilan de départ.
export const prealables = (o) => { const l = voies(o), s = l.map((x) => 'savoir-' + x); return [...(purete(o) ? [...s, ...PURETE] : ['accueil', ...s, 'comprendre', 'en-christ', 'preparer']), 'bilan']; };
export const titrePrealable = (id) => (id === 'bilan' ? 'Mon bilan de départ' : doc(id).titre);
const jourLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const estLu = (id, o) => o.faits.length > 0 || (id === 'bilan' ? !!o.bilans[0] : o.lus.includes(id));
export const pretes = (o) => prealables(o).every((x) => estLu(x, o));
export const prochainTexte = (o) => prealables(o).find((x) => !estLu(x, o));
export const docOuvert = (id, o) => { const p = prealables(o), i = p.indexOf(id); return i < 0 || p.slice(0, i).every((x) => estLu(x, o)); };
export const jourCourant = (o) => { for (let j = 1; j <= 90; j++) if (!o.faits.includes(j)) return j; return 90; };
export const phaseDe = (j) => (j <= 30 ? 1 : j <= 60 ? 2 : 3);
export const typeJour = (j) => (!pratique(j) ? 'texte' : (j - 31) % 7 === 6 ? 'repos' : 'pratique');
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
export const noterChute = (c = null) => changer({ chutes: [...etat.chutes, c ? { d: new Date().toISOString(), c } : new Date().toISOString()] });
export const dateChute = (x) => (typeof x === 'string' ? x : x.d);
export const garder = (c) => changer(c);
export const noterEnvie = (e) => changer({ envies: [...etat.envies, { d: new Date().toISOString(), ...e }].slice(-1000) });
export const garderBilan = (j, b) => changer({ bilans: { ...etat.bilans, [j]: { d: jourLocal(), ...b } } });
export const garderPetit = (j, n) => changer({ petits: { ...etat.petits, [j]: n } });
export const arreterCombat = (c) => changer({ arrets: { ...etat.arrets, [c]: new Date().toISOString() } });
const minuit = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
// Jours libres : depuis l'arrêt, ou depuis la dernière chute de ce combat.
export function joursLibres(c, o) {
  if (!o.arrets[c]) return null;
  const ds = [o.arrets[c], ...o.chutes.filter((x) => typeof x === 'string' || x.c === c).map(dateChute)].map((x) => +new Date(x));
  return Math.max(0, Math.round((minuit(Date.now()) - minuit(Math.max(...ds))) / 864e5));
}
// Les signes qui demandent un soignant avant d'arrêter.
export const ALERTES = {
  manque: 'Quand je ne bois pas, je tremble, je transpire ou je vomis', matin: 'Je bois dès le matin pour me sentir mieux', beaucoup: "Je bois beaucoup, tous les jours, depuis longtemps",
  voix: "J'ai déjà vu ou entendu des choses qui n'existaient pas", crise: "J'ai déjà eu des convulsions, ou je suis épileptique", enceinte: 'Je suis enceinte', malade: 'Je suis malade du foie, du cœur, ou je prends un traitement', mort: 'Je pense parfois à mourir ou à me faire du mal',
};
export const PRODUITS = { cannabis: 'Le cannabis (chanvre, banga, haschich)', opioide: 'Le tramadol, la codéine ou un autre antidouleur fort', calmant: 'Des comprimés pour dormir ou se calmer (diazépam…)', stimulant: 'La cocaïne, le crack ou les amphétamines', solvant: "La colle, l'essence ou les solvants", autre: 'Un autre produit, ou je ne sais pas' };
export const soignantDAbord = (o) => { const v = voies(o), a = o.alertes, p = v.includes('drogue') ? o.produits : []; return (v.includes('alcool') || v.includes('drogue')) && (a.some((x) => x !== 'mort') || ['opioide', 'calmant', 'autre'].some((x) => p.includes(x)) || (v.includes('alcool') && [0, 1, 2].reduce((s, i) => s + (o.bilans?.[0]?.r?.['alcool.' + i] || 0), 0) >= 10)); };
export const garderAmi = (ami) => changer({ ami });
export async function toutEffacer() { if (relecture) return; poser(VIDE); await Promise.all([CLE, 'debout:annotations', 'debout:lecture'].map((k) => del(k).catch(() => {}))); annotations.valeur = {}; }

// Sauvegarde : un fichier que la personne garde. On sait aussi lire une sauvegarde de Yeshaya (l'ancien parcours).
const fichier = () => new File([JSON.stringify({ format: 'debout-parcours', version: 1, date: new Date().toISOString(), parcours: etat, versets: annotations.valeur })], `debout-${jourLocal()}.json`, { type: 'application/json' });
export function telecharger() {
  const f = fichier(), a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const liste = (v) => (Array.isArray(v) ? v : []), mot = (v, n) => String(typeof v === 'string' ? v : '').slice(0, n), nombre = (v, max) => Math.min(max, Math.max(0, +v || 0)), date = (v) => typeof v === 'string' && !isNaN(new Date(v));
const chute = (x) => (date(x) ? x : date(x?.d) ? { d: x.d, c: COMBATS[x.c] ? x.c : null } : null);
// Les champs de la deuxième version, vérifiés un par un.
const nouveaux = (p) => ({
  combats: liste(p.combats).filter((x) => COMBATS[x]), produits: liste(p.produits).filter((x) => PRODUITS[x]), alertes: liste(p.alertes).filter((x) => ALERTES[x]), soignant: p.soignant === true,
  bilans: Object.fromEntries(Object.entries(objet(p.bilans)).filter(([j]) => [0, 30, 60, 90].includes(+j)).map(([j, b]) => [j, { d: mot(b?.d, 10), notes: liste(b?.notes).slice(0, 5).map((x) => nombre(x, 10)), r: Object.fromEntries(Object.entries(objet(b?.r)).filter(([k]) => /^\w+\.\d$/.test(k)).map(([k, x]) => [k, nombre(x, 4)])) }])),
  petits: Object.fromEntries(Object.entries(objet(p.petits)).filter(([j]) => +j >= 1 && +j <= 90).map(([j, n]) => [j, liste(n).slice(0, 5).map((x) => nombre(x, 10))])),
  envies: liste(p.envies).filter((x) => date(x?.d)).slice(-1000).map((x) => ({ d: x.d, c: COMBATS[x.c] ? x.c : null, force: nombre(x.force, 10), emotion: mot(x.emotion, 30), lieu: mot(x.lieu, 30), note: mot(x.note, 500), chute: x.chute === true })),
  raisons: liste(p.raisons).filter((x) => typeof x === 'string').slice(0, 30).map((x) => x.slice(0, 200)), plans: liste(p.plans).slice(0, 30).map((x) => ({ si: mot(x?.si, 200), alors: mot(x?.alors, 200) })),
  argent: { semaine: nombre(p.argent?.semaine, 1e9), but: mot(p.argent?.but, 100) }, arrets: Object.fromEntries(Object.entries(objet(p.arrets)).filter(([c, d]) => COMBATS[c] && date(d))),
});
export async function reprendre(f) {
  if (relecture) await quitterRelecture();
  let s; try { s = JSON.parse(await f.text()); } catch { throw new Error("Ce fichier n'est pas une sauvegarde."); }
  const p = s?.format === 'debout-parcours' ? s.parcours : s?.format === 'yeshaya-sauvegarde' ? s.donnees?.orizon : null;
  if (!p || typeof p !== 'object') throw new Error("Ce fichier ne contient pas de parcours de 90 jours.");
  const jours = (Array.isArray(p.faits) ? p.faits : []).filter((j) => Number.isInteger(j) && j >= 1 && j <= 90);
  const journal = {};
  for (const [j, r] of Object.entries(objet(p.journal))) if (+j >= 1 && +j <= 90) journal[+j] = Object.fromEntries(Object.entries(objet(r)).filter(([k, v]) => /^\d{1,3}$/.test(k) && typeof v === 'string').map(([k, v]) => [k, v.slice(0, 4000)]));
  const dates = Object.fromEntries(Object.entries(objet(p.dates)).filter(([j, d]) => +j >= 1 && +j <= 90 && /^\d{4}-\d\d-\d\d$/.test(d)));
  const ami = objet(p.ami);
  await changer({ debut: typeof p.debut === 'string' ? p.debut : new Date().toISOString(), faits: [...new Set(jours)].sort((a, b) => a - b), journal, dates,
    chutes: liste(p.chutes).map(chute).filter(Boolean).slice(0, 500), lus: liste(p.lus).filter((x) => doc(x)), ...nouveaux(p),
    ami: { nom: String(ami.nom || '').slice(0, 40), tel: String(ami.tel || '').slice(0, 20) } });
  if (s.format === 'debout-parcours') await reprendreAnnotations(s.versets);
  return jours.length;
}

// Réglages d'affichage.
const lire = () => { try { return JSON.parse(localStorage.getItem('debout:reglages')) || {}; } catch { return {}; } };
export const reglages = { theme: 'auto', taille: 1, version: 'LSG', ...lire() };
export function appliquer(c = {}) {
  Object.assign(reglages, c); try { localStorage.setItem('debout:reglages', JSON.stringify(reglages)); } catch {}
  const sombre = reglages.theme === 'sombre' || (reglages.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = sombre ? 'sombre' : 'clair'; document.documentElement.style.fontSize = 16 * reglages.taille + 'px';
}

// Accès au texte de la Bible : cache mémoire -> Cache Storage (hors ligne) -> réseau.
import { LIVRES, PAR_CODE } from './references.js';
import { signal } from '../outils/signal.js';
import { PAR_ID } from './versions.js';

export const CACHE_BIBLE = 'yeshaya-bible';          // partagé avec le service worker (vite.config.js)
const memoire = new Map();
const url = (code, version = 'LSG') => '/bible/' + (PAR_ID[version]?.dossier || '') + PAR_CODE[code].fichier;
const urlChapitre = (code, c) => '/bible/ch/' + PAR_CODE[code].fichier.replace('.json', '/') + c + '.json';   // écrits à la construction (vite.config.js)

// Un réseau faible coupe souvent. On n'attend pas une réponse qui ne vient plus (9 s sans rien recevoir) : on redemande, trois fois au plus.
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function demander(u) {
  let erreur;
  for (let n = 0; n < 3; n++) {
    if (n) await pause(500 * n);
    const arret = new AbortController(); let t = 0;
    const veiller = () => { clearTimeout(t); t = setTimeout(() => arret.abort(), 9000); };
    try {
      veiller();
      const rep = await fetch(u, { signal: arret.signal });
      if (!rep.ok || /html/.test(rep.headers.get('content-type') || '')) throw Object.assign(new Error('Fichier absent'), { absent: true });
      if (!rep.body?.getReader) return await rep.text();
      const lecteur = rep.body.getReader(), morceaux = [];
      for (;;) { veiller(); const { done, value } = await lecteur.read(); if (done) break; morceaux.push(value); }
      return await new Blob(morceaux).text();
    } catch (e) { erreur = e; if (e.absent || navigator.onLine === false) break; } finally { clearTimeout(t); }
  }
  throw erreur;
}
const ouvrirCache = () => caches.open(CACHE_BIBLE).catch(() => null);
const garder = (cache, u, texte) => cache?.put(u, new Response(texte, { headers: { 'content-type': 'application/json' } }));
async function lireFichier(u) {
  const cache = await ouvrirCache(), rep = await cache?.match(u).catch(() => null);
  if (rep) { try { return await rep.json(); } catch { cache.delete(u); } }   // copie abîmée : on la redemande
  const texte = await demander(u), donnees = JSON.parse(texte);
  garder(cache, u, texte)?.catch(() => {});
  return donnees;
}
function partagee(cle, faire) {
  if (memoire.has(cle)) return memoire.get(cle);
  const promesse = faire(); memoire.set(cle, promesse); promesse.catch(() => memoire.delete(cle));
  return promesse;
}

// `version` : « LSG » par défaut (les citations de l'application sont toujours en Louis Segond) ; la lecture passe la version choisie.
const arrives = new Set();   // les livres déjà lus en entier
export function chargerLivre(code, version = 'LSG') {
  const cle = version + '/' + code;
  return partagee(cle, () => lireFichier(url(code, version)).then((l) => { arrives.add(cle); return l; }));
}

// Un seul chapitre (quelques Ko) : sur un réseau lent, le passage choisi s'ouvre tout de suite. Le livre entier vient ensuite, pour la suite et pour lire sans internet.
export async function chargerChapitre(code, c, version = 'LSG') {
  const entier = async () => (await chargerLivre(code, version)).chapitres[c - 1] || [];
  if (version !== 'LSG' || arrives.has('LSG/' + code) || await (await ouvrirCache())?.match(url(code)).catch(() => null)) return entier();
  try {
    const versets = await partagee(`LSG/${code}.${c}`, () => lireFichier(urlChapitre(code, c)));
    setTimeout(() => chargerLivre(code).catch(() => {}), 1200);
    return versets;
  } catch (e) { if (e.absent) return entier(); throw e; }
}

export async function texteVerset(code, c, v) {
  return (await chargerChapitre(code, c))[v - 1] ?? null;
}

// Texte d'une référence (avec plage éventuelle) : [{v, texte}]
export async function textePassage({ code, c, v, fin }) {
  const ch = await chargerChapitre(code, c);
  const de = v || 1, a = fin || v || ch.length;
  const r = []; for (let n = de; n <= a; n++) if (ch[n - 1]) r.push({ v: n, texte: ch[n - 1] });
  return r;
}

// ===== Téléchargement complet pour l'usage hors ligne =====
export const etatTelechargement = signal({ statut: 'inconnu', fait: 0, total: LIVRES.length });

export async function verifierHorsLigne() {
  try {
    const cache = await caches.open(CACHE_BIBLE);
    const presents = await Promise.all(LIVRES.map((l) => cache.match(url(l.code)).then(Boolean)));
    const fait = presents.filter(Boolean).length;
    etatTelechargement.valeur = { statut: fait === LIVRES.length ? 'complet' : 'partiel', fait, total: LIVRES.length };
  } catch { etatTelechargement.valeur = { statut: 'indisponible', fait: 0, total: LIVRES.length }; }
  return etatTelechargement.valeur;
}

// ===== Versions : téléchargement de chacune pour la lire hors ligne =====
export const etatsVersions = signal({});      // { DBY: { statut: 'complet' | 'partiel' | 'en-cours' | 'erreur', fait, total } }
const poser = (v, e) => { etatsVersions.valeur = { ...etatsVersions.valeur, [v]: { total: LIVRES.length, ...e } }; };
export async function verifierVersion(version) {
  try {
    const cache = await caches.open(CACHE_BIBLE);
    const fait = (await Promise.all(LIVRES.map((l) => cache.match(url(l.code, version)).then(Boolean)))).filter(Boolean).length;
    poser(version, { statut: fait === LIVRES.length ? 'complet' : fait ? 'partiel' : 'absent', fait });
  } catch { poser(version, { statut: 'indisponible', fait: 0 }); }
}
// Un téléchargement voulu par la personne et coupé par le réseau reprend tout seul, là où il s'est arrêté.
const CLE_VOULUE = 'yeshaya:bible-a-finir';
const vouloir = (v) => { try { v ? localStorage.setItem(CLE_VOULUE, v) : localStorage.removeItem(CLE_VOULUE); } catch { /* sans importance */ } };
export function reprendreTelechargement() {
  let v = null; try { v = localStorage.getItem(CLE_VOULUE); } catch { /* sans importance */ }
  if (v && PAR_ID[v] && navigator.onLine !== false && etatsVersions.valeur[v]?.statut !== 'en-cours') telechargerVersion(v);
}
addEventListener('online', () => setTimeout(reprendreTelechargement, 1500));

// Un livre à la fois : doux pour un réseau lent. « premier » : le livre que la personne attend.
async function toutPrendre(version, premier, noter) {
  const cache = await caches.open(CACHE_BIBLE); let fait = 0;
  noter({ statut: 'en-cours', fait });
  try {
    for (const l of [...LIVRES].sort((a, b) => (b.code === premier) - (a.code === premier))) {
      const u = url(l.code, version);
      if (!(await cache.match(u))) await garder(cache, u, await demander(u));
      fait++; noter({ statut: 'en-cours', fait });
    }
    noter({ statut: 'complet', fait }); return true;
  } catch { noter({ statut: 'erreur', fait }); return false; }
}
export async function telechargerVersion(version, premier) {
  vouloir(version);
  if (await toutPrendre(version, premier, (e) => poser(version, e))) vouloir(null);
}
export const telechargerBible = () => toutPrendre('LSG', null, (e) => { etatTelechargement.valeur = { total: LIVRES.length, ...e }; });

// ===== Recherche par mot (Web Worker) =====
let worker = null, compteur = 0;
const attentes = new Map();
export function chercherMot(q, limite = 300, champ = null, codes = null) {
  if (!worker) {
    worker = new Worker(new URL('./recherche.worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = (e) => { const f = attentes.get(e.data.id); if (f) { attentes.delete(e.data.id); f(e.data); } };
  }
  const id = ++compteur;
  return new Promise((ok) => { attentes.set(id, ok); worker.postMessage({ id, q, limite, champ, codes }); });
}

// « Tout rendre disponible sans internet » : télécharge toutes les illustrations (le service worker les garde).
// Les textes de l'application sont déjà gardés automatiquement ; la Bible a son propre téléchargement.
import { signal } from './signal.js';
export const etatImages = signal({ statut: 'inconnu', fait: 0, total: 0 });
const CACHE = 'yeshaya-images';
const estHtml = (r) => (r.headers.get('content-type') || '').includes('text/html');
// Retire les fausses images déjà gardées (une page web enregistrée à la place), pour qu'elles soient redemandées.
export async function nettoyerImages() {
  try {
    if (!('caches' in window)) return;
    const c = await caches.open(CACHE);
    for (const q of await c.keys()) { const r = await c.match(q); if (r && estHtml(r)) await c.delete(q); }
  } catch { /* stockage bloqué */ }
}
// Une image qui n'arrive pas est redemandée après 2, 6 puis 15 secondes, et au retour du réseau.
export function reessayerImages() {
  const vus = new WeakMap(), ratees = new Set();
  const encore = async (i) => {
    if (!i.isConnected) { ratees.delete(i); return; }
    const u = i.getAttribute('src'); if (!u) return;
    try { const c = await caches.open(CACHE), r = await c.match(u); if (r && estHtml(r)) await c.delete(u); } catch { /* sans cache */ }
    if (i.isConnected && i.getAttribute('src') === u) { i.removeAttribute('src'); i.setAttribute('src', u); }
  };
  document.addEventListener('error', (e) => {
    const i = e.target; if (!(i instanceof HTMLImageElement) || !(i.getAttribute('src') || '').startsWith('/')) return;
    const u = i.getAttribute('src'), v = vus.get(i), n = v?.u === u ? v.n : 0; vus.set(i, { u, n: n + 1 }); ratees.add(i);
    if (n < 3) setTimeout(() => encore(i), [2000, 6000, 15000][n]);
  }, true);
  document.addEventListener('load', (e) => { if (e.target instanceof HTMLImageElement) ratees.delete(e.target); }, true);
  addEventListener('online', () => { for (const i of [...ratees]) { vus.delete(i); encore(i); } });
}
export async function verifierImages() {
  try {
    const liste = await (await fetch('/liste-assets.json')).json();
    const c = await caches.open(CACHE); const cles = new Set((await c.keys()).map((r) => new URL(r.url).pathname));
    const fait = liste.filter((u) => cles.has(u)).length;
    etatImages.valeur = { statut: fait >= liste.length ? 'complet' : 'partiel', fait, total: liste.length };
  } catch { etatImages.valeur = { statut: 'inconnu', fait: 0, total: 0 }; }
}
export async function telechargerImages() {
  const liste = await (await fetch('/liste-assets.json')).json();
  const c = await caches.open(CACHE); const cles = new Set((await c.keys()).map((r) => new URL(r.url).pathname));
  let fait = liste.filter((u) => cles.has(u)).length;
  etatImages.valeur = { statut: 'encours', fait, total: liste.length };
  for (const u of liste) {
    if (cles.has(u)) continue;
    try { const r = await fetch(u); if (r.ok && !estHtml(r)) await c.put(u, r); } catch {}
    fait++; if (fait % 5 === 0 || fait === liste.length) etatImages.valeur = { statut: 'encours', fait, total: liste.length };
  }
  await verifierImages();
}

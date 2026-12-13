// Témoignages et annonces publiés depuis l'espace administrateur (vidéos YouTube, audios, photos, textes).
// L'app lit /api/publications, garde une copie sur le téléphone, et la montre sans réseau.
import { signal } from '../outils/signal.js';

const CLE = 'yeshaya:publications';
const lire = () => { try { return JSON.parse(localStorage.getItem(CLE) || '[]'); } catch { return []; } };
export const publications = signal(lire());
export const etatPublications = signal({ charge: false, erreur: false });
let dernier = 0;

export async function chargerPublications(force = false) {
  if (!force && Date.now() - dernier < 60000) return;
  dernier = Date.now();
  etatPublications.valeur = { charge: true, erreur: false };
  try {
    const r = await fetch('/api/publications', { signal: AbortSignal.timeout?.(10000) });
    const d = await r.json();
    if (!r.ok || !d.ok) throw new Error();
    publications.valeur = d.publications || [];
    try { localStorage.setItem(CLE, JSON.stringify(publications.valeur)); } catch {}
    etatPublications.valeur = { charge: false, erreur: false };
  } catch { dernier = 0; etatPublications.valeur = { charge: false, erreur: true }; }
}

export const urlMedia = (id) => window.__essaiMedia?.[id] || '/api/media/' + id;
export const miniatureYouTube = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
export const GENRES = { temoignage: { titre: 'Témoignages', un: 'Témoignage', route: 'temoignages', icone: 'radio' }, annonce: { titre: 'Annonces', un: 'Annonce', route: 'annonces', icone: 'annonce' } };

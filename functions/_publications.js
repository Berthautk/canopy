// Publications de l'administrateur : témoignages et annonces (texte, photos, audio, vidéo YouTube).
// Tout est dans la même base D1 (« DB ») que les statistiques : aucune autre liaison, offre gratuite.
// Vidéos : seul l'identifiant YouTube est gardé (la vidéo reste sur YouTube, même « non répertoriée »).
// Photos : compressées sur le téléphone (< 300 Ko). Audios : découpés en morceaux de 512 Ko.

export const SCHEMAS = [
  `CREATE TABLE IF NOT EXISTS publications (id INTEGER PRIMARY KEY AUTOINCREMENT, genre TEXT NOT NULL, titre TEXT NOT NULL,
    sous_titre TEXT NOT NULL DEFAULT '', texte TEXT NOT NULL DEFAULT '', video TEXT NOT NULL DEFAULT '', audio TEXT NOT NULL DEFAULT '',
    images TEXT NOT NULL DEFAULT '[]', lien TEXT NOT NULL DEFAULT '', lien_texte TEXT NOT NULL DEFAULT '', fin TEXT NOT NULL DEFAULT '',
    statut TEXT NOT NULL DEFAULT 'brouillon', epingle INTEGER NOT NULL DEFAULT 0, cree TEXT NOT NULL, modifie TEXT NOT NULL, publie_le TEXT NOT NULL DEFAULT '')`,
  `CREATE TABLE IF NOT EXISTS medias (id TEXT PRIMARY KEY, type TEXT NOT NULL, taille INTEGER NOT NULL, morceaux INTEGER NOT NULL,
    complet INTEGER NOT NULL DEFAULT 0, cree TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS media_morceaux (id TEXT NOT NULL, n INTEGER NOT NULL, donnees BLOB NOT NULL, PRIMARY KEY (id, n))`,
];
// L'aperçu montre les annonces et les témoignages en ligne : une simple lecture publique (GET, sans mot de passe). Il ne peut rien y écrire.
const EN_LIGNE = 'https://yeshaya.pages.dev';
export const estApercu = (request) => new URL(request.url).hostname.endsWith('.yeshaya.pages.dev');
export async function lireEnLigne(request) {
  const u = new URL(request.url), range = request.headers.get('range');
  const r = await fetch(EN_LIGNE + u.pathname, { headers: range ? { range } : {} });
  const h = new Headers(); for (const k of ['content-type', 'content-length', 'content-range', 'accept-ranges', 'cache-control', 'x-content-type-options']) if (r.headers.get(k)) h.set(k, r.headers.get(k));
  return new Response(r.body, { status: r.status, headers: h });
}
export async function preparer(db) { await db.batch(SCHEMAS.map((s) => db.prepare(s))); }

export const GENRES = ['temoignage', 'annonce'];
export const MORCEAU = 512 * 1024;            // octets par ligne : petits morceaux, pour rester dans le temps de calcul gratuit (D1 refuse au-delà de 2 Mo)
export const MAX_IMAGE = 400 * 1024;
export const MAX_AUDIO = 12 * 1024 * 1024;       // 12 Mo : une note vocale WhatsApp de 10 min pèse environ 1 Mo
export const BUDGET_MEDIAS = 350 * 1024 * 1024;  // la base gratuite fait 500 Mo en tout : on garde de la marge
export const TYPES_IMAGE = ['image/jpeg', 'image/png', 'image/webp'];
export const TYPES_AUDIO = ['audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/ogg', 'audio/opus', 'audio/webm', 'audio/wav', 'audio/x-wav', 'audio/amr', 'audio/3gpp'];

const OK = (valeur) => ({ ok: true, valeur });
const NON = (erreur) => ({ ok: false, erreur });

// Texte saisi : aucune balise HTML n'est gardée (repris de Vainqueur). Mise en forme : ligne vide, **gras**.
export function texte(v, { max = 8000, requis = false, nom = 'Ce champ' } = {}) {
  if (v == null) v = '';
  if (typeof v !== 'string') return NON(`${nom} doit être un texte.`);
  const s = v.replace(/\r\n?/g, '\n')
    .replace(/<\s*(script|style|iframe|object|embed|svg|math)[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\/?[a-z!][^>]*>/gi, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (requis && !s) return NON(`${nom} est obligatoire.`);
  if (s.length > max) return NON(`${nom} est trop long (${s.length} caractères, ${max} au maximum).`);
  return OK(s);
}

export function lienHttps(v, nom = 'Le lien') {
  const s = String(v || '').trim();
  if (!s) return OK('');
  let u; try { u = new URL(s); } catch { return NON(`${nom} n'est pas une adresse valide.`); }
  if (u.protocol !== 'https:') return NON(`${nom} doit commencer par https://`);
  if (u.username || u.password) return NON(`${nom} ne doit pas contenir d'identifiants.`);
  return OK(u.href);
}

// YouTube (repris de Vainqueur et DCCI) : youtu.be, watch?v=, shorts, embed, live, m., music., nocookie, identifiant seul.
const HOTES_YT = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be', 'www.youtube-nocookie.com', 'youtube-nocookie.com']);
export function youtube(v) {
  const s = String(v || '').trim();
  if (!s) return OK('');
  if (/^[\w-]{11}$/.test(s)) return OK(s);
  let u; try { u = new URL(s.startsWith('http') ? s : 'https://' + s); } catch { return NON('Lien YouTube non reconnu.'); }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return NON('Lien YouTube non reconnu.');
  if (!HOTES_YT.has(u.hostname.toLowerCase())) return NON('Seuls les liens YouTube sont acceptés pour la vidéo.');
  let id = '';
  if (u.hostname === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
  else if (u.searchParams.get('v')) id = u.searchParams.get('v');
  else { const m = u.pathname.match(/^\/(?:shorts|embed|live|v)\/([\w-]{11})/); if (m) id = m[1]; }
  return /^[\w-]{11}$/.test(id) ? OK(id) : NON('Lien YouTube non reconnu.');
}

export const ID_MEDIA = /^[a-z0-9]{20}$/;
export function nouvelId() {
  const a = crypto.getRandomValues(new Uint8Array(20));
  return [...a].map((x) => 'abcdefghijklmnopqrstuvwxyz0123456789'[x % 36]).join('');
}

// Une publication telle que l'application la reçoit (rien d'interne).
export function publique(p) {
  let images = []; try { images = JSON.parse(p.images || '[]'); } catch {}
  return { id: p.id, genre: p.genre, titre: p.titre, sous_titre: p.sous_titre, texte: p.texte, video: p.video, audio: p.audio, images,
    lien: p.lien, lien_texte: p.lien_texte, fin: p.fin, epingle: !!p.epingle, date: p.publie_le || p.cree };
}

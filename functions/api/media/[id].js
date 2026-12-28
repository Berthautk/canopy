import { ID_MEDIA, MORCEAU, estApercu, lireEnLigne } from '../../_publications.js';

// Lecture d'une photo ou d'un audio publié. Les requêtes partielles (Range) sont servies :
// le lecteur audio des téléphones (surtout iPhone) en a besoin pour démarrer et avancer dans l'audio.
// L'identifiant est tiré au hasard (20 caractères) et le contenu ne change jamais : copie gardée un an.
const PAR_REPONSE = MORCEAU;   // chaque réponse partielle renvoie au plus 512 Ko : le lecteur redemande la suite (temps de calcul gratuit limité)

export async function onRequestGet({ request, env, params }) {
  const id = String(params.id || '').replace(/\.[a-z0-9]{2,4}$/i, '');
  if (ID_MEDIA.test(id) && estApercu(request)) return lireEnLigne(request);
  if (!ID_MEDIA.test(id) || !env.DB) return new Response('Introuvable', { status: 404 });
  let m;
  try { m = await env.DB.prepare('SELECT type, taille, morceaux FROM medias WHERE id = ? AND complet = 1').bind(id).first(); } catch { m = null; }
  if (!m) return new Response('Introuvable', { status: 404 });
  const entetes = { 'content-type': m.type, 'accept-ranges': 'bytes', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' };
  let debut = 0, fin = m.taille - 1, partiel = false;
  const r = (request.headers.get('range') || '').match(/^bytes=(\d*)-(\d*)$/);
  if (r && (r[1] || r[2])) {
    partiel = true;
    if (r[1]) { debut = +r[1]; fin = Math.min(r[2] ? +r[2] : m.taille - 1, m.taille - 1, debut + PAR_REPONSE - 1); }
    else { debut = Math.max(0, m.taille - +r[2]); fin = Math.min(fin, debut + PAR_REPONSE - 1); }
    if (debut > fin || debut >= m.taille) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${m.taille}` } });
  }
  const a = Math.floor(debut / MORCEAU), b = Math.floor(fin / MORCEAU);
  const { results } = await env.DB.prepare('SELECT n, donnees FROM media_morceaux WHERE id = ? AND n BETWEEN ? AND ? ORDER BY n').bind(id, a, b).all();
  if (results.length !== b - a + 1) return new Response('Introuvable', { status: 404 });
  const sortie = new Uint8Array(fin - debut + 1);
  let pos = 0;
  for (const l of results) {
    const o = new Uint8Array(l.donnees);   // D1 rend un BLOB en tableau ou en ArrayBuffer selon la version
    const depart = l.n * MORCEAU;
    const de = Math.max(debut, depart) - depart, a2 = Math.min(fin, depart + o.length - 1) - depart;
    sortie.set(o.subarray(de, a2 + 1), pos); pos += a2 - de + 1;
  }
  if (request.method === 'HEAD') return new Response(null, { headers: { ...entetes, 'content-length': String(m.taille) } });
  if (partiel) return new Response(sortie, { status: 206, headers: { ...entetes, 'content-range': `bytes ${debut}-${fin}/${m.taille}`, 'content-length': String(sortie.length) } });
  return new Response(sortie, { headers: { ...entetes, 'content-length': String(sortie.length) } });
}

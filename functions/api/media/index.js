import { json, memeOrigine } from '../../_stats.js';
import { refusAdmin } from '../priere.js';
import { preparer, nouvelId, ID_MEDIA, MORCEAU, MAX_IMAGE, MAX_AUDIO, BUDGET_MEDIAS, TYPES_IMAGE, TYPES_AUDIO } from '../../_publications.js';

// Envoi d'une photo ou d'un audio par l'administrateur, en deux temps :
// 1. POST ?type=…&taille=… : on réserve la place ; la réponse donne l'identifiant et la taille des morceaux.
// 2. PUT ?id=…&n=0, 1, 2… : chaque morceau, en octets bruts. Le fichier n'est visible qu'une fois complet.
export async function onRequestPost({ request, env }) {
  if (!memeOrigine(request)) return json({ ok: false }, 403);
  if (!env.DB) return json({ ok: false, erreur: 'base non configurée' }, 503);
  const refus = await refusAdmin(request, env); if (refus) return refus;
  await preparer(env.DB);
  const u = new URL(request.url);
  const type = (u.searchParams.get('type') || '').toLowerCase().split(';')[0], taille = parseInt(u.searchParams.get('taille'), 10);
  const image = TYPES_IMAGE.includes(type), audio = TYPES_AUDIO.includes(type);
  if (!image && !audio) return json({ ok: false, erreur: 'Format refusé. Photos : JPEG, PNG ou WebP. Audios : MP3, M4A, OGG, OPUS, AAC, WAV, AMR.' }, 400);
  if (!(taille > 0)) return json({ ok: false, erreur: 'Fichier vide.' }, 400);
  if (image && taille > MAX_IMAGE) return json({ ok: false, erreur: 'Photo trop lourde après réduction.' }, 400);
  if (audio && taille > MAX_AUDIO) return json({ ok: false, erreur: `Audio trop lourd (${(taille / 1048576).toFixed(1)} Mo, 12 Mo au maximum). Pour un long témoignage, mets-le sur YouTube et colle le lien.` }, 400);
  const place = await env.DB.prepare('SELECT COALESCE(SUM(taille), 0) AS o FROM medias').first();
  if (place.o + taille > BUDGET_MEDIAS) return json({ ok: false, erreur: 'La place gratuite pour les photos et audios est presque pleine. Supprime d\'anciennes publications, ou passe par YouTube.' }, 507);
  const id = nouvelId();
  await env.DB.prepare('INSERT INTO medias (id, type, taille, morceaux, complet, cree) VALUES (?, ?, ?, ?, 0, ?)')
    .bind(id, type, taille, Math.ceil(taille / MORCEAU), new Date().toISOString()).run();
  return json({ ok: true, id, morceau: MORCEAU });
}

export async function onRequestPut({ request, env }) {
  if (!memeOrigine(request)) return json({ ok: false }, 403);
  if (!env.DB) return json({ ok: false, erreur: 'base non configurée' }, 503);
  const refus = await refusAdmin(request, env); if (refus) return refus;
  const u = new URL(request.url), id = u.searchParams.get('id') || '', n = parseInt(u.searchParams.get('n'), 10);
  if (!ID_MEDIA.test(id) || !Number.isInteger(n) || n < 0) return json({ ok: false }, 400);
  const m = await env.DB.prepare('SELECT type, taille, morceaux, complet FROM medias WHERE id = ?').bind(id).first();
  if (!m) return json({ ok: false, erreur: 'Envoi expiré : choisis le fichier à nouveau.' }, 404);
  if (n >= m.morceaux) return json({ ok: false }, 400);
  const attendu = n < m.morceaux - 1 ? MORCEAU : m.taille - n * MORCEAU;
  const lg = parseInt(request.headers.get('content-length') || '0', 10);
  if (lg && lg !== attendu) return json({ ok: false, erreur: 'Morceau incomplet : réessaie.' }, 400);
  const octets = new Uint8Array(await request.arrayBuffer());
  if (octets.length !== attendu) return json({ ok: false, erreur: 'Morceau incomplet : réessaie.' }, 400);
  if (n === 0 && m.type.startsWith('image/')) {
    const s = octets;
    const vrai = s[0] === 0xff && s[1] === 0xd8 ? 'image/jpeg' : s[0] === 0x89 && s[1] === 0x50 ? 'image/png'
      : (String.fromCharCode(...s.slice(0, 4)) === 'RIFF' && String.fromCharCode(...s.slice(8, 12)) === 'WEBP') ? 'image/webp' : '';
    if (vrai !== m.type) return json({ ok: false, erreur: 'Ce fichier n\'est pas une photo.' }, 400);
  }
  await env.DB.prepare('INSERT INTO media_morceaux (id, n, donnees) VALUES (?, ?, ?) ON CONFLICT (id, n) DO UPDATE SET donnees = excluded.donnees').bind(id, n, octets).run();
  const { k } = await env.DB.prepare('SELECT COUNT(*) AS k FROM media_morceaux WHERE id = ?').bind(id).first();
  const complet = k === m.morceaux;
  if (complet && !m.complet) await env.DB.prepare('UPDATE medias SET complet = 1 WHERE id = ?').bind(id).run();
  return json({ ok: true, complet });
}

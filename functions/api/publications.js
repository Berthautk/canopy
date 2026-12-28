import { json, memeOrigine, corpsJson } from '../_stats.js';
import { refusAdmin } from './priere.js';
import { estApercu, lireEnLigne, preparer, GENRES, texte, lienHttps, youtube, ID_MEDIA, publique, BUDGET_MEDIAS } from '../_publications.js';

// GET : l'application lit les publications publiées (copie gardée 1 minute).
// GET ?tout=1 avec le mot de passe : l'administrateur voit aussi les brouillons et la place utilisée.
export async function onRequestGet({ request, env }) {
  if (estApercu(request) && !new URL(request.url).searchParams.has('tout')) return lireEnLigne(request);
  if (!env.DB) return json({ ok: false, erreur: 'base non configurée' }, 503);
  const u = new URL(request.url);
  await preparer(env.DB);
  if (u.searchParams.get('tout') === '1') {
    const refus = await refusAdmin(request, env); if (refus) return refus;
    await nettoyer(env.DB);
    const { results } = await env.DB.prepare('SELECT * FROM publications ORDER BY epingle DESC, COALESCE(NULLIF(publie_le, \'\'), cree) DESC LIMIT 500').all();
    const place = await env.DB.prepare('SELECT COALESCE(SUM(taille), 0) AS o, COUNT(*) AS n FROM medias WHERE complet = 1').first();
    return json({ ok: true, publications: results.map((p) => ({ ...publique(p), statut: p.statut, cree: p.cree, modifie: p.modifie })), place: { octets: place.o, medias: place.n, budget: BUDGET_MEDIAS } });
  }
  // Visible : publié, dont l'heure de début est passée, et dont l'heure de fin n'est pas arrivée (une fin sans heure vaut « jusqu'à la fin du jour »).
  const maintenant = new Date().toISOString(), jour = maintenant.slice(0, 10);
  const { results } = await env.DB.prepare("SELECT * FROM publications WHERE statut = 'publie' AND (publie_le = '' OR publie_le <= ?) AND (fin = '' OR fin >= ? OR (length(fin) = 10 AND fin >= ?)) ORDER BY epingle DESC, publie_le DESC LIMIT 200").bind(maintenant, maintenant, jour).all();
  return new Response(JSON.stringify({ ok: true, publications: results.map(publique) }), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=60', 'x-content-type-options': 'nosniff' } });
}

// POST : créer ou modifier une publication (corps JSON ; id présent = modification).
export async function onRequestPost({ request, env }) {
  if (!memeOrigine(request)) return json({ ok: false }, 403);
  if (!env.DB) return json({ ok: false, erreur: 'base non configurée' }, 503);
  const refus = await refusAdmin(request, env); if (refus) return refus;
  const c = await corpsJson(request, 40000);
  if (!c || c === 'trop-long') return json({ ok: false, erreur: 'Envoi illisible.' }, 400);
  await preparer(env.DB);
  const erreurs = [];
  const prendre = (r, champ) => { if (!r.ok) { erreurs.push(r.erreur); return ''; } return r.valeur; };
  const genre = GENRES.includes(c.genre) ? c.genre : (erreurs.push('Choisis Témoignage ou Annonce.'), '');
  const titre = prendre(texte(c.titre, { max: 160, requis: true, nom: 'Le titre' }));
  const sous_titre = prendre(texte(c.sous_titre, { max: 160, nom: 'La ligne sous le titre' }));
  const corps = prendre(texte(c.texte, { max: 12000, nom: 'Le texte' }));
  const video = prendre(youtube(c.video));
  const lien = prendre(lienHttps(c.lien));
  const lien_texte = prendre(texte(c.lien_texte, { max: 40, nom: 'Le texte du bouton' }));
  const dateOuHeure = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(v || '') && !isNaN(Date.parse(v)) ? new Date(v).toISOString() : '');
  const fin = dateOuHeure(c.fin);
  const debut = /^\d{4}-\d{2}-\d{2}T/.test(c.debut || '') && !isNaN(Date.parse(c.debut)) ? new Date(c.debut).toISOString() : '';
  const audio = typeof c.audio === 'string' && ID_MEDIA.test(c.audio) ? c.audio : '';
  const images = Array.isArray(c.images) ? c.images.filter((x) => typeof x === 'string' && ID_MEDIA.test(x)).slice(0, 6) : [];
  const ids = [...images, ...(audio ? [audio] : [])];
  if (ids.length) {
    const { results } = await env.DB.prepare(`SELECT id FROM medias WHERE complet = 1 AND id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all();
    if (results.length !== new Set(ids).size) erreurs.push('Une photo ou l\'audio n\'a pas fini d\'arriver. Attends la fin de l\'envoi, puis réessaie.');
  }
  if (!erreurs.length && !corps && !video && !audio && !images.length) erreurs.push('Ajoute au moins un texte, une photo, un audio ou une vidéo.');
  if (erreurs.length) return json({ ok: false, erreur: erreurs.join(' ') }, 400);
  const statut = c.statut === 'publie' ? 'publie' : 'brouillon';
  const maintenant = new Date().toISOString();
  const id = Number.isInteger(c.id) ? c.id : null;
  if (id) {
    const ancien = await env.DB.prepare('SELECT publie_le FROM publications WHERE id = ?').bind(id).first();
    if (!ancien) return json({ ok: false, erreur: 'Cette publication n\'existe plus.' }, 404);
    const gardee = ancien.publie_le && ancien.publie_le <= maintenant ? ancien.publie_le : '';
    const publieLe = statut === 'publie' ? (debut || gardee || maintenant) : (debut || ancien.publie_le || '');
    await env.DB.prepare(`UPDATE publications SET genre = ?, titre = ?, sous_titre = ?, texte = ?, video = ?, audio = ?, images = ?, lien = ?, lien_texte = ?, fin = ?,
      statut = ?, modifie = ?, publie_le = ? WHERE id = ?`).bind(genre, titre, sous_titre, corps, video, audio, JSON.stringify(images), lien, lien_texte, fin,
      statut, maintenant, publieLe, id).run();
    return json({ ok: true, id });
  }
  const r = await env.DB.prepare(`INSERT INTO publications (genre, titre, sous_titre, texte, video, audio, images, lien, lien_texte, fin, statut, cree, modifie, publie_le)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(genre, titre, sous_titre, corps, video, audio, JSON.stringify(images), lien, lien_texte, fin,
    statut, maintenant, maintenant, debut || (statut === 'publie' ? maintenant : '')).run();
  return json({ ok: true, id: r.meta?.last_row_id });
}

// PATCH ?id=…&statut=publie|brouillon ou &epingle=1|0 : un seul clic, sans toucher au reste.
export async function onRequestPatch({ request, env }) {
  if (!env.DB) return json({ ok: false, erreur: 'base non configurée' }, 503);
  const refus = await refusAdmin(request, env); if (refus) return refus;
  await preparer(env.DB);
  const u = new URL(request.url), id = parseInt(u.searchParams.get('id'), 10);
  if (!Number.isInteger(id)) return json({ ok: false }, 400);
  const st = u.searchParams.get('statut'), ep = u.searchParams.get('epingle');
  if (st === 'publie' || st === 'brouillon')
    await env.DB.prepare("UPDATE publications SET statut = ?, publie_le = CASE WHEN ? = 'publie' AND publie_le = '' THEN ? ELSE publie_le END WHERE id = ?").bind(st, st, new Date().toISOString(), id).run();
  if (ep === '1' || ep === '0') await env.DB.prepare('UPDATE publications SET epingle = ? WHERE id = ?').bind(+ep, id).run();
  return json({ ok: true });
}

// DELETE ?id=… : supprime la publication et ses photos et audio (s'ils ne servent nulle part ailleurs).
export async function onRequestDelete({ request, env }) {
  if (!env.DB) return json({ ok: false, erreur: 'base non configurée' }, 503);
  const refus = await refusAdmin(request, env); if (refus) return refus;
  await preparer(env.DB);
  const id = parseInt(new URL(request.url).searchParams.get('id'), 10);
  if (!Number.isInteger(id)) return json({ ok: false }, 400);
  await env.DB.prepare('DELETE FROM publications WHERE id = ?').bind(id).run();
  await nettoyer(env.DB, 0);
  return json({ ok: true });
}

// Photos et audios qui ne servent plus : envois inachevés (après 1 jour) et fichiers sans publication (après `delai`).
async function nettoyer(db, delai = 2 * 864e5) {
  const { results: pubs } = await db.prepare('SELECT audio, images FROM publications').all();
  const utilises = new Set();
  for (const p of pubs) { if (p.audio) utilises.add(p.audio); try { for (const i of JSON.parse(p.images || '[]')) utilises.add(i); } catch {} }
  const maintenant = Date.now();
  const { results: medias } = await db.prepare('SELECT id, complet, cree FROM medias').all();
  const aJeter = medias.filter((m) => !utilises.has(m.id) && (Date.parse(m.cree) < maintenant - (m.complet ? delai : 864e5))).map((m) => m.id);
  for (const id of aJeter.slice(0, 50)) await db.batch([db.prepare('DELETE FROM media_morceaux WHERE id = ?').bind(id), db.prepare('DELETE FROM medias WHERE id = ?').bind(id)]);
}

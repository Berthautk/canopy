import { memeTexte, json, memeOrigine, cleAnonyme, tropDEssais, oublierEssais, corpsJson, dejaTrop, compterEchec } from '../_stats.js';
import { ouverte, preparerMessages, nettoyerMessages, cleValide, empreinte, alerter } from '../_messages.js';

// Demandes de prière envoyées volontairement depuis l'application (« Demander la prière »).
const SCHEMA = 'CREATE TABLE IF NOT EXISTS requetes (id INTEGER PRIMARY KEY AUTOINCREMENT, recu TEXT NOT NULL, texte TEXT NOT NULL, prenom TEXT, contact TEXT, repondre INTEGER DEFAULT 0, lu INTEGER DEFAULT 0)';
const coupe = (s, n) => (typeof s === 'string' ? s.trim().slice(0, n) : '');

// Mot de passe de l'administrateur : comparaison en temps constant, et l'appareil est bloqué
// au bout de 10 essais ratés dans l'heure (sinon le mot de passe se devine en parallèle).
export async function refusAdmin(request, env) {
  const frein = await cleAnonyme(request, 'admin');
  // Deux plafonds, sur les ÉCHECS seulement (le va-et-vient normal de l'administrateur ne compte pas) :
  //  - par adresse : 10 mauvais mots de passe par heure et par appareil ;
  //  - global : 200 mauvais mots de passe par heure, toutes adresses confondues (barre la rotation d'adresses).
  if (await dejaTrop(env.DB, frein, 10) || await dejaTrop(env.DB, 'admin:global', 200))
    return json({ ok: false, erreur: 'Trop d\'essais. Réessaie dans une heure.' }, 429);
  const mdp = env.ADMIN_MOT_DE_PASSE;
  const donne = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!mdp || mdp.length < 8 || !memeTexte(donne, mdp)) {
    await compterEchec(env.DB, frein);
    await compterEchec(env.DB, 'admin:global');
    if (!env.SANS_DELAI) await new Promise((r) => setTimeout(r, 800));   // SANS_DELAI : seulement pour les tests, jamais en production
    return json({ ok: false, erreur: 'mot de passe incorrect' }, 401);
  }
  await oublierEssais(env.DB, frein);
  return null;
}

// POST : une personne envoie une demande de prière.
export async function onRequestPost({ request, env, waitUntil }) {
  if (!memeOrigine(request)) return json({ ok: false }, 403);
  if (!env.DB) return json({ ok: false, erreur: 'base non configurée' }, 503);
  const c = await corpsJson(request, 8000);
  if (c === 'trop-long') return json({ ok: false }, 413);
  if (!c) return json({ ok: false }, 400);
  const texte = coupe(c.texte, 3500);
  if (texte.length < 3) return json({ ok: false, erreur: 'message vide' }, 400);
  await env.DB.prepare(SCHEMA).run();
  // La messagerie est ouverte et le téléphone a sa clé : la réponse viendra dans « Mes messages ». Un envoi répété (réseau coupé) n'est gardé qu'une fois.
  const marque = ouverte(env) && cleValide(c.cle) ? await empreinte(c.cle) : '';
  if (marque) {
    await preparerMessages(env.DB);
    if (await env.DB.prepare('SELECT 1 AS n FROM conversations WHERE empreinte = ?').bind(marque).first()) return json({ ok: true, conversation: true });
  }
  // Frein principal : au plus 5 demandes par heure et par appareil, pour qu'une seule personne
  // ne puisse pas saturer la boîte et empêcher les autres d'écrire.
  if (await tropDEssais(env.DB, await cleAnonyme(request, 'priere'), 5)) return json({ ok: false, erreur: 'Tu as déjà envoyé plusieurs demandes. Réessaie dans une heure.' }, 429);
  const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM requetes WHERE recu > ?').bind(new Date(Date.now() - 36e5).toISOString()).first();
  if (n >= 200) return json({ ok: false, erreur: 'trop de demandes, réessayez plus tard' }, 429);
  const maintenant = new Date().toISOString();
  const recu = await env.DB.prepare('INSERT INTO requetes (recu, texte, prenom, contact, repondre) VALUES (?, ?, ?, ?, ?)')
    .bind(maintenant, texte, coupe(c.prenom, 40), coupe(c.contact, 80), c.repondre ? 1 : 0).run();
  // Suppression automatique après 12 mois (engagement de la politique de confidentialité).
  await env.DB.prepare('DELETE FROM requetes WHERE recu < ?').bind(new Date(Date.now() - 365 * 864e5).toISOString()).run();
  if (marque) {
    await env.DB.prepare('INSERT INTO conversations (requete, empreinte, cree) VALUES (?, ?, ?)').bind(recu.meta.last_row_id, marque, maintenant).run();
    await nettoyerMessages(env.DB);
  }
  // Alerte sur le téléphone de l'administrateur (application ntfy) : seulement « il y a du nouveau », jamais le texte du message.
  if (texte.startsWith('[Message] ')) alerter(env, request, 'Nouveau message dans Yeshaya', 'speech_balloon', waitUntil);
  else alerter(env, request, 'Nouvelle demande de prière dans Yeshaya', 'pray', waitUntil);
  return json({ ok: true, ...(marque && { conversation: true }) });
}

// GET : l'administrateur lit les demandes.
export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ ok: false, erreur: 'base non configurée' }, 503);
  const refus = await refusAdmin(request, env); if (refus) return refus;
  await env.DB.prepare(SCHEMA).run();
  const { results } = await env.DB.prepare('SELECT * FROM requetes ORDER BY id DESC LIMIT 300').all();
  return json({ ok: true, requetes: results });
}

// PATCH ?id=…&lu=1 : marquer comme prié ; DELETE ?id=… : supprimer.
export async function onRequestPatch({ request, env }) {
  if (!env.DB) return json({ ok: false, erreur: 'base non configurée' }, 503);
  const refus = await refusAdmin(request, env); if (refus) return refus;
  const u = new URL(request.url), id = parseInt(u.searchParams.get('id'), 10);
  if (!Number.isInteger(id)) return json({ ok: false }, 400);
  await env.DB.prepare('UPDATE requetes SET lu = ? WHERE id = ?').bind(u.searchParams.get('lu') === '0' ? 0 : 1, id).run();
  return json({ ok: true });
}
export async function onRequestDelete({ request, env }) {
  if (!env.DB) return json({ ok: false, erreur: 'base non configurée' }, 503);
  const refus = await refusAdmin(request, env); if (refus) return refus;
  const id = parseInt(new URL(request.url).searchParams.get('id'), 10);
  if (!Number.isInteger(id)) return json({ ok: false }, 400);
  await env.DB.prepare('DELETE FROM requetes WHERE id = ?').bind(id).run();
  if (ouverte(env)) { await preparerMessages(env.DB); await nettoyerMessages(env.DB); }   // la conversation part avec la demande
  return json({ ok: true });
}

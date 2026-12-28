import { json, memeOrigine, cleAnonyme, tropDEssais, corpsJson } from '../_stats.js';
import { refusAdmin } from './priere.js';
import { ouverte, preparerMessages, nettoyerMessages, empreinte, cleValide, jointValide, lireMessage, alerter, ETATS } from '../_messages.js';

const FERME = () => json({ ok: false, ouverte: false }, 503);
const coupe = (s, n) => (typeof s === 'string' ? s.trim().slice(0, n) : '');
const trouver = async (db, cle) => (cleValide(cle) ? db.prepare('SELECT id, requete FROM conversations WHERE empreinte = ?').bind(await empreinte(cle)).first() : null);

// GET : l'application demande si la messagerie est ouverte. GET ?tout=1 avec le mot de passe : l'équipe lit les conversations.
export async function onRequestGet({ request, env }) {
  if (new URL(request.url).searchParams.get('tout') !== '1') return json({ ok: true, ouverte: ouverte(env) });
  if (!ouverte(env)) return FERME();
  const refus = await refusAdmin(request, env); if (refus) return refus;
  await preparerMessages(env.DB);
  const { results: conv } = await env.DB.prepare('SELECT id, requete, etat FROM conversations ORDER BY requete DESC LIMIT 300').all();
  const { results: mess } = await env.DB.prepare('SELECT * FROM messages WHERE conversation IN (SELECT id FROM conversations ORDER BY requete DESC LIMIT 300) ORDER BY id').all();
  const par = {}; for (const c of conv) par[c.requete] = { etat: c.etat, messages: mess.filter((m) => m.conversation === c.id).map(lireMessage) };
  return json({ ok: true, conversations: par });
}

// POST : la personne qui a écrit. La clé est dans le corps de l'envoi, jamais dans l'adresse. Sans la bonne clé, la réponse est la même que si rien n'existait.
export async function onRequestPost({ request, env, waitUntil }) {
  if (!memeOrigine(request)) return json({ ok: false }, 403);
  if (!ouverte(env)) return FERME();
  const c = await corpsJson(request, 12000);
  if (!c || c === 'trop-long') return json({ ok: false }, 400);
  await preparerMessages(env.DB);
  if (c.action === 'lire') {
    const cles = Array.isArray(c.cles) ? c.cles.slice(0, 40) : [];
    const conversations = await Promise.all(cles.map(async (k) => {
      const x = await trouver(env.DB, k); if (!x) return null;
      const { results } = await env.DB.prepare('SELECT * FROM messages WHERE conversation = ? ORDER BY id LIMIT 300').bind(x.id).all();
      return { messages: results.map(lireMessage) };
    }));
    return json({ ok: true, conversations });
  }
  const x = await trouver(env.DB, c.cle);
  if (!x) return json({ ok: false, erreur: "Cette conversation n'existe plus." }, 404);
  if (c.action === 'repondre') {
    const texte = coupe(c.texte, 3000); if (texte.length < 1) return json({ ok: false, erreur: 'message vide' }, 400);
    if (await tropDEssais(env.DB, await cleAnonyme(request, 'messages'), 20)) return json({ ok: false, erreur: 'Tu as déjà envoyé beaucoup de messages. Réessaie dans une heure.' }, 429);
    await env.DB.batch([
      env.DB.prepare("INSERT INTO messages (conversation, de, texte, cree) VALUES (?, 'personne', ?, ?)").bind(x.id, texte, new Date().toISOString()),
      env.DB.prepare("UPDATE conversations SET etat = 'nouveau' WHERE id = ?").bind(x.id)]);
    alerter(env, request, 'Nouveau message dans Yeshaya', 'speech_balloon', waitUntil);
    return json({ ok: true });
  }
  if (c.action === 'effacer') {   // la personne efface tout ce qu'elle a envoyé, et les réponses
    await env.DB.batch([
      env.DB.prepare('DELETE FROM messages WHERE conversation = ?').bind(x.id),
      env.DB.prepare('DELETE FROM requetes WHERE id = ?').bind(x.requete),
      env.DB.prepare('DELETE FROM conversations WHERE id = ?').bind(x.id)]);
    return json({ ok: true });
  }
  return json({ ok: false }, 400);
}

// PUT : l'équipe répond. PATCH : l'équipe change l'état (nouveau, répondu, à suivre).
async function equipe({ request, env }) {
  if (!memeOrigine(request)) return { stop: json({ ok: false }, 403) };
  if (!ouverte(env)) return { stop: FERME() };
  const refus = await refusAdmin(request, env); if (refus) return { stop: refus };
  const c = await corpsJson(request, 12000);
  if (!c || c === 'trop-long' || !Number.isInteger(c.requete)) return { stop: json({ ok: false, erreur: 'Envoi illisible.' }, 400) };
  await preparerMessages(env.DB);
  const x = await env.DB.prepare('SELECT id FROM conversations WHERE requete = ?').bind(c.requete).first();
  return x ? { c, x } : { stop: json({ ok: false, erreur: "Cette personne a écrit avant la messagerie, ou elle a effacé sa conversation. Réponds-lui par le contact qu'elle a laissé." }, 404) };
}
export async function onRequestPut(ctx) {
  const { stop, c, x } = await equipe(ctx); if (stop) return stop;
  const db = ctx.env.DB, texte = coupe(c.texte, 4000), joint = jointValide(c.joint);
  if (joint === null) return json({ ok: false, erreur: 'Ce contenu ne peut pas être joint.' }, 400);
  if (!texte && !joint) return json({ ok: false, erreur: 'Écris ta réponse.' }, 400);
  await db.batch([
    db.prepare("INSERT INTO messages (conversation, de, texte, joint, cree) VALUES (?, 'equipe', ?, ?, ?)").bind(x.id, texte, joint, new Date().toISOString()),
    db.prepare("UPDATE conversations SET etat = 'repondu' WHERE id = ?").bind(x.id)]);
  await nettoyerMessages(db);
  return json({ ok: true });
}
export async function onRequestPatch(ctx) {
  const { stop, c, x } = await equipe(ctx); if (stop) return stop;
  if (!ETATS.includes(c.etat)) return json({ ok: false }, 400);
  await ctx.env.DB.prepare('UPDATE conversations SET etat = ? WHERE id = ?').bind(c.etat, x.id).run();
  return json({ ok: true });
}

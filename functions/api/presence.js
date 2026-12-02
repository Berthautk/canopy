import { json, memeOrigine } from '../_stats.js';

// POST /api/presence : « un téléphone a l'application ouverte en ce moment ».
// Chaque téléphone envoie un battement par minute tant que l'application est ouverte à l'écran.
// Le serveur ne garde qu'un NOMBRE par minute : aucun identifiant, aucune adresse IP, aucun contenu.
// « Personnes connectées en ce moment » = battements reçus pendant la dernière minute.
export const SCHEMA_PRESENCE = 'CREATE TABLE IF NOT EXISTS presence (minute TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)';
const PLAFOND = 5000;          // au plus 5000 battements comptés par minute (un script malveillant ne peut pas gonfler sans limite)
const GARDER_JOURS = 10;

export async function onRequestPost({ request, env }) {
  if (!memeOrigine(request)) return json({ ok: false }, 403);
  if (!env.DB) return json({ ok: false, erreur: 'base non configurée' }, 503);
  const minute = new Date().toISOString().slice(0, 16);                       // AAAA-MM-JJTHH:MM (UTC)
  await env.DB.prepare(SCHEMA_PRESENCE).run();
  await env.DB.prepare('INSERT INTO presence (minute, n) VALUES (?, 1) ON CONFLICT (minute) DO UPDATE SET n = MIN(n + 1, ?)').bind(minute, PLAFOND).run();
  // Ménage de temps en temps : on ne garde que les dix derniers jours.
  if (Math.random() < 0.02) await env.DB.prepare('DELETE FROM presence WHERE minute < ?').bind(new Date(Date.now() - GARDER_JOURS * 864e5).toISOString().slice(0, 16)).run();
  return json({ ok: true });
}

// Chiffres du moment, pour l'espace administrateur.
export async function presenceDuMoment(db, maintenant = new Date()) {
  await db.prepare(SCHEMA_PRESENCE).run();
  const iso = (d) => d.toISOString().slice(0, 16), aujourdhui = maintenant.toISOString().slice(0, 10);
  const il = (min) => iso(new Date(maintenant.getTime() - min * 6e4));
  const un = async (sql, ...a) => (await db.prepare(sql).bind(...a).first()) || {};
  // Connectés en ce moment : le plus fort des deux dernières minutes (un battement par minute et par téléphone).
  const { m } = await un('SELECT MAX(n) AS m FROM presence WHERE minute >= ?', il(2));
  const { pointe } = await un('SELECT MAX(n) AS pointe FROM presence WHERE minute >= ?', aujourdhui);
  const { total } = await un('SELECT SUM(n) AS total FROM presence WHERE minute >= ?', aujourdhui);
  const { results } = await db.prepare('SELECT substr(minute, 12, 2) AS h, SUM(n) AS n, MAX(n) AS pointe FROM presence WHERE minute >= ? GROUP BY h ORDER BY h').bind(aujourdhui).all();
  const { depuis } = await un('SELECT MIN(minute) AS depuis FROM presence');
  return { enLigne: m || 0, pointeAujourdhui: pointe || 0, minutesAujourdhui: total || 0, parHeure: results || [], depuis: depuis || null, maintenant: maintenant.toISOString() };
}

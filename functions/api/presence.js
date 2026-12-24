import { json, memeOrigine, corpsJson, cleAnonyme, tropDEssais, dejaTrop, compterEchec } from '../_stats.js';

// POST /api/presence : « un téléphone a l'application ouverte en ce moment ».
// Chaque téléphone envoie un battement par minute tant que l'application est ouverte à l'écran.
// Le serveur ne garde qu'un NOMBRE par minute : aucun identifiant, aucune adresse IP, aucun contenu.
// « Personnes connectées en ce moment » = battements reçus pendant la dernière minute.
export const SCHEMA_PRESENCE = 'CREATE TABLE IF NOT EXISTS presence (minute TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)';
const PLAFOND = 5000;          // au plus 5000 battements comptés par minute (un script malveillant ne peut pas gonfler sans limite)
const GARDER_JOURS = 10;

// Personnes uniques : chaque téléphone envoie un identifiant ALÉATOIRE (sans lien avec la personne). Le serveur n'en garde
// qu'une empreinte (SHA-256 coupée) : il peut dire « ce téléphone est revenu », jamais qui est la personne.
export const SCHEMA_APPAREILS = 'CREATE TABLE IF NOT EXISTS appareils (h TEXT PRIMARY KEY, premiere TEXT NOT NULL, derniere TEXT NOT NULL)';
export const SCHEMA_APPAREILS_JOURS = 'CREATE TABLE IF NOT EXISTS appareils_jours (h TEXT NOT NULL, jour TEXT NOT NULL, PRIMARY KEY (h, jour))';
// La journée commence à minuit, heure du Cameroun (UTC+1).
export const jourCameroun = (t = Date.now()) => new Date(t + 36e5).toISOString().slice(0, 10);
const ID = /^[A-Za-z0-9-]{16,64}$/;
async function empreinte(id) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('yeshaya-appareil|' + id));
  return [...new Uint8Array(h)].slice(0, 12).map((x) => x.toString(16).padStart(2, '0')).join('');
}

export async function onRequestPost({ request, env }) {
  if (!memeOrigine(request)) return json({ ok: false }, 403);
  if (!env.DB) return json({ ok: false, erreur: 'base non configurée' }, 503);
  // Frein : au plus 1500 battements par heure et par adresse. Un téléphone en envoie 60 ; même derrière une connexion
  // partagée (un même réseau pour plusieurs personnes), on reste loin de la limite. Cela empêche un script seul d'inonder la base.
  if (await tropDEssais(env.DB, await cleAnonyme(request, 'presence'), 1500)) return json({ ok: false }, 429);
  const corps = request.headers.get('content-type')?.includes('json') ? await corpsJson(request, 500) : null;
  if (corps && typeof corps === 'object' && ID.test(String(corps.id || ''))) {
    const h = await empreinte(String(corps.id)), maintenant = new Date().toISOString();
    await env.DB.batch([env.DB.prepare(SCHEMA_APPAREILS), env.DB.prepare(SCHEMA_APPAREILS_JOURS), env.DB.prepare(SCHEMA_PRESENCE)]);
    const ecr = [env.DB.prepare('INSERT INTO presence (minute, n) VALUES (?, 1) ON CONFLICT (minute) DO UPDATE SET n = MIN(n + 1, ?)').bind(maintenant.slice(0, 16), PLAFOND)];   // courbe heure par heure
    // Un téléphone déjà connu est toujours mis à jour. Un identifiant jamais vu n'est enregistré que si le nombre de NOUVEAUX
    // téléphones de l'heure reste sous un plafond très large (bien au-dessus du trafic réel) : une rotation d'identifiants
    // ne peut donc pas gonfler la base sans fin. Les statistiques vraies ne sont pas touchées (quelques dizaines par mois).
    const connu = await env.DB.prepare('SELECT 1 FROM appareils WHERE h = ?').bind(h).first();
    const accepterNouveau = !connu && !(await dejaTrop(env.DB, 'presence:nouveaux', 5000));
    if (connu) ecr.push(env.DB.prepare('UPDATE appareils SET derniere = ? WHERE h = ?').bind(maintenant, h));
    else if (accepterNouveau) { await compterEchec(env.DB, 'presence:nouveaux'); ecr.push(env.DB.prepare('INSERT OR IGNORE INTO appareils (h, premiere, derniere) VALUES (?, ?, ?)').bind(h, maintenant, maintenant)); }
    if (corps.debut && (connu || accepterNouveau)) ecr.push(env.DB.prepare('INSERT OR IGNORE INTO appareils_jours (h, jour) VALUES (?, ?)').bind(h, jourCameroun()));
    await env.DB.batch(ecr);
    if (Math.random() < 0.02) await env.DB.prepare('DELETE FROM appareils_jours WHERE jour < ?').bind(new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10)).run();
    if (Math.random() < 0.01) await env.DB.prepare('DELETE FROM appareils WHERE derniere < ?').bind(new Date(Date.now() - 400 * 864e5).toISOString()).run();
    return json({ ok: true });
  }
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
  const iso = (d) => d.toISOString().slice(0, 16), aujourdhui = iso(new Date(Date.parse(jourCameroun(maintenant.getTime()) + 'T00:00:00Z') - 36e5));
  const il = (min) => iso(new Date(maintenant.getTime() - min * 6e4));
  const un = async (sql, ...a) => (await db.prepare(sql).bind(...a).first()) || {};
  // Connectés en ce moment : le plus fort des deux dernières minutes (un battement par minute et par téléphone).
  const { m } = await un('SELECT MAX(n) AS m FROM presence WHERE minute >= ?', il(2));
  const { pointe } = await un('SELECT MAX(n) AS pointe FROM presence WHERE minute >= ?', aujourdhui);
  const { total } = await un('SELECT SUM(n) AS total FROM presence WHERE minute >= ?', aujourdhui);
  const { results } = await db.prepare('SELECT substr(minute, 12, 2) AS h, SUM(n) AS n, MAX(n) AS pointe FROM presence WHERE minute >= ? GROUP BY h ORDER BY MIN(minute)').bind(aujourdhui).all();
  const { depuis } = await un('SELECT MIN(minute) AS depuis FROM presence');
  // Personnes uniques (un téléphone = une personne), d'après l'identifiant aléatoire de chaque téléphone.
  await db.batch([db.prepare(SCHEMA_APPAREILS), db.prepare(SCHEMA_APPAREILS_JOURS)]);
  const depuisIso = (ms) => new Date(maintenant.getTime() - ms).toISOString();
  const nb = async (ms) => (await un('SELECT COUNT(*) AS n FROM appareils WHERE derniere >= ?', depuisIso(ms))).n || 0;
  const [ici, h24, j7, j30] = [await nb(3 * 6e4), await nb(864e5), await nb(7 * 864e5), await nb(30 * 864e5)];
  const { tous } = await un('SELECT COUNT(*) AS tous FROM appareils');
  // Visites éclair : téléphones vus un seul moment, moins de 2 minutes en tout. Des curieux, des erreurs, et les tests automatiques d'avant le 24 déc. 2026.
  const ECLAIR = '(julianday(derniere) - julianday(premiere)) * 1440 < 2';
  const eclair = async (ms) => (await un(`SELECT COUNT(*) AS n FROM appareils WHERE derniere >= ? AND ${ECLAIR}`, depuisIso(ms))).n || 0;
  const eclairs = { h24: await eclair(864e5), j7: await eclair(7 * 864e5), j30: await eclair(30 * 864e5), tous: await eclair(400 * 864e5) };
  // Téléphones vus au moins deux jours différents (ils sont revenus), et date du premier téléphone compté.
  const { revenus } = await un('SELECT COUNT(*) AS revenus FROM (SELECT h FROM appareils_jours GROUP BY h HAVING COUNT(*) > 1)');
  const { debutTel } = await un('SELECT MIN(premiere) AS debutTel FROM appareils');
  const { results: parJour } = await db.prepare('SELECT jour, COUNT(*) AS n FROM appareils_jours WHERE jour >= ? GROUP BY jour ORDER BY jour').bind(depuisIso(400 * 864e5).slice(0, 10)).all();
  return { enLigne: ici || m || 0, uniques: { maintenant: ici, h24, j7, j30, tous: tous || 0, revenus: revenus || 0, eclairs }, debutTelephones: debutTel || null, uniquesParJour: parJour || [], pointeAujourdhui: pointe || 0, minutesAujourdhui: total || 0, parHeure: results || [], depuis: depuis || null, maintenant: maintenant.toISOString() };
}

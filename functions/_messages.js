// « Mes messages » : l'équipe répond, dans l'application, à la personne qui a écrit. Deux tableaux à part ; les demandes déjà reçues ne changent pas.
// Tant que la variable MESSAGERIE ne vaut pas « 1 » dans Cloudflare, rien n'est créé et l'envoi marche comme avant.
// La clé secrète reste sur le téléphone de la personne : le serveur n'en garde que l'empreinte (SHA-256), qui ne permet pas de la retrouver.
export const ouverte = (env) => !!env.DB && env.MESSAGERIE === '1';
const SCHEMAS = [
  `CREATE TABLE IF NOT EXISTS conversations (id INTEGER PRIMARY KEY AUTOINCREMENT, requete INTEGER NOT NULL UNIQUE, empreinte TEXT NOT NULL UNIQUE, etat TEXT NOT NULL DEFAULT 'nouveau', cree TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, conversation INTEGER NOT NULL, de TEXT NOT NULL, texte TEXT NOT NULL, joint TEXT NOT NULL DEFAULT '', cree TEXT NOT NULL)`,
  'CREATE INDEX IF NOT EXISTS messages_conversation ON messages (conversation)',
];
export const preparerMessages = (db) => db.batch(SCHEMAS.map((s) => db.prepare(s)));
export const ETATS = ['nouveau', 'repondu', 'a-suivre'];
export const cleValide = (c) => typeof c === 'string' && /^[A-Za-z0-9_-]{43}$/.test(c);   // 32 octets tirés au hasard
export async function empreinte(cle) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('messages|' + cle));
  return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

// Au bout de 12 mois, tout s'efface ; une conversation s'efface aussi avec la demande qui l'a commencée.
export async function nettoyerMessages(db) {
  const limite = new Date(Date.now() - 365 * 864e5).toISOString();
  await db.batch([
    db.prepare('DELETE FROM conversations WHERE cree < ? OR requete NOT IN (SELECT id FROM requetes)').bind(limite),
    db.prepare('DELETE FROM messages WHERE cree < ? OR conversation NOT IN (SELECT id FROM conversations)').bind(limite),
  ]);
}

// Ce que l'on peut joindre : un enseignement, un verset ou une prière qui existent déjà dans Yeshaya.
const LIEN = /^(grandir\/enseignement|priere\/theme|bible\/lire)\/[A-Za-z0-9][A-Za-z0-9/_-]{0,120}$/;
export function jointValide(j) {
  if (!j) return '';
  if (typeof j !== 'object' || !LIEN.test(j.lien || '') || typeof j.titre !== 'string' || !j.titre.trim()) return null;
  return JSON.stringify({ lien: j.lien, titre: j.titre.trim().slice(0, 160) });
}
export const lireMessage = (m) => ({ id: m.id, de: m.de, texte: m.texte, joint: m.joint ? JSON.parse(m.joint) : null, cree: m.cree });

// Alerte de l'équipe (ntfy) : seulement « il y a du nouveau », jamais le texte.
export function alerter(env, request, corps, tag, waitUntil) {
  if (!env.NTFY_CANAL || !/^[A-Za-z0-9_-]{8,64}$/.test(env.NTFY_CANAL)) return;
  const p = fetch('https://ntfy.sh/' + env.NTFY_CANAL, { method: 'POST', headers: { Title: 'Yeshaya', Tags: tag, Click: new URL(request.url).origin + '/#/admin' }, body: corps }).catch(() => {});
  if (waitUntil) waitUntil(p);
}

// Notifications envoyées à un téléphone même quand l'application est fermée (Web Push, RFC 8291 et 8292), sans service payant.
// La paire de clés du site est créée une seule fois, toute seule, et gardée dans la base : la clé privée ne sort jamais du serveur.
const te = new TextEncoder();
export const b64 = (o) => btoa(String.fromCharCode(...new Uint8Array(o))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const deB64 = (s) => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const coller = (...l) => { const r = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of l) { r.set(x, i); i += x.length; } return r; };

// Seuls les services de notification des navigateurs sont acceptés : le serveur n'appelle jamais une autre adresse.
const SERVICES = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/;
export function abonnementValide(a) {
  try {
    const u = new URL(a.endpoint);
    return u.protocol === 'https:' && !u.port && !u.username && SERVICES.test(u.hostname) && a.endpoint.length < 1000 && deB64(a.keys.p256dh).length === 65 && deB64(a.keys.auth).length === 16;
  } catch { return false; }
}
export async function clesPush(db) {
  await db.prepare('CREATE TABLE IF NOT EXISTS push_cles (id INTEGER PRIMARY KEY, publique TEXT NOT NULL, privee TEXT NOT NULL)').run();
  const lire = () => db.prepare('SELECT publique, privee FROM push_cles WHERE id = 1').first();
  const deja = await lire(); if (deja) return deja;
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  await db.prepare('INSERT OR IGNORE INTO push_cles (id, publique, privee) VALUES (1, ?, ?)').bind(b64(await crypto.subtle.exportKey('raw', k.publicKey)), JSON.stringify(await crypto.subtle.exportKey('jwk', k.privateKey))).run();
  return lire();
}
const hmac = async (cle, x) => new Uint8Array(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', cle, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), x));

export async function chiffrer(a, texte) {
  const ua = deB64(a.keys.p256dh), sel = crypto.getRandomValues(new Uint8Array(16));
  const k = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const pub = new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey));
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, k.privateKey, 256));
  const ikm = await hmac(await hmac(deB64(a.keys.auth), secret), coller(te.encode('WebPush: info\0'), ua, pub, new Uint8Array([1])));
  const prk = await hmac(sel, ikm);
  const cek = (await hmac(prk, coller(te.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16);
  const iv = (await hmac(prk, coller(te.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);
  const corps = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), coller(te.encode(texte), new Uint8Array([2]))));
  return coller(sel, new Uint8Array([0, 0, 16, 0, 65]), pub, corps);
}
export async function jeton(cles, endpoint, maintenant = Date.now()) {
  const enc = (o) => b64(te.encode(JSON.stringify(o)));
  const t = enc({ typ: 'JWT', alg: 'ES256' }) + '.' + enc({ aud: new URL(endpoint).origin, exp: Math.floor(maintenant / 1000) + 12 * 3600, sub: 'https://yeshaya.pages.dev' });
  const k = await crypto.subtle.importKey('jwk', JSON.parse(cles.privee), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return t + '.' + b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, te.encode(t)));
}
// Rend « fini » si le téléphone n'accepte plus de notifications : l'abonnement est alors à effacer.
export async function pousser(db, a, message, duree = 3 * 3600) {
  if (!abonnementValide(a)) return 'fini';
  const cles = await clesPush(db);
  const r = await fetch(a.endpoint, { method: 'POST', headers: { authorization: `vapid t=${await jeton(cles, a.endpoint)}, k=${cles.publique}`, 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: String(duree), urgency: 'high' }, body: await chiffrer(a, JSON.stringify(message)) });
  return r.status === 404 || r.status === 410 ? 'fini' : r.ok ? 'ok' : 'erreur ' + r.status;
}

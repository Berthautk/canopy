import { faireDB, req, lireRep } from './d1.mjs';
import { onRequestPost } from '../../functions/api/couple.js';
import { chiffrer, clesPush, jeton, b64, deB64, abonnementValide } from '../../functions/_push.js';
const DB = faireDB(), env = { DB };
const envois = []; globalThis.fetch = async (u, o) => { envois.push({ u, o }); return { ok: true, status: 201 }; };
const P = async (corps, o) => lireRep(await onRequestPost({ request: req(corps, o), env }));
let ko = 0; const ok = (c, m, d) => { if (!c) { ko++; console.log('  ÉCHEC :', m, d ? JSON.stringify(d) : ''); } else console.log('  ok :', m); };
const J = new Date().toISOString().slice(0, 10), etat = { cycle: 1, faits: [1, 2], dates: { 1: '2026-01-01', 2: '2026-01-02' } };
const cr = await P({ action: 'creer', moi: 'mari', mari: 'Élie', epouse: 'Ruth', enfants: 'Anne', etat, rdv: { heure: '21:00', jours: [1, 2] } });
ok(/^[A-Z0-9]{3}-[A-Z0-9]{4}$/.test(cr.code) && cr.cle.length === 32, 'code créé');
ok((await P({ action: 'creer', moi: 'x', mari: 'A', epouse: '' })).statut === 400, 'prénoms demandés');
const A = (action, x) => P({ action, code: cr.code, cle: cr.cle, ...x });
ok(!(await A('etat')).relie, 'pas encore relié');
ok((await P({ action: 'rejoindre', code: cr.code, prenom: 'Pirate' }, { ip: '7' })).statut === 403, 'mauvais prénom refusé');
const r = await P({ action: 'rejoindre', code: cr.code.toLowerCase().replace('-', ' '), prenom: 'ruth', etat: { cycle: 1, faits: [1, 3], dates: {} } }, { ip: '8' });
ok(r.ok && r.moi === 'epouse' && r.relie && r.etat.faits.join() === '1,2,3' && r.enfants === 'Anne' && r.rdv?.par === 'mari' && !r.rdv.ok, 'Ruth reliée, avancements réunis, heure proposée', r);
ok(!JSON.stringify(r).includes(cr.cle), 'la clé du mari n\'est pas montrée');
ok((await P({ action: 'rejoindre', code: cr.code, prenom: 'ruth' }, { ip: '9' })).statut === 409, 'le code ne sert qu\'une fois');
const B = (action, x) => P({ action, code: cr.code, cle: r.cle, ...x });
ok((await P({ action: 'etat', code: cr.code, cle: 'faux' }, { ip: '10' })).statut === 403, 'fausse clé refusée');
// notifications
const k = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), auth = crypto.getRandomValues(new Uint8Array(16));
const abo = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: b64(await crypto.subtle.exportKey('raw', k.publicKey)), auth: b64(auth) } };
ok(!abonnementValide({ ...abo, endpoint: 'https://pirate.example/x' }) && !abonnementValide({ ...abo, endpoint: 'https://fcm.googleapis.com.pirate.fr/x' }), 'le serveur n\'appelle que les vrais services de notification');
ok((await B('abonner', { abonnement: { ...abo, endpoint: 'http://169.254.169.254/' } })).statut === 400, 'adresse interne refusée');
ok((await B('abonner', { abonnement: abo })).ok, 'Ruth abonnée');
const dechiffrer = async (c) => {
  const sel = c.slice(0, 16), pub = c.slice(21, 86), te = new TextEncoder(), h = async (cle, x) => new Uint8Array(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', cle, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), x));
  const co = (...l) => new Uint8Array(l.flatMap((x) => [...x]));
  const sec = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', pub, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, k.privateKey, 256));
  const ikm = await h(await h(auth, sec), co(te.encode('WebPush: info\0'), deB64(abo.keys.p256dh), pub, [1])), prk = await h(sel, ikm);
  const cek = (await h(prk, co(te.encode('Content-Encoding: aes128gcm\0'), [1]))).slice(0, 16), iv = (await h(prk, co(te.encode('Content-Encoding: nonce\0'), [1]))).slice(0, 12);
  const t = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']), c.slice(86))); return JSON.parse(new TextDecoder().decode(t.slice(0, -1)));
};
await A('sync', { etat, date: J, mes: [{ date: J, jour: 4, debut: '20:58' }] });
ok(envois.length === 1 && /Élie a ouvert la prière du jour 4/.test((await dechiffrer(envois[0].o.body)).corps), 'Ruth prévenue quand Élie ouvre (message déchiffré)');
await A('sync', { etat, date: J, mes: [{ date: J, jour: 4, debut: '20:58' }] }); ok(envois.length === 1, 'une seule notification par ouverture');
const f = await A('sync', { etat: { cycle: 1, faits: [1, 2, 4], dates: { 4: J } }, date: J, mes: [{ date: J, jour: 4, debut: '20:58', fin: '21:10' }] });
ok(envois.length === 2 && /terminé la prière du jour 4 à 21 h 10/.test((await dechiffrer(envois[1].o.body)).corps) && f.etat.faits.join() === '1,2,3,4', 'Ruth prévenue de la fin');
const v = await B('sync', { etat: { cycle: 1, faits: [], dates: {} }, mes: [] }); ok(v.jours.some((x) => x.role === 'mari' && x.fin === '21:10') && v.etat.faits.length === 4, 'Ruth voit l\'heure d\'Élie, rien ne recule');
// jeton signé
{ const c = await clesPush(DB), t = await jeton(c, abo.endpoint), [a, b, s] = t.split('.'); const pk = await crypto.subtle.importKey('raw', deB64(c.publique), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pk, deB64(s), new TextEncoder().encode(a + '.' + b)) && JSON.parse(atob(b)).aud === 'https://fcm.googleapis.com', 'jeton du site signé'); ok(!JSON.stringify(await B('etat')).includes('"d"'), 'clé privée jamais rendue'); }
// accord
ok((await A('accepter', { quoi: 'rdv', valeur: { heure: '21:00', jours: [1, 2] } })).statut === 409, 'on n\'accepte pas sa propre proposition');
ok((await B('accepter', { quoi: 'rdv', valeur: { heure: '20:00', jours: [1, 2] } })).statut === 409, 'on accepte seulement ce qu\'on a vu');
ok((await B('accepter', { quoi: 'rdv', valeur: { heure: '21:00', jours: [1, 2] } })).rdv.ok, 'heure acceptée');
const dem = new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10), n = await A('proposer', { quoi: 'nuit', valeur: { date: dem, debut: '22:00', fin: '04:30', fiche: 6 } });
ok(n.nuit && !n.nuit.ok && /de 22 h à 4 h 30/.test((await dechiffrer(envois.at(-1).o.body)).corps), 'nuit de 22 h à 4 h 30 proposée');
ok((await A('proposer', { quoi: 'nuit', valeur: { date: dem, debut: '22:00', fin: '22:00', fiche: 6 } })).statut === 400, 'nuit sans durée refusée');
ok((await B('proposer', { quoi: 'nuit', valeur: null })).nuit === null, 'nuit retirée');
// place
await A('place', { place: { jour: 4, i: 7, mode: 'complete' } }); let p = await B('place', {}); ok(p.place.i === 7, 'Ruth voit où en est Élie');
await A('place', {}); p = await B('place', {}); ok(p.place?.i === 7, 'demander n\'efface pas'); await A('place', { place: null }); ok(!(await B('place', {})).place, 'il quitte la prière');
ok((await A('appeler')).ok && (await A('appeler')).statut === 429 && (await B('appeler')).statut >= 400, 'appel, puis pas de rafale');
ok(await (async () => { const e = await A('sync', { etat: { cycle: 2, faits: [], dates: { 0: J } }, mes: [] }); const g = await B('sync', { etat: { cycle: 1, faits: [1, 2, 3], dates: {} }, mes: [] }); return e.etat.cycle === 2 && g.etat.cycle === 2 && !g.etat.faits.length; })(), 'nouveau mois commun');
ok((await A('rouvrir')).ok && (await B('etat')).statut === 403 && (await P({ action: 'rejoindre', code: cr.code, prenom: 'Ruth' }, { ip: '11' })).ok, 'nouveau téléphone de Ruth');
ok((await A('quitter')).ok && (await A('etat')).statut === 403, 'Élie coupe le lien');
ok((await P({ action: 'etat', code: cr.code, cle: cr.cle }, { origin: 'https://pirate.fr' })).statut === 403, 'autre site refusé');
console.log(ko ? ko + ' ÉCHEC(S)' : 'TOUT OK');

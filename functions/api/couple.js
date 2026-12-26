import { json, memeOrigine, memeTexte, cleAnonyme, tropDEssais, oublierEssais, corpsJson } from '../_stats.js';
import { clesPush, abonnementValide, pousser } from '../_push.js';

// Prier en couple : relie les deux téléphones d'un mari et de sa femme par un code.
// Le premier crée le code ; l'autre l'entre avec son prénom, UNE SEULE FOIS. Ensuite ils ont la même fiche, au même jour.
// Le serveur garde : les prénoms, le jour où ils en sont, et l'heure où chacun a ouvert et terminé la prière. Jamais ce qu'ils disent à Dieu ou entre eux.
const SCHEMAS = [
  'CREATE TABLE IF NOT EXISTS couples (code TEXT PRIMARY KEY, mari TEXT NOT NULL, epouse TEXT NOT NULL, enfants TEXT, sans_enfant INTEGER NOT NULL DEFAULT 0, cle_mari TEXT, cle_epouse TEXT, etat TEXT NOT NULL, place TEXT, appel TEXT, push_mari TEXT, push_epouse TEXT, rdv TEXT, nuit TEXT, cree TEXT NOT NULL, maj TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS couples_jours (code TEXT NOT NULL, date TEXT NOT NULL, role TEXT NOT NULL, jour INTEGER NOT NULL, debut TEXT, fin TEXT, PRIMARY KEY (code, date, role))',
];
const LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const hasard = (n, a) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => a[x % a.length]).join('');
const nouvelleCle = () => hasard(32, 'abcdefghijklmnopqrstuvwxyz234567');
const propre = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const lireCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^(.{3})(.{4})$/, '$1-$2');
const prenom = (s) => String(s || '').replace(/[<>\n\r]/g, ' ').trim().slice(0, 40);
const maintenant = () => new Date().toISOString();
const lenteur = () => new Promise((r) => setTimeout(r, 600));
// DUREE : l'ancien programme de 31 jours, dont l'avancement est gardé. Aujourd'hui, une prière par date (1 à 365), et 1000 + la fiche pour une soirée programmée.
const DUREE = 31, SOIREES = [6, 7, 13, 14, 20, 21, 27, 28], jourOk = (n) => Number.isInteger(n) && ((n > 0 && n <= 366) || SOIREES.includes(n - 1000)), AUTRE = { mari: 'epouse', epouse: 'mari' };

// L'avancement : { cycle, faits: [1, 2…], dates: { 2: 'AAAA-MM-JJ' } }. Deux avancements se rejoignent sans jamais reculer.
export function etatPropre(e) {
  const cycle = Number.isInteger(e?.cycle) && e.cycle > 0 && e.cycle < 1000 ? e.cycle : 1;
  const faits = [...new Set((Array.isArray(e?.faits) ? e.faits : []).filter((n) => Number.isInteger(n) && n > 0 && n <= DUREE))].sort((a, b) => a - b);
  const dates = Object.fromEntries(Object.entries(e?.dates || {}).filter(([k, d]) => /^\d{1,2}$/.test(k) && +k <= DUREE && /^\d{4}-\d{2}-\d{2}$/.test(d)));
  return { cycle, faits, dates };
}
export function reunir(a, b) {
  if (a.cycle !== b.cycle) return a.cycle > b.cycle ? a : b;
  const dates = { ...a.dates }; for (const [k, d] of Object.entries(b.dates)) if (!dates[k] || d < dates[k]) dates[k] = d;
  return { cycle: a.cycle, faits: [...new Set([...a.faits, ...b.faits])].sort((x, y) => x - y), dates };
}
// Le rendez-vous de chaque jour { heure, jours: [0…6] } et la nuit programmée { date, debut, fin, fiche } : l'un propose, l'autre accepte.
export function accordPropre(quoi, x) {
  if (quoi === 'rdv') { const jours = [...new Set((Array.isArray(x?.jours) ? x.jours : []).filter((j) => Number.isInteger(j) && j >= 0 && j < 7))].sort(); return HEURE.test(x?.heure || '') && jours.length ? { heure: x.heure, jours } : null; }
  return dateOk(x?.date, 120) && HEURE.test(x.debut || '') && HEURE.test(x.fin || '') && x.debut !== x.fin && SOIREES.includes(x.fiche) ? { date: x.date, debut: x.debut, fin: x.fin, fiche: x.fiche } : null;
}
const direHeure = (h) => h.replace(/^0/, '').replace(':', ' h ').replace(/ 00$/, '');
const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;
const dateOk = (d, avance = 2) => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && Date.parse(d) < Date.now() + avance * 864e5 && Date.parse(d) > Date.now() - 400 * 864e5;

// Garde ce que ce téléphone a fait (jour, heure d'ouverture, heure de fin) et rend ce qui est nouveau aujourd'hui.
async function noter(db, code, role, mes, aujourdhui) {
  const neuf = {};
  for (const x of (Array.isArray(mes) ? mes : []).slice(-60)) {
    if (!dateOk(x?.date) || !jourOk(x.jour)) continue;
    const debut = HEURE.test(x.debut) ? x.debut : null, fin = HEURE.test(x.fin) ? x.fin : null;
    const avant = await db.prepare('SELECT debut, fin FROM couples_jours WHERE code = ? AND date = ? AND role = ?').bind(code, x.date, role).first();
    await db.prepare('INSERT INTO couples_jours (code, date, role, jour, debut, fin) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (code, date, role) DO UPDATE SET jour = excluded.jour, debut = COALESCE(couples_jours.debut, excluded.debut), fin = COALESCE(couples_jours.fin, excluded.fin)').bind(code, x.date, role, x.jour, debut, fin).run();
    if (x.date === aujourdhui) { if (fin && !avant?.fin) neuf.fin = { heure: fin, jour: x.jour }; else if (!avant) neuf.debut = { heure: debut, jour: x.jour }; }
  }
  return neuf;
}
async function rendre(db, s, role) {
  const depuis = new Date(Date.now() - 95 * 864e5).toISOString().slice(0, 10);
  const { results } = await db.prepare('SELECT date, role, jour, debut, fin FROM couples_jours WHERE code = ? AND date >= ? ORDER BY date').bind(s.code, depuis).all();
  return { ok: true, moi: role, mari: s.mari, epouse: s.epouse, enfants: s.enfants || '', sansEnfant: !!s.sans_enfant, relie: !!s['cle_' + AUTRE[role]], etat: JSON.parse(s.etat),
    rdv: s.rdv ? JSON.parse(s.rdv) : null, nuit: s.nuit ? JSON.parse(s.nuit) : null, place: s.place ? JSON.parse(s.place) : null, heure: Date.now(), jours: results, autreAverti: !!s['push_' + AUTRE[role]], moiAverti: !!s['push_' + role] };
}
async function prevenir(db, s, role, corps, tag, attendre) {
  const vers = AUTRE[role], a = s['push_' + vers] && JSON.parse(s['push_' + vers]);
  if (!a) return false;
  const envoi = pousser(db, a, { titre: a.discret ? 'Rappel' : 'Prier en couple', corps: a.discret ? 'Un message pour toi.' : corps, lien: '/#/priere/couple', tag: 'couple-' + tag })
    .then((r) => (r === 'fini' ? db.prepare(`UPDATE couples SET push_${vers} = NULL WHERE code = ?`).bind(s.code).run() : r)).catch(() => {});
  if (attendre) attendre(envoi); else await envoi;
  return true;
}

export async function onRequestPost({ request, env, waitUntil }) {
  if (!memeOrigine(request)) return json({ ok: false }, 403);
  if (!env.DB) return json({ ok: false, erreur: 'Le lien entre deux téléphones n\'est pas encore activé sur ce site.' }, 503);
  const c = await corpsJson(request, 20000);
  if (c === 'trop-long') return json({ ok: false, erreur: 'trop long' }, 413);
  if (!c) return json({ ok: false }, 400);
  const db = env.DB; for (const s of SCHEMAS) await db.prepare(s).run();
  const code = lireCode(c.code), frein = await cleAnonyme(request, 'couple'), t = maintenant(), plusTard = waitUntil ? (p) => waitUntil(p) : null;
  const trop = () => json({ ok: false, erreur: 'Trop d\'essais depuis cet appareil. Réessaie dans une heure.' }, 429);

  if (c.action === 'creer') {
    const moi = c.moi === 'epouse' ? 'epouse' : c.moi === 'mari' ? 'mari' : null, mari = prenom(c.mari), epouse = prenom(c.epouse);
    if (!moi || propre(mari).length < 2 || propre(epouse).length < 2) return json({ ok: false, erreur: 'Écris les deux prénoms.' }, 400);
    if (await tropDEssais(db, await cleAnonyme(request, 'creer-couple'), 10)) return json({ ok: false, erreur: 'Trop de codes créés depuis cet appareil. Réessaie dans une heure.' }, 429);
    const { n } = await db.prepare('SELECT COUNT(*) AS n FROM couples WHERE cree > ?').bind(new Date(Date.now() - 36e5).toISOString()).first();
    if (n >= 300) return json({ ok: false, erreur: 'Trop de demandes en ce moment. Réessaie plus tard.' }, 429);
    let neuf; for (let k = 0; k < 5; k++) { neuf = hasard(3, LETTRES) + '-' + hasard(4, LETTRES); if (!(await db.prepare('SELECT 1 FROM couples WHERE code = ?').bind(neuf).first())) break; }
    const cle = nouvelleCle();
    await db.prepare(`INSERT INTO couples (code, mari, epouse, enfants, sans_enfant, cle_${moi}, etat, cree, maj) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(neuf, mari, epouse, String(c.enfants || '').slice(0, 120), c.sansEnfant ? 1 : 0, cle, JSON.stringify(etatPropre(c.etat)), t, t).run();
    await noter(db, neuf, moi, c.mes, null);
    for (const q of ['rdv', 'nuit']) { const x = accordPropre(q, c[q]); if (x) await db.prepare(`UPDATE couples SET ${q} = ? WHERE code = ?`).bind(JSON.stringify({ ...x, par: moi, ok: false }), neuf).run(); }
    // Ménage : un couple qui n'a rien ouvert depuis deux ans est effacé.
    const vieux = new Date(Date.now() - 730 * 864e5).toISOString();
    await db.prepare('DELETE FROM couples_jours WHERE code IN (SELECT code FROM couples WHERE maj < ?)').bind(vieux).run();
    await db.prepare('DELETE FROM couples WHERE maj < ?').bind(vieux).run();
    return json({ ok: true, code: neuf, cle });
  }

  const s = code && await db.prepare('SELECT * FROM couples WHERE code = ?').bind(code).first();
  if (!s) { if (await tropDEssais(db, frein, 20)) return trop(); await lenteur(); return json({ ok: false, erreur: 'Ce code n\'existe pas. Vérifie-le avec ton conjoint.' }, 404); }

  if (c.action === 'rejoindre') {
    if (await tropDEssais(db, frein, 20)) return trop();
    const role = !s.cle_mari ? 'mari' : !s.cle_epouse ? 'epouse' : null;
    if (!role) { await lenteur(); return json({ ok: false, erreur: 'Ce code a déjà servi. Demande à ton conjoint de toucher « Relier un autre téléphone », puis réessaie.' }, 409); }
    if (propre(c.prenom) !== propre(s[role])) { await lenteur(); return json({ ok: false, erreur: 'Le prénom ne correspond pas à ce code. Écris-le comme ton conjoint l\'a noté.' }, 403); }
    const cle = nouvelleCle(), etat = reunir(etatPropre(JSON.parse(s.etat)), etatPropre(c.etat));
    const { meta, changes } = await db.prepare(`UPDATE couples SET cle_${role} = ?, etat = ?, maj = ? WHERE code = ? AND cle_${role} IS NULL`).bind(cle, JSON.stringify(etat), t, code).run();
    if ((meta?.changes ?? changes) === 0) return json({ ok: false, erreur: 'Ce code vient d\'être utilisé.' }, 409);
    await noter(db, code, role, c.mes, null); await oublierEssais(db, frein);
    await prevenir(db, s, role, `${s[role]} est relié${role === 'epouse' ? 'e' : ''}. Vous avez maintenant la même fiche de prière.`, 'lien', plusTard);
    return json({ ...(await rendre(db, { ...s, ['cle_' + role]: cle, etat: JSON.stringify(etat) }, role)), code, cle });
  }

  const cle = typeof c.cle === 'string' ? c.cle : '';
  const role = cle && s.cle_mari && memeTexte(cle, s.cle_mari) ? 'mari' : cle && s.cle_epouse && memeTexte(cle, s.cle_epouse) ? 'epouse' : null;
  if (!role) { if (await tropDEssais(db, frein, 20)) return trop(); await lenteur(); return json({ ok: false, erreur: 'accès refusé' }, 403); }

  if (c.action === 'etat') return json({ ...(await rendre(db, s, role)), cleNotif: (await clesPush(db)).publique });

  // Mon téléphone envoie ce qu'il a fait et reçoit ce que l'autre a fait. L'autre est prévenu quand j'ouvre et quand je termine.
  if (c.action === 'sync') {
    const etat = JSON.stringify(reunir(etatPropre(JSON.parse(s.etat)), etatPropre(c.etat)));
    const neuf = await noter(db, code, role, c.mes, dateOk(c.date) ? c.date : null);
    await db.prepare('UPDATE couples SET etat = ?, maj = ? WHERE code = ?').bind(etat, t, code).run();
    if (neuf.debut) await prevenir(db, s, role, `${s[role]} a ouvert la prière du jour. Tu peux entrer dans la prière maintenant.`, 'jour', plusTard);
    if (neuf.fin) await prevenir(db, s, role, `${s[role]} a terminé la prière du jour à ${neuf.fin.heure.replace(':', ' h ')}.`, 'jour', plusTard);
    return json(await rendre(db, { ...s, etat }, role));
  }
  // Où j'en suis dans la prière, pour que l'autre téléphone avance au même sujet.
  if (c.action === 'place') {
    const p = c.place, ok = p && Number.isInteger(p.jour) && Number.isInteger(p.i) && p.i >= 0 && p.i < 500 && ['courte', 'complete'].includes(p.mode);
    const place = ok ? JSON.stringify({ jour: p.jour, i: p.i, mode: p.mode, par: role, quand: Date.now() }) : null;
    const vieille = s.place ? JSON.parse(s.place) : null;
    // Sans « place », le téléphone demande seulement où en est l'autre. Avec null, il quitte la prière.
    if ('place' in c && (place || vieille?.par === role)) await db.prepare('UPDATE couples SET place = ? WHERE code = ?').bind(place, code).run();
    return json({ ok: true, place: vieille?.par === AUTRE[role] ? vieille : null, heure: Date.now() });
  }
  if (c.action === 'proposer' || c.action === 'accepter') {
    const q = c.quoi === 'nuit' ? 'nuit' : 'rdv', actuel = s[q] ? JSON.parse(s[q]) : null;
    let x = null;
    if (c.action === 'accepter') {
      // On accepte exactement ce qu'on a vu : si la proposition a changé entre-temps, on la relit d'abord.
      const vu = accordPropre(q, c.valeur); if (!actuel || actuel.par === role || JSON.stringify(vu) !== JSON.stringify(accordPropre(q, actuel))) return json({ ok: false, erreur: 'La proposition a changé. Regarde la nouvelle.' }, 409);
      x = { ...actuel, ok: true };
    } else if (c.valeur) { x = accordPropre(q, c.valeur); if (!x) return json({ ok: false, erreur: 'Choisis une heure et au moins un jour.' }, 400); x = { ...x, par: role, ok: false }; }
    await db.prepare(`UPDATE couples SET ${q} = ?, maj = ? WHERE code = ?`).bind(x ? JSON.stringify(x) : null, t, code).run();
    if (x) { const quand = q === 'rdv' ? `chaque prière à ${direHeure(x.heure)}` : `une ${x.fiche % 7 ? 'nuit de prière' : 'soirée de louange'} le ${x.date.split('-').reverse().slice(0, 2).join('/')}, de ${direHeure(x.debut)} à ${direHeure(x.fin)}`;
      await prevenir(db, s, role, x.ok ? `${s[role]} est d'accord : ${quand}.` : `${s[role]} propose ${quand}.`, 'accord', plusTard); }
    return json(await rendre(db, { ...s, [q]: x ? JSON.stringify(x) : null }, role));
  }
  if (c.action === 'appeler') {
    if (s.appel && Date.now() - Date.parse(s.appel) < 10 * 6e4) return json({ ok: false, erreur: 'Tu viens déjà d\'envoyer un appel. Attends quelques minutes.' }, 429);
    if (!s['push_' + AUTRE[role]]) return json({ ok: false, erreur: `${s[AUTRE[role]]} n'a pas encore activé les notifications sur son téléphone.` }, 409);
    await db.prepare('UPDATE couples SET appel = ? WHERE code = ?').bind(t, code).run();
    await prevenir(db, s, role, `${s[role]} t'attend pour prier. Entre dans la prière quand tu es prêt${role === 'mari' ? 'e' : ''}.`, 'appel', plusTard);
    return json({ ok: true });
  }
  if (c.action === 'abonner') {
    if (!abonnementValide(c.abonnement)) return json({ ok: false, erreur: 'Ce téléphone n\'accepte pas les notifications.' }, 400);
    const a = { endpoint: c.abonnement.endpoint, keys: { p256dh: c.abonnement.keys.p256dh, auth: c.abonnement.keys.auth }, discret: !!c.discret };
    await db.prepare(`UPDATE couples SET push_${role} = ? WHERE code = ?`).bind(JSON.stringify(a), code).run();
    return json({ ok: true });
  }
  if (c.action === 'desabonner') { await db.prepare(`UPDATE couples SET push_${role} = NULL WHERE code = ?`).bind(code).run(); return json({ ok: true }); }
  if (c.action === 'profil') {
    const mari = prenom(c.mari), epouse = prenom(c.epouse);
    if (propre(mari).length < 2 || propre(epouse).length < 2) return json({ ok: false, erreur: 'Écris les deux prénoms.' }, 400);
    await db.prepare('UPDATE couples SET mari = ?, epouse = ?, enfants = ?, sans_enfant = ?, maj = ? WHERE code = ?').bind(mari, epouse, String(c.enfants || '').slice(0, 120), c.sansEnfant ? 1 : 0, t, code).run();
    return json({ ok: true });
  }
  // L'autre a changé de téléphone : le même code peut servir une nouvelle fois, et l'ancien téléphone perd l'accès.
  if (c.action === 'rouvrir') { const x = AUTRE[role]; await db.prepare(`UPDATE couples SET cle_${x} = NULL, push_${x} = NULL, maj = ? WHERE code = ?`).bind(t, code).run(); return json({ ok: true, code }); }
  // Arrêter : mon lien et mes heures de prière sont effacés. Quand il ne reste personne, tout est effacé.
  if (c.action === 'quitter') {
    await db.prepare('DELETE FROM couples_jours WHERE code = ? AND role = ?').bind(code, role).run();
    if (s['cle_' + AUTRE[role]]) await db.prepare(`UPDATE couples SET cle_${role} = NULL, push_${role} = NULL, place = NULL, maj = ? WHERE code = ?`).bind(t, code).run();
    else { await db.prepare('DELETE FROM couples_jours WHERE code = ?').bind(code).run(); await db.prepare('DELETE FROM couples WHERE code = ?').bind(code).run(); }
    return json({ ok: true });
  }
  return json({ ok: false }, 400);
}

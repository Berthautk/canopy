// Prier en couple sur deux téléphones (serveur : /api/couple). La même prière, le même jour, chacun sur son téléphone.
// Une prière par date, du 1er janvier au 31 décembre, puis on recommence : à minuit, celle du jour suivant s'ouvre seule. Un jour manqué ne bloque rien.
// Sans lien, tout marche quand même : la fiche et les heures restent alors sur ce téléphone.
import { signal } from '../outils/signal.js';
import { pq, configurer, profilDe, aujourdhui, faitsDe, poserAvancement } from './pourQuelquun.js';
import { chargerProgramme } from './contenu.js';
import { formaterCode } from './suivi.js';
import { estDiscret } from './discret.js';

const ID = 'couple-31';
const lire = (c, d) => { try { return JSON.parse(localStorage.getItem(c)) ?? d; } catch { return d; } };
const ecrire = (c, v) => { try { v == null ? localStorage.removeItem(c) : localStorage.setItem(c, JSON.stringify(v)); } catch {} };
// { code, cle, moi: 'mari' | 'epouse', relie, jours: [ce que chacun a prié], notif, arret }
export const lien = signal(lire('yeshaya:couple-lien', null));
const garder = (l) => { lien.valeur = l; ecrire('yeshaya:couple-lien', l); };
// Mes ouvertures et mes fins de prière sur ce téléphone : [{ date, jour, debut, fin }]
export const mesHeures = signal(lire('yeshaya:couple-heures', []));
export const heure = (d = new Date()) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
export const direHeure = (h) => (h ? h.replace(/^0/, '').replace(':', '\u00a0h\u00a0') : '');
export const AUTRE = { mari: 'epouse', epouse: 'mari' };
export const prenomDe = (role, c = profilDe(ID)) => (role === 'epouse' ? c?.conjoint : c?.nom) || '';

export async function api(action, corps = {}) {
  let r;
  try { r = await fetch('/api/couple', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, ...corps }), signal: AbortSignal.timeout?.(15000) }); }
  catch { throw new Error('Pas de connexion internet. Réessaie quand tu as du réseau.'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.ok) throw Object.assign(new Error(d.erreur || `Le serveur ne répond pas correctement (${r.status}).`), { perdu: (r.status === 404 && /n'existe pas/.test(d.erreur || '')) || (r.status === 403 && d.erreur === 'accès refusé') });
  return d;
}
const cles = () => ({ code: lien.valeur.code, cle: lien.valeur.cle });
const monEtat = () => {
  const v = pq.valeur, faits = faitsDe(ID, v);
  return { cycle: v?.cycles?.[ID] || 1, faits, dates: Object.fromEntries([0, ...faits].map((n) => [n, v?.dates?.[`${ID}-${n}`]]).filter(([, d]) => d)) };
};
// L'heure commune et la nuit programmée. Reliés : celles du serveur, acceptées par les deux. Sinon : celles de ce téléphone.
export const prevu = signal(lire('yeshaya:couple-prevu', { rdv: null, nuit: null }));
const poserPrevu = (x) => { prevu.valeur = { ...prevu.valeur, ...x }; ecrire('yeshaya:couple-prevu', prevu.valeur); };
// Le numéro de la prière d'une date (1 à 365) et le fichier de son mois. Le 29 février reprend la prière du 28.
const AVANT = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
export const jourDe = (date) => { const [, m, j] = date.split('-').map(Number); return AVANT[m - 1] + (m === 2 ? Math.min(j, 28) : j); };
export const fichierDe = (date) => 'couple-an-' + date.slice(5, 7);
// Les nuits de prière et les soirées de louange se prient quand le couple les programme. Leur numéro sur le serveur : 1000 + la fiche.
export const NUITS = [6, 13, 20, 27], LOUANGES = [7, 14, 21, 28], NUIT = 1000;
export const estNuit = (fiche) => NUITS.includes(fiche);
export const nomSoiree = (fiche) => (estNuit(fiche) ? 'Nuit de prière' : 'Soirée de louange');
// La fiche d'une soirée suit la semaine : d'une semaine à l'autre, ce n'est jamais la même.
export const ficheSoiree = (date, louange) => (louange ? LOUANGES : NUITS)[Math.floor(Date.parse(date + 'T12:00:00Z') / 6048e5) % 4];
const recevoir = async (d) => {
  await poserAvancement(ID, d.etat);
  const c = profilDe(ID) || {};
  if (c.nom !== d.mari || c.conjoint !== d.epouse || (c.enfants || '') !== d.enfants || !!c.sansEnfant !== d.sansEnfant) await configurer(ID, { ...c, nom: d.mari, conjoint: d.epouse, enfants: d.enfants, sansEnfant: d.sansEnfant, sexe: 'h', situation: '' });
  if (d.relie) poserPrevu({ rdv: d.rdv, nuit: d.nuit });
  garder({ ...lien.valeur, relie: d.relie, jours: d.jours, autreAverti: d.autreAverti, notif: d.moiAverti, ...(d.cleNotif ? { cleNotif: d.cleNotif } : {}) });
};

export async function creerLien(moi) {
  const c = profilDe(ID), d = await api('creer', { moi, mari: c.nom, epouse: c.conjoint, enfants: c.enfants || '', sansEnfant: !!c.sansEnfant, etat: monEtat(), mes: mesHeures.valeur, rdv: prevu.valeur.rdv, nuit: prevu.valeur.nuit });
  garder({ code: d.code, cle: d.cle, moi, relie: false, jours: [], notif: false });
}
export async function rejoindre(code, prenom) {
  const d = await api('rejoindre', { code: formaterCode(code), prenom, etat: profilDe(ID) ? monEtat() : undefined, mes: mesHeures.valeur });
  garder({ code: d.code, cle: d.cle, moi: d.moi });
  await recevoir(d);
}
let enCours = null;
// Envoie ce que ce téléphone a fait et reçoit ce que l'autre a fait. Hors ligne : on réessaiera, rien n'est perdu.
export function synchroniser() {
  if (!lien.valeur?.cle) return Promise.resolve(false);
  return enCours ||= (async () => {
    try { await recevoir(await api('sync', { ...cles(), etat: monEtat(), mes: mesHeures.valeur.slice(-60), date: aujourdhui() })); return true; }
    catch (e) { if (e.perdu) garder({ moi: lien.valeur.moi, arret: true, jours: lien.valeur.jours }); return false; }
    finally { enCours = null; }
  })();
}
// Écrit une heure, puis attend un éventuel envoi déjà parti avant d'envoyer la nouvelle.
// Une prière commencée avant minuit garde la date de son début : l'écran la donne avec « date ».
const marquer = async (jour, champ, date) => {
  const l = [...mesHeures.valeur], i = l.findIndex((x) => x.date === date);
  const x = i < 0 ? { date } : { ...l[i] };
  if (champ === 'debut' ? x.debut : x.fin && x.jour === jour) return;
  x.jour = jour; x[champ] ||= heure(); if (i < 0) l.push(x); else l[i] = x;
  mesHeures.valeur = l.slice(-120); ecrire('yeshaya:couple-heures', mesHeures.valeur);
  if (enCours) await enCours; return synchroniser();
};
export const ouvrirPriere = (jour, date) => marquer(jour, 'debut', date);
export async function finirPriere(jour, date) {
  if (prevu.valeur.nuit && prevu.valeur.nuit.fiche + NUIT === jour) proposer('nuit', null).catch(() => {});
  await marquer(jour, 'fin', date);
}
// Ma prière d'aujourd'hui, terminée : sur ce téléphone, ou sur l'ancien (le serveur l'a gardée).
export const maFinDuJour = (l = lien.valeur) => [...mesHeures.valeur, ...(l?.jours || []).filter((x) => x.role === l.moi)].find((x) => x.date === aujourdhui() && x.fin) || null;
export const envoyerPlace = (place) => api('place', { ...cles(), ...(place === undefined ? {} : { place }) });
export const appeler = () => api('appeler', cles());
export async function proposer(quoi, valeur) {
  if (lien.valeur?.relie) return recevoir(await api('proposer', { ...cles(), quoi, valeur }));
  poserPrevu({ [quoi]: valeur && { ...valeur, ok: true } });
}
export const accepter = async (quoi) => recevoir(await api('accepter', { ...cles(), quoi, valeur: prevu.valeur[quoi] }));
export const minutesDe = (h) => +h.slice(0, 2) * 60 + +h.slice(3);
export const dureeNuit = (x) => (minutesDe(x.fin) - minutesDe(x.debut) + 1440) % 1440;
// Le prochain moment commun, en { date, heure, nuit } ; celui qui a commencé depuis moins d'une heure compte encore.
export function prochain(p = prevu.valeur, t = new Date()) {
  const l = [], au = (d, h) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), +h.slice(0, 2), +h.slice(3));
  if (p.nuit?.ok) { const [a, m, j] = p.nuit.date.split('-').map(Number), d = au(new Date(a, m - 1, j), p.nuit.debut); if (t - d < dureeNuit(p.nuit) * 6e4) l.push({ d, nuit: p.nuit }); }
  if (p.rdv?.ok) for (let k = 0; k < 8; k++) { const d = au(new Date(t.getFullYear(), t.getMonth(), t.getDate() + k), p.rdv.heure); if (p.rdv.jours.includes(d.getDay()) && t - d < 36e5) { l.push({ d }); break; } }
  return l.sort((a, b) => a.d - b.d)[0] || null;
}
// L'agenda du téléphone sonne même quand l'application est fermée : dix minutes avant, puis à l'heure.
export function agenda(quoi) {
  const x = prevu.valeur[quoi], deux = (n) => String(n).padStart(2, '0'), CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const loc = (d) => `${d.getFullYear()}${deux(d.getMonth() + 1)}${deux(d.getDate())}T${deux(d.getHours())}${deux(d.getMinutes())}00`;
  const d = quoi === 'nuit' ? prochain({ nuit: x })?.d || new Date(`${x.date}T${x.debut}`) : prochain({ rdv: x }).d;
  const f = new Date(+d + (quoi === 'nuit' ? dureeNuit(x) : 30) * 6e4), titre = estDiscret() ? 'Rendez-vous' : quoi === 'nuit' ? nomSoiree(x.fiche) + ' en couple' : 'Prier en couple';
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Yeshaya//Couple//FR', 'BEGIN:VEVENT', `UID:couple-${quoi}-${+d}@yeshaya`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, `DTSTART:${loc(d)}`, `DTEND:${loc(f)}`, `SUMMARY:${titre}`,
    ...(quoi === 'rdv' ? [`RRULE:FREQ=WEEKLY;BYDAY=${x.jours.map((j) => CODES[j]).join(',')}`] : []), ...['-PT10M', 'PT0M'].flatMap((t) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${titre}`, `TRIGGER:${t}`, 'END:VALARM']), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const u = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), a = document.createElement('a');
  a.href = u; a.download = 'prier-en-couple.ics'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
export async function rouvrir() { await api('rouvrir', cles()); garder({ ...lien.valeur, relie: false, autreAverti: false }); }
export async function changerProfil(c) { if (lien.valeur?.cle) await api('profil', { ...cles(), mari: c.nom, epouse: c.conjoint, enfants: c.enfants || '', sansEnfant: !!c.sansEnfant }); }
export async function quitter() { if (lien.valeur?.cle) await api('quitter', cles()).catch((e) => { if (!e.perdu) throw e; }); garder(null); }
export const oublierArret = () => garder(null);

// ---------- Notifications sur le téléphone, même application fermée ----------
export const notifsPossibles = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const octets = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export async function activerNotifs() {
  if (!notifsPossibles()) throw new Error('Ce téléphone ne permet pas encore les notifications. Sur iPhone, ajoute d\'abord Yeshaya à l\'écran d\'accueil, puis réessaie depuis là.');
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Les notifications sont bloquées pour Yeshaya. Autorise-les dans les réglages de ton téléphone, puis réessaie.');
  await abonner();
}
async function abonner() {
  const cle = (await api('etat', cles())).cleNotif, sw = await navigator.serviceWorker.ready;
  let a = await sw.pushManager.getSubscription();
  if (a && new Uint8Array(a.options.applicationServerKey || []).join() !== octets(cle).join()) { await a.unsubscribe(); a = null; }
  try { a ||= await sw.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: octets(cle) }); }
  catch { throw new Error('Ce navigateur refuse les notifications. Dans Brave : Paramètres, Confidentialité, puis active « services Google pour la messagerie push ».'); }
  await api('abonner', { ...cles(), abonnement: a.toJSON(), discret: estDiscret() });
  garder({ ...lien.valeur, notif: true, abonneLe: aujourdhui(), discret: estDiscret() });
}
export async function couperNotifs() { await api('desabonner', cles()); garder({ ...lien.valeur, notif: false }); }

// Au démarrage, puis à chaque retour dans l'application (une fois par minute au plus).
let derniere = 0;
export function demarrerCouple(notifier) {
  const passer = async () => {
    if (document.hidden || !lien.valeur?.cle || Date.now() - derniere < 6e4) return;
    derniere = Date.now();
    if (!(await synchroniser())) return;
    const l = lien.valeur, x = autreAujourdhui(l), n = prenomDe(AUTRE[l.moi]), k = `${aujourdhui()} ${x?.fin ? 'fin' : 'debut'}`;
    if (x && !maFinDuJour() && lire('yeshaya:couple-vu', '') !== k && !/priere\/couple/.test(location.hash) && !estDiscret()) { ecrire('yeshaya:couple-vu', k); notifier?.(x.fin ? `${n} a prié à ${direHeure(x.fin)}. À ton tour, dans Prier en couple.` : `${n} a ouvert la prière du couple à ${direHeure(x.debut)}.`); }
    if (l.notif && notifsPossibles() && Notification.permission === 'granted' && (l.abonneLe !== aujourdhui() || !!l.discret !== estDiscret())) abonner().catch(() => {});
  };
  // La prière de demain et celle du mois suivant sont gardées d'avance, pour s'ouvrir sans réseau.
  setTimeout(() => { if (!profilDe(ID)) return; const d = new Date(), m = (k) => fichierDe(aujourdhui(new Date(d.getFullYear(), d.getMonth() + k, 1))); chargerProgramme(m(0)).then(() => chargerProgramme(m(1))).catch(() => {}); }, 8000);
  document.addEventListener('visibilitychange', passer); addEventListener('online', () => { derniere = 0; passer(); });
  setTimeout(passer, 2500);
  // L'heure commune : rappel sur l'écran tant que l'application est ouverte ou gardée en arrière-plan.
  setInterval(() => {
    const p = prochain(), k = p && String(+p.d); if (!p || Math.abs(Date.now() - p.d) > 5 * 6e4 || Date.now() < +p.d || lire('yeshaya:couple-sonne', '') === k) return;
    if (!p.nuit && maFinDuJour()) return;
    ecrire('yeshaya:couple-sonne', k);
    const discret = estDiscret(), texte = p.nuit ? `Votre ${nomSoiree(p.nuit.fiche).toLowerCase()} commence.` : 'C\'est votre heure de prière à deux.';
    if ('Notification' in window && Notification.permission === 'granted') navigator.serviceWorker?.ready.then((sw) => sw.showNotification(discret ? 'Rappel' : 'Prier en couple', { body: discret ? 'C\'est l\'heure.' : texte, tag: 'couple-heure', icon: '/icons/yeshaya-prune-192.png', data: { lien: '#/priere/couple' } })).catch(() => {});
    if (!discret) notifier?.(texte);
  }, 20000);
}
export const autreAujourdhui = (l = lien.valeur) => (l?.jours || []).find((x) => x.role === AUTRE[l.moi] && x.date === aujourdhui()) || null;

// ---------- La fidélité ----------
// Les sept derniers jours et les trente derniers, pour chacun et pour les deux. Aucun classement, aucun reproche.
export function fidelite(l = lien.valeur, mes = mesHeures.valeur, v = pq.valeur) {
  const moi = l?.moi || 'mari', autre = AUTRE[moi], fini = { [moi]: new Map(mes.filter((x) => x.fin).map((x) => [x.date, x])), [autre]: new Map() };
  for (const x of l?.jours || []) if (x.fin) fini[x.role].set(x.date, x);
  // Les jours cochés avant que les heures ne soient notées comptent aussi.
  for (const [k, d] of Object.entries(v?.dates || {})) if (k.startsWith(ID + '-') && !k.endsWith('-0') && !fini[moi].has(d)) fini[moi].set(d, { date: d });
  const jour = (k) => { const d = new Date(); d.setDate(d.getDate() - k); return aujourdhui(d); };
  const semaine = Array.from({ length: 7 }, (_, k) => jour(6 - k)), mois = Array.from({ length: 30 }, (_, k) => jour(k));
  const deux = (d) => fini.mari.has(d) && fini.epouse.has(d), compter = (t, f) => t.filter(f).length;
  const dernier = (r) => [...fini[r].values()].sort((a, b) => (a.date < b.date ? 1 : -1))[0] || null;
  return { semaine, moi, autre, a: (r, d) => fini[r].has(d), deux, semaineDeux: compter(semaine, deux), moisDeux: compter(mois, deux), mois: { mari: compter(mois, (d) => fini.mari.has(d)), epouse: compter(mois, (d) => fini.epouse.has(d)) }, dernier: { mari: dernier('mari'), epouse: dernier('epouse') } };
}

// ---------- L'ordre d'une prière à deux ----------
// Les nouvelles se prennent avant de prier. Ensuite la prière d'ouverture vient toujours en premier ; après elle, le thème du jour décide :
// la repentance (le plus souvent), la louange, ou l'action de grâce. Les textes ne changent pas, seulement leur place.
const D_ABORD = {
  louange: [2, 18, 23, 28, 30, 39, 46, 50, 53, 54, 58, 89, 97, 119, 120, 150, 156, 157, 160, 169, 170, 174, 175, 177, 178, 179, 187, 194, 198, 213, 215, 216, 217, 218, 223, 226, 231, 232, 237, 240, 242, 243, 244, 245, 298, 304, 312, 316, 333, 334, 335, 342, 344, 346, 347, 348, 349, 352, 353, 354, 357, 358, 359, 360, 364, 365],
  merci: [1, 3, 6, 8, 10, 14, 16, 17, 19, 29, 49, 55, 56, 60, 63, 69, 72, 80, 83, 87, 96, 115, 136, 140, 148, 154, 164, 172, 180, 181, 185, 204, 211, 212, 221, 222, 224, 246, 249, 261, 273, 274, 276, 286, 293, 331, 341, 355, 356, 361],
};
const DE_REPENTANCE = /pardon|confess|purifie|mal fait/i;
export function ordreSeance(phases, normal, n) {
  const dites = phases.find((p) => p.id === 'nouvelles')?.points || [], nouvelles = ['Comment s\'est passée ta journée ?', ...dites], l = phases.filter((p) => p.id !== 'nouvelles');
  if (!normal) return { nouvelles, phases: l.map((p, i) => (i ? p : { ...p, id: 'debut' })) };   // les soirées commencent déjà par la prière d'ouverture
  const [o, ...suite] = l, i = o.points.findIndex((t) => !DE_REPENTANCE.test(t));
  const debut = { id: 'debut', titre: 'Prière d\'ouverture', seul: true, points: i < 0 ? [] : [o.points[i]] }, repentance = { ...o, titre: 'Repentance', points: o.points.filter((_, k) => k !== i) };
  const quoi = D_ABORD.louange.includes(n) ? 'louange' : D_ABORD.merci.includes(n) ? 'merci' : '';
  if (!quoi) return { nouvelles, phases: [debut, repentance, ...suite] };
  const tete = [suite.find((p) => p.id === quoi), suite.find((p) => p.id === (quoi === 'merci' ? 'louange' : 'merci'))];
  return { nouvelles, phases: [debut, ...tete, repentance, ...suite.filter((p) => !tete.includes(p))] };
}

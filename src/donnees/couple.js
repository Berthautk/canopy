// Prier en couple sur deux téléphones (serveur : /api/couple). Le même programme, le même jour, chacun sur son téléphone.
// Sans lien, tout marche quand même : la fiche et les heures restent alors sur ce téléphone.
import { signal } from '../outils/signal.js';
import { pq, configurer, profilDe, aujourdhui, faitsDe, terminerJourPQ, debutCycleBloque, poserAvancement } from './pourQuelquun.js';
import { formaterCode } from './suivi.js';
import { estDiscret } from './discret.js';

const ID = 'couple-31', JOURS = 31;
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
export const NUITS = [6, 13, 20, 27];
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
// Une prière commencée le soir et finie après minuit appartient au jour où elle a commencé.
const hier = () => { const d = new Date(); d.setDate(d.getDate() - 1); return aujourdhui(d); };
export const dateDe = (jour) => {
  const n = prevu.valeur.nuit; if (n?.fiche === jour && [hier(), aujourdhui()].includes(n.date)) return n.date;
  return (new Date().getHours() < 12 && mesHeures.valeur.some((x) => x.date === hier() && x.jour === jour && x.debut >= '17:00' && !x.fin) ? hier() : aujourdhui());
};
const marquer = async (jour, champ, date = dateDe(jour)) => {
  const l = [...mesHeures.valeur], i = l.findIndex((x) => x.date === date);
  const x = i < 0 ? { date } : { ...l[i] };
  if (champ === 'debut' ? x.debut : x.fin && x.jour === jour) return;
  x.jour = jour; x[champ] ||= heure(); if (i < 0) l.push(x); else l[i] = x;
  mesHeures.valeur = l.slice(-120); ecrire('yeshaya:couple-heures', mesHeures.valeur);
  if (enCours) await enCours; return synchroniser();
};
export const ouvrirPriere = (jour, date) => marquer(jour, 'debut', date);
export async function finirPriere(jour, date = dateDe(jour)) {
  // Déjà prié par l'autre : l'avancement du couple ne bouge pas, seule ma prière est ajoutée.
  if (!faitsDe(ID).includes(jour) && !(jour === JOURS && debutCycleBloque(ID))) await terminerJourPQ(ID, jour, JOURS, true, date);
  if (prevu.valeur.nuit?.fiche === jour) proposer('nuit', null).catch(() => {});
  await marquer(jour, 'fin', date);
}
export const maFinDuJour = () => mesHeures.valeur.find((x) => x.date === aujourdhui() && x.fin) || null;
export const envoyerPlace = (place) => api('place', { ...cles(), ...(place === undefined ? {} : { place }) });
export const appeler = () => api('appeler', cles());
export async function proposer(quoi, valeur) {
  if (lien.valeur?.relie) return recevoir(await api('proposer', { ...cles(), quoi, valeur }));
  poserPrevu({ [quoi]: valeur && { ...valeur, ok: true } });
}
export const accepter = async (quoi) => recevoir(await api('accepter', { ...cles(), quoi, valeur: prevu.valeur[quoi] }));
// Une nuit gardée pour le week-end n'arrête pas le programme : le jour suivant s'ouvre, et la nuit reste à faire.
export function vueCouple(v = pq.valeur, nuit = prevu.valeur.nuit) {
  const f = faitsDe(ID, v); if (!v || !nuit || f.includes(nuit.fiche)) return v;
  return { ...v, faits: { ...v.faits, [ID]: [...f, nuit.fiche] }, dates: { ...v.dates, [`${ID}-${nuit.fiche}`]: v.dates?.[`${ID}-${nuit.fiche - 1}`] || '' } };
}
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
  const f = new Date(+d + (quoi === 'nuit' ? dureeNuit(x) : 30) * 6e4), titre = estDiscret() ? 'Rendez-vous' : quoi === 'nuit' ? 'Nuit de prière en couple' : 'Prier en couple';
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
  document.addEventListener('visibilitychange', passer); addEventListener('online', () => { derniere = 0; passer(); });
  setTimeout(passer, 2500);
  // L'heure commune : rappel sur l'écran tant que l'application est ouverte ou gardée en arrière-plan.
  setInterval(() => {
    const p = prochain(), k = p && String(+p.d); if (!p || Math.abs(Date.now() - p.d) > 5 * 6e4 || Date.now() < +p.d || lire('yeshaya:couple-sonne', '') === k) return;
    if (!p.nuit && maFinDuJour()) return;
    ecrire('yeshaya:couple-sonne', k);
    const discret = estDiscret(), texte = p.nuit ? 'Votre nuit de prière commence.' : 'C\'est votre heure de prière à deux.';
    if ('Notification' in window && Notification.permission === 'granted') navigator.serviceWorker?.ready.then((sw) => sw.showNotification(discret ? 'Rappel' : 'Prier en couple', { body: discret ? 'C\'est l\'heure.' : texte, tag: 'couple-heure', icon: '/icons/logo-y-icon-192.png', data: { lien: '#/priere/couple' } })).catch(() => {});
    if (!discret) notifier?.(texte);
  }, 20000);
}
export const autreAujourdhui = (l = lien.valeur) => (l?.jours || []).find((x) => x.role === AUTRE[l.moi] && x.date === aujourdhui()) || null;

// ---------- La fidélité ----------
// Les sept derniers jours et les trente derniers, pour chacun et pour les deux. Aucun classement, aucun reproche.
export function fidelite(l = lien.valeur, mes = mesHeures.valeur) {
  const moi = l?.moi || 'mari', autre = AUTRE[moi], fini = { [moi]: new Map(mes.filter((x) => x.fin).map((x) => [x.date, x])), [autre]: new Map() };
  for (const x of l?.jours || []) if (x.fin) fini[x.role].set(x.date, x);
  const jour = (k) => { const d = new Date(); d.setDate(d.getDate() - k); return aujourdhui(d); };
  const semaine = Array.from({ length: 7 }, (_, k) => jour(6 - k)), mois = Array.from({ length: 30 }, (_, k) => jour(k));
  const deux = (d) => fini.mari.has(d) && fini.epouse.has(d), compter = (t, f) => t.filter(f).length;
  const dernier = (r) => [...fini[r].values()].sort((a, b) => (a.date < b.date ? 1 : -1))[0] || null;
  return { semaine, moi, autre, a: (r, d) => fini[r].has(d), deux, semaineDeux: compter(semaine, deux), moisDeux: compter(mois, deux), mois: { mari: compter(mois, (d) => fini.mari.has(d)), epouse: compter(mois, (d) => fini.epouse.has(d)) }, dernier: { mari: dernier('mari'), epouse: dernier('epouse') } };
}

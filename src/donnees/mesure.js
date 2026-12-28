// Comptage anonyme : actif pour tout le monde, sans question à l'entrée (l'information est dans la politique de confidentialité),
// et désactivable dans Paramètres → Données et confidentialité (« Compter ma visite »).
// Ce qui part : des compteurs par jour, par exemple « ouverture:priere = 3 » ou « decision = 1 ».
// Ce qui ne part jamais : nom, profil, journal de prière, notes, adresse, pays. L'identifiant du téléphone est un nombre aléatoire, sans lien avec la personne.
// En plus : un battement par minute tant que l'application est ouverte à l'écran (« personnes connectées en ce moment »).
// Hors ligne, les compteurs attendent sur le téléphone et partent au retour d'internet.
import { nouvelleCle, ajouterConversation, messagerieOuverte } from './messages.js';
import { numeroDuJour } from './priereDuJour.js';
import { jourDeDouala } from '../outils/jour.js';
import { get, set, del } from 'idb-keyval';
import { reglages, modifierReglages } from './reglages.js';

const CLE_FILE = 'yeshaya:mesure-file';
const URL_ENVOI = '/api/evenements';
let file = null, minuteur = null;

const ecarte = () => { try { return localStorage.getItem('yeshaya:ne-pas-compter') === '1' || navigator.webdriver === true || /\.yeshaya\.pages\.dev$/.test(location.hostname); } catch { return false; } };   // un robot de test n'est pas une personne ; appareil de l'administrateur ou de test ; les visites de l'aperçu ne comptent pas
const actif = () => reglages.valeur.compterVisite !== false && !ecarte();   // actif, sauf si la personne l'a coupé dans les Paramètres
const jour = () => jourDeDouala();   // la journée commence à minuit, heure du Cameroun
const propre = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

// Une seule lecture, partagée : sinon deux compter() lancés en même temps lisent chacun leur copie et l'une écrase l'autre (compteurs perdus).
let lecture = null;
async function charger() {
  if (file) return file;
  lecture = lecture || (async () => { try { file = (await get(CLE_FILE)) || { jours: {} }; } catch { file = { jours: {} }; } return file; })();
  return lecture;
}
function sauverPlusTard() { clearTimeout(minuteur); minuteur = setTimeout(() => set(CLE_FILE, file).catch(() => {}), 800); }

// compter('ouverture', 'priere') ou compter('decision')
export async function compter(type, detail) {
  if (!actif()) return;
  const cle = propre(type) + (detail ? ':' + propre(detail) : '');
  const f = await charger(), j = jour();
  f.jours[j] = f.jours[j] || {};
  f.jours[j][cle] = (f.jours[j][cle] || 0) + 1;
  sauverPlusTard();
}

// Les compteurs partent par paquets numérotés. Un paquet reste sur le téléphone jusqu'à ce que le serveur confirme,
// et le serveur ignore un numéro déjà reçu : rien n'est perdu et rien n'est compté deux fois, même sur un réseau lent.
// (Avant le 24 déc. 2026, sortir de l'application pendant un envoi renvoyait les mêmes chiffres une deuxième fois.)
let enEnvoi = false;
const numero = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => x.toString(16).padStart(2, '0')).join('');
export async function envoyer({ balise = false } = {}) {
  if (!actif() || !navigator.onLine || !reglages.valeur.premierLancementVu) return;   // rien ne part avant l'accord de la première ouverture
  const f = await charger();
  f.paquets = f.paquets || [];
  if (Object.keys(f.jours).length) { f.paquets.push({ id: numero(), jours: f.jours }); f.jours = {}; clearTimeout(minuteur); set(CLE_FILE, f).catch(() => {}); }
  if (!f.paquets.length) return;
  // En sortant de l'application : envoi sans attendre de réponse. Le paquet est gardé et sera confirmé à la prochaine ouverture.
  if (balise && navigator.sendBeacon) { for (const p of f.paquets.slice(-3)) navigator.sendBeacon(URL_ENVOI, new Blob([JSON.stringify(p)], { type: 'application/json' })); return; }
  if (enEnvoi) return;
  enEnvoi = true;
  try {
    for (const p of [...f.paquets]) {
      const r = await fetch(URL_ENVOI, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(p), keepalive: true });
      if (!r.ok && r.status !== 400 && r.status !== 413) break;   // refusé pour toujours (400, 413) : on ne le renvoie pas sans fin
      f.paquets = f.paquets.filter((x) => x.id !== p.id); set(CLE_FILE, f).catch(() => {});
    }
  } catch { /* pas de réseau : on réessaiera */ } finally { enEnvoi = false; }
}

export async function choisirComptage(oui) {
  await modifierReglages({ compterVisite: !!oui });
  if (!oui) { file = { jours: {} }; try { await del(CLE_FILE); } catch {} }
  else { marquerPresence(); battre(); }
}

// Un battement par minute tant que l'application est ouverte à l'écran : le serveur compte ces battements
// pour dire combien de personnes sont connectées en ce moment. Il ne reçoit rien d'autre qu'un numéro aléatoire de téléphone.
let dernierBattement = 0, rythme = null, jourEnvoye = '', idMemoire = '';
// Un identifiant ALÉATOIRE par téléphone (sans lien avec la personne), pour compter les personnes uniques sans compter deux fois la même.
function idAppareil() {
  try {
    let id = localStorage.getItem('yeshaya:id-compteur');
    if (!id) { id = (crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, '0')).join('')); localStorage.setItem('yeshaya:id-compteur', id); }
    return id;
  } catch { return idMemoire || (idMemoire = Math.random().toString(16).slice(2).padEnd(20, '0') + Date.now().toString(16)); }
}
function battre() {
  if (!actif() || !reglages.valeur.premierLancementVu || !navigator.onLine || document.visibilityState !== 'visible') return;
  if (Date.now() - dernierBattement < 50000 && jourEnvoye === jour()) return;   // jamais deux battements dans la même minute (sortir et revenir ne compte pas double)
  dernierBattement = Date.now();
  const debut = jourEnvoye !== jour(), avant = jourEnvoye; jourEnvoye = jour();
  try { fetch('/api/presence', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: idAppareil(), debut }), keepalive: true }).then((r) => { if (!r.ok) jourEnvoye = avant; }).catch(() => { jourEnvoye = avant; }); } catch { /* hors ligne */ }
}
function suivrePresence() {
  clearInterval(rythme); rythme = null;
  if (document.visibilityState === 'visible') { battre(); rythme = setInterval(battre, 60000); }
}

// Un appareil compte une seule fois par jour comme « actif », et une seule fois en tout comme « nouvel appareil ».
// Aucun identifiant n'est envoyé : seulement le chiffre 1, ajouté au total du jour.
function marquerPresence() {
  if (!actif()) return;
  try {
    const j = jour();
    const premiere = localStorage.getItem('yeshaya:premiere-visite');
    if (premiere && premiere !== j && localStorage.getItem('yeshaya:dernier-jour-actif') !== j) compter('appareil-revenu');
    if (!premiere) { localStorage.setItem('yeshaya:premiere-visite', j); compter('nouvel-appareil'); }
    if (localStorage.getItem('yeshaya:dernier-jour-actif') !== j) { localStorage.setItem('yeshaya:dernier-jour-actif', j); compter('appareil-actif'); }
  } catch { /* stockage indisponible */ }
}

// Test depuis l'espace administrateur : dit si CE téléphone est compté et si le serveur répond (envoie un vrai battement).
export async function testerComptage() {
  const r = { exclu: ecarte(), coupe: reglages.valeur.compterVisite === false, enLigne: navigator.onLine, id: idAppareil().slice(0, 6) };
  if (r.exclu || r.coupe || !r.enLigne) return r;
  try { const x = await fetch('/api/presence', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: idAppareil(), debut: true }), cache: 'no-store' }); r.statut = x.status; r.reponse = (await x.text()).slice(0, 120); }
  catch (e) { r.erreur = String(e?.message || e).slice(0, 80); }
  return r;
}

export function demarrerMesure() {
  marquerPresence();
  suivrePresence();
  document.addEventListener('visibilitychange', suivrePresence);
  addEventListener('focus', marquerPresence);
  setTimeout(() => envoyer(), 8000);
  addEventListener('online', () => envoyer());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') envoyer({ balise: true }); });
}

// Ce que l'on compte quand une page s'ouvre (section et contenu, jamais de texte saisi).
export function compterPage(segments) {
  const [a, b, c] = segments;
  if (!a) return;
  compter('ouverture', a);
  if (b && /^[a-z0-9-]{2,30}$/.test(b)) compter('rubrique', a + '-' + (b === 'section' && c && /^[a-z0-9-]{2,30}$/.test(c) ? c : b));   // fréquence de chaque rubrique
  const contenus = { 'grandir/enseignement': 'enseignement', 'priere/theme': 'theme-priere',
    'evangeliser/outil': 'outil', 'evangeliser/approche': 'approche', 'evangeliser/article': 'article', 'evangeliser/dialogue': 'dialogue' };
  if (a === 'priere' && b === 'jour' && c) { const n = c === 'aujourdhui' ? numeroDuJour() : +c; if (n) compter('priere-du-jour', 'paul-' + n); return; }
  const t = contenus[a + '/' + b];
  if (t && c) compter(t, c);
  else if (a === 'grandir' && (b === 'nouveau-converti' || b === 'decouvrir-jesus')) compter('parcours', b + (c ? '-' + c : ''));
  else if (a === 'bible' && b === 'lire' && c) compter('bible-livre', c);
  else if (a === 'jouer' && b) compter('jeu', b);
}

// ----- Demandes de prière (envoyées seulement quand la personne appuie sur « Envoyer ») -----
const CLE_REQ = 'yeshaya:priere-a-envoyer';
export async function envoyerDemande(d) {
  let liste = []; try { liste = (await get(CLE_REQ)) || []; } catch {}
  if (d) liste.push({ ...d, cle: nouvelleCle(), date: new Date().toISOString() });   // la clé secrète qui permettra de lire la réponse
  const restent = [];
  for (const r of liste) {
    try { const x = await fetch('/api/priere', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ texte: r.texte, prenom: r.prenom, contact: r.contact, repondre: r.repondre, cle: r.cle }) });
      if (!x.ok) restent.push(r); else if ((await x.json().catch(() => ({}))).conversation) { messagerieOuverte.valeur = true; ajouterConversation(r); } }
    catch { restent.push(r); }
  }
  try { restent.length ? await set(CLE_REQ, restent) : await del(CLE_REQ); } catch {}
  return { envoye: !d || restent.length < liste.length || !restent.includes(liste[liste.length - 1]), enAttente: restent.length };
}
export const demandesEnAttente = async () => { try { return (await get(CLE_REQ)) || []; } catch { return []; } };
addEventListener?.('online', () => envoyerDemande());

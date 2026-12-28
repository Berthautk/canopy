// « Mes messages » : les échanges avec l'équipe, sans compte. À chaque envoi, le téléphone tire une clé secrète (32 octets au hasard).
// Elle seule permet de lire les réponses. Elle reste ici ; le serveur n'en garde qu'une empreinte. Aucune notification : seulement un point sur la cloche.
import { signal } from '../outils/signal.js';

const CLE = 'yeshaya:conversations', CLE_OUVERTE = 'yeshaya:messagerie';
const lire = () => { try { const l = JSON.parse(localStorage.getItem(CLE) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
export const conversations = signal(lire());   // [{ id, cle, sujet, icone, date, texte, messages, vu, fermee }]
const pasLus = (c) => (c.messages || []).filter((m) => m.de === 'equipe' && m.id > (c.vu || 0)).length;
const compter = () => conversations.valeur.reduce((n, c) => n + pasLus(c), 0);
export const nonLus = signal(compter());
export const aReponse = (c) => pasLus(c) > 0;
function garder(l) {
  conversations.valeur = l; nonLus.valeur = compter();
  try { localStorage.setItem(CLE, JSON.stringify(l)); } catch { /* mémoire pleine */ }
}
const changer = (id, x) => garder(conversations.valeur.map((c) => (c.id === id ? { ...c, ...x } : c)));

export const messagerieOuverte = signal((() => { try { return localStorage.getItem(CLE_OUVERTE) === '1'; } catch { return false; } })());
let demande = 0;
export async function verifierMessagerie() {
  if (Date.now() - demande < 6e5) return;
  demande = Date.now();
  try {
    const d = await (await fetch('/api/messages', { signal: AbortSignal.timeout?.(10000) })).json();
    messagerieOuverte.valeur = d.ouverte === true; localStorage.setItem(CLE_OUVERTE, d.ouverte ? '1' : '');
  } catch { demande = 0; }
}

export function nouvelleCle() {
  const o = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
const appeler = async (corps) => {
  const r = await fetch('/api/messages', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corps), signal: AbortSignal.timeout?.(20000) });
  const d = await r.json().catch(() => ({}));
  return { ...d, ok: r.ok && !!d.ok, statut: r.status };
};

// Le message est arrivé, et le serveur a ouvert une conversation : elle est gardée ici.
export function ajouterConversation(d) {
  if (conversations.valeur.some((c) => c.cle === d.cle)) return;
  garder([{ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), cle: d.cle, sujet: d.sujet || 'Mon message', icone: d.icone || 'question-bulle', date: d.date, texte: d.texteVu || d.texte, messages: [], vu: 0 }, ...conversations.valeur]);
}

// Les réponses sont demandées à l'ouverture de l'application, au retour dessus, et sur la page « Mes messages ».
let dernier = 0, enCours = null;
export async function chercherReponses(force = false) {
  if (enCours) { if (!force) return enCours; await enCours; }   // une lecture partie avant l'envoi ne contient pas le nouveau message : on relit après elle
  const l = conversations.valeur.filter((c) => !c.fermee).slice(0, 40);
  if (!l.length || (!force && Date.now() - dernier < 60000)) return;
  dernier = Date.now();
  enCours = (async () => {
    try {
      const d = await appeler({ action: 'lire', cles: l.map((c) => c.cle) });
      if (!d.ok || !Array.isArray(d.conversations)) return;
      const par = new Map(l.map((c, k) => [c.id, d.conversations[k]]));
      garder(conversations.valeur.map((c) => (!par.has(c.id) ? c : par.get(c.id) ? { ...c, messages: par.get(c.id).messages } : { ...c, fermee: true })));
    } catch { /* sans internet : on garde ce qui est déjà là */ } finally { enCours = null; }
  })();
  return enCours;
}
export const marquerLue = (id) => { const c = conversations.valeur.find((x) => x.id === id); if (c && pasLus(c)) changer(id, { vu: Math.max(...c.messages.map((m) => m.id)) }); };

export async function repondreEquipe(c, texte) {
  try {
    const d = await appeler({ action: 'repondre', cle: c.cle, texte });
    if (d.ok) { dernier = 0; await chercherReponses(true); return ''; }
    if (d.statut === 404) changer(c.id, { fermee: true });
    return d.erreur || "Ton message n'est pas parti. Réessaie dans un moment.";
  } catch { return "Pas d'internet : ton message n'est pas parti. Il reste écrit ici, réessaie plus tard."; }
}
// Effacer : sur le serveur d'abord (le message et les réponses), puis sur ce téléphone.
export async function effacerConversation(c) {
  try {
    if (!c.fermee) { const d = await appeler({ action: 'effacer', cle: c.cle }); if (!d.ok && d.statut !== 404) return "Rien n'a été effacé. Réessaie dans un moment."; }
  } catch { return "Pas d'internet : rien n'a été effacé. Réessaie quand tu seras connecté."; }
  garder(conversations.valeur.filter((x) => x.id !== c.id));
  return '';
}

export function demarrerMessages() {
  const f = () => { if (document.hidden) return; verifierMessagerie(); chercherReponses(); };
  setTimeout(f, 1500); document.addEventListener('visibilitychange', f); addEventListener('online', f);
}

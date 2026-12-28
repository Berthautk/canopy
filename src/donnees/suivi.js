// Lien berger ↔ disciple (serveur : /api/suivi). Les réponses du carnet sont envoyées automatiquement
// au berger quand le disciple est relié, bilan de vie compris (il fait partie du carnet du thème 1).
import { signal } from '../outils/signal.js';
import { lireCarnet, lireDisciples, ecrireDisciples, quandCarnetChange, effacerBilan } from './carnet.js';

const lire = (cle, defaut) => { try { const v = localStorage.getItem(cle); return v ? JSON.parse(v) : defaut; } catch { return defaut; } };
const ecrire = (cle, v) => { try { v == null ? localStorage.removeItem(cle) : localStorage.setItem(cle, JSON.stringify(v)); } catch {} };

export async function api(action, corps = {}) {
  let r;
  try { r = await fetch('/api/suivi', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, ...corps }), signal: AbortSignal.timeout?.(15000) }); }
  catch { throw new Error('Pas de connexion internet. Réessaie quand tu as du réseau.'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.ok) throw Object.assign(new Error(d.erreur || 'Le serveur ne répond pas correctement (' + r.status + ').'), { fin: r.status === 404 && /n'existe pas/.test(d.erreur || '') ? 'berger' : r.status === 403 && d.erreur === 'accès refusé' ? 'telephone' : null });
  return d;
}
// Retrouve le code dans tout le message collé depuis WhatsApp (« Bonjour Ruth ! … Ton code : ABC-1234 … »).
// On cherche d'abord après le mot « code », puis partout. Rien trouvé : null.
export function extraireCode(texte) {
  const t = String(texte || ''), apres = t.split(/code\s*:/i).slice(1).join(' '), forme = /(?:^|[^A-Za-z0-9])([A-HJ-NP-Z2-9]{3}-[A-HJ-NP-Z2-9]{4})/;
  const m = forme.exec(apres) || forme.exec(t);
  if (m) return m[1];
  const seul = t.replace(/[^A-Za-z0-9]/g, '');
  return seul.length === 7 ? formaterCode(seul) : null;
}
export const formaterCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7).replace(/^(.{3})(.+)$/, '$1-$2');

// ---------- Côté disciple ----------
// { mode: 'relie' | 'seul' | 'attente' (il a demandé à revenir depuis un autre téléphone, son berger n'a pas encore accepté), code, cle, prenom, pas }
export const lienDisciple = signal(lire('yeshaya:suivi-disciple', null));
const garderLien = (l) => { if (l?.reste) l = { ...l, reste: l.reste.filter((x) => x !== l.pas) }; lienDisciple.valeur = l; ecrire('yeshaya:suivi-disciple', l); };
// Le lien n'existe plus côté serveur : le berger a arrêté le suivi (« berger »), ou le carnet est relié sur un autre
// téléphone (« telephone »). La personne garde ses réponses et continue seule ; on garde le code pour réessayer.
const couper = (fin) => { const l = lienDisciple.valeur; if (l?.mode === 'relie') garderLien({ ...l, mode: 'seul', arret: fin, rdv: '', lieu: '' }); };
// L'ordre du volume 1 a changé le 24 déc. 2026 (Bible, prière et rendez-vous quotidien juste après l'assurance du salut).
// Ceux qui étaient déjà en route gardent « reste » : les thèmes qu'ils n'ont pas encore faits, dans le nouvel ordre.
// Personne ne saute un thème, personne n'en refait un.
const ANCIEN = ['pas-01-le-salut', 'pas-02-assurance-du-salut', 'pas-03-la-tentation', 'pas-04-jesus-seigneur', 'pas-05-vivre-par-l-esprit', 'pas-06-dieu-me-parle', 'pas-07-je-parle-a-dieu', 'pas-08-rendez-vous-quotidien', 'pas-09-mon-eglise-locale', 'pas-10-temoigner', 'pas-11-bapteme-et-cene', 'pas-12-foyer-chretien', 'pas-13-suivre-jesus'];
const NOUVEAU = [0, 1, 5, 6, 7, 2, 4, 8, 10, 3, 9, 11, 12].map((i) => ANCIEN[i]);
const enRoute = (x) => { if (!x || x.ordre) return x; const i = ANCIEN.indexOf(x.pas); return { ...x, ordre: 2, ...(i > 1 ? { reste: NOUVEAU.filter((p) => ANCIEN.indexOf(p) > i) } : {}) }; };
if (lienDisciple.valeur && !lienDisciple.valeur.ordre) garderLien(enRoute(lienDisciple.valeur));
{ const l = lireDisciples(); if (l.some((x) => !x.ordre)) ecrireDisciples(l.map(enRoute)); }
// « Ton accueil a changé » : dit une seule fois, aux personnes qui suivaient déjà un parcours avant le nouvel accueil.
const CLE_ACCUEIL = 'yeshaya:accueil-change-vu';
export const accueilConnu = () => { try { localStorage.setItem(CLE_ACCUEIL, '1'); } catch { /* sans importance */ } };
export const accueilAChange = () => { try { return !localStorage.getItem(CLE_ACCUEIL); } catch { return false; } };
// Le parcours quitté reste sur ce téléphone, pour reprendre au même thème.
const CLE_QUITTE = 'yeshaya:parcours-quitte';
const garderQuitte = (l) => { if (l?.pas) ecrire(CLE_QUITTE, { pas: l.pas, prenom: l.prenom, ordre: l.ordre, ...(l.reste ? { reste: l.reste } : {}) }); };
export async function rejoindre(code, prenom) {
  const d = await api('rejoindre', { code: formaterCode(code), prenom, attendre: true });
  // Code déjà utilisé sur un autre téléphone : le berger doit d'abord accepter. Rien n'est reçu, rien n'est envoyé.
  if (d.attente) { accueilConnu(); garderLien({ ordre: 2, mode: 'attente', numero: d.numero, code: formaterCode(code), cle: d.cle, prenom: d.prenom, pas: d.pas, rdv: '', lieu: '', semaine: null, depuis: new Date().toISOString() }); return d; }
  accueilConnu();
  garderLien({ ordre: 2, mode: 'relie', code: formaterCode(code), cle: d.cle, prenom: d.prenom, pas: d.pas, rdv: d.rdv || '', lieu: d.lieu || '', semaine: d.semaine || null, depuis: new Date().toISOString() });
  // ce qui a déjà été écrit est envoyé tout de suite
  toutRenvoyer();
  envoyerTout();
  return d;
}
// Après l'accord du berger, les réponses déjà envoyées reviennent. Ce qui a été écrit pendant l'attente est gardé avec.
const fusion = (ancien, neuf) => {
  if (neuf === undefined || neuf === null || neuf === '') return ancien;
  if (Array.isArray(ancien) && Array.isArray(neuf)) return [...ancien, ...neuf.filter((x) => !ancien.some((y) => JSON.stringify(y) === JSON.stringify(x)))];
  if (ancien && neuf && typeof ancien === 'object' && typeof neuf === 'object' && !Array.isArray(ancien) && !Array.isArray(neuf)) return Object.fromEntries([...new Set([...Object.keys(ancien), ...Object.keys(neuf)])].map((k) => [k, fusion(ancien[k], neuf[k])]));
  return neuf;
};
async function reprendreApresAccord(l) {
  const d = await api('etat', { code: l.code, cle: l.cle, rendre: true });
  for (const [pas, data] of Object.entries(d.carnets || {})) ecrire('yeshaya:carnet:' + pas, fusion(data, lire('yeshaya:carnet:' + pas, null)));
  const { numero, ...reste } = l;
  garderLien({ ...reste, mode: 'relie', pas: d.pas, rdv: d.rdv || '', lieu: d.lieu || '', semaine: d.semaine || null });
  toutRenvoyer(); envoyerTout();
}
const toutRenvoyer = () => Object.keys(localStorage).filter((k) => /^yeshaya:carnet:(v\d-)?pas-/.test(k)).forEach((k) => aEnvoyer.add(k.slice('yeshaya:carnet:'.length)));
// Sans berger, c'est la personne qui passe au thème suivant : « Mon parcours » la suit (jamais en arrière).
export const avancerSeul = (pas, ordre) => { const l = lienDisciple.valeur; if (l?.mode === 'seul' && (l.reste?.includes(pas) || ordre.indexOf(pas) > ordre.indexOf(l.pas))) garderLien({ ...l, pas, semaine: null, depuis: new Date().toISOString() }); };
export const travaillerSeul = (prenom) => { const q = lire(CLE_QUITTE, null); accueilConnu(); garderLien({ ordre: 2, pas: 'pas-01-le-salut', ...q, mode: 'seul', prenom: (prenom || q?.prenom || '').trim(), depuis: new Date().toISOString() }); };
// Arrêter le lien avec son berger, et continuer à son rythme : même thème, même carnet.
export async function continuerSeul() {
  const l = lienDisciple.valeur;
  if (l?.mode === 'relie' || l?.mode === 'attente') { try { await api('supprimer', { code: l.code, cle: l.cle }); } catch {} }
  garderQuitte(l); travaillerSeul(l?.prenom);
}
export async function quitterLien(effacerServeur) {
  const l = lienDisciple.valeur;
  if (effacerServeur && (l?.mode === 'relie' || l?.mode === 'attente')) { try { await api('supprimer', { code: l.code, cle: l.cle }); } catch {} }
  garderQuitte(l); garderLien(null);
}
export async function actualiserDisciple() {
  const l = lienDisciple.valeur;
  if (l?.mode === 'attente') {
    try { if (!(await api('etat', { code: l.code, cle: l.cle })).attente) await reprendreApresAccord(l); }
    catch (err) { if (err.fin) { const { numero, ...reste } = l; garderLien({ ...reste, mode: 'seul', arret: err.fin === 'berger' ? 'berger' : 'refus' }); } }
    return;
  }
  if ((l?.mode !== 'relie' && !l?.arret) || l.arret === 'refus') return;
  try { const d = await api('etat', { code: l.code, cle: l.cle }); if (l.arret) { const { arret, ...reste } = l; garderLien({ ...reste, mode: 'relie', pas: d.pas, rdv: d.rdv || '', lieu: d.lieu || '', semaine: d.semaine || null }); toutRenvoyer(); envoyerTout(); } else if (d.pas !== l.pas || (d.rdv || '') !== (l.rdv || '') || (d.lieu || '') !== (l.lieu || '') || JSON.stringify(d.semaine || null) !== JSON.stringify(l.semaine || null)) garderLien({ ...l, depuis: d.pas !== l.pas ? new Date().toISOString() : l.depuis, pas: d.pas, rdv: d.rdv || '', lieu: d.lieu || '', semaine: d.semaine || null }); } catch (err) { if (err.fin) couper(err.fin); }
}
// À l'ouverture et à chaque retour sur l'application : le thème, le rendez-vous et la recommandation du berger. Sans réseau, on garde ce qu'on sait.
let demande = 0;
export const nouvellesDuBerger = () => { if (Date.now() - demande < 15000) return Promise.resolve(); demande = Date.now(); return actualiserDisciple().catch(() => {}); };
export const etatEnvoi = signal({ statut: 'ok', quand: null });   // 'ok' | 'envoi' | 'attente'
const aEnvoyer = new Set(lire('yeshaya:suivi-a-envoyer', []));
let minuteur = null;
export function planifierEnvoi(pas) {
  if (lienDisciple.valeur?.mode !== 'relie') return;
  aEnvoyer.add(pas); ecrire('yeshaya:suivi-a-envoyer', [...aEnvoyer]);
  etatEnvoi.valeur = { ...etatEnvoi.valeur, statut: 'envoi' };
  clearTimeout(minuteur); minuteur = setTimeout(envoyerTout, 2500);
}
export async function envoyerTout() {
  const l = lienDisciple.valeur; if (l?.mode !== 'relie' || !aEnvoyer.size) return;
  for (const pas of [...aEnvoyer]) {
    try { await api('envoyer', { code: l.code, cle: l.cle, pas, data: lireCarnet(pas) }); aEnvoyer.delete(pas); }
    catch (err) { if (err.fin) couper(err.fin); etatEnvoi.valeur = { statut: 'attente', quand: etatEnvoi.valeur.quand }; ecrire('yeshaya:suivi-a-envoyer', [...aEnvoyer]); return; }
  }
  ecrire('yeshaya:suivi-a-envoyer', [...aEnvoyer]);
  etatEnvoi.valeur = { statut: 'ok', quand: new Date().toISOString() };
}
quandCarnetChange((pas) => planifierEnvoi(pas));
if (typeof window !== 'undefined') { addEventListener('online', envoyerTout); setTimeout(envoyerTout, 4000); }

// ---------- Côté berger ----------
export async function creerDisciple(prenom) {
  const d = await api('creer', { prenom: prenom.trim() });
  const nouveau = { ordre: 2, id: 'd' + Date.now().toString(36), prenom: prenom.trim(), code: d.code, cle: d.cle, pas: 'pas-01-le-salut', versets: [], notes: '', rdv: '', accueil: false };
  ecrireDisciples([...lireDisciples(), nouveau]);
  return nouveau;
}
export async function renommerDisciple(dsc, prenom) {
  const p = String(prenom || '').trim();
  if (p.length < 2) throw new Error('Le prénom est trop court.');
  if (dsc.code) await api('renommer', { code: dsc.code, cle: dsc.cle, prenom: p });
  ecrireDisciples(lireDisciples().map((x) => (x.id === dsc.id ? { ...x, prenom: p } : x)));
  return p;
}
// Côté converti : tout effacer de ce téléphone (lien, prénom, réponses, bilan de vie).
export async function effacerMesDonnees() {
  const l = lienDisciple.valeur;
  if (l?.mode === 'relie' || l?.mode === 'attente') { try { await api('supprimer', { code: l.code, cle: l.cle }); } catch {} }
  garderLien(null); ecrire(CLE_QUITTE, null);
  try { Object.keys(localStorage).filter((k) => k.startsWith('yeshaya:carnet:') || k === 'yeshaya:suivi-a-envoyer').forEach((k) => localStorage.removeItem(k)); } catch {}
  aEnvoyer.clear();
  effacerBilan();
}
// Le rendez-vous affiché au berger est celui que son disciple voit. Une date écrite autrefois sans être enregistrée
// devient un brouillon : la fiche la propose, au lieu de la montrer comme fixée.
export async function etatDuDisciple(dsc) {
  const s = await api('etat', { code: dsc.code, cle: dsc.cle }), x = lireDisciples().find((y) => y.id === dsc.id);
  if (x && x.rdv === dsc.rdv && ((x.rdv || '') !== (s.rdv || '') || (x.lieu || '') !== (s.lieu || ''))) {
    const brouillon = Date.parse(x.rdv) > Date.now() ? { rdv: x.rdv, lieu: x.lieu || '' } : undefined;
    ecrireDisciples(lireDisciples().map((y) => (y.id === dsc.id ? { ...y, rdv: s.rdv || '', lieu: s.lieu || '', brouillon } : y)));
  }
  return s;
}
// Le code d'invitation ne sert qu'une fois. Si le disciple change de téléphone, le berger le rouvre :
// la nouvelle liaison remplace l'ancienne, donc l'ancien téléphone perd l'accès au carnet.
export async function rouvrirCode(dsc) { return api('rouvrir', { code: dsc.code, cle: dsc.cle }); }
// Il demande à revenir depuis un autre téléphone : le berger accepte ou refuse, en renvoyant le numéro qu'il a vérifié.
export async function repondreDemande(dsc, numero, accord) { return api('repondre', { code: dsc.code, cle: dsc.cle, numero, accord }); }
export async function avancerDisciple(dsc, pas) {
  if (dsc.code) await api('avancer', { code: dsc.code, cle: dsc.cle, pas });
  ecrireDisciples(lireDisciples().map((x) => (x.id === dsc.id ? { ...x, pas, dernier: x.pas, ...(x.reste ? { reste: x.reste.filter((y) => y !== pas) } : {}) } : x)));
}
export async function retirerDisciple(dsc) {
  if (dsc.code) { try { await api('supprimer', { code: dsc.code, cle: dsc.cle }); } catch {} }
  ecrireDisciples(lireDisciples().filter((x) => x.id !== dsc.id));
}

// Fin de rencontre : le berger dit où ils se sont arrêtés. Le disciple voit ses conseils pour la semaine.
export async function fixerSemaine(dsc, semaine) {
  const { lecon, mot, termine, garder } = semaine;
  const s = { pas: semaine.pas, fini: !!semaine.fini, partie: semaine.partie ?? -1, quand: (garder && dsc.semaine?.quand) || new Date().toISOString(), ...(lecon && { lecon }), ...(mot && { mot }), ...(termine && { termine }) };
  if (dsc.code) await api('semaine', { code: dsc.code, cle: dsc.cle, ...s, ...(garder && { garder }) });
  ecrireDisciples(lireDisciples().map((x) => (x.id === dsc.id ? { ...x, semaine: s } : x)));
  return s;
}

// Le berger fixe le rendez-vous : le disciple le verra à l'ouverture de l'application (accueil + rappel).
export async function fixerRdv(dsc, rdv, lieu) {
  if (dsc.code) await api('rdv', { code: dsc.code, cle: dsc.cle, rdv: rdv || '', lieu: lieu || '' });
  ecrireDisciples(lireDisciples().map((x) => (x.id === dsc.id ? { ...x, rdv: rdv || '', lieu: lieu || '', brouillon: undefined } : x)));
}

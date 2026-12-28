import { reglages } from '../donnees/reglages.js';
// Lecture à voix haute avec la voix de synthèse du téléphone (Web Speech API) :
// aucun fichier à télécharger, fonctionne hors ligne si une voix française est installée.
import { signal } from '../outils/signal.js';
import { lireReference, ecrireReference } from '../bible/references.js';
import { textePassage } from '../bible/bible.js';
import { pause as pauseAudio } from './lecteur.js';

export const VITESSES_VOIX = [0.8, 1, 1.2];
export const voix = signal({ id: null, index: 0, total: 0, lecture: false, termine: false, phrases: [], iPhrase: 0, mot: null, attente: 0, nom: null, vitesse: 1, disponible: true, muet: typeof speechSynthesis === 'undefined', aucuneVoixFr: false });
// « disponible » est toujours vrai : sans voix (pas de synthèse vocale, ou synthèse muette), la lecture continue sans son,
// le texte défile et se colore à un rythme de lecture, avec pause / précédent / suivant.
const maj = (c) => { voix.valeur = { ...voix.valeur, ...c }; };

// La règle de toute l'application : la voix lit UNE page, puis elle s'arrête. « page » = les numéros des blocs de la page affichée, dans l'ordre.
// Seule la personne change de page (« Suivant ») ; l'écran relance alors la voix sur la nouvelle page.
let page = [];
let blocs = [], phrases = [], silences = [], iPhrase = 0, generation = 0, dernierSigne = 0;
const CPS_LECTURE = 13, DELAI_DEMARRAGE = 9000;   // rythme de lecture sans voix (caractères par seconde) ; attente avant de conclure que la voix est muette
const synthese = () => (typeof speechSynthesis !== 'undefined' ? speechSynthesis : null);
const arretSynthese = () => { try { synthese()?.cancel(); } catch {} };
let minuteurMuet = null;

// Sur Android, la liste des voix est vide au premier appel : on attend l'événement « voiceschanged » (2 s au plus) avant de conclure.
let voixAttendues = false, enAttenteVoix = null;
const voixPretes = () => { try { return voixAttendues || speechSynthesis.getVoices().length > 0; } catch { return true; } };
function attendreVoix() {
  if (enAttenteVoix) return enAttenteVoix;
  enAttenteVoix = new Promise((fin) => {
    const sortir = () => { voixAttendues = true; enAttenteVoix = null; try { speechSynthesis.removeEventListener('voiceschanged', sortir); } catch {} fin(); };
    try { speechSynthesis.addEventListener('voiceschanged', () => { if (speechSynthesis.getVoices().length) sortir(); }); speechSynthesis.getVoices(); } catch { sortir(); return; }
    setTimeout(sortir, 2000);
  });
  return enAttenteVoix;
}
// Le navigateur refuse parfois de parler sans geste de la personne : on reprend dès qu'elle touche l'écran, au lieu de renoncer à la voix.
let geste = null;
function attendreGeste(i, g) {
  if (geste) removeEventListener('pointerdown', geste, true);
  geste = () => { removeEventListener('pointerdown', geste, true); geste = null; if (g === generation) { arretSynthese(); direPhrase(i, g); } };
  addEventListener('pointerdown', geste, true);
}

// Garder l'écran allumé pendant la lecture : le navigateur coupe la voix de synthèse quand le téléphone se met en veille.
let eveil = null;
async function garderEveille() {
  try { if ('wakeLock' in navigator && !eveil && document.visibilityState === 'visible') { eveil = await navigator.wakeLock.request('screen'); eveil.addEventListener?.('release', () => { eveil = null; }); } } catch { eveil = null; }
}
function relacherEveil() { try { eveil?.release(); } catch {} eveil = null; }
// L'écran s'éteint : le téléphone peut couper la voix sans prévenir. Quand il se rallume, on redit la phrase en cours si la voix s'est tue ; la page, elle, n'a pas bougé.
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !voix.valeur.lecture) return;
  garderEveille();
  if (voix.valeur.muet || voix.valeur.attente > 0 || !synthese()) return;
  try { synthese().resume(); } catch {}
  const g = generation, avant = iPhrase;
  setTimeout(function voir() {
    if (g !== generation || !voix.valeur.lecture || iPhrase !== avant) return;
    if (synthese().speaking && !synthese().paused && Date.now() - dernierSigne < 30000) { setTimeout(voir, 3000); return; }   // elle dit parler : on vérifie encore
    pausePhrase = iPhrase; reprendreVoix();
  }, 1500);
});

// Lecture « de fond » : un son silencieux en boucle + la Media Session font reconnaître la lecture comme un média
// par le téléphone (notification avec Pause/Suivant, meilleure chance de continuer écran éteint ou dans une autre appli).
let silence = null;
function sonSilencieux() {
  if (silence || typeof Audio === 'undefined') return silence;
  const n = 8000, o = new DataView(new ArrayBuffer(44 + n)), e = (i, t) => [...t].forEach((c, k) => o.setUint8(i + k, c.charCodeAt(0)));
  e(0, 'RIFF'); o.setUint32(4, 36 + n, true); e(8, 'WAVEfmt '); o.setUint32(16, 16, true); o.setUint16(20, 1, true); o.setUint16(22, 1, true);
  o.setUint32(24, 8000, true); o.setUint32(28, 8000, true); o.setUint16(32, 1, true); o.setUint16(34, 8, true); e(36, 'data'); o.setUint32(40, n, true);
  for (let i = 0; i < n; i++) o.setUint8(44 + i, 128);
  silence = new Audio(URL.createObjectURL(new Blob([o.buffer], { type: 'audio/wav' }))); silence.loop = true; return silence;
}
function sessionMedia(actif) {
  try {
    if (!('mediaSession' in navigator)) return;
    const a = sonSilencieux();
    if (!actif) { a?.pause(); navigator.mediaSession.playbackState = 'paused'; return; }
    a?.play().catch(() => {});
    navigator.mediaSession.metadata = new MediaMetadata({ title: voix.valeur.nom || 'Écoute', artist: 'Yeshaya', artwork: [{ src: '/icons/yeshaya-prune-192.png', sizes: '192x192', type: 'image/png' }] });
    navigator.mediaSession.playbackState = 'playing';
    for (const [k, f] of [['play', () => reprendreVoix()], ['pause', () => pauseVoix()], ['previoustrack', () => sauterVoix(-1)], ['nexttrack', () => sauterVoix(1)], ['stop', () => arreterVoix()]]) { try { navigator.mediaSession.setActionHandler(k, f); } catch {} }
  } catch {}
}
// Le nom du contenu, montré par le téléphone pendant l'écoute (écran éteint).
export function nommerVoix(nom) { maj({ nom }); sessionMedia(true); }

// Le navigateur ne dit pas si une voix est d'homme ou de femme : on le devine par son nom.
const FEMMES = /amélie|amelie|audrey|aurélie|aurelie|marie|julie|denise|hortense|céline|celine|léa|lea|virginie|chantal|sylvie|eloise|éloïse|vivienne|brigitte|claire|charline|ariane|josephine|joséphine|coralie|yvette|female|femme|wavenet-a|wavenet-c|wavenet-e|neural2-a|neural2-c|fr-fr-x-fra|fr-fr-x-frc|fr-fr-x-vlf/i;
const HOMMES = /thomas|paul|henri|nicolas|daniel|claude|mathieu|jacques|antoine|guillaume|jérôme|jerome|alain|remy|rémy|yves|fabrice|gérard|gerard|jean|louis|maxime|male|homme|wavenet-b|wavenet-d|neural2-b|neural2-d|fr-fr-x-frb|fr-fr-x-frd|fr-fr-x-vlm/i;
export function genreVoix(v) { const n = `${v.name} ${v.voiceURI}`; return HOMMES.test(n) && !/female/i.test(n) ? 'homme' : FEMMES.test(n) ? 'femme' : '?'; }
export function voixFr() { try { return speechSynthesis.getVoices().filter((v) => v.lang?.toLowerCase().startsWith('fr')); } catch { return []; } }
function voixFrancaise() {
  const l = voixFr(), r = reglages.valeur;
  const choisie = r.voix && l.find((v) => v.voiceURI === r.voix);
  if (choisie) return choisie;
  const fr = l.filter((v) => /fr[-_]FR/i.test(v.lang)).concat(l);
  if (r.genreVoix === 'homme' || r.genreVoix === 'femme') { const g = fr.find((v) => genreVoix(v) === r.genreVoix); if (g) return g; }
  return l.find((v) => v.localService && /fr[-_]FR/i.test(v.lang)) || l.find((v) => v.localService) || l[0] || null;
}

// Texte prêt à être dit : références lues en clair, symboles retirés.
const NOMS_LONGS = (r) => `${r.code === 'PSA' ? 'Psaume' : ecrireReference({ code: r.code, c: 1 }).replace(/ 1$/, '')} ${r.c}${r.v ? `, verset ${r.v}${r.fin ? ' à ' + r.fin : ''}` : ''}`;
export function pourLaVoix(t) {
  return (t || '')
    .replace(/((?:Cantique des cantiques|(?:[1-3]\s?)?[A-ZÉÈ][a-zéèëêïîôûüç]+\.?)\s\d{1,3}[:.]\d{1,3}(?:\s?[-–]\s?\d{1,3})?)(?!\d)/g, (m) => { const r = lireReference(m); return r ? NOMS_LONGS(r) : m; })
    .replace(/\bCoran\s(\d{1,3}):(\d{1,3})/g, 'Coran, sourate $1, verset $2')
    .replace(/\[(?:\.\.\.|…|nom[^\]]*)\]/gi, '…').replace(/[«»"“”]/g, '').replace(/\s—\s|\s–\s/g, ', ').replace(/[✅✦§]/g, '').replace(/([.!?…])\s*\.+/g, '$1').replace(/\s+/g, ' ').trim();
}
// Découpe en phrases courtes : les longues phrases sont coupées par certains téléphones.
function decouper(t) {
  const out = [];
  for (const p of t.match(/[^.!?;:]+[.!?;:]*/g) || [t]) {
    let s = p.trim(); while (s.length > 220) { const k = s.lastIndexOf(',', 200); const c = k > 60 ? k + 1 : 200; out.push(s.slice(0, c)); s = s.slice(c).trim(); }
    if (s) out.push(s);
  }
  return out;
}

// La voix ne sait pas reconnaître un titre : sans point, elle enchaîne le titre avec la phrase suivante.
// On termine donc chaque titre par un point (dit, jamais affiché) et on laisse un vrai silence après lui.
const SILENCE_TITRE = 800, SILENCE_PARAGRAPHE = 300;
const FINI = /[.!?…]$/, SUITE = /[,;:]$/;
export function preparerLignes(texte, bible) {
  const lignes = [];
  for (const l of (texte || '').split(/\n+/)) {
    const x = pourLaVoix(l); if (!x) continue;
    const d = lignes.length - 1;
    if (d >= 0 && SUITE.test(lignes[d])) lignes[d] += ' ' + x;   // une même phrase écrite sur deux lignes
    else lignes.push(x);
  }
  const ph = [], si = [];
  for (const l of lignes) {
    const suite = SUITE.test(l), titre = !FINI.test(l) && !suite && !bible;
    const intitule = titre || (l.length < 90 && !bible && /^(Point|Étape|Jour|Leçon) \d+/.test(l)) || (l.length < 70 && lignes.length === 1 && !bible && FINI.test(l));
    ph.push(...decouper(titre ? l + '.' : l));
    while (si.length < ph.length) si.push(0);
    si[ph.length - 1] = bible || suite ? 0 : intitule ? SILENCE_TITRE : SILENCE_PARAGRAPHE;
  }
  return { ph, si };
}

// Un bloc = { texte } ou { reference } (texte lu dans la Bible LSG au moment de la lecture).
async function preparerBloc(i) {
  silences = [];
  const b = blocs[i]; if (!b) return [];
  if (b.reference) {
    const r = lireReference(b.reference); if (!r) return [];
    try {
      const vs = await textePassage(r), ph = [NOMS_LONGS(r) + '.', ...decouper(pourLaVoix(vs.map((x) => x.texte.replace(/\n/g, ' ')).join(' ')))];
      silences = ph.map((_, k) => (k === 0 || k === ph.length - 1 ? SILENCE_PARAGRAPHE : 0)); return ph;
    } catch { return []; }
  }
  const { ph, si } = preparerLignes(b.texte, i > 0 && /^bible-/.test(voix.valeur.id || ''));
  silences = si; return ph;
}

// Position d'écoute gardée pour chaque contenu (passage + phrase), pour reprendre là où l'on s'était arrêté,
// même après avoir quitté la page ou fermé l'application.
const CLE_POS = 'yeshaya:voix-positions';
const lirePos = () => { try { return JSON.parse(localStorage.getItem(CLE_POS) || '{}'); } catch { return {}; } };
export function positionVoix(id) { const p = lirePos()[id]; return p && (p.index > 0 || p.phrase > 1) ? p : null; }
function garderPos(id, index, phrase) {
  if (!id) return; const t = lirePos();
  if (index == null) delete t[id]; else t[id] = { index, phrase: phrase || 0, total: blocs.length, quand: Date.now() };
  const cles = Object.keys(t).sort((a, b) => t[b].quand - t[a].quand).slice(0, 60);   // on garde les 60 plus récents
  try { localStorage.setItem(CLE_POS, JSON.stringify(Object.fromEntries(cles.map((k) => [k, t[k]])))); } catch {}
}

// Le bloc qui suit sur la même page, ou rien si la page est finie.
const apres = (i) => page[page.indexOf(i) + 1];
async function lireBloc(i, g, debutPhrase = 0) {
  if (g !== generation) return;
  if (i == null) { garderPos(voix.valeur.id, null); maj({ lecture: false, index: page[0] || 0, termine: true }); relacherEveil(); sessionMedia(false); return; }   // la page est lue : on s'arrête là
  maj({ index: i, lecture: true, attente: 0, termine: false });
  phrases = await preparerBloc(i); iPhrase = Math.max(0, Math.min(debutPhrase, phrases.length - 1));
  if (g !== generation) return;
  maj({ phrases, iPhrase, mot: null });
  direPhrase(i, g);
}

// Vitesse de parole mesurée (caractères par seconde à la vitesse 1) : sert à deviner le mot prononcé
// quand la voix du téléphone ne signale pas les mots (fréquent sur Android).
let cps = 14, minuteurMot = null;
const motsDe = (p) => { const l = []; const re = /[^\s]+/g; let m; while ((m = re.exec(p))) l.push([m.index, m[0].length]); return l; };
function suivreMot(p, g, fixe) {
  clearInterval(minuteurMot);
  const mots = motsDe(p); let t0 = Date.now(), recu = false, dernier = -1;
  const u = { debut: () => { t0 = Date.now(); }, recu: () => { recu = true; }, fin: (ok) => {
    clearInterval(minuteurMot); const d = (Date.now() - t0) / 1000;
    if (ok && d > 0.8 && p.length > 12) cps = Math.max(8, Math.min(24, cps * 0.7 + (p.length / (d * voix.valeur.vitesse)) * 0.3));
  } };
  minuteurMot = setInterval(() => {
    if (g !== generation) { clearInterval(minuteurMot); return; }
    if (recu || !voix.valeur.lecture) return;
    const pos = ((Date.now() - t0) / 1000) * (fixe || cps) * voix.valeur.vitesse;
    let k = 0; while (k + 1 < mots.length && mots[k + 1][0] <= pos) k++;
    if (k !== dernier && mots[k]) { dernier = k; maj({ mot: { debut: mots[k][0], longueur: mots[k][1] } }); }
  }, 120);
  return u;
}

// Temps de prière : après un sujet de prière (bloc avec « pause »), la voix se tait pour laisser prier, avec un compte à rebours.
let minuteurPause = null;
function attendre(s, suite, g) {
  clearInterval(minuteurPause); let reste = s; maj({ attente: reste, mot: null });
  minuteurPause = setInterval(() => {
    if (g !== generation) { clearInterval(minuteurPause); maj({ attente: 0 }); return; }
    reste--; maj({ attente: Math.max(0, reste) });
    if (reste <= 0) { clearInterval(minuteurPause); suite(); }
  }, 1000);
}
// Phrase suivante, après le silence prévu (titre ou fin de paragraphe).
function phraseSuivante(i, g) {
  const s = silences[iPhrase] || 0; iPhrase++;
  if (s) setTimeout(() => direPhrase(i, g), s / voix.valeur.vitesse); else direPhrase(i, g);
}
function direPhrase(i, g) {
  if (g !== generation) return;
  if (iPhrase >= phrases.length) {
    const p = blocs[i]?.pause;
    if (p && apres(i) != null) { attendre(p, () => lireBloc(apres(i), g), g); return; }
    lireBloc(apres(i), g); return;
  }
  if (voix.valeur.muet || !synthese()) { direMuet(i, g); return; }
  if (!voixPretes()) { attendreVoix().then(() => { if (g === generation) direPhrase(i, g); }); return; }
  try { synthese().resume(); } catch {}   // certains Android laissent la synthèse « en pause » : on la réveille
  const u = new SpeechSynthesisUtterance(phrases[iPhrase]);
  maj({ iPhrase, mot: null });
  garderPos(voix.valeur.id, i, iPhrase);
  const suivi = suivreMot(phrases[iPhrase], g);
  let demarre = false; dernierSigne = Date.now();
  // Si la voix ne démarre pas (téléphone sans moteur de synthèse, navigateur intégré à une appli…), on ne reste pas figé : lecture sans voix.
  // Écran éteint, on attend : ce n'est pas une voix absente, la phrase sera redite au retour.
  const garde = setTimeout(() => { if (!demarre && g === generation && !document.hidden) basculerMuet(i); }, DELAI_DEMARRAGE);
  u.onstart = () => { demarre = true; clearTimeout(garde); suivi.debut(); };
  // Mot prononcé (si la voix du téléphone le signale) : sert à colorer le texte au rythme de la voix.
  u.onboundary = (e) => { if (g !== generation || e.name === 'sentence') return; suivi.recu(); dernierSigne = Date.now(); maj({ mot: { debut: e.charIndex, longueur: e.charLength || 0 } }); };
  const v = voixFrancaise(); if (v) u.voice = v; u.lang = v?.lang || 'fr-FR'; u.rate = voix.valeur.vitesse;
  u.onend = () => { clearTimeout(garde); suivi.fin(true); if (g !== generation) return; phraseSuivante(i, g); };
  u.onerror = (e) => {
    clearTimeout(garde); suivi.fin(); if (g !== generation || e.error === 'interrupted' || e.error === 'canceled') return;
    if (e.error === 'not-allowed' && !demarre) { attendreGeste(i, g); return; }
    if (!document.hidden && (!demarre || /unavailable|synthesis-failed|audio-|network|invalid-argument/.test(e.error || ''))) { basculerMuet(i); return; }
    if (document.hidden) return;   // coupée par l'écran éteint : redite au retour
    phraseSuivante(i, g);
  };
  try { synthese().speak(u); } catch { clearTimeout(garde); basculerMuet(i); }
}
// Lecture sans voix : la phrase reste affichée le temps de la lire, puis on passe à la suivante.
function direMuet(i, g) {
  clearTimeout(minuteurMuet);
  const p = phrases[iPhrase] || '';
  maj({ iPhrase, mot: null });
  garderPos(voix.valeur.id, i, iPhrase);
  const suivi = suivreMot(p, g, CPS_LECTURE); suivi.debut();
  minuteurMuet = setTimeout(() => { suivi.fin(false); if (g !== generation) return; phraseSuivante(i, g); }, Math.max(1500, (p.length / (CPS_LECTURE * voix.valeur.vitesse)) * 1000));
}
function basculerMuet(i) {
  clearInterval(minuteurMot); arretSynthese();
  generation++; maj({ muet: true });
  direPhrase(i, generation);
}
// « Essayer avec la voix » : après avoir installé une voix française, on réessaie la synthèse.
export function essayerVoix() { if (!synthese()) return; maj({ muet: false }); if (voix.valeur.id) { pausePhrase = iPhrase; reprendreVoix(); } }

// « laPage » : les numéros des blocs de la page affichée. Sans elle, tout le contenu tient sur une seule page.
export function lireAVoixHaute(id, listeBlocs, depuis, depuisPhrase = 0, laPage) {
  pauseAudio();                                   // pas deux sons en même temps
  arretSynthese(); clearTimeout(minuteurMuet); generation++;
  blocs = listeBlocs.map((b) => b || {});   // les blocs vides sont sautés à la lecture, sans décaler la numérotation
  page = laPage?.length ? laPage : blocs.map((_, i) => i);
  garderEveille();
  maj({ muet: typeof speechSynthesis === 'undefined', id, total: blocs.length, termine: false, nom: null, aucuneVoixFr: !!synthese() && synthese().getVoices().length > 0 && !voixFrancaise() });
  sessionMedia(true);
  lireBloc(page.includes(depuis) ? depuis : page[0], generation, page.includes(depuis) ? depuisPhrase : 0);
}
// Reprendre un contenu là où on l'avait laissé (même après avoir quitté la page).
export function reprendreDepuisMemoire(id, listeBlocs, laPage) { const p = positionVoix(id); lireAVoixHaute(id, listeBlocs, p?.index, p?.phrase || 0, laPage); }
export const oublierPosition = (id) => garderPos(id, null);
// « Pause » = arrêt en gardant la position exacte (passage et phrase) ; la vraie pause est peu fiable sur Android.
let pausePhrase = 0;
export function pauseVoix() { const enAttente = voix.valeur.attente > 0; pausePhrase = enAttente ? 0 : iPhrase; if (enAttente) maj({ index: apres(voix.valeur.index) ?? voix.valeur.index }); clearInterval(minuteurPause); clearTimeout(minuteurMuet); maj({ attente: 0 }); generation++; arretSynthese(); maj({ lecture: false }); relacherEveil(); sessionMedia(false); }
export function reprendreVoix() { if (voix.valeur.id) { garderEveille(); sessionMedia(true); arretSynthese(); clearTimeout(minuteurMuet); generation++; lireBloc(voix.valeur.index, generation, pausePhrase); pausePhrase = 0; } }
export function arreterVoix() { clearInterval(minuteurPause); clearTimeout(minuteurMuet); relacherEveil(); sessionMedia(false); generation++; arretSynthese(); maj({ id: null, lecture: false, attente: 0, index: 0, total: 0, termine: false, nom: null }); }
export function sauterVoix(sens) { pausePhrase = 0; clearInterval(minuteurPause); maj({ attente: 0 }); clearTimeout(minuteurMuet); const k = page.indexOf(voix.valeur.index), i = page[Math.max(0, Math.min(page.length - 1, k + sens))]; arretSynthese(); generation++; lireBloc(i, generation); }
export function vitesseVoix(v) { maj({ vitesse: v }); if (voix.valeur.lecture) { pausePhrase = iPhrase; reprendreVoix(); } }
try { if (synthese()) { speechSynthesis.getVoices(); speechSynthesis.addEventListener('voiceschanged', () => {}); } } catch {}   // charge la liste des voix

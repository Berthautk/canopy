// « Jeûner et prier pour quelqu'un » : réglages (prénom, homme/femme, situation) et progression. Tout reste sur le téléphone.
import { get, set } from 'idb-keyval';
import { signal } from '../outils/signal.js';

const CLE = 'yeshaya:pour-quelqu-un';
// { etape (le dernier programme ouvert), profils: { etape: { nom, sexe, situation, detail, conjoint, enfants, … } }, faits: { etape: [n] }, dates: { 'etape-n': 'AAAA-MM-JJ' }, cycles: { etape: n } }
// Avant le 26 décembre 2026, un seul prénom servait à tous les programmes (nom, sexe… à la racine) : il est rendu à chaque programme déjà commencé.
export const pq = signal(null);
const CHAMPS = ['nom', 'sexe', 'situation', 'detail', 'conjoint'];
export function reprendre(v) {
  if (!v || v.profils) return v;
  const p = Object.fromEntries(CHAMPS.map((k) => [k, v[k] || '']));
  const ids = [...new Set([v.etape, ...Object.keys(v.faits || {}).filter((k) => v.faits[k]?.length || v.cycles?.[k])])].filter(Boolean);
  return { ...v, profils: p.nom ? Object.fromEntries(ids.map((id) => [id, p])) : {} };
}
export async function chargerPourQuelquun() { try { pq.valeur = reprendre((await get(CLE)) || null); } catch {} }
const sauver = (v) => { pq.valeur = v; return set(CLE, v).catch(() => {}); };
export const profilDe = (etape, v = pq.valeur) => v?.profils?.[etape] || null;
export const commences = (v = pq.valeur) => Object.keys(v?.profils || {});
// Enregistre les réponses d'un programme et l'ouvre. « neuf » : on recommence au jour 1 (une autre personne).
export function configurer(etape, profil, neuf) {
  const v = { faits: {}, dates: {}, cycles: {}, profils: {}, ...(pq.valeur || {}) };
  const sans = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => k !== etape && !k.startsWith(etape + '-')));
  return sauver({ ...v, etape, profils: { ...v.profils, [etape]: profil }, ...(neuf ? { faits: sans(v.faits), dates: sans(v.dates), cycles: sans(v.cycles) } : {}) });
}
// « Ne plus suivre ce programme » : seulement celui-là.
export function retirer(etape) {
  const v = pq.valeur; if (!v) return;
  const profils = { ...v.profils }; delete profils[etape];
  return sauver({ ...v, profils, etape: v.etape === etape ? Object.keys(profils)[0] || '' : v.etape });
}

export const aujourdhui = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const faitsDe = (etape, v = pq.valeur) => v?.faits?.[etape] || [];
export function jourCourantPQ(etape, duree, v = pq.valeur) { const f = faitsDe(etape, v); for (let j = 1; j <= duree; j++) if (!f.includes(j)) return j; return duree; }
// « ouvert », « demain » (le jour précédent a été prié aujourd'hui : il s'ouvre après minuit) ou « ferme ».
export function etatJourPQ(etape, n, v = pq.valeur) {
  const f = faitsDe(etape, v);
  if (f.includes(n) || n === 1) return 'ouvert';
  if (!f.includes(n - 1)) return 'ferme';
  if ((v.dates?.[`${etape}-${n - 1}`] || '') < aujourdhui()) return 'ouvert';
  // Un examen n'attend pas : s'il reste moins de jours que de fiches, la suivante s'ouvre tout de suite.
  const r = joursAvant(profilDe(etape, v)?.date);
  return r !== null && r >= 0 && r < 8 - n ? 'ouvert' : 'demain';
}
export function joursAvant(date) { if (!date) return null; const [a, m, j] = date.split('-').map(Number), d = new Date(); return Math.round((new Date(a, m - 1, j) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); }
export function terminerJourPQ(etape, n, duree, perpetuel, date = aujourdhui()) {
  const v = pq.valeur; let faits = [...new Set([...faitsDe(etape, v), n])];
  const dates = { ...v.dates, [`${etape}-${n}`]: date };
  const cycles = { ...v.cycles };
  // La Veille recommence : le jour 31 terminé, on repart au jour 1 (le jour 1 s'ouvre après minuit).
  if (perpetuel && n === duree) { cycles[etape] = (cycles[etape] || 1) + 1; faits = []; dates[`${etape}-0`] = date; }
  return sauver({ ...v, etape, faits: { ...v.faits, [etape]: faits }, dates, cycles });
}
// L'avancement reçu de l'autre téléphone (prière en couple) : { cycle, faits, dates }, déjà réuni par le serveur. Rien ne recule.
export function poserAvancement(etape, e) {
  const v = { faits: {}, dates: {}, cycles: {}, profils: {}, ...(pq.valeur || {}) }, moi = v.cycles[etape] || 1;
  if (!e || e.cycle < moi) return;
  const faits = e.cycle > moi ? e.faits : [...new Set([...(v.faits[etape] || []), ...e.faits])];
  const dates = Object.fromEntries(Object.entries(v.dates).filter(([k]) => !k.startsWith(etape + '-') || (e.cycle === moi && faits.includes(+k.slice(etape.length + 1)))));
  for (const [n, d] of Object.entries(e.dates)) dates[`${etape}-${n}`] = d;
  return sauver({ ...v, faits: { ...v.faits, [etape]: faits }, dates, cycles: { ...v.cycles, [etape]: e.cycle } });
}
export const debutCycleBloque = (etape, v = pq.valeur) => (v?.dates?.[`${etape}-0`] || '') >= aujourdhui() && !faitsDe(etape, v).length;

// Adapte un texte : prénom, accords (homme/femme), conjoint, et situation (maladie ou autre épreuve).
const MOTS_EPREUVE = [
  [/\bde maladie\b/g, "d'épreuve"], [/\bla maladie\b/g, "l'épreuve"], [/\bLa maladie\b/g, "L'épreuve"], [/\bune maladie\b/g, 'une épreuve'], [/\bmaladies\b/g, 'épreuves'], [/\bmaladie\b/g, 'épreuve'],
  [/\bla guérison\b/g, 'la délivrance'], [/\bLa guérison\b/g, 'La délivrance'], [/\bsa guérison\b/g, 'sa délivrance'], [/\bguérison\b/g, 'délivrance'],
  [/\bguéri\{e\}/g, 'délivré{e}'], [/\bguérie\b/g, 'délivrée'], [/\bguéri\b/g, 'délivré'], [/\bguérir\b/g, 'délivrer'], [/\bguérisse\b/g, 'délivre'],
  [/\ble malade\b/g, 'celui qui souffre'], [/\bdans le corps de\b/g, 'dans la vie de'], [/\ble corps de\b/g, 'la vie de'], [/\bdans son corps\b(?! mortel)/g, 'dans sa vie'], [/\bson corps\b(?! mortel)/g, 'sa vie'], [/\bguérit\b/g, 'délivre'],
];
const prenoms = (x) => (x || '').split(/\s*(?:,|;|\bet\b|&|\n)\s*/).map((e) => e.trim()).filter(Boolean);
export const liste = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1] : l[0] || '');
export function adapter(t, c, citation = false) {
  if (!t || !c) return t;
  let s = t;
  if (/\{enfants\}|\|/.test(s)) {
    // {a|b} : a pour un seul enfant, b pour plusieurs. Sans enfant, le couple prie pour ceux de sa famille.
    const l = c.sansEnfant ? [] : prenoms(c.enfants), e = l.length ? liste(l) : c.sansEnfant ? 'les enfants de notre famille' : 'nos enfants';
    s = s.replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (m, un, plus) => (l.length === 1 ? un : plus));
    if (/^[aeiouyéèêâîôûh]/i.test(e)) s = s.replace(/\b([dD]e|[qQ]ue) \{enfants\}/g, (m, mot) => mot.slice(0, -1) + "'{enfants}");
    s = s.replaceAll('{enfants}', e);
  }
  if (c.situation === 'epreuve' && !citation) for (const [re, r] of MOTS_EPREUVE) s = s.replace(re, r);
  const f = c.sexe === 'f';
  const conj = c.conjoint?.trim() || (f ? 'son époux' : 'son épouse');
  const nom = c.nom?.trim() || 'notre bien-aimé';
  // Élision devant un prénom qui commence par une voyelle : « d'Esther », « qu'Esther ».
  if (/^[aeiouyéèêâîôûh]/i.test(nom)) s = s.replace(/\b([dD]e|[qQ]ue|[jJ]usque) \{nom\}/g, (m, mot) => mot.slice(0, -1) + "'{nom}");
  return s.replaceAll('{nom}', nom).replaceAll('{conjoint}', conj)
    .replaceAll('{il}', f ? 'elle' : 'il').replaceAll('{le}', f ? 'la' : 'le').replaceAll('{lui}', f ? 'elle' : 'lui').replaceAll('{e}', f ? 'e' : '')
    .replaceAll('{celui}', f ? 'celle' : 'celui').replaceAll('{un_intercesseur}', f ? 'une intercesseuse' : 'un intercesseur').replaceAll('{un_ambassadeur}', f ? 'une ambassadrice' : 'un ambassadeur')
    .replaceAll('{seul}', f ? 'seule' : 'seul');
}

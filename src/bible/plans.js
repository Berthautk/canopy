// Plans de lecture sur 365 jours, générés à partir des 1189 chapitres.
import { get, set } from 'idb-keyval';
import { LIVRES, PAR_CODE, lireReference } from './references.js';
import { PLAN_THEMATIQUE } from '../donnees/contenu.js';
import { signal } from '../outils/signal.js';
import { compter } from '../donnees/mesure.js';
import { avancer, terminer } from '../donnees/activites.js';

export const JOURS = 365;
const chapitresDe = (livres) => livres.flatMap((l) => l.chapitres.map((_, i) => `${l.code}.${i + 1}`));
const AT = LIVRES.slice(0, 39), NT = LIVRES.slice(39);

// Répartit une liste de chapitres sur n jours, le plus régulièrement possible.
function repartir(liste, n) {
  const jours = [];
  for (let d = 0; d < n; d++) jours.push(liste.slice(Math.floor((d * liste.length) / n), Math.floor(((d + 1) * liste.length) / n)));
  return jours;
}

// La même chose selon la longueur des chapitres : le Psaume 119 ne pèse pas autant que le Psaume 117.
const poids = (k) => { const [code, c] = k.split('.'); return PAR_CODE[code].chapitres[+c - 1]; };
function repartirLongueur(liste, n) {
  const jours = Array.from({ length: n }, () => []), total = liste.reduce((t, k) => t + poids(k), 0);
  let vu = 0;
  for (const k of liste) { const p = poids(k); jours[Math.min(n - 1, Math.floor(((vu + p / 2) / total) * n))].push(k); vu += p; }
  return jours;
}

const BASES = {
  // Toute la Bible avec Yeshaya : les chapitres entiers de l'Ancien et du Nouveau Testament. Le passage du jour s'ajoute dans « programme ».
  yeshaya: () => { const a = repartirLongueur(chapitresDe(AT), JOURS), n = repartirLongueur(chapitresDe(NT), JOURS); return a.map((x, i) => [...x, ...n[i]]); },
  classique: () => repartir(chapitresDe(LIVRES), JOURS),
  parallele: () => { const a = repartir(chapitresDe(AT), JOURS), n = repartir(chapitresDe(NT), JOURS); return a.map((x, i) => [...x, ...n[i]]); },
  // Plan thématique de Yeshaya : un passage par jour (clé « T.<jour> »)
  thematique: () => (PLAN_THEMATIQUE?.jours || []).slice(0, JOURS).map((_, i) => [`T.${i}`]),
};
const cacheBase = {};
const base = (id) => (cacheBase[id] ??= BASES[id]());
const estPassage = (k) => k.startsWith('T.');
// Ce qui compte pour finir le plan. Avec « Toute la Bible avec Yeshaya », le passage du jour est déjà dans les chapitres : il n'est jamais en retard.
const compte = (p) => (k) => p.id !== 'yeshaya' || !estPassage(k);

// ===== État du plan (sur le téléphone) =====
const CLE = 'yeshaya:plan';
export const plan = signal(null);   // { id, debut: 'AAAA-MM-JJ', lus: ['GEN.1', …], rattrapage: { jour, chapitres } }
export async function chargerPlan() { try { plan.valeur = (await get(CLE)) || null; } catch {} }
async function enregistrer(p) { plan.valeur = p; try { await set(CLE, p); } catch {} }

export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const commencerPlan = (id) => { compter('plan', 'commence-' + id); return enregistrer({ id, debut: iso(new Date()), lus: [] }); };
export const arreterPlan = () => enregistrer(null);

export function jourActuel(p, auj = new Date()) {
  const [a, m, j] = p.debut.split('-').map(Number);
  const ecart = Math.round((Date.UTC(auj.getFullYear(), auj.getMonth(), auj.getDate()) - Date.UTC(a, m - 1, j)) / 864e5);
  return Math.min(JOURS, Math.max(1, ecart + 1));
}

// Programme jour par jour. Après un retard étalé, les jours passés ne gardent que ce qui est lu : le reste est réparti sur les jours qui restent.
export function programme(p) {
  let b = base(p.id);
  if (p.rattrapage) {
    const { jour, chapitres } = p.rattrapage, lus = new Set(p.lus), reste = new Set(chapitres);
    const n = JOURS - jour + 1, couper = p.id === 'yeshaya' ? repartirLongueur : repartir;
    // Ces deux plans gardent chaque jour de l'Ancien et du Nouveau Testament.
    const deux = p.id === 'yeshaya' || p.id === 'parallele', nt = (k) => NT.some((l) => l.code === k.split('.')[0]);
    const nouveau = deux ? couper(chapitres.filter(nt), n) : [], ancien = couper(deux ? chapitres.filter((k) => !nt(k)) : chapitres, n);
    const suite = ancien.map((x, i) => [...x, ...(nouveau[i] || [])]);
    b = [...b.slice(0, jour - 1).map((x) => x.filter((k) => lus.has(k) && !reste.has(k))), ...suite];
  }
  return p.id === 'yeshaya' && PLAN_THEMATIQUE ? b.map((x, i) => [`T.${i}`, ...x]) : b;
}

export function bilan(p, auj = new Date()) {
  const prog = programme(p), j = jourActuel(p, auj), lus = new Set(p.lus), tout = base(p.id).flat();
  const total = tout.length, faits = tout.filter((k) => lus.has(k)).length;
  const retard = prog.slice(0, j - 1).flat().filter((k) => compte(p)(k) && !lus.has(k));
  const restants = prog.flat().filter((k) => compte(p)(k) && !lus.has(k));
  return { jour: j, total, lus: faits, pourcentage: Math.floor((faits / total) * 100), retard, restants,
    joursRestants: JOURS - j + 1, aujourdhui: prog[j - 1] || [] };
}

// Étaler le retard : tous les chapitres non lus sont répartis sur les jours qui restent, à partir d'aujourd'hui.
export function rattraper(p) {
  const b = bilan(p);
  return enregistrer({ ...p, rattrapes: [], retardFini: null, rattrapage: { jour: b.jour, chapitres: b.restants } });
}
// Un rattrapage fini (« retardFini ») reste affiché jusqu'au prochain retard, qui repart à zéro.
const rattrapes = (p, retard) => (p.retardFini && retard.length ? [] : p.rattrapes || []);
// Le rattrapage en cours : combien de lectures déjà rattrapées, combien au total, et la durée qui reste (à voix haute, environ 6 versets par minute).
export function suiviRetard(p) {
  const { retard } = bilan(p), faits = rattrapes(p, retard).length;
  const versets = retard.reduce((n, k) => { if (!estPassage(k)) return n + poids(k); const r = lireReference(PLAN_THEMATIQUE.jours[+k.slice(2)].reference); return n + (r?.fin ? r.fin - r.v + 1 : 1); }, 0);
  return { reste: retard.length, faits, total: retard.length + faits, minutes: Math.max(1, Math.round(versets / 6.2)) };
}

// Changer de plan sans rien perdre : tout ce qui est lu reste lu, dans tous les plans.
// On garde le jour et la date de fin si la lecture reste légère ; sinon l'année repart d'aujourd'hui, avec les chapitres déjà lus toujours cochés.
const LEGER = 4.5;
export function apercuChangement(p, id) {
  const neuf = { ...p, id, rattrapage: null, rattrapes: [], retardFini: null }, b = bilan(neuf);
  const parJour = b.restants.length / b.joursRestants, garde = parJour <= LEGER;
  const chapitres = garde ? b.restants : base(id).flat().filter((k) => !p.lus.includes(k));
  return { garde, jour: garde ? b.jour : 1, chapitres, parJour: chapitres.length / (garde ? b.joursRestants : JOURS) };
}
export function changerPlan(p, id) {
  const a = apercuChangement(p, id);
  compter('plan', 'commence-' + id);
  return enregistrer({ ...p, id, debut: a.garde ? p.debut : iso(new Date()), rattrapes: [], retardFini: null, rattrapage: { jour: a.jour, chapitres: a.chapitres } });
}

// Recommencer au jour 1, aujourd'hui. « garder » : les chapitres déjà lus restent notés et ne reviennent pas ; sinon, tout est à relire.
// La progression d'avant est mise de côté : on peut la retrouver.
export function recommencerPlan(p, garder) {
  const { avant, ...ancien } = p, lus = garder ? p.lus : [];
  compter('plan', 'commence-' + p.id);
  return enregistrer({ id: p.id, debut: iso(new Date()), lus, avant: ancien,
    rattrapage: garder ? { jour: 1, chapitres: base(p.id).flat().filter((k) => !lus.includes(k)) } : null });
}
export const retrouverPlan = (p) => enregistrer(p.avant);

export function basculerLu(p, chapitres, lu) {
  const s = new Set(p.lus); chapitres.forEach((k) => (lu ? s.add(k) : s.delete(k)));
  // Ce qui est rattrapé est compté jusqu'à la fin du rattrapage, puis on repart à zéro.
  const avant = bilan(p).retard, retard = new Set(avant), r = new Set(rattrapes(p, avant));
  chapitres.forEach((k) => { if (!lu) r.delete(k); else if (retard.has(k)) r.add(k); });
  const suite = { ...p, lus: [...s], rattrapes: [...r] };
  suite.retardFini = r.size && !bilan(suite).retard.length ? (p.retardFini || iso(new Date())) : null;
  if (lu) {
    chapitres.filter((k) => !p.lus.includes(k)).forEach(() => compter('plan', 'chapitre-lu'));
    // La lecture d'aujourd'hui : en cours (rappel sur l'accueil) puis terminée (comptée une fois).
    const b = bilan(suite), faits = b.aujourdhui.filter((k) => s.has(k)).length, cle = 'plan-' + iso(new Date());
    if (b.aujourdhui.length) {
      if (faits >= b.aujourdhui.length) { avancer({ cle, type: 'plan', titre: 'Bible en un an · jour ' + b.jour, lien: '#/bible/plan', fraction: 1 }); if (terminer(cle)) compter('plan', 'jour-termine'); }
      else avancer({ cle, type: 'plan', titre: 'Bible en un an · jour ' + b.jour, lien: '#/bible/plan', fraction: faits / b.aujourdhui.length, libelle: `${faits} lecture${faits > 1 ? 's' : ''} sur ${b.aujourdhui.length}` });
    }
  }
  return enregistrer(suite);
}

// Les jours déjà passés dont la lecture n'est pas finie : { jour, cles (restées à lire), libelle }.
export function joursManques(p, auj = new Date()) {
  const prog = programme(p), j = jourActuel(p, auj), lus = new Set(p.lus), l = [];
  for (let d = 1; d < j; d++) {
    const cles = (prog[d - 1] || []).filter((k) => compte(p)(k) && !lus.has(k));
    if (cles.length) l.push({ jour: d, cles, libelle: grouper(cles).map((g) => g.libelle).join(', ') });
  }
  return l;
}
// Pour chaque jour du plan : 'lu' (tout lu), 'manque' (passé, pas fini), 'aujourdhui', 'avenir'.
export function etatDuJour(p, n, auj = new Date()) {
  const j = jourActuel(p, auj), cles = programme(p)[n - 1] || [], lus = new Set(p.lus);
  const dus = n < j ? cles.filter(compte(p)) : cles;   // un jour passé est lu quand ses chapitres sont lus
  if ((n < j || cles.length) && dus.every((k) => lus.has(k))) return 'lu';
  return n < j ? 'manque' : n === j ? 'aujourdhui' : 'avenir';
}

// Regroupe des chapitres consécutifs du même livre : « Genèse 1-3 »
export function grouper(chapitres) {
  const g = [];
  for (const k of chapitres) {
    if (k.startsWith('T.')) {                      // jour du plan thématique : passage + thème
      const j = PLAN_THEMATIQUE.jours[+k.slice(2)], r = lireReference(j.reference);
      g.push({ code: r?.code, debut: r?.c, verset: r?.v, cles: [k], libelle: j.reference, theme: j.theme }); continue;
    }
    const [code, c] = k.split('.'); const dernier = g[g.length - 1];
    if (dernier && dernier.code === code && dernier.fin === +c - 1) { dernier.fin = +c; dernier.cles.push(k); }
    else g.push({ code, debut: +c, fin: +c, cles: [k] });
  }
  return g.map((x) => (x.theme ? x : { ...x, libelle: `${PAR_CODE[x.code].nom} ${x.debut}${x.fin > x.debut ? '-' + x.fin : ''}` }));
}

// Étapes de lecture d'aujourd'hui, chapitre par chapitre (pour lire le plan d'un trait, sans revenir en arrière).
// Chaque étape : { code, c, v, fin, cle, libelle }.
export function etapesDeCles(p, cles) {
  const lus = new Set(p.lus), etapes = [];
  // Le passage du jour est dans un chapitre à lire le même jour : une seule lecture suffit.
  const double = (k) => { const r = estPassage(k) && lireReference(PLAN_THEMATIQUE.jours[+k.slice(2)].reference); return r && cles.includes(`${r.code}.${r.c}`); };
  for (const k of cles) {
    if (double(k)) continue;
    if (k.startsWith('T.')) {
      const j = PLAN_THEMATIQUE.jours[+k.slice(2)], r = lireReference(j.reference);
      if (r) etapes.push({ code: r.code, c: r.c, v: r.v || null, fin: r.fin || null, cle: k, libelle: j.reference, theme: j.theme, lu: lus.has(k) });
    } else { const [code, c] = k.split('.'); etapes.push({ code, c: +c, v: null, cle: k, libelle: `${PAR_CODE[code].nom} ${c}`, lu: lus.has(k) }); }
  }
  return etapes;
}
export const etapesDuJour = (p) => etapesDeCles(p, bilan(p).aujourdhui);
// Lire plus loin que le programme du jour : tous les chapitres pas encore lus, à partir d'aujourd'hui (dans l'ordre du plan).
export function aLireEnAvance(p) {
  const prog = programme(p), j = jourActuel(p), lus = new Set(p.lus);
  return prog.slice(j - 1).flat().filter((k) => compte(p)(k) && !lus.has(k));
}
// Ce qu'on lit d'un trait : « jour:N » (un jour précis), « retard » (tous les jours manqués, dans l'ordre) ou rien (aujourd'hui).
export function etapesPortee(p, portee) {
  if (!portee) return etapesDuJour(p);
  if (portee === 'retard') { const manques = bilan(p).retard; return etapesDeCles(p, [...rattrapes(p, manques).filter((k) => !manques.includes(k)), ...manques]); }
  if (portee.startsWith('jour:')) return etapesDeCles(p, programme(p)[+portee.slice(5) - 1] || []);
  if (portee.startsWith('avance:')) { const [, depuis, n] = portee.split(':'), flat = programme(p).flat().filter(compte(p)), i = Math.max(0, flat.indexOf(depuis)); return etapesDeCles(p, flat.slice(i, i + (+n || 1))); }
  return etapesDuJour(p);
}
export const lienLecture = (x, { ecoute = false, portee = '' } = {}) => `#/bible/lire/${x.code}/${x.c}${x.v ? '/' + x.v : ''}?plan=1${portee ? '&portee=' + portee : ''}${ecoute ? '&ecouter=1' : ''}`;
// « portee » vaut null quand la personne lit librement, sans venir du plan.
// Clés du plan qui correspondent à un chapitre (pour le noter comme lu depuis la lecture).
export function clesDuChapitre(p, code, c, portee = '') {
  if (!p) return [];
  const prog = programme(p).flat(), ici = (k) => { const r = lireReference(PLAN_THEMATIQUE.jours[+k.slice(2)]?.reference || ''); return r && r.code === code && r.c === c; };
  const cle = `${code}.${c}`;
  if (p.id !== 'thematique' && p.id !== 'yeshaya') return prog.includes(cle) ? [cle] : [];
  const dansLaPortee = new Set(p.id === 'yeshaya' && portee === null ? [] : etapesPortee(p, portee || '').map((x) => x.cle));
  const passages = prog.filter((k) => estPassage(k) && ici(k));
  // Le chapitre entier compte aussi pour les passages courts qu'il contient ; un passage court ne compte jamais pour tout le chapitre.
  if (p.id === 'yeshaya') { const court = passages.filter((k) => dansLaPortee.has(k)); return court.length ? court : [cle, ...passages]; }
  return passages.filter((k) => dansLaPortee.has(k)).length ? passages.filter((k) => dansLaPortee.has(k)) : passages.slice(0, 1);
}

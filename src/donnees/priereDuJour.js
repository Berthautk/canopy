// « Prier comme Paul » : une fiche de prière par jour. Le texte vient de /content/priere-paul/ (un fichier par mois de 30 jours).
// Jour 1 = mardi 15 décembre 2026. À minuit, heure de Douala (UTC+1), la fiche du lendemain remplace celle de la veille.
// Après le dernier jour écrit, on reste sur ce dernier jour jusqu'à l'arrivée du mois suivant.
// Ajouter un mois : déposer mois-2.json et index-2.json dans content/priere-paul/ (jours 31 à 60, et ainsi de suite jusqu'à 365).
const index = import.meta.glob('/content/priere-paul/index-*.json', { eager: true, import: 'default' });
const mois = import.meta.glob('/content/priere-paul/mois-*.json', { import: 'default' });

export const DEBUT = '2026-12-15';
export const JOURS_MAX = 365;
export const THEMES = Object.values(index).flatMap((m) => m.jours).sort((a, b) => a.jour - b.jour);
export const DERNIER_JOUR = THEMES.length ? THEMES[THEMES.length - 1].jour : 0;

const decalage = 60 * 60 * 1000;   // Douala : UTC+1, toute l'année
const jourDouala = (t) => Math.floor((t + decalage) / 864e5);
const debutJ = jourDouala(Date.parse(DEBUT + 'T00:00:00Z') - decalage);

// Numéro de la fiche du jour (0 si le parcours n'a pas encore commencé).
export const numeroDuJour = (t = Date.now()) => {
  const n = jourDouala(t) - debutJ + 1;
  return n < 1 ? 0 : Math.min(n, DERNIER_JOUR);
};
export const avantLeDebut = (t = Date.now()) => jourDouala(t) < debutJ;
// Numéro réellement écoulé depuis le début (peut dépasser le dernier jour écrit).
export const joursEcoules = (t = Date.now()) => jourDouala(t) - debutJ + 1;
export const dateDuJour = (n) => new Date(Date.parse(DEBUT + 'T12:00:00Z') + (n - 1) * 864e5).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

export const theme = (n) => THEMES.find((x) => x.jour === n) || null;
export const themeDuJour = (t = Date.now()) => theme(numeroDuJour(t) || 1);

const cache = {};
export async function chargerJour(n) {
  const m = Math.floor((n - 1) / 30) + 1;
  const chemin = `/content/priere-paul/mois-${m}.json`;
  if (!mois[chemin]) return null;
  cache[m] ||= mois[chemin]();
  const d = await cache[m];
  return d.jours.find((j) => j.jour === n) || null;
}

// Les points d'une fiche, un par carte : [{ texte, phase }]. « Temps k · titre (x min) ».
export const sujetsDe = (j) => j.temps.flatMap((t, k) => t.points.map((texte) => ({ texte, phase: `Temps ${k + 1} · ${t.titre} (${t.minutes} min)` })));

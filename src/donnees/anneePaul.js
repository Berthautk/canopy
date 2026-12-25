// Le calendrier de « Prier comme Paul ». Quand les 365 jours sont écrits, l'année recommence au jour 1 (le 15 décembre 2027), et ainsi de suite.
// « rang » : le nombre de jours depuis le début, sans jamais revenir à 1 (jour 1 du deuxième tour = rang 366).
export const DEBUT = '2026-12-15';
export const JOURS_MAX = 365;
const JOUR = 864e5, DOUALA = 60 * 60 * 1000;   // Douala : UTC+1, toute l'année
const jourDouala = (t) => Math.floor((t + DOUALA) / JOUR);
const debutJ = Math.floor(Date.parse(DEBUT + 'T00:00:00Z') / JOUR);

export const rangDe = (t) => jourDouala(t) - debutJ + 1;
// Rang -> numéro de fiche. Tant que l'année n'est pas complète, on reste sur le dernier jour écrit.
export const ficheDuRang = (r, dernier) => (r < 1 ? 0 : dernier >= JOURS_MAX ? ((r - 1) % JOURS_MAX) + 1 : Math.min(r, dernier));
// Fiche -> rang de sa dernière parution. Au premier tour, c'est son numéro, qu'elle soit parue ou non.
export const rangDeFiche = (n, auj, dernier) => {
  if (dernier < JOURS_MAX || auj <= JOURS_MAX) return n;
  const r = Math.floor((auj - 1) / JOURS_MAX) * JOURS_MAX + n;
  return r <= auj ? r : r - JOURS_MAX;
};
export const dateDuRang = (r) => new Date(Date.parse(DEBUT + 'T12:00:00Z') + (r - 1) * JOUR);
// Au deuxième tour, une prière faite l'année d'avant ne compte plus comme « déjà priée ».
export const prieeAuRang = (dates, r) => (dates || []).some((d) => r <= JOURS_MAX || rangDe(Date.parse(d)) >= r);
// Le progrès et les réponses gardés sur le téléphone : une clé nouvelle à chaque tour, pour ne rien écraser de l'année d'avant.
export const suffixeDuRang = (r) => (r > JOURS_MAX ? '-tour' + (Math.floor((r - 1) / JOURS_MAX) + 1) : '');

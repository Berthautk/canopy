// Les photos qui accompagnent un verset : celles de l'ancienne version, gardées. Un même verset garde toujours la même photo, à l'écran comme sur l'image partagée.
// « y » : la hauteur de la photo à montrer en priorité quand l'écran est étroit.
const P = '/assets/paysages/', PHOTOS = [
  ['/assets/accueil/bible-ouverte-prune.webp', '50% 100%'], [P + 'lever-soleil-collines.webp', '48% 50%'], ['/assets/photos/bible-ouverte-table.webp', '50% 50%'],
  [P + 'coucher-soleil-lac.webp', '74% 50%'], ['/assets/photos/prier-colline-soleil.webp', '60% 50%'], [P + 'montagne.webp', '45% 50%'],
];
export function photoVerset(r) {
  if (!r) return PHOTOS[0];
  let h = r.c * 31 + (r.v || 0) * 7; for (const x of r.code) h = (h * 33 + x.charCodeAt(0)) >>> 0;
  return PHOTOS[(h + 1) % PHOTOS.length];
}

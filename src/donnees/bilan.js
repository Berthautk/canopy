// Lecture du bilan de vie : à chaque réponse cochée correspond un domaine, et à chaque domaine ses orientations.
// Une réponse se garde sous l'identifiant de la question ; les propositions cochées sous « <id>:choix »
// (les bilans remplis avant le 24 déc. 2026 gardent ainsi leur texte), la précision écrite sous « <id>:precision ».
const SANS_EFFET = /^(non\b|aucune?\b|rien\b|personne\b|je ne sais pas|je n'en ai pas|pas\b|n[ée]ant|ras\b)/i;
export const sansEffet = (t) => SANS_EFFET.test(String(t).replace(/’/g, "'").trim());
export const PRIORITAIRES = ['danger', 'suicide', 'abus'];
const ecrit = (v) => (Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && String(v).trim() !== '');
const texte = (v) => String(v ?? '').trim();
// Ce qui a été écrit autrefois, avant que la question « Quelqu'un te menace… » n'existe.
const DANGER = /chantage|menac|rapports? sexuel|coucher avec/i;

// Une ligne par question : ce que la personne a répondu, et les domaines que cette réponse ouvre.
function lire(bl, it, b) {
  const x = it || bl, id = x.id, choix = b[id + ':choix'] || [], axes = new Set(), cles = new Set();
  const base = x.axe !== undefined ? x.axe : bl.axe;
  const ouvrir = (o) => { const a = x.aussi?.[o] ?? (x.vers ? x.vers[o] : base); if (a) { axes.add(a); cles.add(id + '/' + o); } };
  if (it) {
    if (!ecrit(b[id])) return null;
    const oui = b[id] === 'oui', precision = texte(b[id + ':precision']);
    const compte = x.declenche !== null && b[id] === (x.declenche || 'oui') && !(x.sauf && choix.length === 1 && choix[0] === x.sauf) && !(x.avec && b[x.avec] !== 'oui');
    if (compte && base) { axes.add(base); cles.add(id); }
    if (oui) choix.forEach((o) => { cles.add(id + '/' + o); if (x.aussi?.[o]) axes.add(x.aussi[o]); });
    if (oui && id === 'dettes' && DANGER.test(precision)) axes.add('danger');
    const detail = oui ? [...choix, precision].filter(Boolean).join(', ') : '';
    return { id, q: x.texte, r: (oui ? 'Oui' : 'Non') + (detail ? ' : ' + detail : ''), axes, cles };
  }
  if (bl.type === 'cases') { const v = b[id] || []; if (!v.length) return null; v.forEach(ouvrir); if (axes.size) cles.add(id); return { id, q: bl.titre, r: v.join(', '), axes, cles }; }
  const libre = texte(b[id]);
  if (!libre && !choix.length) return null;
  if (bl.type === 'choix') ouvrir(libre);
  else {
    choix.filter((o) => !sansEffet(o)).forEach(ouvrir);
    if (libre && !bl.vers && bl.axe && !sansEffet(libre)) axes.add(bl.axe);
    if (id === 'ajout' && DANGER.test(libre)) axes.add('danger');
  }
  return { id, q: bl.label, r: [...choix, libre].filter(Boolean).join(', '), axes, cles };
}

const lignesDe = (s, b) => s.blocs.flatMap((bl) => (bl.type === 'ouinon' ? bl.items.map((it) => lire(bl, it, b)) : [lire(bl, null, b)])).filter(Boolean);

// { mots, domaines: [{ id, titre, reponses, orientations, versets, priorite }], sections: [{ titre, lignes }] }
export function lireLeBilan(f, b = {}) {
  const sections = f.sections.map((s) => ({ id: s.id, titre: s.titre, lignes: lignesDe(s, b) })).filter((s) => s.lignes.length);
  const lignes = sections.flatMap((s) => s.lignes), cles = new Set(lignes.flatMap((l) => [...l.cles]));
  const domaines = Object.entries(f.orientations).map(([id, o]) => ({
    id, titre: o.titre, versets: o.versets, priorite: PRIORITAIRES.includes(id),
    reponses: lignes.filter((l) => l.axes.has(id)),
    orientations: o.orientations.filter((t) => typeof t === 'string' || t.si.some((k) => cles.has(k))).map(texteOrientation),
  })).filter((d) => d.reponses.length);
  // Ses propres mots, à lire en premier : l'attente devant le Seigneur, et ce qui a été ajouté à la fin.
  const mots = lignes.filter((l) => l.id === 'attente' || l.id === 'ajout').reverse();
  return { domaines, sections, mots };
}
export const texteOrientation = (t) => (typeof t === 'string' ? t : t.texte);

// Le mot pour la personne, sous la partie qu'elle vient de remplir.
export function motsPourToi(f, s, b = {}) {
  const axes = new Set(lignesDe(s, b).flatMap((l) => [...l.axes]));
  return Object.keys(f.orientations).filter((a) => axes.has(a)).map((a) => ({ id: a, priorite: PRIORITAIRES.includes(a), ...f.orientations[a].pour_toi }));
}

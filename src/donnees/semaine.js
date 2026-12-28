// Ce que le disciple fait pendant la semaine, jusqu'à la prochaine rencontre avec son berger.
// Le berger dit où ils se sont arrêtés : thème fini (le thème suivant est remis) ou arrêtés après une partie.
// Les conseils viennent des fiches elles-mêmes (enseignement relié, lecture de la Bible, verset)
// et de content/series/conseils-semaine.json (enseignements en plus, proposés thème par thème).
import { NIVEAUX, ENSEIGNEMENTS, lienDe } from './contenu.js';

const RESERVE = import.meta.glob('/content/series/lectures-semaine.json', { eager: true, import: 'default' })['/content/series/lectures-semaine.json']?.themes || {};
const PLUS = import.meta.glob('/content/series/conseils-semaine.json', { eager: true, import: 'default' })['/content/series/conseils-semaine.json'] || {};

// Titre et lien d'une référence : « nc5 », « dj4 » ou l'identifiant d'un enseignement.
export function resoudre(ref) {
  const m = /^(nc|dj)(\d+)$/.exec(ref);
  const x = m ? { type: m[1], n: +m[2] } : { type: 'ens', id: ref };
  let titre = null;
  for (const niv of NIVEAUX) for (const et of niv.etapes || []) for (const it of et.items) {
    if (m ? it.type === x.type && it.n === x.n : it.id === ref) titre = titre || it.titre;
  }
  if (!m) titre = titre || ENSEIGNEMENTS.find((e) => e.id === ref)?.titre;
  if (!titre) return null;
  return { ref, titre, lien: lienDe(x), court: m?.[1] === 'nc' };
}

// Conseils pour la semaine, à partir de la fiche du thème à travailler (le même, ou le suivant).
export function conseilsSemaine(fiche, s) {
  if (!fiche) return null;
  const restantes = s.fini ? [] : fiche.parties.slice((s.partie ?? -1) + 1).map((p) => p.titre);
  const lie = ENSEIGNEMENTS.find((e) => e.id === fiche.enseignement);
  const lecons = [
    lie && { ref: lie.id, titre: lie.titre, lien: '#/grandir/enseignement/' + lie.id, minutes: lie.lecture_minutes, principal: true },
    ...(PLUS[fiche.id] || []).map(resoudre),
  ].filter(Boolean);
  // D'autres enseignements du même thème : pour changer chaque jour sans revenir sur ce qui est fait.
  const memes = lie ? ENSEIGNEMENTS.filter((e) => e.theme === lie.theme && e.id !== lie.id && !lecons.some((x) => x.lien.endsWith(e.id))).sort((a, b) => a.id.localeCompare(b.id)) : [];
  const autres = memes.map((e) => ({ ref: e.id, titre: e.titre, lien: '#/grandir/enseignement/' + e.id, minutes: e.lecture_minutes }));
  const lecture = lectureRestante(fiche, s);
  // Pour lire un chapitre par jour sans se répéter, même si la rencontre tarde ou si le thème revient : la réserve de chapitres du thème, à la suite.
  const jours = [...(lecture?.jours || [])];
  const deja = new Set(jours.map(chapitre));
  for (const x of RESERVE[fiche.id]?.chapitres || []) if (!deja.has(chapitre(x))) { deja.add(chapitre(x)); jours.push(x); }
  return { restantes, lecons, autres, lecture, lectureDuJour: jours, verset: fiche.verset_memoire };
}

// « Jacques 1:13-15 » → « Jacques 1 » : on lit un chapitre par jour.
const chapitre = (r) => { const m = /^(.+?\s\d+)(?:\s*[:,\-].*|\s+à\s.*)?$/.exec(r.trim()); return m ? m[1] : r.trim(); };

// La lecture de la semaine. Si le berger et le disciple ont déjà vu une partie de la fiche ensemble,
// le disciple ne relit pas ce qu'il connaît : il lit les chapitres cités dans les parties qui restent.
function lectureRestante(fiche, s) {
  if (s.fini) return fiche.lecture;
  const refs = fiche.parties.slice((s.partie ?? -1) + 1).flatMap((p) => p.elements.flatMap((e) => e.refs || []));
  const jours = [...new Set(refs.map(chapitre))].slice(0, 7);
  return jours.length ? { titre: 'Cette semaine, lis un chapitre par jour : la suite du thème', conseil: fiche.lecture?.conseil, jours } : fiche.lecture;
}

// Le message à envoyer au disciple (utile s'il travaille sur papier).
export function messageSemaine(prenom, fiche, s, c) {
  const l = [`Bonjour ${prenom} ! Pour cette semaine, jusqu'à notre prochaine rencontre :`];
  if (s.fini) l.push('', `Nouveau thème : ${fiche.titre}.`);
  else if (c.restantes.length) l.push('', `Finir le thème « ${fiche.titre} » : ${c.restantes.join(' ; ')}.`);
  if (c.lecture?.jours?.length) l.push('', `Lire la Bible : ${c.lecture.jours.join(', ')}.`);
  if (c.verset) l.push('', `Verset à apprendre : ${c.verset}.`);
  const reco = s.lecon && resoudre(s.lecon);
  if (reco) l.push('', `Je te recommande : ${reco.titre}.`);
  if (s.mot) l.push('', s.mot);
  if (c.lecons.length) l.push('', 'À lire ou écouter dans l\'application Yeshaya :', ...c.lecons.map((x) => '• ' + x.titre));
  return l.join('\n');
}

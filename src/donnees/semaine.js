// Ce que le disciple fait pendant la semaine, jusqu'à la prochaine rencontre avec son berger.
// Le berger dit où ils se sont arrêtés : thème fini (le thème suivant est remis) ou arrêtés après une partie.
// Les conseils viennent des fiches elles-mêmes (enseignement relié, lecture de la Bible, verset)
// et de content/series/conseils-semaine.json (enseignements en plus, proposés thème par thème).
import { NIVEAUX, ENSEIGNEMENTS, lienDe } from './contenu.js';

const PLUS = import.meta.glob('/content/series/conseils-semaine.json', { eager: true, import: 'default' })['/content/series/conseils-semaine.json'] || {};

// Titre et lien d'une référence : « nc5 », « dj4 » ou l'identifiant d'un enseignement.
function resoudre(ref) {
  const m = /^(nc|dj)(\d+)$/.exec(ref);
  const x = m ? { type: m[1], n: +m[2] } : { type: 'ens', id: ref };
  let titre = null;
  for (const niv of NIVEAUX) for (const et of niv.etapes || []) for (const it of et.items) {
    if (m ? it.type === x.type && it.n === x.n : it.id === ref) titre = titre || it.titre;
  }
  if (!m) titre = titre || ENSEIGNEMENTS.find((e) => e.id === ref)?.titre;
  if (!titre) return null;
  return { titre, lien: lienDe(x), court: m?.[1] === 'nc' };
}

// Conseils pour la semaine, à partir de la fiche du thème à travailler (le même, ou le suivant).
export function conseilsSemaine(fiche, s) {
  if (!fiche) return null;
  const restantes = s.fini ? [] : fiche.parties.slice((s.partie ?? -1) + 1).map((p) => p.titre);
  const lie = ENSEIGNEMENTS.find((e) => e.id === fiche.enseignement);
  const lecons = [
    lie && { titre: lie.titre, lien: '#/grandir/enseignement/' + lie.id, minutes: lie.lecture_minutes, principal: true },
    ...(PLUS[fiche.id] || []).map(resoudre),
  ].filter(Boolean);
  return { restantes, lecons, lecture: fiche.lecture, verset: fiche.verset_memoire };
}

// Le message à envoyer au disciple (utile s'il travaille sur papier).
export function messageSemaine(prenom, fiche, s, c) {
  const l = [`Bonjour ${prenom} ! Pour cette semaine, jusqu'à notre prochaine rencontre :`];
  if (s.fini) l.push('', `Nouveau thème : ${fiche.titre}.`);
  else if (c.restantes.length) l.push('', `Finir le thème « ${fiche.titre} » : ${c.restantes.join(' ; ')}.`);
  if (c.lecture?.jours?.length) l.push('', `Lire la Bible : ${c.lecture.jours.join(', ')}.`);
  if (c.verset) l.push('', `Verset à apprendre : ${c.verset}.`);
  if (c.lecons.length) l.push('', 'À lire ou écouter dans l\'application Yeshaya :', ...c.lecons.map((x) => '• ' + x.titre));
  return l.join('\n');
}

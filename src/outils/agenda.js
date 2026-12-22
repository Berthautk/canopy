// Mettre un rappel dans l'agenda du téléphone : lui seul peut sonner quand Yeshaya est fermée.
import { ACTIVITES, fichierCalendrier } from '../donnees/rythme.js';
import { estDiscret } from '../donnees/discret.js';

const deux = (n) => String(n).padStart(2, '0');
const JOURS_ICS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const local = (d) => `${d.getFullYear()}${deux(d.getMonth() + 1)}${deux(d.getDate())}T${deux(d.getHours())}${deux(d.getMinutes())}00`;

// Google Agenda : la page s'ouvre déjà remplie, la personne n'a plus qu'à enregistrer.
export function lienGoogleAgenda(it, maintenant = new Date()) {
  const [h, m] = it.heure.split(':').map(Number);
  const debut = new Date(maintenant); debut.setHours(h, m, 0, 0);
  while (debut <= maintenant || !it.jours.includes(debut.getDay())) debut.setDate(debut.getDate() + 1);
  const fin = new Date(debut.getTime() + it.minutes * 60000);
  const discret = estDiscret(), nom = it.libelle || ACTIVITES[it.activite].nom;
  const q = new URLSearchParams({ action: 'TEMPLATE', text: discret ? 'Rappel' : 'Yeshaya · ' + nom, dates: local(debut) + '/' + local(fin) });
  if (!discret && it.lien) q.set('details', 'Ouvrir : ' + location.origin + '/' + it.lien);
  try { q.set('ctz', Intl.DateTimeFormat().resolvedOptions().timeZone); } catch { /* fuseau de l'agenda */ }
  q.set('recur', 'RRULE:FREQ=WEEKLY;BYDAY=' + it.jours.map((j) => JOURS_ICS[j]).join(','));
  return 'https://calendar.google.com/calendar/render?' + q;
}

// Autre agenda (iPhone, Samsung…) : un fichier à ouvrir.
export function telechargerAgenda(items, nom = 'yeshaya-rappel') {
  const u = URL.createObjectURL(new Blob([fichierCalendrier({ items })], { type: 'text/calendar' })), a = document.createElement('a');
  a.href = u; a.download = (estDiscret() ? 'rappel' : nom) + '.ics'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 5000);
}

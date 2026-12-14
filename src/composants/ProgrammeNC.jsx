import { useEffect, useState } from 'preact/hooks';
import { Icone } from './Icone.jsx';
import { lienDisciple } from '../donnees/suivi.js';
import { chargerFiche } from '../donnees/contenu.js';
import { lireCarnet, ecrireCarnet } from '../donnees/carnet.js';
import { etatSemaine, tachesDuJour } from '../donnees/programme.js';
import { useSignal } from '../outils/signal.js';

// « Mon programme » : ce que le nouveau converti fait aujourd'hui. Visible seulement pour quelqu'un qui suit le parcours
// (relié à un berger, ou qui a choisi de commencer seul). Jamais oisif : si la rencontre tarde, il continue de lui-même.
export function ProgrammeNC({ compact = false }) {
  const l = useSignal(lienDisciple);
  const [fiche, setFiche] = useState(null);
  const [sem, setSem] = useState({});
  useEffect(() => { if (l?.pas) { setFiche(null); chargerFiche(l.pas).then(setFiche).catch(() => setFiche(null)); setSem(lireCarnet(l.pas).sem || {}); } }, [l?.pas]);
  if (!l) return null;
  const e = etatSemaine(l), taches = tachesDuJour(l, fiche);
  const fait = (k) => !!sem[k];
  const basculer = (k) => { const n = { ...sem, [k]: !sem[k] }; setSem(n); ecrireCarnet(l.pas, { ...lireCarnet(l.pas), sem: n }); };
  const nb = taches.filter((t) => fait(t.cle)).length;
  return (
    <section class={'pgm' + (compact ? ' pgm--compact' : '')} aria-label="Mon programme du jour">
      <div class="pgm__tete">
        <span class="pgm__ic"><Icone nom="cible" taille={22} /></span>
        <div><h2>Mon programme du jour</h2><p>{l.prenom ? l.prenom + ', c' : 'C'}hacun de ces gestes entretient ta foi. Fais-les un à un.</p></div>
        <b class="pgm__n">{nb}/{taches.length}</b>
      </div>
      {e.enAttente && <p class="pgm__attente"><Icone nom="info" taille={16} /> Ta prochaine rencontre n'a pas encore eu lieu{e.retard > 0 ? ` (${e.retard} jour${e.retard > 1 ? 's' : ''} de plus)` : ''}. En attendant, continue chaque jour : tu ne restes pas sans rien faire.</p>}
      <div class="acc-cases">
        {taches.map((t) => (
          <div class="acc-case-ligne">
            <button type="button" class={'acc-case' + (fait(t.cle) ? ' acc-case--faite' : '')} aria-pressed={fait(t.cle)} onClick={() => basculer(t.cle)}>
              <i aria-hidden="true">{fait(t.cle) ? '✓' : ''}</i>
              <span><b>{t.titre}</b><small>{t.texte}</small></span>
            </button>
            {t.lien && <a class="chip" href={t.lien}>Ouvrir</a>}
          </div>))}
      </div>
      {!compact && <a class="lien" href="#/accompagner/disciple">Voir mon thème de la semaine</a>}
    </section>
  );
}

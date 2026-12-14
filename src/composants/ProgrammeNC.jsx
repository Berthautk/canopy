import { useEffect, useState } from 'preact/hooks';
import { Icone } from './Icone.jsx';
import { lienDisciple, etatEnvoi } from '../donnees/suivi.js';
import { chargerFiche } from '../donnees/contenu.js';
import { lireCarnet, ecrireCarnet } from '../donnees/carnet.js';
import { etatSemaine, tachesDuJour, semaineCle } from '../donnees/programme.js';
import { useSignal } from '../outils/signal.js';
import { assiduite, carnetsLocaux, quandDernier } from '../donnees/assiduite.js';
import { Pastilles } from './Assiduite.jsx';

// « Mon programme » : ce que le nouveau converti fait aujourd'hui. Visible seulement pour quelqu'un qui suit le parcours
// (relié à un berger, ou qui a choisi de commencer seul). Jamais oisif : si la rencontre tarde, il continue de lui-même.
export function ProgrammeNC({ compact = false }) {
  const l = useSignal(lienDisciple), envoi = useSignal(etatEnvoi);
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
      {!compact && <p class="pgm__consigne"><Icone nom="info" taille={18} /> <span><b>Travaille ici, dans l'application.</b> Ton berger voit ce que tu fais et peut ainsi t'accompagner efficacement. Ces gestes se renouvellent chaque jour tout seuls, selon ton thème et ton avancée.</span></p>}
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
      {l.mode === 'relie' && <p class={'pgm__sync' + (envoi.statut === 'attente' ? ' pgm__sync--attente' : '')}><Icone nom={envoi.statut === 'attente' ? 'info' : 'verifie'} taille={14} /> {envoi.statut === 'attente' ? 'En attente de réseau : tes gestes partiront chez ton berger dès que possible.' : envoi.statut === 'envoi' ? 'Envoi à ton berger…' : 'Envoyé à ton berger.'}</p>}
      {!compact && <a class="lien" href="#/accompagner/disciple">Voir mon thème de la semaine</a>}
    </section>
  );
}

// Sur l'accueil : seulement ses chiffres et un bouton. Les gestes du jour sont dans son espace de nouveau converti.
export function AccueilNC() {
  const l = useSignal(lienDisciple);
  if (!l) return null;
  const a = assiduite(carnetsLocaux());
  const auj = a.jours[a.jours.length - 1];
  return (
    <section class="pgm pgm--accueil" aria-label="Mon suivi de nouveau converti">
      <div class="pgm__tete">
        <span class="pgm__ic"><Icone nom="cible" taille={22} /></span>
        <div><h2>Mon suivi de nouveau converti</h2><p>{l.prenom ? l.prenom + ', v' : 'V'}oici comment tu avances.</p></div>
      </div>
      <div class="pgm__stats">
        <div><b>{a.actifs}<small>/7</small></b><span>jours actifs</span></div>
        <div><b>{a.serie}</b><span>{a.serie > 1 ? 'jours de suite' : 'jour de suite'}</span></div>
        <div><b>{auj.nb}<small>/5</small></b><span>gestes aujourd'hui</span></div>
      </div>
      <Pastilles carnets={carnetsLocaux()} />
      {[3, 7, 14, 21, 30, 60, 90].includes(a.serie) && <p class="pgm__bravo">Bravo ! {a.serie} jours de suite. Dieu voit ta fidélité.</p>}
      <a class="bouton bouton--or pgm__bouton" href="#/accompagner/disciple">Accéder à mon espace de nouveau converti <Icone nom="chevron" taille={18} /></a>
    </section>
  );
}

// Bilan de fin de semaine : une question, une réponse. Elle part chez le berger avec le carnet.
export function BilanSemaine() {
  const l = useSignal(lienDisciple);
  const cle = semaineCle();
  const [t, setT] = useState('');
  useEffect(() => { if (l?.pas) setT((lireCarnet(l.pas).bilan_sem || {})[cle] || ''); }, [l?.pas]);
  if (!l) return null;
  const garder = (v) => { setT(v); const c = lireCarnet(l.pas); ecrireCarnet(l.pas, { ...c, bilan_sem: { ...(c.bilan_sem || {}), [cle]: v } }); };
  return (
    <section class="pgm pgm--bilan">
      <h3>Ce que Dieu m'a appris cette semaine</h3>
      <textarea class="champ champ--zone" rows={4} maxLength={1200} value={t} onInput={(e) => garder(e.currentTarget.value)} placeholder="Écris quelques lignes. Ton berger les lira avant votre rencontre." />
    </section>
  );
}

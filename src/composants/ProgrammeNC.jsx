import { useEffect, useState } from 'preact/hooks';
import { Icone } from './Icone.jsx';
import { lienDisciple, etatEnvoi } from '../donnees/suivi.js';
import { chargerFiche, chargerEnseignement } from '../donnees/contenu.js';
import { lireCarnet, ecrireCarnet } from '../donnees/carnet.js';
import { etatSemaine, tachesDuJour, semaineCle, programmeActif } from '../donnees/programme.js';
import { useSignal } from '../outils/signal.js';

// « Mon programme » : ce que le nouveau converti fait aujourd'hui. Visible seulement pour quelqu'un qui suit le parcours
// (relié à un berger, ou qui a choisi de commencer seul). Jamais oisif : si la rencontre tarde, il continue de lui-même.
export function ProgrammeNC({ accueil = false }) {
  const l = useSignal(lienDisciple), envoi = useSignal(etatEnvoi);
  const [fiche, setFiche] = useState(null);
  const [sem, setSem] = useState({});
  const [devoir, setDevoir] = useState([]);
  useEffect(() => { if (l?.pas) { setFiche(null); setDevoir([]); chargerFiche(l.pas).then((f) => { setFiche(f); chargerEnseignement(f.enseignement).then((e) => setDevoir(Array.isArray(e?.devoir) ? e.devoir : [])).catch(() => {}); }).catch(() => setFiche(null)); setSem(lireCarnet(l.pas).sem || {}); } }, [l?.pas]);
  if (!l) return null;
  if (!programmeActif(l)) return accueil ? (
    <section class="pgm" aria-label="Mon thème de la semaine">
      <div class="pgm__tete">
        <span class="pgm__ic"><Icone nom="cible" taille={22} /></span>
        <div><h2>Mon thème de la semaine</h2><p>{fiche ? fiche.titre : 'Ouvre ton carnet'}</p></div>
      </div>
      <a class="bouton bouton--or pgm__bouton" href={'#/accompagner/pas/' + l.pas}>Ouvrir mon carnet <Icone nom="chevron" taille={18} /></a>
    </section>) : null;
  const e = etatSemaine(l), taches = tachesDuJour(l, fiche, new Date(), devoir);
  const fait = (k) => !!sem[k];
  const basculer = (k) => { const n = { ...sem, [k]: !sem[k] }; setSem(n); ecrireCarnet(l.pas, { ...lireCarnet(l.pas), sem: n }); };
  const nb = taches.filter((t) => fait(t.cle)).length;
  // Dans « Mon parcours » : une ligne par geste. On touche la case pour cocher, le texte pour ouvrir.
  if (!accueil) return (
    <section aria-label="Mon programme du jour">
      <h2 class="ac2-titre">Mes devoirs du jour · {nb} sur {taches.length}</h2>
      {e.enAttente && l.mode === 'relie' && <p class="pgm__attente"><Icone nom="info" taille={16} /> Ta prochaine rencontre n'a pas encore eu lieu. En attendant, continue chaque jour : tu ne restes pas sans rien faire.</p>}
      {taches.map((t) => { const corps = <><span><b>{t.titre}</b><small>{t.texte}</small></span>{t.lien && <Icone nom="chevron" taille={20} />}</>; return (
        <div class={'ac2-ligne ac2-geste' + (fait(t.cle) ? ' ac2-geste--fait' : '')}>
          <button type="button" class="ac2-coche" aria-pressed={fait(t.cle)} aria-label={'Fait : ' + t.titre} onClick={() => basculer(t.cle)}><i>{fait(t.cle) && <Icone nom="verifie" taille={18} />}</i></button>
          {t.lien ? <a href={t.lien}>{corps}</a> : <button type="button" onClick={() => basculer(t.cle)}>{corps}</button>}
        </div>); })}
      <p class={'pgm__sync' + (l.mode === 'relie' && envoi.statut === 'attente' ? ' pgm__sync--attente' : '')}><Icone nom={l.mode === 'relie' && envoi.statut !== 'attente' ? 'verifie' : 'info'} taille={14} /> {l.mode !== 'relie' ? 'Touche la case quand c\'est fait. Ces gestes changent chaque jour.' : envoi.statut === 'attente' ? 'En attente de réseau : tes gestes partiront chez ton berger dès que possible.' : 'Ton berger voit ce que tu coches. Ces gestes changent chaque jour.'}</p>
    </section>
  );
  return (
    <section class="pgm" aria-label="Mon programme du jour">
      <div class="pgm__tete">
        <span class="pgm__ic"><Icone nom="cible" taille={22} /></span>
        <div><h2>Mes devoirs du jour</h2><p>{l.prenom ? l.prenom + ', v' : 'V'}oici ce que tu fais aujourd'hui. Pas plus : juste de quoi garder le fil.</p></div>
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
      {accueil && <a class="bouton bouton--or pgm__bouton" href="#/accompagner/disciple">Ouvrir mon espace de nouveau converti <Icone nom="chevron" taille={18} /></a>}
    </section>
  );
}

// Sur l'accueil : seulement les gestes d'aujourd'hui. Ils se renouvellent chaque jour : rien de la veille, pour ne pas décourager.
export function AccueilNC() {
  return <ProgrammeNC accueil />;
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
      <textarea class="champ champ--zone" rows={4} maxLength={1200} value={t} onInput={(e) => garder(e.currentTarget.value)} placeholder={l.mode === 'relie' ? 'Écris quelques lignes. Ton berger les lira avant votre rencontre.' : 'Écris quelques lignes.'} />
    </section>
  );
}

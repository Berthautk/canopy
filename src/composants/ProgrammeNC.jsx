import { useEffect, useState } from 'preact/hooks';
import { Icone, FlammeJour } from './Icone.jsx';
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
  const attente = l.mode === 'relie' && envoi.statut === 'attente', tout = nb === taches.length;
  // Une ligne par geste, la même sur l'accueil et dans « Mon parcours ». On touche la case pour cocher, le texte pour ouvrir.
  const gestes = taches.map((t) => { const corps = <><span><b>{t.titre}</b><small>{t.texte}</small></span>{t.lien && <Icone nom="chevron" taille={20} />}</>; return (
    <div class={'ac2-ligne ac2-geste' + (fait(t.cle) ? ' ac2-geste--fait' : '')}>
      <button type="button" class="ac2-coche" aria-pressed={fait(t.cle)} aria-label={'Fait : ' + t.titre} onClick={() => basculer(t.cle)}><i>{fait(t.cle) && <Icone nom="verifie" taille={18} />}</i></button>
      {t.lien ? <a href={t.lien}>{corps}</a> : <button type="button" onClick={() => basculer(t.cle)}>{corps}</button>}
    </div>); });
  if (!accueil) return (
    <section aria-label="Mon programme du jour">
      <h2 class="ac2-titre">Mes devoirs du jour · {nb} sur {taches.length}</h2>
      {e.enAttente && l.mode === 'relie' && <p class="pgm__attente"><Icone nom="info" taille={16} /> Ta prochaine rencontre n'a pas encore eu lieu. En attendant, continue chaque jour : tu ne restes pas sans rien faire.</p>}
      {gestes}
      <p class={'pgm__sync' + (attente ? ' pgm__sync--attente' : '')}><Icone nom={l.mode === 'relie' && !attente ? 'verifie' : 'info'} taille={14} /> {l.mode !== 'relie' ? 'Touche la case quand c\'est fait. Ces gestes changent chaque jour.' : attente ? 'En attente de réseau : tes gestes partiront chez ton berger dès que possible.' : 'Ton berger voit ce que tu coches. Ces gestes changent chaque jour.'}</p>
    </section>
  );
  return (
    <section class="pgm pgm--jour" aria-label="Mon programme du jour">
      <div class="pgm__tete">
        <div><h2>Ma journée avec Dieu</h2><p>{tout ? "C'est tout pour aujourd'hui. À demain !" : 'Touche le texte pour ouvrir, la case quand c\'est fait.'}</p></div>
        <span class="mq-journee__flamme" role="img" aria-label={`${nb} étape${nb > 1 ? 's' : ''} sur ${taches.length}`}><FlammeJour part={taches.length ? nb / taches.length : 0} taille={84} /></span>
      </div>
      {gestes}
      {attente && <p class="pgm__sync pgm__sync--attente"><Icone nom="info" taille={14} /> En attente de réseau : tes gestes partiront chez ton berger dès que possible.</p>}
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

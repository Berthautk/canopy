import { useEffect } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { VERSIONS, versionActive } from '../../bible/versions.js';
import { etatsVersions, verifierVersion, telechargerVersion } from '../../bible/bible.js';
import { reglages, modifierReglages } from '../../donnees/reglages.js';
import { useSignal } from '../../outils/signal.js';
import { compter } from '../../donnees/mesure.js';

// Le bouton « LSG ▾ » : il ouvre la liste des versions, comme dans les grandes applications bibliques.
export function PuceVersion({ onClick }) {
  useSignal(reglages);
  return <button class="puce-version" onClick={onClick} aria-label={'Version de la Bible : ' + versionActive() + '. Changer de version'}>{versionActive()} <span aria-hidden="true">▾</span></button>;
}

// La liste des versions : touche une version pour la lire ; « Télécharger » la garde sur le téléphone (lecture sans internet).
export function ChoixVersion({ fermer }) {
  useSignal(reglages);
  const etats = useSignal(etatsVersions), actuelle = versionActive();
  useEffect(() => { VERSIONS.forEach((v) => verifierVersion(v.id)); }, []);
  const choisir = (id) => { modifierReglages({ versionBible: id }); compter('version-bible', id.toLowerCase()); fermer(); };
  return (
    <div class="versions" role="dialog" aria-modal="true" aria-label="Versions de la Bible" onClick={(e) => { if (e.target === e.currentTarget) fermer(); }}>
      <div class="versions__boite">
        <div class="versions__tete"><h2>Versions de la Bible</h2><button class="rond" onClick={fermer} aria-label="Fermer"><Icone nom="fermer" taille={20} /></button></div>
        <ul class="versions__liste">
          {VERSIONS.map((v) => {
            const e = etats[v.id] || {}, ici = v.id === actuelle;
            return (
              <li class={'versions__ligne' + (ici ? ' versions__ligne--active' : '')}>
                <button class="versions__choix" onClick={() => choisir(v.id)}>
                  <b class="versions__code">{v.id}</b>
                  <span class="versions__nom"><span>{v.nom} <small>{v.annee} · {v.langue === 'en' ? 'anglais' : 'français'}</small></span><small>{v.note}</small></span>
                  {ici && <Icone nom="verifie" taille={20} />}
                </button>
                <div class="versions__etat">
                  {e.statut === 'complet' ? <span class="versions__ok"><Icone nom="verifie" taille={14} /> Sur ton téléphone</span>
                    : e.statut === 'en-cours' ? <span>Téléchargement… {e.fait} / {e.total}</span>
                    : e.statut === 'erreur' ? <button class="lien" onClick={() => telechargerVersion(v.id)}>Échec : réessayer</button>
                    : v.id === 'LSG' ? <span>Fournie avec l'application</span>
                    : <button class="lien" onClick={() => telechargerVersion(v.id)}>Télécharger pour lire sans internet</button>}
                </div>
              </li>
            );
          })}
        </ul>
        <p class="ligne__desc versions__pied">Ces versions sont dans le domaine public : libres et gratuites. Les versions modernes (Semeur, Bible en français courant, Jérusalem…) sont protégées par des droits d'auteur : on ne peut pas les proposer sans l'accord de leurs éditeurs. Les citations de l'application (verset du jour, enseignements, jeux) restent en Louis Segond 1910.</p>
      </div>
    </div>
  );
}

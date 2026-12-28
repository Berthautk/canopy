import { Icone } from '../../composants/Icone.jsx';

// Une prière arrêtée au milieu : la bonne étape, un seul bouton « Continuer », et un petit lien pour recommencer (on choisit alors son temps).
export function Reprendre({ sous, ou, continuer, recommencer, retour }) {
  return <ChoixTemps titre="Ta prière t'attend" sous={sous} retour={retour} options={[{ or: true, t: 'Continuer', d: ou, faire: continuer }]}>
    <button type="button" class="couv__petit temps__petit" onClick={recommencer}>Recommencer au début</button></ChoixTemps>;
}

// « Combien de temps ? » : le même écran avant toutes les prières. Toucher une durée ouvre directement la prière.
// options : [{ t, d, faire, or }] (« or » : la prière commencée, à reprendre).
export function ChoixTemps({ titre, sous, options, retour, children }) {
  return (
    <div class="prier-plein ps pas temps" role="dialog" aria-modal="true" aria-label={titre}>
      <div class="pas-tete"><button type="button" class="pas-rond" onClick={retour} aria-label="Retour"><Icone nom="retour" taille={22} /></button>{sous && <span class="pas-tete__ou"><b>{sous}</b></span>}{sous && <i class="temps__cale" />}</div>
      <div class="temps__corps">
        <h1>{titre}</h1>
        {options.filter(Boolean).map((o) => (
          <button type="button" class={'temps__choix' + (o.or ? ' temps__choix--or' : '')} onClick={o.faire}>
            <span><b>{o.t}</b><small>{o.d}</small></span><i><Icone nom="chevron" taille={22} trait={2.8} /></i></button>))}
        {children}
      </div>
    </div>);
}

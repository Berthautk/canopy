import { Icone } from '../../composants/Icone.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { Refs } from './Accompagner.jsx';

// Le bilan de vie, lu par le berger : un domaine par carte. En haut ce que la personne a répondu, en dessous ce qu'il faut faire.
// Ce qui presse est ouvert et passe en premier ; le reste s'ouvre d'une touche.
export function BilanDomaines({ lu, qui }) {
  const presse = lu.domaines.some((d) => d.priorite);
  return <>
    {lu.mots.length > 0 && <div class="cb-bloc cb-lui"><h4><Icone nom="coeur" taille={17} /> Ce que {qui} te confie</h4>{lu.mots.map((r) => <p class="bd-rep"><small>{r.q}</small>{r.r}</p>)}</div>}
    {lu.domaines.length > 0 && <p class="bd-nb"><b>{lu.domaines.length} domaine{lu.domaines.length > 1 ? 's' : ''} à traiter</b>{presse ? ' · commence par ce qui est en rouge' : ' · touche un domaine pour voir quoi faire'}</p>}
    {lu.domaines.map((d, i) => (
      <details class={'bd' + (d.priorite ? ' bd--presse' : '')} open={d.priorite || (!presse && i === 0)}>
        <summary><span>{d.priorite && <em>À traiter d'abord</em>}<b>{d.titre}</b></span><Icone nom="chevron" taille={20} /></summary>
        <div class="cb-bloc cb-lui"><h4><Icone nom="note" taille={17} /> Réponse de {qui}</h4>
          {d.reponses.map((r) => <p class="bd-rep"><small>{r.q}</small>{r.r}</p>)}</div>
        <div class="cb-bloc cb-attendue"><h4><Icone nom="verifie" taille={17} /> Orientations</h4>
          <ul>{d.orientations.map((t) => <li><TexteRefs texte={t} /></li>)}</ul>
          <Refs refs={d.versets} /></div>
      </details>))}
    {lu.sections.length > 0 && <details class="cb-aide"><summary><Icone nom="note" taille={17} /> Toutes les réponses de {qui} <Icone nom="chevron" taille={17} /></summary>
      {lu.sections.map((s) => <section class="rep-section"><b>{s.titre}</b>{s.lignes.map((l) => <div class="rep-ligne"><p class="rep-q">{l.q}</p><p class="acn-q__rep">{l.r}</p></div>)}</section>)}
    </details>}
  </>;
}

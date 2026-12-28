import { Icone, Vignette } from '../../composants/Icone.jsx';
import { CarteVerset } from '../../composants/Verset.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { APPROCHES } from '../../donnees/contenu.js';
import { LeconEnEtapes } from '../../composants/Lecteur.jsx';
import { FinEvangile } from '../../composants/DonnerSaVie.jsx';

// Approche d'évangélisation pour un public donné : comprendre, comment s'y prendre, objections, dialogue. Une étape par écran.
export function Approche({ id }) {
  const a = APPROCHES.find((x) => x.id === id);
  if (!a) return <div class="page"><p class="ligne__desc">Contenu introuvable.</p></div>;
  const P = (t) => ({ lire: { texte: t }, rendu: (x) => <p class="section-ens__texte" {...x}><TexteRefs texte={t} /></p> });
  const d = a.dialogue, role = d ? Object.fromEntries(d.personnes.map((p) => [p.nom, p.role])) : {}, objections = a.objections || [];
  return <LeconEnEtapes key={a.id} id={a.id} image={a.image} haut={a.public === 'Témoignage' ? 'Témoignage' : 'Approche · ' + a.public} titre={a.titre} resume={a.resume}
    etapes={[
      ...a.parties.map((p, i) => ({ nom: `Partie ${i + 1} sur ${a.parties.length}`, titre: p.titre, blocs: [
        { titre: true, lire: { texte: p.titre + '.' }, rendu: () => (p.image ? <img class="pas-image" src={p.image} alt="" loading="lazy" /> : null) }, ...p.texte.map(P)] })),
      ...objections.map((o, i) => ({ nom: `Objection ${i + 1} sur ${objections.length}`, titre: `« ${o.question} »`, blocs: [{ titre: true, lire: { texte: 'Objection : ' + o.question }, rendu: () => null }, P(o.reponse)] })),
      d && { nom: 'Un dialogue', titre: 'Écoute comment ils parlent', blocs: [P(d.situation), ...d.repliques.map((r) => {
        const chretien = (role[r.personne] || '').startsWith('chretien');
        return { lire: { texte: `${r.personne} : ${r.texte}` }, rendu: (x) => (
          <div class={'bulle ' + (chretien ? 'bulle--chretien' : 'bulle--ami')} {...x}>
            <span class="bulle__avatar" aria-hidden="true">{r.personne[0]}</span>
            <div class="bulle__corps"><span class="bulle__nom">{r.personne}{chretien ? (role[r.personne] === 'chretienne' ? ' (chrétienne)' : ' (chrétien)') : ''}</span><p>{r.texte}</p></div>
          </div>) }; })] },
      a.versets?.length > 0 && { nom: 'Versets utiles', blocs: a.versets.map((r) => ({ lire: { reference: r }, rendu: (x) => <div {...x}><CarteVerset reference={r} /></div> })) },
      { nom: 'Annoncer Jésus', titre: false, libre: <><FinEvangile source={a.id} />
        <a class="carte ligne" href="#/evangeliser/outil/outil-coeur-de-l-homme" style="margin-top:14px">
          <span class="ligne__icone"><Icone nom="coeur" /></span>
          <span class="ligne__corps"><span class="ligne__titre" style="display:block">Présenter l'Évangile : « Le cœur de l'homme »</span><span class="ligne__desc">5 images et la prière pour recevoir Jésus.</span></span>
          <Icone nom="chevron" taille={20} /></a>
        <p class="source-mention">{a.source || "Contenu rédigé pour Yeshaya, à relire par un responsable d'évangélisation."}</p></> },
    ]}>
    {a.id === 'approche-musulmans' && <a class="mq-ligne" href="#/islam"><Vignette image="f-islam" /><span><b>Lire le Coran et les hadiths</b><small>Les textes, en français</small></span><Icone nom="chevron" taille={20} /></a>}
  </LeconEnEtapes>;
}

import { useState } from 'preact/hooks';
import { Accordeon } from '../../composants/Accordeon.jsx';
import { Banniere } from '../../composants/Banniere.jsx';
import { Icone } from '../../composants/Icone.jsx';
import { CarteCitation } from '../../composants/Verset.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { useSignal } from '../../outils/signal.js';
import { jeune, modifierJeune, prochainJeune, palierDe, semaineDeConges, noterJeune, commencerJeune, jourTexte } from '../../donnees/jeune.js';
import { JEUNE_PRIERE as C, ENSEIGNEMENTS } from '../../donnees/contenu.js';

// Le groupe « La prière et le jeûne » dans le niveau Maturité 1 : la série des six enseignements sur le jeûne, puis la prière, la nuit, la retraite.
const SERIE_JEUNE = ['jeune-0-troisieme-force', 'jeune-1-repentance', 'jeune-2-consecration', 'jeune-3-puissance', 'jeune-4-riposte', 'jeune-5-intercession'];
const GROUPE_JEUNE = 1;
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const long = (t) => { const [a, m, j] = t.split('-').map(Number); const d = new Date(a, m - 1, j); return `${JOURS[d.getDay()]} ${j} ${MOIS[m - 1]}`; };

export function Jeune() {
  const etat = useSignal(jeune);
  const auj = jourTexte(new Date());
  const prochain = prochainJeune(etat, C.paliers, auj);
  const fait = (etat.jeunes || []).includes(auj);
  const semaine = semaineDeConges(etat.conges, auj);
  const palier = etat.debut ? palierDe(C.paliers, etat.debut, auj) : null;
  return (
    <div class="page jeune">
      <Banniere image="/assets/photos/grandir-notes-lampe.webp" titre="Jeûne" sous="Se détacher du monde pour s'attacher à Dieu." retour="priere" />
      <section class="jeune__serie">
        <h2 class="jeune__serie-titre">Les enseignements sur le jeûne</h2>
        {SERIE_JEUNE.map((id) => ENSEIGNEMENTS.find((e) => e.id === id)).filter(Boolean).map((e, i) => (
          <a key={e.id} class="carte ligne jeune__lecon" href={'#/grandir/enseignement/' + e.id}>
            <span class="ligne__icone">{i + 1}</span>
            <span class="ligne__corps"><span class="ligne__titre" style="display:block">{e.titre}</span>
              {e.lecture_minutes ? <span class="ligne__desc">{e.lecture_minutes} min de lecture</span> : null}</span>
            <Icone nom="chevron" taille={20} />
          </a>
        ))}
        <a class="jeune__serie-suite" href={'#/grandir/serie/maturite-1/' + GROUPE_JEUNE}>Voir aussi : intercéder, veiller, la retraite ›</a>
      </section>
      <CarteCitation reference={C.verset} />

      <section class="carte bloc jeune__rythme">
        <h2>Mon rythme de jeûne</h2>
        {!etat.debut ? (<>
          <p>Le jeûne se prend pas à pas : une fois par mois au début, puis plus souvent. Il n'y a ni note ni classement. Il y a toi et Dieu.</p>
          <button class="bouton bouton--or" onClick={() => { commencerJeune(); notifier('Ton parcours de jeûne commence. Courage !'); }}>Commencer mon parcours</button>
        </>) : (<>
          <p class="jeune__palier"><b>{palier.titre}</b><br />{palier.rythme}</p>
          <p class="ligne__desc">{palier.conseil}</p>
          {fait ? <p class="jeune__merci"><Icone nom="verifie" taille={18} /> Tu as jeûné aujourd'hui. Que Dieu te rencontre.</p>
            : <>
              <p class="jeune__prochain">{prochain.aujourdhui ? "Ce serait bien d'aujourd'hui : " : 'Prochain jour proposé : '}<b>{long(prochain.date)}</b></p>
              <button class="bouton bouton--plein" onClick={() => { noterJeune(); notifier('Noté. Tiens bon, Dieu voit en secret.'); }}>Je jeûne aujourd'hui</button>
            </>}
          <p class="ligne__desc" style="margin-top:8px">{(etat.jeunes || []).length} jour{(etat.jeunes || []).length > 1 ? 's' : ''} de jeûne notés depuis le début.
            <button class="lien" onClick={() => { if (confirm('Recommencer le parcours de zéro ?')) modifierJeune({ debut: null, jeunes: [] }); }}>Recommencer</button></p>
        </>)}
      </section>

      <h2 class="titre-section">Programmes de jeûne</h2>
      <a class="carte ligne" href="#/priere/pour-quelqu-un">
        <span class="ligne__icone"><Icone nom="groupe" /></span>
        <span class="ligne__corps"><span class="ligne__titre" style="display:block">21 jours de jeûne et de prière pour un proche</span>
          <span class="ligne__desc">Maladie, foyer, enfant éloigné, emploi : chaque jour, quoi lire et pour quoi prier.</span></span>
        <Icone nom="chevron" taille={20} />
      </a>
      <section class="carte bloc jeune__conges" style="margin-top:8px">
        <h3>{C.conges.titre}</h3>
        <p>{C.conges.texte}</p>
        <div class="jeune__dates">
          <label>Du <input type="date" value={etat.conges?.du || ''} onInput={(e) => modifierJeune({ conges: { ...etat.conges, du: e.target.value } })} /></label>
          <label>Au <input type="date" value={etat.conges?.au || ''} onInput={(e) => modifierJeune({ conges: { ...etat.conges, au: e.target.value } })} /></label>
        </div>
        {semaine && <p class="jeune__merci"><Icone nom="priere" taille={18} /> Du {long(semaine.du)} au {long(semaine.au)} : semaine de jeûne et de prière. Prie plus longtemps (veilles « Complet ») et jeûne un ou plusieurs jours, selon ta santé.</p>}
      </section>

      <h2 class="titre-section">Comment jeûner</h2>
      <Accordeon volets={[
        { id: 'types', titre: 'Quel jeûne choisir ?', icone: 'liste', contenu: C.types.map((x) => <div class="jeune__type"><h4>{x.titre} <small>· {x.pour}</small></h4><p>{x.texte}</p></div>) },
        { id: 'sante', titre: 'Attention à ta santé', icone: 'bouclier', contenu: <ul>{C.precautions.map((x) => <li>{x}</li>)}</ul> },
        { id: 'jour', titre: 'Un jour de jeûne, pas à pas', icone: 'soleil', contenu: C.jour.map((x) => <div class="jeune__type"><h4>{x.moment}</h4><p><TexteRefs texte={x.texte} /></p></div>) },
        { id: 'convertis', titre: 'Si tu viens de te convertir', icone: 'coeur', contenu: <ol>{C.convertis.map((x) => <li>{x}</li>)}</ol> },
      ]} />

    </div>
  );
}

// « J'ai prié » et la bienvenue : à la fin de chaque endroit qui invite à recevoir Jésus. Jamais pour celui qui marche déjà avec lui.
import { useEffect, useState } from 'preact/hooks';
import { Icone, FlammeJour } from './Icone.jsx';
import { usePassage } from './Verset.jsx';
import { useConcentre } from './PileCartes.jsx';
import { arreterVoix } from '../audio/voix.js';
import { remplacerPlein } from '../outils/routeur.js';
import { ecrireReference, lireReference } from '../bible/references.js';
import { aPrie, pasEncore, revient, enPaix } from '../donnees/paix.js';
import { parcours, noterDecision } from '../donnees/priere.js';
import { lienDisciple } from '../donnees/suivi.js';
import { lireDisciples } from '../donnees/carnet.js';

function Bienvenue({ retour }) {
  const ref = retour ? 'Luc 15:24' : '2 Corinthiens 5:17', { texte } = usePassage(ref), relie = ['relie', 'attente'].includes(lienDisciple.valeur?.mode);
  return (
    <div class="lecteur fin-ens jai-prie" role="dialog" aria-modal="true" aria-label={retour ? 'Bon retour à la maison' : 'Bienvenue dans la famille de Dieu'}>
      <div class="fin-ens__corps">
        <FlammeJour taille={150} />
        <h1>{retour ? 'Bravo ! Bon retour à la maison !' : 'Bravo ! Bienvenue dans la famille de Dieu !'}</h1>
        {texte && <p class="jai-prie__verset">« {texte} »</p>}
        <p class="jai-prie__ref">{ecrireReference(lireReference(ref))}</p>
        <p class="jai-prie__aide">Nous voulons t'encourager. Si tu as besoin d'une Bible, d'un livre, ou d'être accompagné dans ta foi, écris-nous : nous marcherons avec toi.</p>
      </div>
      <div class="fin-ens__bas">
        <button type="button" class="mq-bouton" onClick={() => remplacerPlein('accueil')}>{relie ? 'Continuer mon parcours' : lireDisciples().length ? "Aller à l'accueil" : 'Commencer mon parcours'} <Icone nom="chevron" taille={21} trait={2.6} /></button>
        {relie ? <button type="button" class="jai-prie__second" onClick={() => remplacerPlein('accompagner/disciple')}><Icone nom="main-coeur" taille={22} /> En parler à mon berger</button>
          : <button type="button" class="jai-prie__second" onClick={() => remplacerPlein('accompagner/trouver')}><Icone nom="main-coeur" taille={22} /> Trouver un berger</button>}
        <button type="button" class="jai-prie__lien" onClick={() => remplacerPlein('ecrire?sujet=accompagnement')}>Nous écrire</button>
      </div>
    </div>);
}

// Celui qui marche déjà avec Jésus et qui vient de prier arrive tout de suite à la bienvenue : son accueil ne change pas.
// source : d'où vient la prière (compté sans nom, comme avant). fermer : ce qui se passe après « Pas encore ».
export function JaiPrie({ source, fermer, prie }) {
  const [coche, setCoche] = useState(false), [deja] = useState(enPaix), [fait, setFait] = useState(deja), [retour] = useState(revient);
  useConcentre();
  useEffect(() => { if (!deja) return; if (!parcours.valeur.decision) noterDecision(source); prie?.(); }, []);
  if (fait) return <Bienvenue retour={retour} />;
  const continuer = async () => { arreterVoix(); await aPrie(source); prie?.(); setFait(true); };
  return (
    <div class="lecteur fin-ens jai-prie" role="dialog" aria-modal="true" aria-label="J'ai prié">
      <div class="fin-ens__corps">
        <FlammeJour taille={138} />
        <h1>{retour ? 'As-tu prié pour revenir à Jésus ?' : 'As-tu prié pour donner ta vie à Jésus ?'}</h1>
        <p class="jai-prie__verset">Si tu l'as fait de tout ton cœur, dis-le ici.</p>
      </div>
      <div class="fin-ens__bas">
        <button type="button" class="jai-prie__case" role="checkbox" aria-checked={coche} onClick={() => setCoche(!coche)}><i aria-hidden="true">{coche && <Icone nom="verifie" taille={22} trait={3} />}</i><span>{retour ? "J'ai prié, je reviens à Jésus" : "J'ai prié, j'ai donné ma vie à Jésus"}</span></button>
        <button type="button" class="mq-bouton" disabled={!coche} onClick={continuer}>Continuer <Icone nom="chevron" taille={21} trait={2.6} /></button>
        <button type="button" class="jai-prie__lien" onClick={() => { arreterVoix(); pasEncore(); fermer(); }}>Pas encore</button>
      </div>
    </div>);
}

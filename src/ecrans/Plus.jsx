import { Icone } from '../composants/Icone.jsx';
import { Avatar } from '../composants/Avatar.jsx';
import { profil } from '../donnees/profil.js';
import { useSignal } from '../outils/signal.js';
import { ouEnEsTu } from '../donnees/ouEnEsTu.js';
import { nomPas, pasDe } from './accompagner/Accompagner.jsx';
import { lienDisciple } from '../donnees/suivi.js';
import { aiPrie } from '../donnees/priere.js';
import { activites } from '../donnees/activites.js';
import { temps } from '../donnees/rythme.js';
import { maSemaine } from '../donnees/semaineAvecDieu.js';
import { derniereSauvegarde, sauvegardeARappeler } from '../donnees/sauvegarde.js';
import { nonLus } from '../donnees/messages.js';

// Mon espace : la photo et le prénom, la semaine avec Dieu, puis une seule liste. Prière, Bible, Enseignements et Jeux sont dans les onglets et dans « Plus ».
const s = (n) => (n > 1 ? 's' : '');

function Ligne({ lien, icone, couleur, titre, texte, neuf }) {
  return (
    <a class="mq-ligne mq-ligne--carre" href={'#/' + lien}>
      <i class={'carre carre--' + couleur}><Icone nom={icone} taille={22} /></i>
      <span><b>{titre}</b><small>{texte}</small></span>
      {neuf && <i class="me-neuf" aria-label={neuf} />}<Icone nom="chevron" taille={22} />
    </a>);
}

function Semaine({ jours }) {
  const n = jours.filter((j) => j.fait).length;
  return (
    <section class="me-semaine" aria-label="Ma semaine avec Dieu">
      <h2>Ma semaine avec Dieu</h2>
      <p>{n ? `${n} jour${s(n)} sur 7` : 'Un premier pas aujourd\'hui ?'}</p>
      <ol>{jours.map((j) => (
        <li class={(j.fait ? 'fait' : '') + (j.aujourdhui ? ' auj' : '')} aria-label={`${j.nom}${j.aujourdhui ? ', aujourd\'hui' : ''}${j.fait ? ' : avec Dieu' : ''}`}>
          <i aria-hidden="true">{j.fait && <Icone nom="verifie" taille={19} />}</i><span aria-hidden="true">{j.lettre}</span></li>))}</ol>
    </section>);
}

const REPONSE = { decouvre: 'Je suis en chemin', nouveau: 'Je viens de lui donner ma vie', marche: 'Je marche avec lui chaque jour' };
export function Plus() {
  const p = useSignal(profil), lien = useSignal(lienDisciple), n = useSignal(nonLus);
  const prie = useSignal(aiPrie), jours = maSemaine({ aiPrie: prie, temps: useSignal(temps), activites: useSignal(activites) });
  const sauve = derniereSauvegarde(), aSauver = sauvegardeARappeler() && Object.keys(prie).length > 0;
  return (
    <div class="page mq me">
      <a class="me-profil" href="#/parametres/profil">
        <span class="me-profil__photo"><Avatar taille={80} /></span>
        <span><h1>{p.prenom || 'Bienvenue'}</h1><small>{!p.prenom && !p.photo ? 'Ajouter mon prénom et ma photo' : 'Modifier mon profil'}</small></span>
      </a>
      <Semaine jours={jours} />
      <nav class="mn-bloc" aria-label="Mon espace">
        {lien && <Ligne lien="accompagner/disciple" icone="debut" couleur="orange" titre="Mon parcours" texte={nomPas(pasDe(lien.pas) || pasDe('pas-01-le-salut'))} />}
        <Ligne lien="messages" icone="nous-ecrire" couleur="rose" titre="Mes messages" texte={n ? `${n} réponse${s(n)} à lire` : "Mes échanges avec l'équipe"} neuf={n > 0 && 'nouveau'} />
        <Ligne lien="priere/journal" icone="journal" couleur="prune" titre="Mon journal" texte="Mes prières et les réponses de Dieu" />
        <Ligne lien="bible/ressources" icone="favoris" couleur="corail" titre="Mes favoris" texte="Les versets et les notes que je garde" />
        <Ligne lien="fidelite" icone="fidelite" couleur="bleu" titre="Mon historique" texte="Ce que j'ai commencé et terminé" />
        <Ligne lien="equilibre" icone="equilibre" couleur="vert" titre="Mon rythme et mes rappels" texte="Mes heures avec Dieu, mes rendez-vous" />
        <Ligne lien="telechargements" icone="installer" couleur="prune" titre="Mes téléchargements" texte="À lire et à écouter sans internet" />
        <Ligne lien="sauvegarde" icone="sauvegarde" couleur="ardoise" titre="Sauvegarder mes progrès" texte={sauve ? `Dernière fois : ${sauve.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}` : 'Pour tout retrouver sur un autre téléphone'} neuf={aSauver && 'à faire'} />
        <Ligne lien="ma-paix" icone="marche" couleur="orange" titre="Ma paix avec Jésus" texte={REPONSE[ouEnEsTu.valeur] || 'Répondre aux deux questions'} />
        <Ligne lien="ecrire?sujet=accompagnement" icone="main-coeur" couleur="rose" titre="J'ai besoin d'aide" texte="Une question, une prière : écris-nous" />
      </nav>
    </div>
  );
}

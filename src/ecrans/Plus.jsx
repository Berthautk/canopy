import { useState } from 'preact/hooks';
import { VERSION_PLAY } from '../outils/play.js';
import { Icone } from '../composants/Icone.jsx';
import { Avatar } from '../composants/Avatar.jsx';
import { profil } from '../donnees/profil.js';
import { useSignal } from '../outils/signal.js';
import { RendezVous } from './Accueil.jsx';
import { ouEnEsTu, REPONSES } from '../donnees/ouEnEsTu.js';
import { choisirReponse } from '../donnees/monAccueil.js';
import { ouvrirPlus } from '../composants/Navigation.jsx';
import { notifier } from '../composants/Notification.jsx';
import { niveauEnCours } from './grandir/Grandir.jsx';
import { nomPas, pasDe } from './accompagner/Accompagner.jsx';
import { lienDisciple } from '../donnees/suivi.js';
import { lectures } from '../donnees/lectures.js';
import { parcours, aiPrie } from '../donnees/priere.js';
import { activites } from '../donnees/activites.js';
import { temps } from '../donnees/rythme.js';
import { maSemaine } from '../donnees/semaineAvecDieu.js';
import { plan, bilan } from '../bible/plans.js';
import { stats, BADGES } from '../jeux/stats.js';
import { derniereSauvegarde, sauvegardeARappeler, rappelerPlusTard } from '../donnees/sauvegarde.js';

// Mon espace (validé le 24 déc. 2026) : ma semaine, où j'en suis, ce que je garde, mon téléphone.
const P = (n) => 'f-' + n;
const COULEURS = { priere: 'rose', 'plan-bible': 'bleu', enseignements: 'prune', debut: 'orange', jeux: 'vert', journal: 'prune', favoris: 'orange', fidelite: 'rose', equilibre: 'bleu', installer: 'vert', sauvegarde: 'ardoise', marche: 'orange', 'nous-ecrire': 'rose', partager: 'prune', reglages: 'ardoise' };
const Carre = ({ image }) => <i class={'carre carre--' + (COULEURS[image.slice(2)] || 'prune')}><Icone nom={image} taille={22} /></i>;
const s = (n) => (n > 1 ? 's' : '');

function Ligne({ lien, image, titre, texte, part }) {
  return (
    <a class="mq-ligne mq-ligne--carre" href={'#/' + lien}>
      <Carre image={image} />
      <span><b>{titre}</b><small>{texte}</small>
        {part > 0 && <i class="pj-barre" aria-hidden="true"><u style={{ width: Math.max(1, Math.min(100, part * 100)) + '%' }} /></i>}</span>
      <Icone nom="chevron" taille={20} />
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

// Une fois par mois au plus, et seulement s'il y a quelque chose à perdre.
function Rappel({ utile }) {
  const [vu, setVu] = useState(sauvegardeARappeler), d = derniereSauvegarde();
  if (!vu || !utile) return null;
  return (
    <section class="me-rappel" aria-label="Rappel de sauvegarde">
      <div><b>{d ? `Ta dernière sauvegarde date du ${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}` : 'Garde tes progrès en sécurité'}</b>
        <p>{d ? 'Refais-en une : si tu perds ton téléphone, tu retrouves tout.' : 'Si tu perds ton téléphone sans sauvegarde, tes notes et tes progrès sont perdus.'}</p></div>
      <div><a href="#/sauvegarde">Sauvegarder</a><button type="button" onClick={() => { rappelerPlusTard(); setVu(false); }}>Plus tard</button></div>
    </section>);
}

// « Où en es-tu avec Jésus ? » : la réponse donnée à la première ouverture se change ici. L'accueil suit aussitôt. Le code d'un berger compte plus que la réponse :
// quitter un parcours avec un berger demande une confirmation, et le carnet est gardé.
function OuJEnSuis({ lien }) {
  const rep = useSignal(ouEnEsTu), [ouvert, setOuvert] = useState(false), relie = lien?.mode === 'relie' || lien?.mode === 'attente', e = lien ? 'nouveau' : rep;
  const choisir = async (id) => {
    if (relie && id !== 'nouveau' && !confirm('Quitter le parcours avec ton berger ? Il ne verra plus tes réponses. Ton carnet reste sur ce téléphone.')) return;
    await choisirReponse(id); setOuvert(false); notifier('Ton accueil est à jour.');
  };
  return <>
    <button type="button" class="mq-ligne mq-ligne--carre" aria-expanded={ouvert} onClick={() => setOuvert(!ouvert)}><Carre image={P('marche')} /><span><b>Où j'en suis avec Jésus</b><small>{REPONSES[e] || 'Répondre'}</small></span><Icone nom="chevron" taille={20} /></button>
    {ouvert && <div class="me-ou" role="radiogroup" aria-label="Où en es-tu avec Jésus ?">{Object.entries(REPONSES).map(([id, t]) => <button type="button" role="radio" aria-checked={e === id} onClick={() => choisir(id)}>{t}{e === id && <Icone nom="verifie" taille={20} />}</button>)}
      <a class="premiere__code" href="#/accompagner/code"><Icone nom="cle" taille={20} /> J'ai reçu un code de mon berger</a></div>}
  </>;
}

export function Plus() {
  const p = useSignal(profil), lien = useSignal(lienDisciple), { lus = [], dernier } = useSignal(lectures), pa = useSignal(parcours);
  const jours = maSemaine({ aiPrie: useSignal(aiPrie), temps: useSignal(temps), activites: useSignal(activites) });
  const pl = useSignal(plan), b = pl && bilan(pl), niveau = niveauEnCours(lus, pa, dernier), st = useSignal(stats);
  const prie = jours.filter((j) => j.prie).length, badges = BADGES.filter(([id]) => st.badges[id]).length, sauve = derniereSauvegarde();
  const vide = !p.prenom && !p.photo;
  return (
    <div class="page mq me">
      <a class="me-profil" href="#/parametres">
        <span class="me-profil__photo"><Avatar taille={80} /></span>
        <span><h1>{p.prenom || 'Mon espace'}</h1><small>{vide ? 'Ajouter mon prénom et ma photo' : 'Modifier mon profil'}</small></span>
      </a>
      <Semaine jours={jours} />
      <Rappel utile={!!(lus.length || niveau || pl || lien || badges || Object.keys(aiPrie.valeur).length)} />
      <RendezVous />
      <section class="pj-bloc">
        <h2 class="mq-titre">Ma marche</h2>
        <Ligne lien="priere" image={P('priere')} titre="Prière" texte={prie ? `J'ai prié ${prie} jour${s(prie)} cette semaine` : 'La prière du jour t\'attend'} />
        <Ligne lien="bible/plan" image={P('plan-bible')} titre="Bible" texte={b ? `La Bible en un an · ${b.lus} ${pl.id === 'thematique' ? 'passage' : 'chapitre'}${s(b.lus)} lu${s(b.lus)}` : 'Lire la Bible en un an, à ton rythme'} part={b ? b.lus / b.total : 0} />
        <Ligne lien="grandir/enseignements" image={P('enseignements')} titre="Enseignements" texte={niveau ? `${niveau.nom} · ${niveau.faits} enseignement${s(niveau.faits)} terminé${s(niveau.faits)} sur ${niveau.total}` : 'Commence par Les fondations'} part={niveau ? niveau.faits / niveau.total : 0} />
        {lien && <Ligne lien="accompagner/disciple" image={P('debut')} titre={lien.mode === 'seul' ? 'Mon parcours de nouveau converti' : 'Avec mon berger'} texte={nomPas(pasDe(lien.pas) || pasDe('pas-01-le-salut'))} />}
        <OuJEnSuis lien={lien} />
        <Ligne lien="jouer/badges" image={P('jeux')} titre="Jeux" texte={`${badges} badge${s(badges)} sur ${BADGES.length}`} part={badges / BADGES.length} />
      </section>
      <section class="pj-bloc">
        <h2 class="mq-titre">Ce que je garde</h2>
        <Ligne lien="priere/journal" image={P('journal')} titre="Mon journal" texte="Mes prières, mes notes, les réponses de Dieu" />
        <Ligne lien="bible/ressources" image={P('favoris')} titre="Mes favoris" texte="Les versets et les notes que je garde" />
        <Ligne lien="fidelite" image={P('fidelite')} titre="Mon historique" texte="Ce que j'ai commencé et terminé" />
      </section>
      <section class="pj-bloc">
        <h2 class="mq-titre">Mon téléphone</h2>
        <Ligne lien="equilibre" image={P('equilibre')} titre="Mon rythme et mes rappels" texte="Mes heures de prière et de lecture" />
        <Ligne lien="telechargements" image={P('installer')} titre="Mes téléchargements" texte="À lire et à écouter sans internet" />
        <Ligne lien="sauvegarde" image={P('sauvegarde')} titre="Sauvegarder mes progrès" texte={sauve ? `Dernière sauvegarde : ${sauve.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}` : 'Pour tout retrouver sur un autre téléphone'} />
        <Ligne lien="parametres" image={P('reglages')} titre="Réglages et aide" texte={VERSION_PLAY ? "Texte, voix, thème" : "Texte, voix, thème, mode discret"} />
      </section>
      <section class="pj-bloc">
        <Ligne lien="ecrire?sujet=accompagnement" image={P('nous-ecrire')} titre="J'ai besoin d'aide" texte="Une question, une prière : écris-nous" />
        <button type="button" class="mq-ligne mq-ligne--carre" onClick={ouvrirPlus}><i class="carre carre--prune"><Icone nom="recherche" taille={22} /></i><span><b>Voir tout Yeshaya</b><small>Toutes les rubriques de l'application</small></span><Icone nom="chevron" taille={20} /></button>
      </section>
    </div>
  );
}

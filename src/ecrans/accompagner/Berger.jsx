// Le parcours du berger, direct et sans obstacle : « Accompagner » sans disciple, puis « Mon disciple » (un seul écran, son lien, WhatsApp, sa page).
import { useRef, useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { ACCOMPAGNEMENT } from '../../donnees/contenu.js';
import { remplacer } from '../../outils/routeur.js';
import { compter } from '../../donnees/mesure.js';
import { copier } from '../../outils/partage.js';
import { lireDisciples, ecrireDisciples } from '../../donnees/carnet.js';
import { creerDisciple, avancerDisciple, fixerRdv } from '../../donnees/suivi.js';
import { quandCourt } from '../MonParcours.jsx';
import { messageCode, pasDe } from './Accompagner.jsx';
import { LECONS, leconsLues } from './Formation.jsx';
import { Pli } from './Parcours.jsx';

const Rang = ({ lien, icone, couleur, titre, texte }) => (
  <a class="mq-ligne mq-ligne--carre" href={lien}><i class={'carre carre--' + couleur}><Icone nom={icone} taille={22} /></i><span><b>{titre}</b><small>{texte}</small></span><Icone nom="chevron" taille={22} /></a>);
const PAS_1 = 'pas-01-le-salut';

export function BergerSansDisciple({ code = true }) {
  const n = leconsLues().filter((x) => LECONS.some((y) => y.id === x)).length;
  return (
    <div class="page mq brg">
      <section class="brg__carte"><small>Je suis berger</small><h2>Marche avec un nouveau converti</h2><p>Crée son lien et envoie-le sur WhatsApp.</p>
        <a class="mq-bouton" href="#/accompagner/encadreur/nouveau">Ajouter mon disciple<Icone nom="chevron" taille={21} trait={2.8} /></a></section>
      <h3 class="brg__titre">Pour bien commencer <em>Recommandé</em></h3>
      <Rang lien="#/accompagner/formation" icone="enseignements" couleur="rose" titre="Me former" texte={!n ? '6 leçons courtes, quand tu veux' : n >= LECONS.length ? 'Leçons lues, à relire quand tu veux' : `${n} leçon${n > 1 ? 's' : ''} lue${n > 1 ? 's' : ''} sur ${LECONS.length}, quand tu veux`} />
      <Rang lien="#/accompagner/volumes" icone="bible" couleur="bleu" titre="Les volumes et orientations" texte="Pour préparer tes rencontres" />
      {code && <a class="premiere__code" href="#/accompagner/code"><Icone nom="cle" taille={21} /> J'ai reçu un code de mon berger</a>}
      <Pli titre="Comment ça marche" sous="Le parcours, et de l'aide pour le berger">
        <ol class="ac2-etapes"><li>Le berger inscrit la personne et lui envoie son lien.</li><li>Chaque semaine, elle travaille un thème dans son carnet.</li><li>Ils se rencontrent, puis le thème suivant arrive.</li></ol>
        <a class="acn-rang" href="#/accompagner/orientations"><span class="acn-rang__texte">Les orientations par domaine</span><Icone nom="chevron" taille={20} /></a>
        <a class="acn-rang" href="#/accompagner/accueil"><span class="acn-rang__texte">La rencontre d'accueil</span><Icone nom="chevron" taille={20} /></a>
        <a class="acn-rang" href="#/grandir/enseignement/islam-15-accompagner-un-ancien-musulman"><span class="acn-rang__texte">Tu accompagnes un ancien musulman ?</span><Icone nom="chevron" taille={20} /></a>
        <p class="source-mention">{ACCOMPAGNEMENT.source}</p>
      </Pli>
    </div>);
}

// Un seul écran : son prénom suffit. Puis « Créer son lien », l'envoi par WhatsApp, et sa page.
export function AjouterDisciple() {
  const [prenom, setPrenom] = useState(''), [rdv, setRdv] = useState(''), [lieu, setLieu] = useState(''), [pas, setPas] = useState(PAS_1), [papier, setPapier] = useState(false);
  const [etat, setEtat] = useState({}), [d, setD] = useState(null), cree = useRef(null), date = useRef(null), nom = prenom.trim(), p = pasDe(pas);
  const creer = async (e) => {
    e.preventDefault(); if (nom.length < 2 || etat.envoi) return;
    setEtat({ envoi: true });
    try {
      // Si le réseau coupe après la création, on reprend avec la même personne : jamais deux fois.
      if (!cree.current) {
        if (papier) { cree.current = { ordre: 2, id: 'd' + Date.now().toString(36), prenom: nom, pas: PAS_1, versets: [], notes: '', rdv: '', accueil: false }; ecrireDisciples([...lireDisciples(), cree.current]); }
        else { cree.current = await creerDisciple(nom); compter('suivi-disciple-inscrit'); }
      }
      const x = cree.current;
      if (pas !== (lireDisciples().find((y) => y.id === x.id)?.pas || PAS_1)) await avancerDisciple(x, pas);
      if (rdv) await fixerRdv(x, rdv, lieu.trim());
      if (papier) return remplacer('accompagner/encadreur/' + x.id);
      setEtat({}); setD(lireDisciples().find((y) => y.id === x.id)); scrollTo(0, 0);
    } catch (err) { setEtat({ erreur: (cree.current ? 'Son lien est créé, mais tout n\'est pas encore enregistré : ' : "Son lien n'a pas pu être créé : ") + err.message }); }
  };
  if (d) {
    const page = () => remplacer('accompagner/encadreur/' + d.id), t = messageCode(d);
    const copie = async (quoi, x) => notifier((await copier(x)) ? quoi + ' copié' : 'Copie impossible sur ce téléphone');
    const envoyer = async () => { if (!navigator.share) { open('https://wa.me/?text=' + encodeURIComponent(t), '_blank'); return page(); } try { await navigator.share({ text: t }); page(); } catch { /* il a fermé la fenêtre de partage : il reste ici */ } };
    return (
      <div class="page mq brg">
        <section class="brg__carte"><small>Son lien est prêt</small><h2>Envoie-le à {d.prenom}</h2><p>{d.prenom} touche le lien, écrit son prénom, et son parcours commence.</p>
          <button type="button" class="mq-bouton" onClick={envoyer}><Icone nom="partager" taille={21} /> Envoyer sur WhatsApp</button></section>
        <h3 class="brg__titre">Le message envoyé</h3>
        <p class="brg__message">{t}</p>
        <div class="brg__deux"><button type="button" class="ent__second" onClick={() => copie('Message', t)}><Icone nom="copier" taille={19} /> Le message</button><button type="button" class="ent__second" onClick={() => copie('Code', d.code)}><Icone nom="copier" taille={19} /> Le code</button></div>
        <button type="button" class="ent__lien" onClick={page}>Ouvrir la page de {d.prenom}</button>
      </div>);
  }
  const bloque = !!cree.current;
  return (
    <form class="page mq brg brg--ajout" onSubmit={creer}>
      <label for="aj-prenom">Son prénom</label>
      <input id="aj-prenom" class="ent__champ" value={prenom} disabled={bloque} onInput={(e) => setPrenom(e.currentTarget.value)} placeholder="Écris son prénom" autocomplete="off" />
      <label for="aj-rdv">Première rencontre <small>(si tu la connais)</small></label>
      <div class="brg__choix"><span class={rdv ? '' : 'brg__rien'}>{rdv ? quandCourt(rdv) : 'Choisir le jour et l\'heure'}</span><Icone nom="chevron" taille={20} trait={2.4} />
        <input id="aj-rdv" ref={date} type="datetime-local" value={rdv} onInput={(e) => setRdv(e.currentTarget.value)} onClick={() => { try { date.current.showPicker(); } catch { /* le téléphone l'ouvre lui-même */ } }} /></div>
      <label for="aj-pas">On commence par</label>
      <div class="brg__choix"><span>{p.volume !== 1 ? `Volume ${p.volume}, thème ${p.numero}` : `Thème ${p.numero}`}<small>{p.titre}</small></span><Icone nom="chevron" taille={20} trait={2.4} />
        <select id="aj-pas" value={pas} onChange={(e) => setPas(e.currentTarget.value)}>{ACCOMPAGNEMENT.volumes.map((v) => <optgroup label={v.titre}>{v.pas.filter((x) => x.id).map((x) => <option value={x.id}>Thème {x.numero} : {x.titre}</option>)}</optgroup>)}</select></div>
      <details class="ent__plie"><summary>Plus d'options<Icone nom="chevron" taille={20} /></summary>
        <label for="aj-lieu">Lieu de la rencontre</label>
        <input id="aj-lieu" class="ent__champ" maxLength={80} value={lieu} onInput={(e) => setLieu(e.currentTarget.value)} placeholder="Chez moi, à l'église, par téléphone…" />
        {lieu && !rdv && <p class="ent__aide">Le lieu sera gardé quand tu auras choisi le jour.</p>}
        <label class="brg__case"><input type="checkbox" checked={papier} disabled={bloque} onChange={() => setPapier(!papier)} /><span><b>Sans téléphone</b><small>Pas de code : la personne travaille sur papier.</small></span></label>
        <p>Le volume 0 sert à quelqu'un qui n'a pas encore reçu Jésus. En général, on commence par le thème 1 du volume 1.</p>
      </details>
      {etat.erreur && <p class="ent__erreur" role="alert"><Icone nom="info" taille={18} /><span>{etat.erreur}</span></p>}
      <button class="mq-bouton" disabled={nom.length < 2 || etat.envoi}>{etat.envoi ? 'Un instant…' : papier ? 'Ajouter sans code' : bloque ? 'Réessayer' : 'Créer son lien'}{!etat.envoi && <Icone nom="chevron" taille={21} trait={2.8} />}</button>
      <p class="brg__apres">Tu pourras tout changer plus tard.</p>
    </form>);
}

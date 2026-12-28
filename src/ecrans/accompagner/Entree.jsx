// Entrer le code de son berger : depuis le premier écran, Accompagner, Mon espace, ou par le lien envoyé (code déjà rempli : on écrit seulement son prénom).
// Rien ne change avant « Commencer ». Celui qui a déjà un berger ou un carnet confirme d'abord ; son carnet n'est jamais effacé.
import { useEffect, useState } from 'preact/hooks';
import { Embleme, Icone } from '../../composants/Icone.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { remplacer, quitterVers } from '../../outils/routeur.js';
import { useSignal } from '../../outils/signal.js';
import { compter } from '../../donnees/mesure.js';
import { profil } from '../../donnees/profil.js';
import { repondre } from '../../donnees/ouEnEsTu.js';
import { lireCarnet, lireDisciples } from '../../donnees/carnet.js';
import { lienDisciple, rejoindre, travaillerSeul, formaterCode, extraireCode } from '../../donnees/suivi.js';
import { tousLesPas, aEcrit } from './Accompagner.jsx';

const aUnCarnet = () => tousLesPas().some((p) => p.id && aEcrit(lireCarnet(p.id)));
const Tete = ({ retour, titre, children }) => (
  <header class="ent__tete"><button type="button" class="entete__rond" onClick={retour} aria-label="Retour"><Icone nom="retour" taille={21} trait={2.3} /></button>
    <Embleme carte class="ent__logo" width="76" height="74" />
    <h1>{titre}</h1>{children}</header>);

export function EntreeCode({ code0 = '' }) {
  const lien = useSignal(lienDisciple), depart = extraireCode(code0) || '';
  const mien = depart && lireDisciples().find((d) => d.code === depart), deja = depart && lien?.code === depart && (lien.mode === 'relie' || lien.mode === 'attente');
  const [code, setCode] = useState(depart), [prenom, setPrenom] = useState(lien?.prenom || profil.valeur.prenom || '');
  const berger = lien?.mode === 'relie' || lien?.mode === 'attente', [carnet] = useState(aUnCarnet);
  const suiteDuCode = berger || carnet ? 'confirmer' : 'prenom';
  const [etape, setEtape] = useState(depart ? suiteDuCode : 'code'), [etat, setEtat] = useState({});
  useEffect(() => { scrollTo(0, 0); }, [etape]);
  useEffect(() => { if (deja) remplacer('accompagner/disciple'); }, []);
  if (deja) return null;
  const partir = () => quitterVers('accueil');
  const coller = async () => {
    try { const c = extraireCode(await navigator.clipboard.readText()); if (c) { setCode(c); notifier('Code collé'); } else notifier('Aucun code trouvé. Copie le message de ton berger, puis touche de nouveau « Coller le code ».'); }
    catch { notifier('Ce téléphone ne permet pas de coller ici : écris le code à la main.'); }
  };
  const commencer = async (e) => {
    e?.preventDefault(); if (prenom.trim().length < 2 || etat.envoi) return;
    setEtat({ envoi: true });
    try {
      await rejoindre(code, prenom); compter('suivi-rejoint');
      const attente = lienDisciple.valeur?.mode === 'attente';
      if (attente) notifier('Ta demande est arrivée chez ton berger');   // relié : son nouvel accueil le montre déjà
      remplacer(attente || lireDisciples().length ? 'accompagner/disciple' : 'accueil');
    } catch (err) { setEtat({ erreur: /code n'existe pas/i.test(err.message) ? 'Ce code ne marche pas. Vérifie-le avec ton berger.' : err.message, faux: /code n'existe pas/i.test(err.message) }); }
  };
  // Le berger a ouvert le lien de son propre disciple : ce code n'est pas pour lui.
  if (mien) return (
    <div class="ent"><Tete retour={partir} titre={`C'est le lien de ${mien.prenom}`}><p>Envoie-le à {mien.prenom}. Ne l'utilise pas ici : ce code ne sert qu'une fois.</p></Tete>
      <div class="ent__bas"><a class="mq-bouton" href={'#/accompagner/encadreur/' + mien.id}>Ouvrir la page de {mien.prenom}<Icone nom="chevron" taille={21} trait={2.8} /></a></div></div>);
  if (etape === 'code') return (
    <div class="ent"><Tete retour={partir} titre="Le code de ton berger"><p>Il te l'a envoyé par WhatsApp.</p></Tete>
      <form onSubmit={(e) => { e.preventDefault(); if (code.length === 8) setEtape(suiteDuCode); }}>
        <label class="sr-only" for="ent-code">Le code de ton berger</label>
        <input id="ent-code" class="ent__champ ent__champ--code" value={code} onInput={(e) => { const v = e.currentTarget.value; setCode((v.length > 9 && extraireCode(v)) || formaterCode(v)); }} placeholder="ABC-1234" autocapitalize="characters" autocomplete="off" spellcheck={false} />
        <button type="button" class="ent__second" onClick={coller}><Icone nom="copier" taille={20} /> Coller le code</button>
        <details class="ent__plie"><summary>Pas encore de berger ? Nouveau téléphone ?<Icone nom="chevron" taille={20} /></summary>
          <p>Nouveau téléphone ou application réinstallée : entre le <b>même code</b> et le <b>même prénom</b> qu'avant. Ton berger donne son accord, puis tes réponses reviennent.</p>
          {!lien && <><p>Pas encore de berger : tu peux commencer seul et entrer un code plus tard.</p>
            <button type="button" class="ent__second" onClick={() => { repondre('nouveau'); travaillerSeul(profil.valeur.prenom); compter('suivi-seul'); remplacer(lireDisciples().length ? 'accompagner/disciple' : 'accueil'); }}>Commencer seul</button></>}
        </details>
        <div class="ent__bas"><button class="mq-bouton" disabled={code.length !== 8}>Continuer<Icone nom="chevron" taille={21} trait={2.8} /></button></div>
      </form></div>);
  if (etape === 'confirmer') return (
    <div class="ent"><Tete retour={partir} titre={berger ? 'Tu as déjà un berger' : 'Tu as déjà un carnet'}>
      <p>{berger ? `Avec le code ${code}, ton parcours suivra un nouveau berger.` : `Le code ${code} relie ton carnet à un berger.`}</p></Tete>
      <ul class="ent__points">
        <li><Icone nom="verifie" taille={20} trait={2.6} /><span>Ton carnet et tes réponses restent sur ton téléphone.</span></li>
        <li><Icone nom="note" taille={20} /><span>{berger ? 'Ton nouveau berger' : 'Ton berger'} pourra lire ce que tu as déjà écrit, bilan de vie compris.</span></li>
        {berger && <li><Icone nom="info" taille={20} /><span>Ton berger actuel ne recevra plus tes nouvelles réponses.</span></li>}
      </ul>
      <div class="ent__bas"><button type="button" class="mq-bouton" onClick={() => setEtape('prenom')}>{berger ? 'Changer de berger' : 'Relier mon carnet'}<Icone nom="chevron" taille={21} trait={2.8} /></button>
        <button type="button" class="ent__lien" onClick={partir}>{berger ? 'Garder mon berger' : 'Annuler'}</button></div></div>);
  return (
    <div class="ent"><Tete retour={depart ? partir : () => { setEtat({}); setEtape('code'); }} titre="Tu commences un parcours avec ton berger"><p>Ton accueil va changer.</p></Tete>
      <form onSubmit={commencer}>
        <p class="ent__code"><Icone nom="cle" taille={20} /><span>Ton code</span><b>{code}</b></p>
        <label class="ent__label" for="ent-prenom">Ton prénom</label>
        <input id="ent-prenom" class="ent__champ" value={prenom} onInput={(e) => setPrenom(e.currentTarget.value)} autocomplete="given-name" placeholder="Écris ton prénom" />
        <p class="ent__aide">Le même que celui donné par ton berger.</p>
        {etat.erreur && <p class="ent__erreur" role="alert"><Icone nom="info" taille={18} /><span>{etat.erreur}</span></p>}
        {etat.faux && <button type="button" class="ent__second" onClick={() => { setEtat({}); setEtape('code'); }}>Corriger le code</button>}
        <p class="ent__note">En continuant, tu acceptes que ton berger voie ce que tu écris dans ton carnet, bilan de vie compris. C'est à deux qu'on avance (Jacques 5:16). Vous vous respectez : pas d'argent demandé, pas de paroles blessantes, pas de rendez-vous caché.</p>
        <div class="ent__bas"><button class="mq-bouton" disabled={prenom.trim().length < 2 || etat.envoi}>{etat.envoi ? 'Vérification…' : 'Commencer'}{!etat.envoi && <Icone nom="chevron" taille={21} trait={2.8} />}</button>
          <button type="button" class="ent__lien" onClick={partir}>Annuler</button></div>
      </form></div>);
}

// « Trouver un berger » : le converti qui avance à son rythme.
export function TrouverBerger() {
  return (
    <div class="page mq autres">
      <p class="ligne__desc" style="margin:0 4px 6px">Un berger marche avec toi : une rencontre par semaine, un thème à la fois. Demande à une personne de ton église de t'accompagner avec Yeshaya. Elle t'envoie un lien, et ton carnet reste le même.</p>
      <a class="mq-ligne mq-ligne--carre" href="#/accompagner/code"><i class="carre carre--orange"><Icone nom="cle" taille={22} /></i><span><b>J'ai reçu un code de mon berger</b><small>Relier mon carnet à mon berger</small></span><Icone nom="chevron" taille={22} /></a>
      <a class="mq-ligne mq-ligne--carre" href="#/ecrire?sujet=accompagnement"><i class="carre carre--rose"><Icone nom="nous-ecrire" taille={22} /></i><span><b>Je n'ai personne</b><small>Écris-nous : nous t'aidons à trouver</small></span><Icone nom="chevron" taille={22} /></a>
    </div>);
}

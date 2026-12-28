// « Mes messages » : la liste des échanges avec l'équipe, et une conversation.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icone } from '../composants/Icone.jsx';
import { notifier } from '../composants/Notification.jsx';
import { useSignal } from '../outils/signal.js';
import { quitterVers } from '../outils/routeur.js';
import { conversations, aReponse, chercherReponses, marquerLue, repondreEquipe, effacerConversation, messagerieOuverte } from '../donnees/messages.js';
import { demandesEnAttente } from '../donnees/mesure.js';
import { Joint } from '../composants/Joint.jsx';

const maj = (t) => t[0].toUpperCase() + t.slice(1);
export const quandLong = (d) => { const x = new Date(d); return maj(x.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })); };
export const quandHeure = (d) => { const x = new Date(d); return `${quandLong(d)}, ${x.getHours()}\u00A0h\u00A0${String(x.getMinutes()).padStart(2, '0')}`; };
const COULEURS = { 'main-coeur': 'prune', 'question-bulle': 'bleu', groupe: 'rose', bible: 'vert', etoile: 'orange', bouclier: 'ardoise' };

// Une parole claire pour la personne en danger : sous l'accusé de réception et sur les deux pages où l'on écrit.
export const Urgence = () => (
  <p class="urgence"><Icone nom="bouclier" taille={22} /><span><b>Tu es en danger, ou tu n'as plus envie de vivre ?</b> N'attends pas notre réponse. Appelle tout de suite une personne de confiance ou va à l'hôpital le plus proche.</span></p>);

// L'écran après l'envoi, le même pour « Demander la prière » et « Nous écrire ».
export function BienArrive({ etat, titre, contact }) {
  const dedans = useSignal(messagerieOuverte), attente = etat === 'attente';
  return (
    <div class="page msg-arrive">
      <i class="carre carre--prune"><Icone nom={attente ? 'horloge' : 'verifie'} taille={36} /></i>
      <h2>{titre}</h2>
      <p>{attente ? "Tu n'as pas internet pour le moment : ton message partira tout seul dès que tu seras connecté." + (dedans ? ' La réponse viendra ici, dans Mes messages.' : '')
        : dedans ? 'Ton message est bien arrivé. La réponse viendra ici, dans Mes messages.' : contact ? 'Ton message est bien arrivé. Nous te répondrons sur le contact que tu as laissé.' : "Ton message est bien arrivé. Tu n'as pas laissé de contact : nous ne pourrons pas te répondre, mais nous lisons tous les messages."}</p>
      <Urgence />
      {dedans ? <a class="mq-bouton" href="#/messages">Voir Mes messages <Icone nom="chevron" taille={20} /></a> : <a class="mq-bouton" href="#/accueil">Retour à l'accueil</a>}
      {dedans && <a class="msg-lien" href="#/accueil">Retour à l'accueil</a>}
    </div>);
}

export function Messages() {
  const l = useSignal(conversations), [attente, setAttente] = useState([]);
  useEffect(() => { chercherReponses(true); demandesEnAttente().then(setAttente); }, [l.length]);
  return (
    <div class="page mq msg">
      {attente.map((d) => <div class="msg-carte"><i class="carre carre--ardoise"><Icone nom="horloge" taille={26} /></i><span><b>{d.sujet || 'Mon message'}</b><small>Partira dès que tu auras internet</small></span></div>)}
      {l.map((c) => (
        <a class="msg-carte" href={'#/messages/' + c.id}><i class={'carre carre--' + (COULEURS[c.icone] || 'bleu')}><Icone nom={c.icone} taille={26} /></i>
          <span><b>{c.sujet}</b><small>{quandLong(c.messages.at(-1)?.cree || c.date)}</small></span>
          {aReponse(c) ? <em>Réponse</em> : <Icone nom="chevron" taille={22} />}</a>))}
      {!l.length && !attente.length && <section class="vide"><i class="carre carre--prune"><Icone nom="question-bulle" taille={30} /></i><h2>Aucun message pour le moment</h2><p>Une question, un fardeau, un sujet de prière ? Écris à l'équipe.</p></section>}
      <a class="mq-bouton msg-ecrire" href="#/ecrire"><Icone nom="crayon" taille={22} /> Écrire à l'équipe</a>
    </div>);
}

const ouverts = (id) => conversations.valeur.find((c) => c.id === id);
export const titreConversation = (id) => ouverts(id)?.sujet || 'Mes messages';
export function Conversation({ id }) {
  useSignal(conversations); const c = ouverts(id), [texte, setTexte] = useState(''), [etat, setEtat] = useState(''), [effacer, setEffacer] = useState(false), fin = useRef(null);
  useEffect(() => { chercherReponses(true); }, []);
  const n = c?.messages.length || 0;
  useEffect(() => { if (!c) return; marquerLue(id); const t = setTimeout(() => n && fin.current?.scrollIntoView({ block: 'end' }), 60); return () => clearTimeout(t); }, [n]);
  if (!c) return <div class="page mq msg"><section class="vide"><i class="carre carre--prune"><Icone nom="question-bulle" taille={30} /></i><h2>Conversation effacée</h2><p>Elle n'est plus sur ce téléphone.</p><a class="mq-bouton" href="#/messages">Mes messages</a></section></div>;
  const envoyer = async (e) => { e.preventDefault(); if (!texte.trim() || etat === 'envoi') return; setEtat('envoi'); const x = await repondreEquipe(c, texte.trim()); if (!x) setTexte(''); setEtat(x); };
  return (
    <div class="page mq msg msg--fil">
      <p class="msg-bulle msg-bulle--moi"><span>{c.texte}</span><small>{quandHeure(c.date)}</small></p>
      {c.messages.map((m) => (
        <div class={'msg-bulle' + (m.de === 'equipe' ? '' : ' msg-bulle--moi')}>{m.de === 'equipe' && <b>L'équipe Yeshaya</b>}{m.texte && <span>{m.texte}</span>}<Joint j={m.joint} /><small>{quandHeure(m.cree)}</small></div>))}
      {!n && !c.fermee && <p class="msg-note">Ton message est bien arrivé. La réponse viendra ici.</p>}
      {c.fermee && <p class="msg-note">Cette conversation est terminée : elle n'est plus chez l'équipe. Tu peux lui écrire de nouveau.</p>}
      <div ref={fin} class="msg-fin" />
      {effacer ? <div class="msg-effacer" ref={(e) => e?.scrollIntoView({ block: 'center' })}><p>Effacer cette conversation ? Ton message et les réponses seront effacés de ce téléphone et chez l'équipe.</p><div><button type="button" onClick={() => setEffacer(false)}>Garder</button><button type="button" onClick={async () => { const x = await effacerConversation(c); if (x) { setEffacer(false); setEtat(x); } else { notifier('Conversation effacée'); quitterVers('messages'); } }}>Effacer</button></div></div>
        : <button type="button" class="msg-lien" onClick={() => setEffacer(true)}>Effacer cette conversation</button>}
      {!c.fermee && !effacer && <form class="msg-champ" onSubmit={envoyer}>
        {etat && etat !== 'envoi' && <p role="alert">{etat}</p>}
        <textarea rows={1} maxLength={3000} value={texte} onInput={(e) => { setTexte(e.currentTarget.value); e.currentTarget.style.height = 'auto'; e.currentTarget.style.height = Math.min(150, e.currentTarget.scrollHeight) + 'px'; }} placeholder="Écris ta réponse" aria-label="Écris ta réponse" />
        <button type="submit" disabled={!texte.trim() || etat === 'envoi'} aria-label="Envoyer"><Icone nom="envoyer" taille={26} /></button>
      </form>}
    </div>);
}

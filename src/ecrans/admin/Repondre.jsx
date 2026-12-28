// Répondre à une personne, dans Yeshaya : sa conversation, la réponse, et un enseignement, un verset ou une prière à joindre.
import { useEffect, useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { Joint } from '../../composants/Joint.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { lireReference, ecrireReference, simplifier } from '../../bible/references.js';
import { ENSEIGNEMENTS, PRIERES } from '../../donnees/contenu.js';
import { quandHeure } from '../Messages.jsx';

export const ETATS = { nouveau: 'Nouveau', repondu: 'Répondu', 'a-suivre': 'À suivre' };
export const nomDemande = (r) => (r.texte.startsWith('[Message] ') ? r.texte.match(/^\[Message\] \[([^\]]+)\]/)?.[1] || 'Une question' : 'Demander la prière');
export const texteDemande = (r) => r.texte.replace(/^\[Message\] (\[[^\]]+\] ?)?/, '');
// Un numéro de téléphone complet, avec l'indicatif du pays : sinon WhatsApp ne trouve personne.
export function whatsapp(contact) {
  if (!contact || /@/.test(contact)) return '';
  const brut = contact.replace(/[^\d+]/g, ''), n = brut.replace(/^\+/, '').replace(/^00/, '');
  const complet = /^(\+|00)/.test(brut) || n.length >= 11;   // sans indicatif, on ne devine pas le pays : le numéro reste visible, sans lien
  return complet && n.length >= 8 && n.length <= 15 ? 'https://wa.me/' + n : '';
}

const CHOIX = [['enseignement', 'Un enseignement'], ['verset', 'Un verset'], ['priere', 'Une prière']];
function Choisir({ genre, choisir }) {
  const [q, setQ] = useState('');
  if (genre === 'verset') {
    const r = lireReference(q);
    return <div class="adm-choix"><input class="champ" value={q} onInput={(e) => setQ(e.currentTarget.value)} placeholder="Ex. : Philippiens 4.6-7" aria-label="La référence du verset" />
      {r ? <button type="button" class="adm-choix__un" onClick={() => choisir({ lien: `bible/lire/${r.code}/${r.c}${r.v ? '/' + r.v : ''}`, titre: ecrireReference(r).replace(':', '.') })}>{ecrireReference(r).replace(':', '.')}</button> : q.length > 3 && <p class="ligne__desc">Écris le livre, le chapitre et le verset.</p>}</div>;
  }
  const mots = simplifier(q).split(' ').filter((m) => m.length > 1), liste = genre === 'priere' ? PRIERES : ENSEIGNEMENTS;
  const l = liste.filter((x) => mots.every((m) => simplifier(x.titre + ' ' + (x.nom_court || '')).includes(m))).slice(0, 8);
  return <div class="adm-choix"><input class="champ" value={q} onInput={(e) => setQ(e.currentTarget.value)} placeholder="Un mot du titre" aria-label="Chercher" />
    {l.map((x) => <button type="button" class="adm-choix__un" onClick={() => choisir({ lien: (genre === 'priere' ? 'priere/theme/' : 'grandir/enseignement/') + x.id, titre: x.nom_court || x.titre })}>{x.nom_court || x.titre}</button>)}
    {!l.length && <p class="ligne__desc">Rien trouvé avec ce mot.</p>}</div>;
}

export function Repondre({ r, conv, mdp, fermer, recharger }) {
  const cle = 'yeshaya:brouillon-reponse:' + r.id;
  const [texte, setTexte] = useState(() => { try { return sessionStorage.getItem(cle) || ''; } catch { return ''; } }), [joint, setJoint] = useState(null), [genre, setGenre] = useState(''), [etat, setEtat] = useState('');
  useEffect(() => { scrollTo(0, 0); }, []);
  const ecrire = (v) => { setTexte(v); try { sessionStorage.setItem(cle, v); } catch { /* sans mémoire */ } };
  const appel = async (method, corps) => { const x = await fetch('/api/messages', { method, headers: { authorization: 'Bearer ' + mdp, 'content-type': 'application/json' }, body: JSON.stringify({ requete: r.id, ...corps }) }); const d = await x.json().catch(() => ({})); if (!x.ok || !d.ok) throw new Error(d.erreur || 'Le serveur ne répond pas. Ta réponse reste écrite ici.'); };
  const envoyer = async () => { setEtat('envoi'); try { await appel('PUT', { texte: texte.trim(), joint }); ecrire(''); notifier('Réponse envoyée'); recharger(); fermer(); } catch (e) { setEtat(e.message === 'Failed to fetch' ? "Pas d'internet : ta réponse reste écrite ici." : e.message); } };
  const wa = whatsapp(r.contact);
  return (
    <section class="adm-rep">
      <div class="adm-rep__tete"><button type="button" class="rond" onClick={fermer} aria-label="Retour aux messages"><Icone nom="retour" taille={22} /></button><h2>Répondre</h2></div>
      <div class="msg-bulle"><b>{nomDemande(r)}</b><span>{texteDemande(r)}</span><small>{[r.prenom && 'Prénom : ' + r.prenom, r.contact && 'Contact : ' + r.contact, quandHeure(r.recu)].filter(Boolean).join('. ')}</small></div>
      {conv?.messages.map((m) => <div class={'msg-bulle' + (m.de === 'equipe' ? ' msg-bulle--moi' : '')}>{m.texte && <span>{m.texte}</span>}<Joint j={m.joint} /><small>{m.de === 'equipe' ? "L'équipe, " : ''}{quandHeure(m.cree)}</small></div>)}
      <div class="segments" role="group" aria-label="État du message">{Object.entries(ETATS).map(([k, n]) => <button type="button" aria-pressed={conv.etat === k} onClick={() => appel('PATCH', { etat: k }).then(recharger).catch((e) => setEtat(e.message))}>{n}</button>)}</div>
      <textarea class="adm-rep__texte" rows={7} maxLength={4000} value={texte} onInput={(e) => ecrire(e.currentTarget.value)} placeholder="Écris ta réponse…" aria-label="Ta réponse" />
      <Joint j={joint} retirer={() => setJoint(null)} />
      <div class="adm-rep__plus">{CHOIX.map(([k, n]) => <button type="button" aria-expanded={genre === k} onClick={() => setGenre(genre === k ? '' : k)}>+ {n}</button>)}</div>
      {genre && <Choisir key={genre} genre={genre} choisir={(j) => { setJoint(j); setGenre(''); }} />}
      {etat && etat !== 'envoi' && <p class="disc__erreur" role="alert">{etat}</p>}
      <button type="button" class="mq-bouton" disabled={(!texte.trim() && !joint) || etat === 'envoi'} onClick={envoyer}>{etat === 'envoi' ? 'Envoi…' : 'Envoyer dans Yeshaya'} <Icone nom="envoyer" taille={22} /></button>
      {wa && <a class="msg-lien" href={wa + (texte.trim() ? '?text=' + encodeURIComponent(texte.trim()) : '')} target="_blank" rel="noopener noreferrer">Répondre sur WhatsApp</a>}
    </section>);
}

import { useState } from 'preact/hooks';
import { Icone } from '../composants/Icone.jsx';
import { envoyerDemande } from '../donnees/mesure.js';

// « Nous écrire » : un message envoyé dans l'application, lu par le responsable. Aucun numéro n'est montré à la personne.
export function EcrireEquipe() {
  const [f, setF] = useState({ texte: '', prenom: '', contact: '', accord: false });
  const [etat, setEtat] = useState(null);
  const maj = (k) => (e) => setF({ ...f, [k]: e.currentTarget.type === 'checkbox' ? e.currentTarget.checked : e.currentTarget.value });
  async function envoyer(e) {
    e.preventDefault(); setEtat('envoi');
    const contact = f.contact.trim();
    const r = await envoyerDemande({ texte: '[Message] ' + f.texte, prenom: f.prenom, contact, repondre: !!contact });
    setEtat(r.envoye ? 'ok' : 'attente');
  }
  if (etat === 'ok' || etat === 'attente') return (
    <div class="page"><section class="carte bloc" style="margin-top:12px;text-align:center">
      <Icone nom="verifie" taille={36} />
      <h3 style="justify-content:center">Merci, ton message est bien reçu</h3>
      <p>{etat === 'ok' ? 'Nous le lirons avec attention.' : 'Tu n\'as pas internet pour le moment : ton message partira automatiquement dès que tu seras connecté.'}</p>
      {f.contact.trim() ? <p class="ligne__desc">Nous te répondrons sur le contact que tu as laissé.</p> : <p class="ligne__desc">Tu n'as pas laissé de contact : nous ne pourrons pas te répondre, mais nous lisons tous les messages.</p>}
      <a class="bouton bouton--contour" href="#/accueil" style="width:100%;margin-top:10px">Retour à l'accueil</a>
    </section></div>
  );
  return (
    <div class="page">
      <section class="carte bloc" style="margin-top:12px">
        <h3><span class="ligne__icone"><Icone nom="info" /></span> Nous écrire</h3>
        <p class="ligne__desc">Une question, un problème, une idée ? Écris-nous ici. Ton message n'est lu que par le responsable de l'application.</p>
        <form onSubmit={envoyer}>
          <label class="etiquette-champ" for="ec-texte">Ton message</label>
          <textarea id="ec-texte" class="champ champ--zone" rows={6} maxLength={1400} required value={f.texte} onInput={maj('texte')} placeholder="Écris ici ta question ou ton problème…" />
          <label class="etiquette-champ" for="ec-prenom">Ton prénom (facultatif)</label>
          <input id="ec-prenom" class="champ" maxLength={40} value={f.prenom} onInput={maj('prenom')} />
          <label class="etiquette-champ" for="ec-contact">Pour te répondre : numéro WhatsApp ou e-mail (facultatif)</label>
          <input id="ec-contact" class="champ" maxLength={80} value={f.contact} onInput={maj('contact')} />
          <label class="choix-ens" style="margin-top:12px"><input type="checkbox" checked={f.accord} onChange={maj('accord')} required />
            <span>J'accepte que ce message soit envoyé au responsable de Yeshaya, et conservé 12 mois au plus. J'ai au moins 15 ans, ou un parent est d'accord.</span></label>
          <button class="bouton bouton--plein" style="width:100%;margin-top:14px" disabled={f.texte.trim().length < 3 || !f.accord || etat === 'envoi'}>{etat === 'envoi' ? 'Envoi…' : 'Envoyer mon message'}</button>
        </form>
        <p class="ligne__desc" style="margin-top:10px">Voir la <a class="lien" href="#/confidentialite">politique de confidentialité</a>.</p>
      </section>
    </div>
  );
}

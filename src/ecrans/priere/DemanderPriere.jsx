import { useEffect, useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { envoyerDemande, compter } from '../../donnees/mesure.js';
import { useSignal } from '../../outils/signal.js';
import { messagerieOuverte, verifierMessagerie } from '../../donnees/messages.js';
import { BienArrive, Urgence } from '../Messages.jsx';
import { route } from '../../outils/routeur.js';
import { NousEcrire } from '../../composants/DonnerSaVie.jsx';

// « Demander la prière » : message envoyé à l'équipe de Yeshaya, qui prie (et répond si la personne le souhaite).
export function DemanderPriere() {
  const berger = route.valeur.params?.berger === '1';   // venu de « Je veux un berger » après avoir donné sa vie à Jésus
  const [f, setF] = useState({ texte: berger ? 'Je viens de donner ma vie à Jésus. J\'aimerais qu\'une personne me suive et prie avec moi (un berger).' : '', prenom: '', contact: '', repondre: berger, accord: false });
  const [etat, setEtat] = useState(null), dedans = useSignal(messagerieOuverte);
  useEffect(() => { verifierMessagerie(); }, []);
  const maj = (k) => (e) => setF({ ...f, [k]: e.currentTarget.type === 'checkbox' ? e.currentTarget.checked : e.currentTarget.value });
  async function envoyer(e) {
    e.preventDefault(); setEtat('envoi');
    const r = await envoyerDemande({ texte: f.texte, prenom: f.prenom, contact: f.repondre ? f.contact : '', repondre: f.repondre, sujet: 'Demander la prière', icone: 'main-coeur' });
    compter('demande-priere');
    setEtat(r.envoye ? 'ok' : 'attente');
  }
  if (etat === 'ok' || etat === 'attente') return <BienArrive etat={etat} contact={f.repondre && f.contact.trim()} titre="Merci, nous allons prier pour toi" />;
  return (
    <div class="page">
      <section class="carte bloc" style="margin-top:12px">
        <h3><span class="ligne__icone"><Icone nom="priere" /></span> {berger ? 'Je veux un berger' : 'Demander la prière'}</h3>
        <p class="ligne__desc">Dis-nous d'abord où tu en es avec Dieu : ta foi, un péché à vaincre, le salut d'un proche, une épreuve à traverser avec lui. Nous prierons pour toi. Ton message n'est lu que par le responsable de l'application.</p>
        <form onSubmit={envoyer}>
          <label class="etiquette-champ" for="dp-texte">Ton sujet de prière</label>
          <textarea id="dp-texte" class="champ champ--zone" rows={6} maxLength={1500} required value={f.texte} onInput={maj('texte')} placeholder="Ex. : Priez pour que je tienne ferme dans la foi, et pour le salut de mon frère…" />
          <label class="etiquette-champ" for="dp-prenom">Ton prénom (facultatif)</label>
          <input id="dp-prenom" class="champ" maxLength={40} value={f.prenom} onInput={maj('prenom')} />
          <label class="choix-ens" style="margin-top:12px"><input type="checkbox" checked={f.repondre} onChange={maj('repondre')} /><span>{dedans ? "Je souhaite aussi qu'on me recontacte ailleurs (WhatsApp ou e-mail)" : "Je souhaite qu'on me recontacte"}</span></label>
          {f.repondre && <><label class="etiquette-champ" for="dp-contact">Numéro WhatsApp ou e-mail</label>
            <input id="dp-contact" class="champ" maxLength={80} value={f.contact} onInput={maj('contact')} placeholder="Avec l'indicatif du pays : +237…" required /></>}
          <label class="choix-ens" style="margin-top:12px"><input type="checkbox" checked={f.accord} onChange={maj('accord')} required />
            <span>J'accepte que ce message (qui peut parler de ma foi ou de ma santé) soit envoyé à l'équipe de Yeshaya pour prier pour moi, et conservé 12 mois au plus. J'ai au moins 15 ans, ou un parent est d'accord.</span></label>
          <button class="bouton bouton--plein" style="width:100%;margin-top:14px" disabled={f.texte.trim().length < 3 || !f.accord || etat === 'envoi'}>{etat === 'envoi' ? 'Envoi…' : 'Envoyer ma demande'}</button>
        </form>
        <Urgence />
        <h4 style="margin:18px 0 8px">Nous pouvons aussi t'aider à grandir</h4>
        <NousEcrire />
        <p class="ligne__desc" style="margin-top:10px">Voir la <a class="lien" href="#/confidentialite">politique de confidentialité</a>.</p>
      </section>
    </div>
  );
}

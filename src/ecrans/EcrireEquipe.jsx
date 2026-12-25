import { useState, useEffect } from 'preact/hooks';
import { get } from 'idb-keyval';
import { Icone } from '../composants/Icone.jsx';
import { envoyerDemande } from '../donnees/mesure.js';
import { route, remplacer } from '../outils/routeur.js';

// « Nous écrire » : d'abord pour grandir dans la foi (témoignage, accompagnement, Bible et livres), puis une question ou un problème.
// Le message est lu par le responsable. Aucun numéro n'est montré à la personne.
const SUJETS = {
  temoignage: { icone: 'etoile', nom: 'Mon témoignage', marque: 'Témoignage', titre: 'Raconter ce que Jésus a fait',
    intro: 'Dis-le simplement : comment tu vivais avant, comment tu as rencontré Jésus, et ce qui a changé. Ton histoire peut aider quelqu\'un à venir à lui.',
    champ: 'Ton témoignage', exemple: 'Avant, je vivais… Un jour… Depuis…', choix: [] },
  accompagnement: { icone: 'groupe', nom: 'Être accompagné', marque: 'Accompagnement', titre: 'Être accompagné', contact: true,
    intro: 'Personne ne grandit seul. Dis-nous où tu en es avec Jésus : nous chercherons une personne pour marcher, lire la Bible et prier avec toi.',
    champ: 'Dis-nous où tu en es', exemple: 'Ex. : J\'ai prié il y a deux semaines, et je ne sais pas par où commencer…',
    choix: ['Je viens de donner ma vie à Jésus', 'Je ne suis pas sûr de mon salut', 'Je veux revenir à Dieu', 'Je veux vaincre un péché', 'Je cherche une église'] },
  ressources: { icone: 'bible', nom: 'Une Bible, un livre', marque: 'Bible et ressources', titre: 'Demander une Bible ou un livre', contact: true,
    intro: 'Dis-nous ce qu\'il te faut pour grandir dans la foi. Nous ferons ce que nous pouvons pour t\'aider à le trouver.',
    champ: 'Ta demande', exemple: 'Ex. : Je n\'ai pas de Bible. J\'habite à… et je lis le français.',
    choix: ['Une Bible', 'Un manuel pour nouveau chrétien', 'Un enseignement ou un document', 'Des outils pour enseigner d\'autres personnes'] },
  message: { icone: 'info', nom: 'Une question', marque: '', titre: 'Une question, un problème',
    intro: 'Une question sur la foi ou sur la Bible ? Un problème dans l\'application, une idée ? Écris-nous.',
    champ: 'Ton message', exemple: 'Écris ici ta question ou ton problème…', choix: [] },
  // N'apparaît pas dans la liste : on y arrive depuis l'accompagnement.
  signaler: { cache: true, icone: 'bouclier', nom: 'Signaler un problème', marque: 'Signalement', titre: 'Signaler un problème',
    intro: 'Quelqu\'un t\'a mal traité pendant l\'accompagnement ? Dis-le ici. Seul le responsable de Yeshaya lit ce message. Ton berger ou ton disciple ne le voit pas.',
    champ: 'Ce qui s\'est passé', exemple: 'Dis-le avec tes mots : qui, quand, et ce qui a été dit ou fait…',
    choix: ['Paroles blessantes ou menaces', 'Demande d\'argent', 'Comportement déplacé', 'Quelqu\'un est en danger', 'Autre chose'] },
};

export function EcrireEquipe() {
  const voulu = route.valeur.params?.sujet, sujet = SUJETS[voulu] ? voulu : 'accompagnement', s = SUJETS[sujet];
  const [f, setF] = useState({ texte: '', prenom: '', contact: '', accord: false, partage: false, choix: [] });
  const [etat, setEtat] = useState(null);
  // Après un envoi, revenir ici pour une autre raison ouvre un formulaire neuf.
  useEffect(() => { if (etat === 'ok' || etat === 'attente') { setEtat(null); setF((g) => ({ ...g, texte: '', choix: [], accord: false, partage: false })); } }, [sujet]);
  // Le témoignage déjà écrit dans l'atelier « Mon témoignage » arrive tout prêt ; il ne part que si la personne l'envoie.
  useEffect(() => {
    if (sujet !== 'temoignage') return;
    get('yeshaya:mon-temoignage').then((t) => { const x = t && [t.avant, t.rencontre, t.apres].map((y) => (y || '').trim()).filter(Boolean).join('\n\n'); if (x) setF((g) => (g.texte ? g : { ...g, texte: x.slice(0, 3000) })); }).catch(() => {});
  }, [sujet]);
  const maj = (k) => (e) => setF({ ...f, [k]: e.currentTarget.type === 'checkbox' ? e.currentTarget.checked : e.currentTarget.value });
  const cocher = (c) => setF({ ...f, choix: f.choix.includes(c) ? f.choix.filter((x) => x !== c) : [...f.choix, c] });
  const choisir = (k) => { setF({ ...f, choix: [] }); remplacer('ecrire?sujet=' + k); };
  const choix = f.choix.filter((c) => s.choix.includes(c));
  async function envoyer(e) {
    e.preventDefault(); setEtat('envoi');
    const contact = f.contact.trim();
    const texte = ['[Message] ' + (s.marque ? `[${s.marque}] ` : '') + choix.join(', '), f.texte.trim(),
      sujet === 'temoignage' ? (f.partage ? 'Accepte que son témoignage soit partagé, sans son nom.' : 'Ne souhaite pas que son témoignage soit partagé.') : ''].filter(Boolean).join('\n').replace(/^(\[Message\][^\n]*?) ?\n/, (_, a) => (choix.length ? a + '\n' : a + ' '));
    const r = await envoyerDemande({ texte, prenom: f.prenom, contact, repondre: !!contact });
    setEtat(r.envoye ? 'ok' : 'attente');
  }
  if (etat === 'ok' || etat === 'attente') return (
    <div class="page"><section class="carte bloc" style="margin-top:12px;text-align:center">
      <Icone nom="verifie" taille={36} />
      <h3 style="justify-content:center">{sujet === 'temoignage' ? 'Merci d\'avoir raconté cela' : 'Merci, ton message est bien reçu'}</h3>
      <p>{etat === 'ok' ? (sujet === 'temoignage' ? 'Nous le lirons avec joie, et nous remercierons Dieu avec toi.' : 'Nous le lirons avec attention.') : 'Tu n\'as pas internet pour le moment : ton message partira automatiquement dès que tu seras connecté.'}</p>
      {f.contact.trim() ? <p class="ligne__desc">Nous te répondrons sur le contact que tu as laissé.</p> : <p class="ligne__desc">Tu n'as pas laissé de contact : nous ne pourrons pas te répondre, mais nous lisons tous les messages.</p>}
      <a class="bouton bouton--plein" href="#/grandir" style="width:100%;margin-top:10px">Continuer à grandir</a>
      <a class="bouton bouton--contour" href="#/accueil" style="width:100%;margin-top:8px">Retour à l'accueil</a>
    </section></div>
  );
  return (
    <div class="page">
      <div class="ecrire-sujets" role="group" aria-label="Pourquoi nous écris-tu ?">
        {Object.entries(SUJETS).filter(([k, x]) => !x.cache || k === sujet).map(([k, x]) => <button type="button" aria-pressed={k === sujet} onClick={() => choisir(k)}><Icone nom={x.icone} taille={22} /><span>{x.nom}</span></button>)}
      </div>
      <section class="carte bloc" style="margin-top:12px">
        <h3>{s.titre}</h3>
        <p class="ligne__desc">{s.intro}</p>
        {sujet === 'temoignage' && <p class="ligne__desc">Tu ne sais pas comment l'écrire ? <a class="lien" href="#/evangeliser/temoignage">L'atelier « Mon témoignage »</a> t'aide, pas à pas.</p>}
        {sujet === 'signaler' && <><p class="ligne__desc"><b>Nos règles.</b> On se respecte. Personne ne demande d'argent. Personne n'impose un rendez-vous caché. Ce qui est confié reste entre vous deux, sauf si quelqu'un est en danger.</p>
          <p class="ligne__desc"><b>Si tu es en danger maintenant,</b> n'attends pas notre réponse : va vers une personne sûre et appelle la police ou les secours de ton pays.</p></>}
        <form onSubmit={envoyer}>
          {s.choix.map((c) => <label class="choix-ens"><input type="checkbox" checked={f.choix.includes(c)} onChange={() => cocher(c)} /><span>{c}</span></label>)}
          <label class="etiquette-champ" for="ec-texte">{s.champ}</label>
          <textarea id="ec-texte" class="champ champ--zone" rows={6} maxLength={3000} required={!choix.length} value={f.texte} onInput={maj('texte')} placeholder={s.exemple} />
          <label class="etiquette-champ" for="ec-prenom">Ton prénom (facultatif)</label>
          <input id="ec-prenom" class="champ" maxLength={40} value={f.prenom} onInput={maj('prenom')} />
          <label class="etiquette-champ" for="ec-contact">Pour te répondre : numéro WhatsApp ou e-mail{s.contact ? '' : ' (facultatif)'}</label>
          <input id="ec-contact" class="champ" maxLength={80} required={!!s.contact} value={f.contact} onInput={maj('contact')} />
          {sujet === 'temoignage' && <label class="choix-ens" style="margin-top:12px"><input type="checkbox" checked={f.partage} onChange={maj('partage')} />
            <span>Vous pouvez partager mon témoignage pour encourager d'autres personnes, sans mon nom ni mon contact (facultatif).</span></label>}
          <label class="choix-ens" style="margin-top:12px"><input type="checkbox" checked={f.accord} onChange={maj('accord')} required />
            <span>J'accepte que ce message (qui peut parler de ma foi) soit envoyé au responsable de Yeshaya, et conservé 12 mois au plus. J'ai au moins 15 ans, ou un parent est d'accord.</span></label>
          <button class="bouton bouton--plein" style="width:100%;margin-top:14px" disabled={(f.texte.trim().length < 3 && !choix.length) || !f.accord || etat === 'envoi'}>{etat === 'envoi' ? 'Envoi…' : 'Envoyer'}</button>
        </form>
        <p class="ligne__desc" style="margin-top:10px">Voir la <a class="lien" href="#/confidentialite">politique de confidentialité</a>.</p>
      </section>
    </div>
  );
}

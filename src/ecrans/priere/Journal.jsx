import { useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { journal, ajouterRequete, marquerExaucee, remettreEnPriere, supprimerRequete, dateCourte } from '../../donnees/priere.js';
import { useSignal } from '../../outils/signal.js';
import { retour } from '../../outils/routeur.js';

function Requete({ r }) {
  const [ouvert, setOuvert] = useState(false);
  const [temoignage, setTemoignage] = useState('');
  return (
    <article class={'carte requete' + (r.exaucee ? ' requete--exaucee' : '')}>
      <div class="requete__tete">
        <h3>{r.titre}</h3>
        <span class="ligne__desc">{dateCourte(r.date)}</span>
      </div>
      {r.detail && <p class="requete__detail">{r.detail}</p>}
      {r.exaucee ? (
        <>
          <span class="statut statut--ok"><Icone nom="verifie" taille={14} /> Dieu a répondu · {dateCourte(r.exaucee.date)}</span>
          {r.exaucee.temoignage && <p class="requete__temoignage">« {r.exaucee.temoignage} »</p>}
        </>
      ) : <span class="statut"><Icone nom="priere" taille={14} /> En prière</span>}
      {ouvert ? (
        <div class="requete__exaucer">
          <label class="ligne__desc" for={'t' + r.id}>Comment Dieu a-t-il répondu ? (facultatif)</label>
          <textarea id={'t' + r.id} class="champ" rows="3" value={temoignage} onInput={(e) => setTemoignage(e.currentTarget.value)} style="padding:10px" />
          <div class="note-edition__pied">
            <button class="bouton bouton--contour bouton--petit" onClick={() => setOuvert(false)}>Annuler</button>
            <button class="bouton bouton--plein bouton--petit" onClick={() => { marquerExaucee(r.id, temoignage); setOuvert(false); notifier('Gloire à Dieu !'); }}>Enregistrer</button>
          </div>
        </div>
      ) : (
        <div class="requete__actions">
          {r.exaucee ? <button class="lien" onClick={() => remettreEnPriere(r.id)}>Remettre en prière</button>
            : <button class="bouton bouton--plein bouton--petit" onClick={() => setOuvert(true)}><Icone nom="verifie" taille={16} /> Dieu a répondu</button>}
          <button class="rond" aria-label={'Supprimer ' + r.titre} onClick={() => { if (confirm('Supprimer cette requête ?')) supprimerRequete(r.id); }}><Icone nom="corbeille" taille={18} /></button>
        </div>
      )}
    </article>
  );
}

// Écran 5 : mon journal spirituel (maquette 12) : écrire, mes sujets, les réponses de Dieu, les témoignages.
const ONGLETS_JR = [['ecrire', 'note', 'Écrire'], ['requetes', 'liste', 'Mes sujets'], ['exaucees', 'verifie', 'Réponses de Dieu'], ['temoignages', 'etoile', 'Témoignages']];
export function Journal({ nouveau }) {
  const j = useSignal(journal);
  const [onglet, setOnglet] = useState('ecrire');
  const [texte, setTexte] = useState('');
  const liste = onglet === 'exaucees' ? j.filter((r) => r.exaucee) : onglet === 'temoignages' ? j.filter((r) => r.exaucee?.temoignage) : j.filter((r) => !r.exaucee);
  const valider = async (e) => {
    e.preventDefault(); const t = texte.trim(); if (!t) return;
    // La première ligne sert de titre (80 signes au plus), le reste de détail.
    const [l1, ...reste] = t.split('\n'); const titre = l1.length > 80 ? l1.slice(0, 77).trimEnd() + '…' : l1;
    const detail = (l1.length > 80 ? t : reste.join('\n')).trim();
    await ajouterRequete(titre, detail); setTexte(''); setOnglet('requetes'); notifier('Ajouté à ton journal');
  };
  const choisir = (k) => { setOnglet(k); setTimeout(() => document.getElementById(k === 'ecrire' ? 'jr-texte' : 'jr-liste')?.[k === 'ecrire' ? 'focus' : 'scrollIntoView']?.({ behavior: 'smooth' }), 50); };

  return (
    <div class="page jr">
      <section class="jr-hero">
        <img src="/assets/photos/plus-bible-cahier.webp" alt="" />
        <button class="nc-hero__retour" onClick={() => retour('priere')} aria-label="Retour"><Icone nom="retour" taille={24} /></button>
        <div class="jr-hero__texte">
          <h1>Mon journal spirituel</h1>
          <p>J'écris, je prie, je me souviens de ce que Dieu fait dans ma vie. <small>Il reste sur ton téléphone.</small></p>
        </div>
      </section>
      <div class="jr-onglets" role="tablist" aria-label="Mon journal">
        {ONGLETS_JR.map(([k, ic, l]) => (
          <button role="tab" aria-selected={onglet === k} onClick={() => choisir(k)}><Icone nom={ic} taille={18} /> {l}</button>))}
      </div>

      <form class="jr-nouvelle-carte" onSubmit={valider}>
        <div class="jr-nouvelle-carte__tete"><Icone nom="note" taille={24} /><b>Nouvelle entrée</b><small><Icone nom="calendrier" taille={16} /> {dateCourte(Date.now())}</small></div>
        <label class="sr-only" for="jr-texte">Ce que tu veux écrire</label>
        <textarea id="jr-texte" class="champ" rows="3" maxLength={1080} value={texte} onInput={(e) => setTexte(e.currentTarget.value)} placeholder="Écris ta prière, ta réflexion, ce que Dieu t'a enseigné aujourd'hui…" />
        <button type="submit" class="jr-enregistrer" disabled={!texte.trim()}><Icone nom="sauvegarder" taille={20} /> Enregistrer</button>
      </form>

      <div class="bb-entete" id="jr-liste"><h2 class="en-titre">{onglet === 'exaucees' ? 'Réponses de Dieu' : onglet === 'temoignages' ? 'Mes témoignages' : 'Mes entrées récentes'}</h2></div>
      <div class="liste">{liste.map((r) => <Requete r={r} />)}</div>
      {!liste.length && (
        <div class="carte vide" style="margin-top:4px">
          <Icone nom={onglet === 'exaucees' || onglet === 'temoignages' ? 'verifie' : 'priere'} taille={32} />
          <p>{onglet === 'exaucees' ? 'Quand Dieu répond à une prière, marque-la ici : tu pourras te souvenir de sa fidélité.' : onglet === 'temoignages' ? 'Quand Dieu répond, écris comment : ton témoignage apparaîtra ici.' : 'Rien pour le moment. Écris ce que tu veux confier à Dieu.'}</p>
        </div>
      )}

      <div class="jr-tuiles">
        <button onClick={() => choisir('requetes')}><Icone nom="priere" taille={30} /><b>Mes sujets de prière</b></button>
        <button onClick={() => choisir('exaucees')}><Icone nom="calendrier" taille={30} /><b>Suivi de mes prières</b></button>
        <a href="#/fidelite"><Icone nom="trophee" taille={30} /><b>Voir mes progrès</b></a>
        <button onClick={() => choisir('temoignages')}><Icone nom="lecture" taille={30} /><b>Mes témoignages</b></button>
      </div>
      <a class="lien-doux" href="#/priere/section/journal">Mes notes et ma semaine de prière</a>
    </div>
  );
}

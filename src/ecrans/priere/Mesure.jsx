import { jourTexte } from '../../outils/jour.js';
import { useEffect, useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { DemarrerPriere, PrierPlein } from './PrierPlein.jsx';
import { chercherSujets } from '../../donnees/suggestions.js';
import { avancer, terminer } from '../../donnees/activites.js';
import { noterPriere } from '../../donnees/priere.js';
import { useGardeSortie } from '../../composants/SortieAvantFin.jsx';
import { aller } from '../../outils/routeur.js';

export const IDEES = ['ma famille', 'mon travail', 'la santé', 'mon pays', "l'Église", 'un examen', 'les perdus', 'la peur', 'le pardon'];

// Le champ « Pour quoi veux-tu prier ? » : la personne écrit un mot, la prière se compose toute seule.
export function ChampPrier({ valeur = '', compact = false }) {
  const [q, setQ] = useState(valeur);
  const chercher = (x) => { const m = (x ?? q).trim(); if (m) aller('priere/chercher?q=' + encodeURIComponent(m)); };
  return (
    <section class={'champ-prier' + (compact ? ' champ-prier--compact' : '')}>
      <form onSubmit={(e) => { e.preventDefault(); chercher(); }} role="search">
        <label class={compact ? 'sr-only' : 'champ-prier__etiquette'} for="champ-prier">Pour quoi veux-tu prier ?</label>
        <div class="champ-prier__ligne">
          <input id="champ-prier" class="champ" type="search" enterkeyhint="search" autocomplete="off" placeholder={compact ? 'De quoi veux-tu parler à Dieu ?' : 'Par exemple : famille, santé, examen…'} value={q} onInput={(e) => setQ(e.currentTarget.value)} />
          <button class="bouton bouton--or" type="submit" aria-label="Chercher"><Icone nom="recherche" taille={20} /></button>
        </div>
      </form>
      {!compact && <div class="chips champ-prier__idees">{IDEES.map((i) => <button class="chip" onClick={() => chercher(i)}>{i}</button>)}</div>}
    </section>
  );
}

export function PriereSurMesure({ q = '' }) {
  const sujets = chercherSujets(q, 12);
  const [fini, setFini] = useState(false);
  const [priere, setPriere] = useState(null);
  const cle = `mesure-${q.toLowerCase().trim()}-${jourTexte()}`;
  const lien = '#/priere/chercher?q=' + encodeURIComponent(q);
  useEffect(() => { if (sujets.length && !fini) avancer({ cle, type: 'priere', titre: 'Prière : ' + q, lien, fraction: 0.1, libelle: 'prière sur mesure' }); }, [q]);
  useGardeSortie(() => (sujets.length && priere && !fini ? { cle, type: 'priere', titre: 'Prière : ' + q, libelle: 'prière sur mesure', lien } : null));
  useEffect(() => { setFini(false); setPriere(null); scrollTo(0, 0); }, [q]);
  return (
    <div class="page">
      <ChampPrier valeur={q} />
      {!q.trim() ? (
        <p class="ligne__desc" style="margin:14px 6px 0">Écris ton besoin en quelques mots, ou touche un des mots ci-dessus : l'application compose ta prière.</p>
      ) : !sujets.length ? (
        <section class="carte bloc"><p>Je n'ai pas trouvé de sujets pour « {q} ». Essaie un mot plus simple : <i>famille, santé, travail, pays, Église, peur, pardon…</i></p></section>
      ) : (
        <>
          <h2 class="titre-section">Ta prière : {q}</h2>
          <DemarrerPriere sujets={sujets} ouvrir={setPriere}
            appel={`J'ai trouvé ${sujets.length} sujet${sujets.length > 1 ? 's' : ''} pour « ${q} ». Un seul s'affiche à la fois : lis-le, puis prie avec tes mots.`} />
          {priere && <PrierPlein id={'mesure-' + q} titre={'Prière : ' + q} sujets={sujets} rythme={priere.rythme} avecVoix={priere.avecVoix}
            fermer={() => setPriere(null)} retour="Revenir à la recherche"
            surFin={() => { if (!fini) { setFini(true); noterPriere('mesure'); terminer(cle); } }} />}
        </>
      )}
    </div>
  );
}

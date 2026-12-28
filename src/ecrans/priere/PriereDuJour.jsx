import { PrierPlein } from './PrierPlein.jsx';
import { suffixeTour, dateLongue, sujetsDe, sujetsCourts } from '../../donnees/priereDuJour.js';

// La prière du jour existe en deux durées : « courte » (le premier point de chacun des 7 temps) et « complete » (tous les points).
const RYTHME = 60;
export const cleDe = (n, mode) => 'paul-' + n + (mode === 'courte' ? '-courte' : '') + suffixeTour(n);
const sujetsDuMode = (j, mode) => (mode === 'courte' ? sujetsCourts(j) : sujetsDe(j));
export const voixChoisie = () => { try { return JSON.parse(localStorage.getItem('yeshaya:voix-priere')) === true; } catch { return false; } };

// « Combien de temps as-tu ? » : deux boutons, un seul choisi. Une minute par point, comme dans la séance.
export function ChoixDuree({ j, mode, choisir }) {
  const c = [['courte', j ? `${sujetsCourts(j).length} min` : '…', "L'essentiel"], ['complete', j ? `${sujetsDe(j).length} min` : '…', 'Complète']];
  return (
    <div class="pj-choix" role="group" aria-label="Combien de temps as-tu ?">
      {c.map(([id, duree, nom]) => (
        <button type="button" aria-pressed={mode === id} onClick={() => choisir(id)}><b>{duree}</b><span>{nom}</span></button>))}
    </div>
  );
}

// La séance en plein écran. « cartes » : on choisit d'abord le temps par point et la voix.
export function SeancePaul({ j, mode, depart = 0, rythme = RYTHME, avecVoix, cartes = false, fermer, quitter, retour }) {
  const sujets = sujetsDuMode(j, mode);
  return <PrierPlein id={'paul-' + j.jour} cle={cleDe(j.jour, mode)} titre={j.titre} sujets={sujets} depart={depart}
    {...(cartes ? {} : { rythme, avecVoix: avecVoix ?? voixChoisie() })}
    appel={`${j.temps.length} temps, ${sujets.length} points. Un point s'affiche à la fois : prie-le à voix haute si tu peux, avec tes propres mots.`}
    versetBas={j.verset} finExtra={<section class="carte bloc jp-fin"><h3>Déclaration à redire dans la journée</h3><p>{j.declaration}</p></section>}
    versAccueil fermer={fermer} quitter={quitter} retour={retour}
    partage={{ titre: j.titre, chemin: 'priere/jour/' + j.jour, texte: `Prier comme Paul, ${dateLongue(j.jour)} : ${j.titre}\n${j.passage}` }} />;
}

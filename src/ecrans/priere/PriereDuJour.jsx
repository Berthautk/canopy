import { leJour } from '../../outils/jour.js';
import { useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { lireProgres } from '../../composants/PileCartes.jsx';
import { PrierPlein } from './PrierPlein.jsx';
import { numeroDuJour, dejaPriee, suffixeTour, dateLongue, theme, chargerJour, sujetsDe, sujetsCourts, ficheDuJour, ficheAujourdhui, aLecon } from '../../donnees/priereDuJour.js';
import { aiPrie } from '../../donnees/priere.js';
import { compter } from '../../donnees/mesure.js';
import { useSignal } from '../../outils/signal.js';

// La prière du jour existe en deux durées : « courte » (le premier point de chacun des 7 temps) et « complete » (tous les points).
const RYTHME = 60;
const cleDe = (n, mode) => 'paul-' + n + (mode === 'courte' ? '-courte' : '') + suffixeTour(n);
const sujetsDuMode = (j, mode) => (mode === 'courte' ? sujetsCourts(j) : sujetsDe(j));
export const voixChoisie = () => { try { return JSON.parse(localStorage.getItem('yeshaya:voix-priere')) === true; } catch { return false; } };

// « Combien de temps as-tu ? » : deux boutons, un seul choisi. Une minute par point, comme dans la séance.
export function ChoixDuree({ j, mode, choisir }) {
  const c = [['courte', j ? `${sujetsCourts(j).length} min` : '…', "L'essentiel", j && sujetsCourts(j).length], ['complete', j ? `${sujetsDe(j).length} min` : '…', 'Complète', j && sujetsDe(j).length]];
  return (
    <div class="pj-choix" role="group" aria-label="Combien de temps as-tu ?">
      {c.map(([id, duree, nom, n]) => (
        <button type="button" aria-pressed={mode === id} onClick={() => choisir(id)}><b>{duree}</b><span>{nom}</span><span>{n ? n + ' points' : ''}</span></button>))}
    </div>
  );
}

// La séance en plein écran. « cartes » : on choisit d'abord le temps par point et la voix.
export function SeancePaul({ j, mode, depart = 0, rythme = RYTHME, avecVoix, cartes = false, fermer, retour }) {
  const sujets = sujetsDuMode(j, mode);
  return <PrierPlein id={'paul-' + j.jour} cle={cleDe(j.jour, mode)} titre={j.titre} sujets={sujets} depart={depart}
    {...(cartes ? {} : { rythme, avecVoix: avecVoix ?? voixChoisie() })}
    appel={`${j.temps.length} temps, ${sujets.length} points. Un point s'affiche à la fois : prie-le à voix haute si tu peux, avec tes propres mots.`}
    versetBas={j.verset} finExtra={<section class="carte bloc jp-fin"><h3>Déclaration à redire dans la journée</h3><p>{j.declaration}</p></section>}
    fermer={fermer} retour={retour}
    partage={{ titre: j.titre, chemin: 'priere/jour/' + j.jour, texte: `Prier comme Paul, ${dateLongue(j.jour)} : ${j.titre}\n${j.passage}` }} />;
}

// En tête de l'écran Prière : la prière d'aujourd'hui, à lancer d'un seul toucher.
export function CartePriere() {
  useSignal(leJour);
  useSignal(ficheDuJour);
  const n = numeroDuJour() || 1, t = theme(n), j = ficheAujourdhui();
  const priee = dejaPriee(useSignal(aiPrie), n);
  const [mode, setMode] = useState('courte');
  const [seance, setSeance] = useState(null);
  if (!t) return null;
  const lancer = async (x) => {
    let f = j;
    try { f ||= await chargerJour(n); } catch { /* pas de réseau */ }
    if (!f) return notifier("La prière du jour n'est pas encore sur ton téléphone. Vérifie ta connexion.");
    compter('priere-du-jour', 'paul-' + n);
    setSeance({ j: f, ...x });
  };
  // Une prière commencée et pas terminée : on repart du même point.
  const reprise = ['complete', 'courte'].map((m) => ({ m, p: lireProgres('priere:' + cleDe(n, m)) })).find(({ p }) => p && p.i > 0 && p.i < p.total);
  return (
    <>
      {reprise && (
        <button type="button" class="mq-reprendre pj-reprendre" onClick={() => lancer({ mode: reprise.m, depart: reprise.p.i, rythme: reprise.p.rythme, avecVoix: reprise.p.avecVoix })}>
          <span class="mq-play"><Icone nom="lecture" taille={22} /></span>
          <span class="mq-reprendre__txt"><b>Reprendre ma prière</b><small>Point {reprise.p.i + 1} sur {reprise.p.total}</small></span>
          <span class="mq-barre" aria-hidden="true"><i style={{ width: Math.round((reprise.p.i / reprise.p.total) * 100) + '%' }} /></span>
          <Icone nom="chevron" taille={20} />
        </button>)}
      <section class="pj" aria-label="Prière du jour">
        <img src="/assets/priere/mains-levees.webp" alt="" />
        <p class="pj__quand">Prière du jour · {dateLongue(n)}</p>
        <h2>{t.titre}</h2>
        <p class="pj__passage">{t.passage}</p>
        {priee && <p class="pj__fait"><Icone nom="verifie" taille={18} /> Déjà priée</p>}
        <h3>Combien de temps as-tu ?</h3>
        <ChoixDuree j={j} mode={mode} choisir={setMode} />
        <button type="button" class="mq-bouton" onClick={() => lancer({ mode })}><Icone nom="lecture" taille={22} /> {priee ? 'Prier encore' : 'Prier maintenant'}</button>
        <a class="pj__lien" href={aLecon(j) ? '#/bible/meditation' : '#/priere/jour/aujourdhui'}>{aLecon(j) ? "Lire d'abord la méditation du jour" : "Lire d'abord le passage du jour"}</a>
      </section>
      {seance && <SeancePaul {...seance} fermer={() => setSeance(null)} retour="Revenir à l'écran Prière" />}
    </>
  );
}

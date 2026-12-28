import { useEffect, useRef, useState } from 'preact/hooks';
import { chargerChapitre, etatsVersions, reprendreTelechargement, verifierVersion } from '../../bible/bible.js';
import { Icone } from '../../composants/Icone.jsx';
import { useRetourFerme } from '../../composants/PileCartes.jsx';
import { positionLecture } from '../../donnees/annotations.js';
import { PAR_CODE, ecrireReference } from '../../bible/references.js';
import { useSignal } from '../../outils/signal.js';
import { aller, remplacer, remplacerPlein } from '../../outils/routeur.js';
import { versionActive } from '../../bible/versions.js';
import { reglages } from '../../donnees/reglages.js';
import { BibleFermee } from './BibleFermee.jsx';
import { ChoixReference } from './ChoixReference.jsx';
import { annoncerOuverture } from './Lecture.jsx';
import { telechargerIci } from './horsLigne.js';

// Anciens liens « Livres de la Bible » : la page Bible, avec le choix déjà ouvert.
let choixDemande = null;
export function VersChoix({ depart }) { useEffect(() => { choixDemande = depart || 'tous'; remplacer('bible'); }, []); return null; }

// « Lire sans internet ? » : demandé une seule fois à qui n'a pas encore la Bible sur son téléphone. On peut lire tout de suite.
const CLE = 'yeshaya:bible-proposee';
const proposee = () => { try { return !!localStorage.getItem(CLE); } catch { return true; } };
function Proposer({ telecharger, lire, fermer }) {
  useRetourFerme(fermer);
  return (
    <div class="lb-voile" onClick={(e) => { if (e.target === e.currentTarget) fermer(); }}>
      <div class="lb-panneau" role="dialog" aria-modal="true" aria-label="Lire sans internet ?">
        <div class="lb-panneau__tete"><h2>Lire sans internet ?</h2></div>
        <p>Télécharge la Bible une seule fois (environ 4,5 Mo). Tu pourras la lire partout, même sans réseau.</p>
        <button class="mq-bouton" onClick={telecharger}><Icone nom="telecharger" taille={21} /> Télécharger et ouvrir</button>
        <button class="lb-second" onClick={lire}>Ouvrir sans télécharger</button>
      </div>
    </div>
  );
}

const TUILES = [['Les livres', 'livres', 'prune'], ['En un an', 'annee', 'orange', '#/bible/plan'], ['Un verset pour moi', 'coeur', 'rose', '#/bible/sujets']];

// L'onglet Bible : la Bible fermée, un bouton pour l'ouvrir, et trois portes. Rien d'autre.
export function BibleAccueil() {
  useSignal(reglages);
  const pos = useSignal(positionLecture), version = versionActive(), etat = useSignal(etatsVersions)[version] || {};
  const [choix, setChoix] = useState(() => { const x = choixDemande; choixDemande = null; return x; }), [demander, setDemander] = useState(false);
  const couv = useRef(null), corps = useRef(null), page = useRef(null), occupe = useRef(false);
  useEffect(() => { verifierVersion(version).then(reprendreTelechargement); }, [version]);
  const lue = pos && PAR_CODE[pos.code] ? pos : null, code = lue?.code || 'JHN', c = lue?.c || 1;
  const lien = `bible/lire/${code}/${c}${lue?.v ? '/' + lue.v : ''}`;

  // La couverture tourne sur sa reliure, la page approche, puis la Bible ouverte prend tout l'écran.
  const ouvrir = async (plein) => {
    if (occupe.current) return; occupe.current = true;
    chargerChapitre(code, c, version).catch(() => {});
    const partir = () => { annoncerOuverture(); if (plein) remplacerPlein(lien); else aller(lien); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !couv.current?.animate) { partir(); return; }
    page.current.classList.add('bible-onglet--ouvre');
    couv.current.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-94deg)' }], { duration: 500, easing: 'cubic-bezier(.45,.05,.55,1)', fill: 'forwards' });
    const fin = corps.current.animate([{ transform: 'none' }, { transform: 'scale(1.5)' }], { duration: 440, delay: 180, easing: 'ease-in', fill: 'forwards' });
    let parti = false; const une = () => { if (!parti) { parti = true; partir(); } };
    fin.onfinish = une; setTimeout(une, 900);
  };
  const toucher = () => {
    const absente = etat.statut && etat.statut !== 'complet' && etat.statut !== 'en-cours' && etat.statut !== 'indisponible';
    if (absente && !proposee()) { setDemander(true); return; }
    ouvrir(false);
  };
  const repondre = (oui) => { try { localStorage.setItem(CLE, '1'); } catch { /* sans importance */ } setDemander(false); if (oui) telechargerIci(version); ouvrir(true); };

  return (
    <div class="page bible-onglet" ref={page}>
      <button class="bible-onglet__bible" onClick={toucher} aria-label="Ouvrir la Bible" tabIndex={-1}><BibleFermee refCouv={couv} refCorps={corps} /></button>
      <button class="mq-bouton bible-onglet__ouvrir" onClick={toucher}><Icone nom="bible" taille={23} trait={2.2} /><span>Ouvrir la Bible{lue && <small>Reprendre à {ecrireReference({ code, c })}</small>}</span></button>
      <nav class="bible-onglet__tuiles" aria-label="Dans la Bible">
        {TUILES.map(([t, ic, coul, l]) => {
          const dedans = <><i class={'carre carre--' + coul}><Icone nom={ic} taille={24} /></i><b>{t}</b></>;
          return l ? <a href={l}>{dedans}</a> : <button onClick={() => setChoix('tous')}>{dedans}</button>;
        })}
      </nav>
      {demander && <Proposer telecharger={() => repondre(true)} lire={() => repondre(false)} fermer={() => setDemander(false)} />}
      {choix && <ChoixReference ici={lue} depart={choix} fermer={() => setChoix(null)} choisir={(cd, ch, v) => remplacerPlein(`bible/lire/${cd}/${ch}${v > 1 ? '/' + v : ''}`)} />}
    </div>
  );
}

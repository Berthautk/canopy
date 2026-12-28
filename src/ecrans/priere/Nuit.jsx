import { useEffect, useState } from 'preact/hooks';
import { PrierPlein } from './PrierPlein.jsx';
import { Banniere } from '../../composants/Banniere.jsx';
import { LecteurConcentre } from '../../composants/Lecteur.jsx';
import { Icone } from '../../composants/Icone.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { NUIT_PRIERE as N, CYCLE_VEILLES, ADORATION } from '../../donnees/contenu.js';
import { construireNuit, LONGUEURS, prochaineNuit } from '../../donnees/nuit.js';
import { notesVeilles, dernieresNotes } from '../../donnees/notesVeilles.js';
import { useSignal } from '../../outils/signal.js';
import { avancer, terminer } from '../../donnees/activites.js';
import { lireProgres, effacerProgres } from '../../composants/PileCartes.jsx';
import { Reprendre } from './Temps.jsx';
import { quitterVers } from '../../outils/routeur.js';
import { useGardeSortie } from '../../composants/SortieAvantFin.jsx';

const CLE = 'yeshaya:nuit-en-cours';
const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)); } catch { return null; } };
const ecrire = (v) => { try { v ? localStorage.setItem(CLE, JSON.stringify(v)) : localStorage.removeItem(CLE); } catch {} };
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const duree = (m) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}` : `${m} min`);
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function Nuit() {
  const [enCours, setEnCours] = useState(() => { const e = lire(); return e && Date.now() - e.depuis < 20 * 3600e3 ? e : null; });
  const [vue, setVue] = useState(() => (enCours ? 'reprise' : 'plan')), [depart, setDepart] = useState(0);
  // L'introduction s'ouvre en cartes, une à la fois, quand on touche « Comment ça marche ? ».
  const [intro, setIntro] = useState(false);
  const finIntro = () => { try { localStorage.setItem('yeshaya:nuit-intro-vue', '1'); } catch {} setIntro(false); };
  const sauve = (v) => { setEnCours(v); ecrire(v); };
  const partir = () => quitterVers('priere/autres');
  // Nuit commencée puis fermée : la bonne étape et un seul bouton. Finie, il n'en reste rien : la prochaine repart du début.
  if (vue === 'reprise' && enCours) { const p = lireProgres('priere:' + cleDeNuit(enCours)); return <Reprendre sous="Nuit de prière" ou={p?.i ? `Tu t'es arrêté au sujet ${p.i + 1} sur ${p.total}` : 'Ta nuit est commencée'} retour={partir}
    continuer={() => { setDepart(p?.i || 0); setVue('nuit'); }} recommencer={() => { effacerProgres('priere:' + cleDeNuit(enCours)); sauve(null); setVue('plan'); }} />; }
  if (vue === 'nuit' && enCours) return <NuitEnCours etat={enCours} depart={depart} sauve={sauve} fin={partir} oublier={() => ecrire(null)} />;
  return <>
    <Plan revoir={() => setIntro(true)} commencer={(e) => { effacerProgres('priere:' + cleDeNuit(e)); sauve(e); setDepart(0); setVue('nuit'); }} />
    {intro && <LecteurConcentre continu={false} id="nuit-intro" titre="Nuit de prière" depart={{ depuisDebut: true }} blocs={N.intro.flatMap((e) => [{ texte: e.titre + '.' }, { texte: [].concat(e.texte).join('\n') }])} fermer={finIntro} finir={finIntro} motFin="Tu es prêt." libelleFin="Préparer ma nuit">
      {N.intro.map((e, i) => <section data-etape={`${i + 1} sur ${N.intro.length}`} class="section-ens pas-lecon"><h2 class="phase__titre" data-voix={i * 2}>{e.titre}</h2><div data-voix={i * 2 + 1}>{[].concat(e.texte).map((t) => <p class="section-ens__texte"><TexteRefs texte={t} /></p>)}</div></section>)}
    </LecteurConcentre>}
  </>;
}

// ---------- 2. Préparer la nuit ----------
const maintenant = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const NUITS = [['courte', '3 h', 'Pour commencer'], ['moyenne', '5 h', 'Une bonne partie de la nuit'], ['complete', '6 h 30', 'Toute la nuit']];
// On touche une durée, et la nuit commence. L'heure, le déroulement et les explications attendent dans de petits liens.
function Plan({ revoir, commencer }) {
  const [longueur, setLongueur] = useState('complete');
  const [debut, setDebut] = useState(maintenant), [choisie, setChoisie] = useState(false);
  const notes = useSignal(notesVeilles);
  const recentes = dernieresNotes(notes, 20).filter((x) => Date.now() - new Date(x.date + 'T12:00:00') < 8 * 864e5).map((x) => x.texte);
  const nuit = construireNuit({ cycle: CYCLE_VEILLES, adoration: ADORATION, contenu: N, longueur, debut, notes: recentes });
  const v = prochaineNuit(new Date()), theme = nuit.phases.find((p) => p.id === 'theme');
  return (
    <div class="page nuit">
      <Banniere image="/assets/photos/banniere-priere.webp" titre="Nuit de prière" sous="Veiller avec Dieu pendant que le monde dort." retour="priere/autres" />
      <h2 class="titre-section">Combien de temps ?</h2>
      {NUITS.map(([id, t, d]) => (
        <button type="button" class="mq-ligne mq-ligne--carre nuit__go" onClick={() => commencer({ depuis: Date.now(), longueur: id, debut: choisie ? debut : maintenant(), n: 0, tPhase: Date.now(), reglages: {} })}>
          <i class="carre carre--prune"><Icone nom="lune" taille={22} /></i><span><b>{t}</b><small>{d}</small></span><Icone nom="chevron" taille={22} /></button>))}
      <p class="ligne__desc" style="margin:12px 4px">Cette semaine : {theme.titre}. Nuit conseillée : <b>{JOURS[v.getDay()]} {v.getDate()} {MOIS[v.getMonth()]}</b>.</p>
      <details class="couv-plus"><summary>Voir le déroulement</summary>
        <p>{theme.consigne.replace(/^C'est le thème de cette semaine : [^.]*\. /, '')}</p>
        <div class="nuit__choix" role="radiogroup" aria-label="Durée de la nuit">
          {LONGUEURS.map((l) => (
            <button role="radio" aria-checked={longueur === l.id} class={'chip' + (longueur === l.id ? ' chip--actif' : '')} onClick={() => setLongueur(l.id)}>
              <b>{l.titre}</b><small>{l.detail}</small></button>))}
        </div>
        <label class="etiquette-champ" for="nuit-debut">Heure de début</label>
        <input id="nuit-debut" class="champ" type="time" value={debut} onInput={(e) => { setDebut(e.currentTarget.value || '22:00'); setChoisie(true); }} />
        <p class="ligne__desc">De {nuit.phases[0].debut} à {nuit.fin} · {duree(nuit.total)}.</p>
        <ol class="nuit__etapes">
          {nuit.phases.map((p) => (
            <li><span class="nuit__heure">{p.debut}</span><span class="nuit__nom"><b>{p.titre}</b><small>au moins {duree(p.minutes)}</small></span></li>))}
        </ol>
        <p class="ligne__desc" style="margin-top:8px">Chaque durée est un minimum conseillé. Tu restes libre de rester plus longtemps ou de passer avant.</p>
      </details>
      <button type="button" class="lien-doux" onClick={revoir}>Comment ça marche ?</button>
      <a class="lien-doux" href={'#/grandir/enseignement/' + N.enseignement}>Lire l'enseignement sur la nuit de prière</a>
    </div>
  );
}

// ---------- 3. Pendant la nuit : une phase à la fois, chronométrée ----------
const cleDeNuit = (e) => 'nuit-' + new Date(e.depuis).toISOString().slice(0, 10);
function NuitEnCours({ etat, depart = 0, sauve, fin, oublier }) {
  const notes = useSignal(notesVeilles);
  const recentes = dernieresNotes(notes, 20).filter((x) => Date.now() - new Date(x.date + 'T12:00:00') < 8 * 864e5).map((x) => x.texte);
  const nuit = construireNuit({ cycle: CYCLE_VEILLES, adoration: ADORATION, contenu: N, longueur: etat.longueur, debut: etat.debut, reglages: etat.reglages, notes: recentes });
  const n = Math.min(etat.n, nuit.phases.length - 1), p = nuit.phases[n], derniere = n === nuit.phases.length - 1;
  const [, force] = useState(0);
  useEffect(() => { try { window.scrollTo(0, 0); } catch {} }, [n]);
  // Chronomètre fondé sur l'heure réelle : il reste juste même si le téléphone s'est mis en veille.
  useEffect(() => { const t = setInterval(() => force((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  // Garde l'écran allumé pendant la nuit (quand le téléphone le permet).
  useEffect(() => {
    let verrou = null;
    const prendre = async () => { try { verrou = await navigator.wakeLock?.request('screen'); } catch {} };
    prendre(); const r = () => document.visibilityState === 'visible' && prendre();
    document.addEventListener('visibilitychange', r);
    return () => { document.removeEventListener('visibilitychange', r); try { verrou?.release(); } catch {} };
  }, []);
  const ecoule = Math.max(0, Math.floor((Date.now() - etat.tPhase) / 1000)), cible = p.minutes * 60;
  const atteint = ecoule >= cible;
  const cleNuit = cleDeNuit(etat);
  useEffect(() => { avancer({ cle: cleNuit, type: 'nuit', titre: 'Nuit de prière', lien: '#/priere/nuit', fraction: (n + 1) / nuit.phases.length, libelle: `phase ${n + 1} sur ${nuit.phases.length} : ${p.titre}` }); }, [n]);
  useGardeSortie(() => ({ cle: cleNuit, type: 'nuit', titre: 'Nuit de prière', libelle: `phase ${n + 1} sur ${nuit.phases.length}`, lien: '#/priere/nuit' }));
  const aller = (i) => sauve({ ...etat, n: i, tPhase: Date.now() });
  const regler = (delta) => sauve({ ...etat, reglages: { ...etat.reglages, [p.id]: Math.max(5, p.minutes + delta) } });
  const suivant = () => {
    if (!atteint && !confirm(`Il reste ${mmss(cible - ecoule)} sur le temps prévu pour cette phase. Passer quand même à la suite ?`)) return;
    if (derniere) { terminer(cleNuit); notifier('Amen. Que Dieu exauce ta prière. Va te reposer.'); fin(); } else aller(n + 1);
  };
  // Même séance que toutes les prières : un sujet à la fois, sur tout l'écran. Chaque phase garde son temps minimum.
  const sujets = nuit.phases.flatMap((ph) => {
    const liste = ph.sujets?.length ? ph.sujets : [{ titre: ph.titre, texte: ph.consigne }];
    const d = Math.max(30, Math.round((ph.minutes * 60) / liste.length));
    return liste.map((x, k) => ({ ...x, phase: `${ph.titre} · ${ph.debut}`, duree: d, aide: k === 0 ? ph.aide : undefined }));
  });
  return <PrierPlein id={'nuit-' + cleNuit} cle={cleNuit} titre="Nuit de prière" sujets={sujets} rythme={60} avecVoix={false} depart={depart} versAccueil
    appel="Veiller avec Dieu pendant que le monde dort." fermer={fin} retour="Revenir à la nuit de prière"
    surFin={() => { oublier(); terminer(cleNuit); notifier('Amen. Que Dieu exauce ta prière. Va te reposer.'); }} />;
}

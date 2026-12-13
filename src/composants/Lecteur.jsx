import { useEffect, useRef, useState } from 'preact/hooks';
import { Icone } from './Icone.jsx';
import { useConcentre, garderProgres, lireProgres, effacerProgres } from './PileCartes.jsx';
import { voix, lireAVoixHaute, pauseVoix, reprendreVoix, arreterVoix, sauterVoix, vitesseVoix, VITESSES_VOIX, reprendreDepuisMemoire, positionVoix } from '../audio/voix.js';
import { useSignal } from '../outils/signal.js';

const lire = (cle, d) => { try { const v = localStorage.getItem(cle); return v === null ? d : JSON.parse(v); } catch { return d; } };
const garder = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch {} };

// Où en est-on dans une lecture : la partie atteinte et la voix (si elle lisait).
export function repriseLecture(id) {
  const p = lireProgres('lecture:' + id), v = positionVoix(id);
  return p?.partie >= 2 || v ? { partie: p?.partie || 0, voix: !!v, total: p?.total } : null;
}

// Lire ou écouter : le dernier choix est retenu pour la prochaine fois.
export const voixLectureAvant = () => !!lire('yeshaya:voix-lecture', false);
export const garderVoixLecture = (x) => garder('yeshaya:voix-lecture', x);

// Les cartes avant de lire : reprendre ou recommencer, de quoi parle l'enseignement, lire ou écouter.
// ouvrir(depart) lance la lecture ; « Commencer » sur la dernière carte appelle ouvrir({ voix }).
export function cartesAvantLecture({ id, titre, texte, icone = 'lecture', voixChoisie, choisirVoix, ouvrir }) {
  const r = repriseLecture(id);
  return [
    r && { cle: 'reprise', icone: 'rejouer', titre: 'Tu avais commencé cette lecture',
      texte: r.partie >= 2 ? `Tu t'étais arrêté à la partie ${r.partie}${r.total ? ' sur ' + r.total : ''}. Veux-tu continuer là où tu t'es arrêté, ou recommencer depuis le début ?` : "La voix s'était arrêtée en cours de lecture. Veux-tu continuer là où elle s'est arrêtée, ou recommencer depuis le début ?",
      actions: [
        { t: 'Recommencer', faire: () => { effacerProgres('lecture:' + id); ouvrir({ partie: 0, voix: voixChoisie, depuisDebut: true }); } },
        { t: 'Continuer', principal: true, faire: () => ouvrir({ partie: r.partie, voix: r.voix }) },
      ] },
    { cle: 'sujet', icone, titre, texte },
    { cle: 'voix', icone: 'son', titre: 'Lire ou écouter ?', texte: 'Tu peux changer à tout moment avec le bouton « Écouter » en bas de l\'écran.',
      choix: [{ v: false, t: 'Je lis moi-même', d: 'Le texte seul, sur tout l\'écran', icone: 'bible' }, { v: true, t: 'La voix me lit le texte', d: 'Voix du téléphone, le texte se colore au fil de la lecture', icone: 'son' }],
      valeur: voixChoisie, choisir: (x) => { garderVoixLecture(x); choisirVoix(x); } },
  ];
}

// Lecture sur tout l'écran : le texte seul, qui défile, un grand bouton Écouter, rien d'autre.
// Les enfants portent les attributs data-voix (surlignage) et data-partie (pour retenir où l'on est).
export function LecteurConcentre({ id, titre, blocs, fermer, finir, libelleFin = "J'ai fini", depart = {}, nbParties, surPartie, surBas, passer, priere, children }) {
  const corps = useRef(null);
  const v = useSignal(voix);
  const [ratio, setRatio] = useState(0);
  const [partie, setPartie] = useState(depart.partie || 0);
  const [vitesse, setVitesse] = useState(false);
  const bas = useRef(false);
  const actif = v.id === id;
  useConcentre();

  useEffect(() => {
    // On se place à la partie où l'on s'était arrêté, puis la voix part si elle a été choisie.
    if (depart.partie >= 1) {
      const el = corps.current?.querySelector(`[data-partie="${depart.partie}"]`);
      if (el) corps.current.scrollTop = el.offsetTop - 16;
    }
    if (depart.voix) setTimeout(() => (depart.depuisDebut ? lireAVoixHaute(id, blocs) : reprendreDepuisMemoire(id, blocs)), 250);
    return () => { if (voix.valeur.id === id) arreterVoix(); };
  }, []);

  const defiler = () => {
    const c = corps.current; if (!c) return;
    const r = Math.min(1, c.scrollTop / Math.max(1, c.scrollHeight - c.clientHeight));
    setRatio(r);
    if (r > 0.95 && !bas.current) { bas.current = true; surBas?.(); }
    const haut = c.getBoundingClientRect().top + c.clientHeight * 0.4;
    let n = 0;
    c.querySelectorAll('[data-partie]').forEach((el) => { if (el.getBoundingClientRect().top < haut) n = +el.dataset.partie; });
    if (n !== partie) {
      setPartie(n);
      if (n >= 2) { garderProgres('lecture:' + id, { partie: n, total: nbParties }); surPartie?.(n, r); }
    }
  };

  // « Écouter » lit à partir du passage visible en haut de l'écran.
  const ecouter = () => {
    if (actif) { v.lecture ? pauseVoix() : reprendreVoix(); return; }
    const c = corps.current, haut = c.getBoundingClientRect().top + 30;
    let depuis = 0;
    for (const el of c.querySelectorAll('[data-voix]')) { if (el.getBoundingClientRect().bottom > haut) { depuis = +el.dataset.voix || 0; break; } }
    lireAVoixHaute(id, blocs, depuis);
  };
  const enLecture = actif && v.lecture;

  // Barre glissante : le doigt sur la barre fait défiler le texte ; au relâcher, la voix reprend au passage visible.
  const glisser = (e) => {
    const c = corps.current; if (!c) return;
    const r = Number(e.currentTarget.value) / 1000;
    setRatio(r); c.scrollTop = r * Math.max(0, c.scrollHeight - c.clientHeight);
  };
  const lacher = () => {
    const c = corps.current; if (!c || !actif) return;
    const haut = c.getBoundingClientRect().top + 30;
    for (const el of c.querySelectorAll('[data-voix]')) {
      if (el.getBoundingClientRect().bottom > haut) { lireAVoixHaute(id, blocs, +el.dataset.voix || 0); break; }
    }
  };

  return (
    <div class="lecteur" role="dialog" aria-modal="true" aria-label={'Lecture : ' + titre}>
      <div class="lecteur__tete">
        <button class="lecteur__fermer" onClick={fermer} aria-label="Fermer la lecture"><Icone nom="retour" taille={24} /></button>
        <span class="lecteur__titre">{titre}</span>
        {passer && <button class="lecteur__passer" onClick={passer}>Passer à la prière</button>}
      </div>
      <div class="lecteur__barre">
        <span class="lecteur__ou">{partie ? `Partie ${partie}/${nbParties}` : 'Début'}</span>
        <input type="range" min="0" max="1000" value={Math.round(ratio * 1000)} style={{ '--pct': ratio * 100 + '%' }}
          aria-label="Avancer ou reculer dans la lecture" onInput={glisser} onChange={lacher} />
        <span class="lecteur__ou">{Math.round(ratio * 100)} %</span>
      </div>

      <div class="lecteur__corps" ref={corps} onScroll={defiler} data-defile>
        {children}
        {priere ? (
          <div class="lecteur__fin lecteur__fin--priere">
            <span class="lecteur__fin-icone"><Icone nom="priere" taille={34} /></span>
            <h2>L'enseignement est terminé</h2>
            <p>Ce que tu viens d'apprendre doit devenir prière. Cherche un endroit calme, mets ton téléphone en mode silencieux, et prépare ton cœur à parler à Dieu.</p>
            <button class="bouton bouton--or lecteur__large" onClick={priere.ouvrir}>Je me prépare à prier</button>
            <button class="lien" style="margin-top:10px" onClick={finir}>{libelleFin}</button>
          </div>
        ) : (
          <div class="lecteur__fin">
            <span class="lecteur__fin-icone"><Icone nom="verifie" taille={34} /></span>
            <p>Tu es arrivé à la fin de la lecture.</p>
            <button class="bouton bouton--or lecteur__large" onClick={finir}>{libelleFin}</button>
          </div>
        )}
      </div>

      <div class="lecteur__bas">
        {actif && v.muet && <p class="lecteur__info">Ce téléphone n'a pas de voix : le texte se colore à ton rythme de lecture.</p>}
        {actif && v.attente > 0 && <p class="lecteur__info">Temps de prière : {v.attente} s</p>}
        {vitesse && (
          <div class="lecteur__vitesses" role="group" aria-label="Vitesse de la voix">
            {VITESSES_VOIX.map((x) => <button aria-pressed={v.vitesse === x} onClick={() => vitesseVoix(x)}>{String(x).replace('.', ',')}×</button>)}
          </div>
        )}
        <div class="lecteur__commandes">
          <button class="lecteur__rond" onClick={() => sauterVoix(-1)} disabled={!actif} aria-label="Passage précédent"><Icone nom="precedent" taille={20} /></button>
          <button class={'lecteur__ecouter' + (enLecture ? ' lecteur__ecouter--actif' : '')} onClick={ecouter}>
            <Icone nom={enLecture ? 'pause' : 'son'} taille={24} /> {enLecture ? 'Pause' : actif ? 'Reprendre' : 'Écouter'}</button>
          <button class="lecteur__rond" onClick={() => sauterVoix(1)} disabled={!actif} aria-label="Passage suivant"><Icone nom="chevron" taille={20} /></button>
          <button class="lecteur__rond" onClick={() => setVitesse(!vitesse)} aria-pressed={vitesse} aria-label="Vitesse de la voix"><small>{String(v.vitesse || 1).replace('.', ',')}×</small></button>
        </div>
      </div>
    </div>
  );
}

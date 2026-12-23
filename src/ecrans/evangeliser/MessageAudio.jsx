import { useEffect, useRef, useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { aller } from '../../outils/routeur.js';
import { useSignal } from '../../outils/signal.js';
import { compter } from '../../donnees/mesure.js';
import { partager, copier, lienApp } from '../../outils/partage.js';
import { notifier } from '../../composants/Notification.jsx';
import { telecharger, telecharges } from '../../audio/telechargements.js';
import { pause as pauseLecteur } from '../../audio/lecteur.js';
import { Fenetre } from '../accompagner/Parcours.jsx';
import ENFER from '../../donnees/messages/enfer-libre-choix.json';

// Messages audio animés de la rubrique Évangéliser (19 déc. 2026).
// La voix lit le texte mot pour mot ; chaque phrase s'affiche à son moment (« de » → « a », en secondes),
// les versets en grand. Le minutage se corrige à la main dans src/donnees/messages/*.json.
export const MESSAGES_AUDIO = [ENFER];
const IMG = (n) => `/assets/accompagner/${n}-v1.webp`;
const heure = (s) => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export const partagerMessage = (m) => { compter('message-partage', m.id); partager({ titre: m.titre, texte: `Écoute ce message de 2 minutes : « ${m.titre} »`, chemin: 'evangeliser/message/' + m.id }); };

export function MessageAudio({ id, ecouter }) {
  const m = MESSAGES_AUDIO.find((x) => x.id === id) || ENFER;
  const audio = useRef(null);
  const [t, setT] = useState(0), [joue, setJoue] = useState(false), [charge, setCharge] = useState(false);
  const [fini, setFini] = useState(false), [priere, setPriere] = useState(false), [apres, setApres] = useState(false);
  const dl = useSignal(telecharges);
  const cle = 'message-' + m.id, horsLigne = !!dl[cle];
  const piste = { id: cle, url: new URL(m.audio, location.origin).href, titre: m.titre, type: 'Message', auteur: 'Yeshaya', image: IMG(m.images['1']) };

  useEffect(() => () => audio.current?.pause(), []);
  const lire = async () => {
    const a = audio.current; if (!a) return;
    if (!a.paused) { a.pause(); return; }
    pauseLecteur();
    // Première écoute : le message (1,9 Mo) est gardé sur le téléphone, puis il marche sans internet.
    if (!horsLigne && !a.dataset.pret) {
      setCharge(true);
      if (navigator.onLine !== false) await telecharger(piste);
      setCharge(false);
    }
    if (!a.dataset.pret) { a.src = m.audio; a.dataset.pret = '1'; }
    if (fini) { a.currentTime = 0; setFini(false); }
    a.play().then(() => compter('message-audio', m.id)).catch(() => {});
  };
  // « Écouter » touché sur l'accueil d'Évangéliser : la lecture part toute seule.
  useEffect(() => { if (ecouter) lire(); }, []);
  const deplacer = (s) => { const a = audio.current; if (a?.src) a.currentTime = Math.max(0, Math.min((a.duration || m.duree) - 0.3, a.currentTime + s)); };
  const allerA = (v) => { const a = audio.current; if (!a) return; if (!a.dataset.pret) { a.src = m.audio; a.dataset.pret = '1'; } a.currentTime = v; setT(v); };

  const k = Math.max(0, m.phrases.findIndex((x) => t >= x.de && t < x.a));
  const ph = m.phrases[k], dejaParti = t > 0 || joue;
  const precedente = k > 0 ? m.phrases[k - 1] : null;

  return (
    <div class="page acn msga">
      <audio ref={audio} preload="none" onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} onPlay={() => setJoue(true)} onPause={() => setJoue(false)}
        onEnded={() => { setJoue(false); setFini(true); setT(m.duree); }} />
      <div class="msga__scene">
        {Object.entries(m.images).filter(([p], i, l) => l.findIndex(([, v]) => v === m.images[p]) === i).map(([p, n]) => (
          <img class={'msga__fond' + ((dejaParti ? m.images[String(ph.p)] : m.images['1']) === n ? ' on' : '')} src={IMG(n)} alt="" decoding="async" />))}
        <div class="msga__voile" />
        <div class="msga__texte" aria-live="polite">
          {!dejaParti ? <div class="msga__titre"><span>Message</span><h2>{m.titre}</h2><p>{m.sous_titre}</p></div>
            : fini ? <div class="msga__titre"><h2>Dieu t'aime.</h2><p>Aujourd'hui, ne ferme pas ton cœur.</p></div>
            : <>
              {precedente && !ph.verset && <p class="msga__avant" key={'a' + k}>{precedente.t}</p>}
              {ph.verset
                ? <figure class="msga__verset" key={k}><blockquote>« {ph.citation} »</blockquote><figcaption>{ph.verset}</figcaption></figure>
                : <p class={'msga__phrase' + (ph.priere ? ' msga__phrase--priere' : '')} key={k}>{ph.t}</p>}
            </>}
        </div>
      </div>

      <div class="msga__barre">
        <span>{heure(t)}</span>
        <input type="range" min="0" max={m.duree} step="0.1" value={t} aria-label="Position dans le message" onInput={(e) => allerA(+e.currentTarget.value)} />
        <span>{heure(m.duree)}</span>
      </div>
      <div class="msga__boutons">
        <button class="msga__rond" onClick={() => deplacer(-10)} aria-label="Revenir de 10 secondes"><Icone nom="sautprec" taille={24} /><small>10 s</small></button>
        <button class="msga__lecture" onClick={lire} disabled={charge} aria-label={joue ? 'Pause' : 'Écouter le message'}>
          {charge ? <span class="msga__attente" aria-hidden="true" /> : <Icone nom={joue ? 'pause' : 'lecture'} taille={34} />}
        </button>
        <button class="msga__rond" onClick={() => deplacer(10)} aria-label="Avancer de 10 secondes"><Icone nom="sautsuiv" taille={24} /><small>10 s</small></button>
      </div>
      <p class="msga__info">{charge ? 'Préparation du message…' : horsLigne ? 'Gardé sur ce téléphone : il marche sans internet.' : 'À la première écoute, il est gardé sur ce téléphone.'}</p>

      <div class="msga__partage">
        <button class="acn-bouton acn-bouton--contour" onClick={() => partagerMessage(m)}>
          <Icone nom="partager" taille={18} /> Partager
        </button>
        <button class="acn-bouton acn-bouton--contour" onClick={async () => notifier(await copier(lienApp('evangeliser/message/' + m.id)) ? 'Lien copié' : 'Copie impossible')}>Copier le lien</button>
      </div>

      <button class={'acn-bouton msga__recevoir' + (fini ? ' msga__recevoir--fort' : '')} onClick={() => { audio.current?.pause(); setPriere(true); compter('message-recevoir', m.id); }}>
        <Icone nom="coeur" taille={20} /> Je veux recevoir Jésus
      </button>

      <details class="acn-plie">
        <summary>Lire tout le texte</summary>
        {[...new Set(m.phrases.map((x) => x.p))].map((p) => <p>{m.phrases.filter((x) => x.p === p).map((x) => x.t).join(' ')}</p>)}
      </details>

      {priere && !apres && <Fenetre pastille="Prière" titre="Recevoir Jésus aujourd'hui" fermer={() => setPriere(false)}
        pied={() => <>
          <button class="acn-bouton" onClick={() => setApres(true)}>J'ai fait cette prière</button>
          <button class="acn-bouton acn-bouton--contour" onClick={() => setPriere(false)}>Pas maintenant</button>
        </>}>
        <p class="acn-sous">Tu peux lui parler simplement, avec tes mots ou avec ceux-ci :</p>
        <blockquote class="msga__priere">« {m.priere} »</blockquote>
      </Fenetre>}
      {apres && <Fenetre pastille="Bienvenue" titre="Bienvenue dans la famille de Dieu" fermer={() => { setApres(false); setPriere(false); }}
        pied={() => <>
          <button class="acn-bouton" onClick={() => { compter('message-vers-accompagner', m.id); aller('accompagner/suivi'); }}>Être accompagné pas à pas</button>
          <button class="acn-bouton acn-bouton--contour" onClick={() => { setApres(false); setPriere(false); }}>Revenir au message</button>
        </>}>
        <img class="msga__joie" src={IMG('perso-joie')} alt="" />
        <p class="acn-sous">Pour grandir, ne reste pas seul : dans Accompagner, un berger peut te suivre chaque semaine, ou tu peux commencer seul.</p>
      </Fenetre>}
    </div>
  );
}

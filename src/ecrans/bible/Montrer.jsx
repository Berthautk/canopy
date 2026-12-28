import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { citer } from '../../outils/typographie.js';
import { Icone } from '../../composants/Icone.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { usePassage } from '../../composants/Verset.jsx';
import { partagerVerset } from '../../composants/PartagerVerset.jsx';
import { ecrireReference, cleVerset, PAR_CODE } from '../../bible/references.js';
import { annotations, basculerFavori } from '../../donnees/annotations.js';
import { photoVerset } from '../../donnees/photosVerset.js';
import { voix, lireAVoixHaute, arreterVoix } from '../../audio/voix.js';
import { useSignal } from '../../outils/signal.js';
import { retour, aller, revenirA } from '../../outils/routeur.js';
import { placeDuPas, cocherPas, cocherEnPartant, VERBES } from '../../donnees/journee.js';
import { ficheDuJour } from '../../donnees/priereDuJour.js';

// Le verset en plein écran, sur une vraie photo : « Lire », le premier pas de la journée (journee), ou un verset à faire lire à quelqu'un.
const TAILLES = [28, 26, 24, 22, 20.5, 19.5, 18.5, 17.5, 16.5];   // un long passage rétrécit un peu, puis défile : jamais coupé
export function Montrer({ code, c, v, journee }) {
  useSignal(ficheDuJour);
  const place = journee ? placeDuPas('verset') : null, suite = place?.suivant;
  const [debut, fin] = String(v).split('-').map(Number);
  const r = PAR_CODE[code] ? { code, c: +c, v: debut, fin: fin || null } : null;
  const etat = usePassage(r || 'inconnu'), notes = useSignal(annotations), vx = useSignal(voix);
  const cle = r && cleVerset(code, r.c, debut), ref = r ? ecrireReference(r) : '', favori = !!notes[cle]?.favori, [photo, cadre] = photoVerset(r);
  const id = 'montrer-' + code + c + '-' + v, lit = vx.id === id && vx.lecture, lue = vx.id === id && vx.termine;
  const centre = useRef(), [taille, setTaille] = useState(0);
  useEffect(() => () => arreterVoix(), []);
  useLayoutEffect(() => {
    const boite = centre.current; if (!boite || !etat.texte) return;
    const ajuster = () => { let k = 0; for (; k < TAILLES.length - 1; k++) { boite.style.setProperty('--t', TAILLES[k] + 'px'); if (boite.scrollHeight <= boite.clientHeight) break; } boite.style.setProperty('--t', TAILLES[k] + 'px'); setTaille(TAILLES[k]); };
    ajuster(); document.fonts?.ready.then(ajuster); addEventListener('resize', ajuster);
    return () => removeEventListener('resize', ajuster);
  }, [etat.texte]);
  const fermer = () => (journee ? revenirA('accueil') : retour('bible'));

  return (
    <div class={'montrer' + (place ? ' montrer--journee' : '')} data-taille={taille || undefined}>
      <img class="montrer__fond" src={photo} alt="" style={{ objectPosition: cadre }} />
      <div class="montrer__barre">
        <button onClick={fermer} aria-label="Fermer"><Icone nom="fermer" taille={22} trait={2.4} /></button>
        <span>{place ? `${place.n} sur ${place.total}` : 'Montrer le verset'}</span>
        {etat.texte ? <button class={favori ? 'actif' : ''} aria-pressed={favori} aria-label={favori ? 'Retirer de mes favoris' : 'Garder dans mes favoris'}
          onClick={() => { basculerFavori(cle); notifier(favori ? 'Retiré de tes favoris' : 'Gardé dans tes favoris'); }}><Icone nom="signet" taille={21} /></button> : <span />}
      </div>
      <p class="montrer__ref"><b>{ref}</b></p>
      <div class="montrer__centre" ref={centre} tabIndex={0} role="document">
        {etat.erreur && <p class="montrer__texte montrer__texte--erreur">{etat.erreur}</p>}
        {etat.texte && <p class="montrer__texte">«&nbsp;{citer(etat.texte)}&nbsp;»</p>}
      </div>
      {(etat.texte || suite) && <div class="montrer__bas">
        {etat.texte && <div class="montrer__actions">
          <button onClick={() => { arreterVoix(); partagerVerset({ r, texte: etat.texte }); }}><Icone nom="partager" taille={20} />Partager</button>
          <button aria-pressed={lit} onClick={() => (lit ? arreterVoix() : lireAVoixHaute(id, [{ texte: ref + '.' }, { texte: etat.texte }]))}><Icone nom={lit ? 'pause' : lue ? 'rejouer' : 'son'} taille={21} />{lit ? 'Arrêter' : lue ? 'Réécouter' : 'Écouter'}</button>
        </div>}
        {suite && <a class={'mq-bouton montrer__suite' + (lue ? ' halo' : '')} href={suite[1]} onClick={(e) => { e.preventDefault(); arreterVoix(); cocherPas('verset'); cocherEnPartant(suite[0]); aller(suite[1].replace(/^#\//, '')); }}>
          Continuer : {VERBES[suite[0]]} <Icone nom="chevron" taille={21} trait={2.8} /></a>}
      </div>}
    </div>
  );
}

import { useEffect, useRef, useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { voix, lireAVoixHaute, arreterVoix } from '../../audio/voix.js';
import { useSignal } from '../../outils/signal.js';
import { noterPriere, noterSujetPrie } from '../../donnees/priere.js';
import { partager } from '../../outils/partage.js';

// Le rythme se choisit AVANT de prier : temps laissé pour chaque sujet, et voix ou non.
export const RYTHMES = [{ s: 0, t: 'À mon rythme' }, { s: 30, t: '30 s' }, { s: 60, t: '1 min' }, { s: 120, t: '2 min' }];
const lire = (cle, defaut) => { try { const v = localStorage.getItem(cle); return v === null ? defaut : JSON.parse(v); } catch { return defaut; } };
const garder = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch {} };

// Bas de l'enseignement : « Prions maintenant », le choix du rythme, puis un seul bouton.
export function DemarrerPriere({ appel, sujets, ouvrir }) {
  const [rythme, setRythme] = useState(() => { const n = lire('yeshaya:pause-priere', 60); return RYTHMES.some((r) => r.s === n) ? n : 60; });
  const [avecVoix, setAvecVoix] = useState(() => !!lire('yeshaya:voix-priere', false));
  const choisir = (n) => { setRythme(n); garder('yeshaya:pause-priere', n); };
  const choisirVoix = (oui) => { setAvecVoix(oui); garder('yeshaya:voix-priere', oui); };
  const n = sujets.length, minutes = rythme ? Math.max(1, Math.round((n * (rythme + 15)) / 60)) : null;
  return (
    <section class="carte demarrer-priere">
      <h3><Icone nom="priere" taille={22} /> Prions maintenant</h3>
      {appel && <p class="demarrer-priere__appel"><TexteRefs texte={appel} /></p>}
      <p class="demarrer-priere__etiq">Combien de temps pour chaque sujet ?</p>
      <div class="chips" role="radiogroup">{RYTHMES.map((r) => <button role="radio" aria-checked={rythme === r.s} class={'chip' + (rythme === r.s ? ' chip--actif' : '')} onClick={() => choisir(r.s)}>{r.t}</button>)}</div>
      <p class="demarrer-priere__etiq">Qui lit les sujets ?</p>
      <div class="chips chips--deux" role="radiogroup">
        <button role="radio" aria-checked={!avecVoix} class={'chip' + (!avecVoix ? ' chip--actif' : '')} onClick={() => choisirVoix(false)}><Icone nom="bible" taille={16} /> Je lis moi-même</button>
        <button role="radio" aria-checked={avecVoix} class={'chip' + (avecVoix ? ' chip--actif' : '')} onClick={() => choisirVoix(true)}><Icone nom="son" taille={16} /> La voix me les lit</button>
      </div>
      <button class="bouton bouton--or demarrer-priere__go" onClick={() => ouvrir({ rythme, avecVoix })}>
        <Icone nom="lecture" taille={20} /><span class="demarrer-priere__go-txt">Commencer la prière<small>{n} sujets{minutes ? ` · environ ${minutes} min` : ''}</small></span>
      </button>
    </section>
  );
}

// Plein écran : un seul sujet à la fois, Précédent / Suivant, et la prière se valide toute seule à la fin.
// sujets = [{ titre?, texte, phase? }]
export function PrierPlein({ id, titre, sujets, rythme, avecVoix, fermer, suivant, partage, priereFinale, retour = "Revenir à l'enseignement" }) {
  const [i, setI] = useState(0);
  const [reste, setReste] = useState(rythme);
  const [enPause, setEnPause] = useState(false);
  const [ecoute, setEcoute] = useState(avecVoix);
  const note = useRef(false);
  const v = useSignal(voix);
  const total = sujets.length, fini = i >= total, s = sujets[i];
  const vid = id + '-plein';

  useEffect(() => { document.body.classList.add('sans-defilement'); return () => { document.body.classList.remove('sans-defilement'); arreterVoix(); }; }, []);

  // Nouveau sujet : la voix le lit (si choisie), puis le temps de prière commence.
  useEffect(() => {
    if (fini) {
      arreterVoix();
      if (!note.current) { note.current = true; noterPriere(id); }
      return;
    }
    if (avecVoix) lireAVoixHaute(vid, [{ texte: `${s.titre ? s.titre + '. ' : ''}${s.texte}` }]);
  }, [i]);
  useEffect(() => { if (ecoute && v.id === vid && v.termine) setEcoute(false); }, [v.termine, v.id]);
  // Si le téléphone n'a pas de voix, ou si elle ne répond pas, le temps de prière commence quand même.
  useEffect(() => {
    if (!ecoute || fini) return;
    if (v.muet) { setEcoute(false); return; }
    const t = setTimeout(() => setEcoute(false), Math.min(45000, 5000 + (s.texte.length + (s.titre || '').length) * 80));
    return () => clearTimeout(t);
  }, [ecoute, i]);
  // Le compte à rebours ne tourne que pendant le temps de prière.
  useEffect(() => {
    if (fini || !rythme || enPause || ecoute) return;
    if (reste <= 0) { avancer(); return; }
    const t = setTimeout(() => setReste(reste - 1), 1000);
    return () => clearTimeout(t);
  }, [reste, enPause, ecoute, i]);

  // Changer de sujet remet tout de suite le temps à zéro, pour que le compte à rebours ne saute pas un sujet.
  const aller = (n) => { arreterVoix(); setReste(rythme); setEnPause(false); setEcoute(avecVoix && n < total); setI(n); };
  const avancer = () => { if (!fini) { noterSujetPrie(); aller(i + 1); } };
  const reculer = () => { if (i > 0) aller(i - 1); };
  const phaseChange = s?.phase && (i === 0 || sujets[i - 1].phase !== s.phase);

  return (
    <div class="prier-plein" role="dialog" aria-modal="true" aria-label={'Prier : ' + titre}>
      <div class="prier-plein__tete">
        <span class="prier-plein__titre">{titre}</span>
        <button class="prier-plein__quitter" onClick={fermer}><Icone nom="fermer" taille={18} /> Quitter</button>
      </div>
      <div class="prier-plein__progres" aria-hidden="true"><span style={{ width: `${(Math.min(i, total) / total) * 100}%` }} /></div>

      {!fini ? (
        <div class="prier-plein__corps" key={i}>
          <p class="prier-plein__etape">Sujet {i + 1} sur {total}{s.phase ? ' · ' + s.phase : ''}</p>
          {phaseChange && s.phaseTexte && <p class="prier-plein__phase"><TexteRefs texte={s.phaseTexte} /></p>}
          {s.titre && <h2>{s.titre}</h2>}
          <p class="prier-plein__texte"><TexteRefs texte={s.texte} /></p>
          <div class="prier-plein__consigne">
            {ecoute ? <span><Icone nom="son" taille={18} /> Écoute le sujet…</span>
              : rythme ? <>
                  <span class="prier-plein__minuteur"><i style={{ width: `${(reste / rythme) * 100}%` }} /></span>
                  <span>Prie maintenant, avec tes mots. {enPause ? 'En pause.' : i === total - 1 ? `Fin dans ${reste} s.` : `Sujet suivant dans ${reste} s.`}</span>
                  <button class="lien" onClick={() => setEnPause(!enPause)}>{enPause ? 'Reprendre' : 'Pause'}</button>
                </>
              : <span><Icone nom="priere" taille={18} /> Prie maintenant, avec tes mots. Puis touche « Suivant ».</span>}
          </div>
        </div>
      ) : (
        <div class="prier-plein__corps prier-plein__fin">
          <span class="prier-plein__amen"><Icone nom="verifie" taille={40} /></span>
          <h2>Amen !</h2>
          <p class="prier-plein__texte">Tu as prié les {total} sujets. C'est noté dans ta vie de prière.</p>
          {priereFinale && <p class="prier-plein__priere"><em>{priereFinale}</em></p>}
          {suivant && <a class="bouton bouton--or prier-plein__large" href={suivant.lien} onClick={fermer}>Sujet suivant : {suivant.titre} <Icone nom="chevron" taille={18} /></a>}
          <div class="prier-plein__petits">
            <a class="bouton bouton--contour bouton--petit" href="#/priere/journal?nouveau=1" onClick={fermer}><Icone nom="note" taille={18} /> Écrire dans mon journal</a>
            {partage && <button class="bouton bouton--contour bouton--petit" onClick={() => partager(partage)}><Icone nom="partager" taille={18} /> Partager</button>}
          </div>
          <button class="lien prier-plein__retour" onClick={fermer}>{retour}</button>
        </div>
      )}

      {!fini && (
        <div class="prier-plein__commandes">
          <button class="bouton bouton--contour" onClick={reculer} disabled={i === 0}><Icone nom="retour" taille={18} /> Précédent</button>
          <button class="bouton bouton--or" onClick={avancer}>{i === total - 1 ? 'Terminer' : 'Suivant'} <Icone nom={i === total - 1 ? 'verifie' : 'chevron'} taille={18} /></button>
        </div>
      )}
    </div>
  );
}

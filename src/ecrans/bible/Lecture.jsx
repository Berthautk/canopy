import { flammeVive } from '../../outils/flamme.js';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { chargerLivre } from '../../bible/bible.js';
import { ChoixVersion } from './Versions.jsx';
import { barreLecture } from '../../composants/barreLecture.js';
import { versionActive, PAR_ID } from '../../bible/versions.js';
import { PAR_CODE, LIVRES, cleVerset, ecrireReference, lireReference } from '../../bible/references.js';
import { annotations, COULEURS, surligner, basculerFavori, ecrireNote, memoriserPosition } from '../../donnees/annotations.js';
import { useSignal } from '../../outils/signal.js';
import { partager, copier, partagerImageVerset } from '../../outils/partage.js';
import { oublierOrdre, aller, remplacer, retourVers } from '../../outils/routeur.js';
import { useVoixActive } from '../../composants/Ecouter.jsx';
import { lireAVoixHaute, voix, pauseVoix, reprendreVoix, arreterVoix, decrireVoix, positionVoix, reprendreDepuisMemoire } from '../../audio/voix.js';
import { plan, basculerLu, etapesPortee, clesDuChapitre, bilan as bilanPlan } from '../../bible/plans.js';
import { reglages, modifierReglages } from '../../donnees/reglages.js';
import { pasDuJour } from '../../donnees/journee.js';
import { ficheDuJour } from '../../donnees/priereDuJour.js';
import { arretFinChapitre } from '../../audio/sommeil.js';
import { PresentationLivre } from './Presentation.jsx';

// Pile des passages quittés (pour « Revenir à… ») : on peut aller voir une autre référence, puis revenir où l'on était.
const CLE_PILE = 'yeshaya:pile-lecture';
const lirePile = () => { try { return JSON.parse(sessionStorage.getItem(CLE_PILE) || '[]'); } catch { return []; } };
const ecrirePile = (p) => { try { sessionStorage.setItem(CLE_PILE, JSON.stringify(p.slice(-10))); } catch {} };
function versetVisible() {
  for (const el of document.querySelectorAll('.lecture__texte .v')) if (el.getBoundingClientRect().top > 150) return +el.id.slice(1);
  return null;
}
export function allerAuPassage(code, c, v, depuis) {
  if (depuis) ecrirePile([...lirePile(), { ...depuis, v: versetVisible() || depuis.v || null }]);
  aller(`bible/lire/${code}/${c}${v ? '/' + v : ''}`);
}

// Choisir un autre livre ou chapitre (ou taper une référence) sans quitter la lecture.
import { couleurLivre } from './Blocs.jsx';

function Selecteur({ code, c, fermer }) {
  const [livre, setLivre] = useState(null);
  const [q, setQ] = useState('');
  const [onglet, setOnglet] = useState(LIVRES.findIndex((l) => l.code === code) >= 39 ? 'nt' : 'at');
  const ici = { code, c };
  const choisir = (cd, ch, v) => { fermer(); if (cd !== code || ch !== c || v) allerAuPassage(cd, ch, v, ici); };
  const r = q.trim() ? lireReference(q) : null;
  const l = livre && PAR_CODE[livre];
  return (
    <div class="selecteur-passage" role="dialog" aria-modal="true" aria-label="Aller à un autre passage">
      <div class="selecteur-passage__tete">
        {l ? <button class="rond" onClick={() => setLivre(null)} aria-label="Retour aux livres"><Icone nom="precedent" taille={20} /></button> : <span />}
        <b>{l ? l.nom : 'Aller à un autre passage'}</b>
        <button class="rond" onClick={fermer} aria-label="Fermer"><Icone nom="fermer" taille={20} /></button>
      </div>
      {!l && <>
        <form class="barre-recherche" onSubmit={(e) => { e.preventDefault(); if (r) choisir(r.code, r.c, r.v); }}>
          <Icone nom="recherche" taille={18} />
          <input class="barre-recherche__champ" value={q} onInput={(e) => setQ(e.currentTarget.value)} placeholder="Ex. : Jn 3 16, Rom 8, Ps 23" aria-label="Référence" enterkeyhint="go" />
          <button class="bouton bouton--or bouton--petit" type="submit" disabled={!r}>Aller</button>
        </form>
        {r && <p class="ligne__desc" style="margin:6px 4px">→ {ecrireReference(r)}</p>}
        <div class="segments" role="group" aria-label="Testament" style="margin:10px 0">
          <button aria-pressed={onglet === 'at'} onClick={() => setOnglet('at')}>Ancien Testament</button>
          <button aria-pressed={onglet === 'nt'} onClick={() => setOnglet('nt')}>Nouveau Testament</button>
        </div>
      </>}
      <div class="selecteur-passage__corps">
        {l ? (
          <div class="grille-chapitres">
            {l.chapitres.map((_, i) => <button class={'carte pastille-chapitre' + (l.code === code && i + 1 === c ? ' pastille-chapitre--ici' : '')} onClick={() => choisir(l.code, i + 1)}>{i + 1}</button>)}
          </div>
        ) : (
          <div class="grille-abr">
            {(onglet === 'at' ? LIVRES.slice(0, 39) : LIVRES.slice(39)).map((x) => (
              <button class={'abr' + (x.code === code ? ' abr--ici' : '')} style={{ background: couleurLivre(x.n) }} aria-label={x.nom} onClick={() => (x.chapitres.length === 1 ? choisir(x.code, 1) : setLivre(x.code))}>
                {x.abr[0][0].toUpperCase() + x.abr[0].slice(1)}
              </button>
            ))}
          </div>
        )}
      </div>
      <p class="ligne__desc" style="text-align:center;margin:8px 0 0">Un bouton « Revenir à {ecrireReference({ code, c })} » te ramènera ici.</p>
    </div>
  );
}

function voisin(code, c, sens) {
  const l = PAR_CODE[code], i = LIVRES.indexOf(l);
  if (sens > 0) return c < l.chapitres.length ? [code, c + 1] : LIVRES[i + 1] ? [LIVRES[i + 1].code, 1] : null;
  return c > 1 ? [code, c - 1] : LIVRES[i - 1] ? [LIVRES[i - 1].code, LIVRES[i - 1].chapitres.length] : null;
}

// La barre du chapitre suit le doigt toute seule : le texte n'est pas redessiné à chaque mouvement (écran fluide sur un petit téléphone).
function BarreChapitre({ lacher }) {
  const [ratio, setRatio] = useState(0);
  useEffect(() => {
    let image = 0;
    const f = () => { if (image) return; image = requestAnimationFrame(() => { image = 0; const d = document.documentElement; setRatio(Math.min(1, Math.max(0, d.scrollTop / Math.max(1, d.scrollHeight - innerHeight)))); }); };
    f(); addEventListener('scroll', f, { passive: true }); return () => { cancelAnimationFrame(image); removeEventListener('scroll', f); };
  }, []);
  const glisser = (e) => { const r = Number(e.currentTarget.value) / 1000; setRatio(r); scrollTo(0, r * Math.max(1, document.documentElement.scrollHeight - innerHeight)); };
  return <input type="range" min="0" max="1000" value={Math.round(ratio * 1000)} style={{ '--pct': ratio * 100 + '%' }}
    aria-label={'Avancer ou reculer dans le chapitre : ' + Math.round(ratio * 100) + ' %'} onInput={glisser} onChange={lacher} />;
}

// Écran 16 : lecture libre. Toucher (ou appui long) sur un verset ouvre les actions.
let enchaine = false;   // chapitre suivant pendant l'écoute : il commence à son premier verset

export function Lecture({ code, c, vise, ecouter, depuisPlan, portee = '' }) {
  // Quand la voix lit ce chapitre, on la relance au verset qui est maintenant en haut de l'écran.
  const lacherBarre = () => {
    if (voix.valeur.id !== `bible-${code}-${c}`) return;
    const haut = (document.querySelector('.entete')?.getBoundingClientRect().bottom || 0) + 40;
    for (const el of document.querySelectorAll('.lecture [data-voix]')) { if (el.getBoundingClientRect().bottom > haut) { lireAVoixHaute(`bible-${code}-${c}`, blocsLectureRef.current, +el.dataset.voix || 0); break; } }
  };
  const blocsLectureRef = useRef([]);
  const livre = PAR_CODE[code];
  useSignal(reglages);
  const version = versionActive(), langue = PAR_ID[version]?.langue || 'fr';
  const [versions, setVersions] = useState(false);       // liste des versions ouverte
  const [chap, setChap] = useState(null);
  const [erreur, setErreur] = useState(null);
  const [sels, setSels] = useState([]);            // versets sélectionnés (on peut en choisir plusieurs)
  const sel = sels[0] || null;
  const setSel = (v) => setSels(v ? [v] : []);
  const basculer = (v) => setSels((l) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v].sort((a, b) => a - b)));
  const [choix, setChoix] = useState(false);       // sélecteur de livre/chapitre ouvert
  const [pile, setPile] = useState(lirePile);
  const [palette, setPalette] = useState(false);
  const [plusActions, setPlusActions] = useState(false);   // colonne des autres actions du verset
  useEffect(() => { if (!sels.length) { setPlusActions(false); setPalette(false); } }, [sels.length]);
  const [note, setNote] = useState(null);          // texte de la note en cours d'édition
  const notes = useSignal(annotations);
  const appui = useRef(null);
  const va = useVoixActive(`bible-${code}-${c}`);

  useEffect(() => {
    let actif = true; setChap(null); setErreur(null); setSels([]); setNote(null); setPlusActions(false); setPile(lirePile());
    chargerLivre(code, version).then((l) => { if (!actif) return; setChap(l.chapitres[c - 1]); memoriserPosition(code, c, vise || null); })
      .catch(() => actif && setErreur('Ce livre n\'est pas encore sur ton téléphone. Connecte-toi une fois à Internet ou télécharge la Bible.'));
    return () => { actif = false; };
  }, [code, c, version]);

  // La barre de lecture (version, livre, chapitre précédent/suivant) s'affiche tout en haut, dans l'en-tête.
  useEffect(() => {
    const p = voisin(code, c, -1), s = voisin(code, c, 1);
    barreLecture.valeur = {
      version, livre: livre?.nom || '', c, prec: !!p, suiv: !!s,
      ouvrirVersions: () => setVersions(true), ouvrirPassage: () => setChoix(true), chercher: () => aller('bible/recherche'),
      allerPrec: () => p && aller(`bible/lire/${p[0]}/${p[1]}`), allerSuiv: () => s && aller(`bible/lire/${s[0]}/${s[1]}`),
      // Écoute : la bande du haut devient le lecteur (comme dans les Bibles sur téléphone), rien ne s'ajoute dans le texte.
      ecoute: !!chap && langue === 'fr' && version === 'LSG', idVoix: `bible-${code}-${c}`,
      ecouter: () => {
        const id = `bible-${code}-${c}`, b = blocsLectureRef.current;
        if (positionVoix(id)) reprendreDepuisMemoire(id, b);
        else lireAVoixHaute(id, b, document.documentElement.scrollTop > 200 ? versetVisible() || 0 : 0);
        decrireVoix(location.hash, ecrireReference({ code, c }));
      },
      refVoix: (i) => { const ab = livre ? livre.abr[0][0].toUpperCase() + livre.abr[0].slice(1) : ''; return ab + ' ' + c + (i > 0 ? ':' + i : ''); },
      montrerVerset: (i) => document.querySelector(`.lecture [data-voix="${i}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
    };
  }, [code, c, version, !!chap]);
  useEffect(() => () => { barreLecture.valeur = null; }, []);
  // On quitte ce chapitre sans avoir lancé l'écoute « de fond » : la voix se tait.
  useEffect(() => () => { if (voix.valeur.id === `bible-${code}-${c}` && !voix.valeur.fond) arreterVoix(); }, [code, c]);

  // Ouvert depuis le plan de lecture avec « Écouter » : la lecture démarre seule.
  useEffect(() => { if (chap && ecouter) setTimeout(() => {
    const id = `bible-${code}-${c}`, suite = enchaine; enchaine = false;
    oublierOrdre('ecouter');
    if (voix.valeur.id === id && !voix.valeur.termine) { if (!voix.valeur.lecture) reprendreVoix(); return; }   // déjà en cours : on ne recommence pas
    if (suite) lireAVoixHaute(id, blocsLectureRef.current); else reprendreDepuisMemoire(id, blocsLectureRef.current);
    decrireVoix(location.hash, ecrireReference({ code, c }));
  }, 300); }, [chap]);
  useEffect(() => {        // aller au verset demandé
    if (chap && vise) {
      const el = document.getElementById('v' + vise);
      if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('flash'); if (!depuisPlan) setSel(vise); }   // (dans le plan, on ne sélectionne pas le verset : la barre d'actions cacherait le bouton « J'ai lu »)
    }
  }, [chap, vise]);

  // Plan de lecture : clés du plan pour ce chapitre, étapes du jour, étape suivante.
  useSignal(ficheDuJour);
  const vx = useSignal(voix), pl = useSignal(plan), rg = useSignal(reglages);
  const clesPlan = clesDuChapitre(pl, code, c, portee), dejaLu = clesPlan.length > 0 && clesPlan.every((k) => pl.lus.includes(k));
  const etapes = pl && depuisPlan ? etapesPortee(pl, portee) : [];
  const lusPlan = etapes.filter((x) => x.lu).length;
  const iEtape = etapes.findIndex((x) => x.code === code && x.c === c);
  const etapeSuivante = iEtape >= 0 ? etapes.slice(iEtape + 1).find((x) => !x.lu) || etapes[iEtape + 1] : null;
  const lienEtape = (x, ecoute) => `bible/lire/${x.code}/${x.c}${x.v ? '/' + x.v : ''}?plan=1${portee ? '&portee=' + portee : ''}${ecoute ? '&ecouter=1' : ''}`;
  const noterLu = (silence) => { if (pl && clesPlan.length && !dejaLu) { basculerLu(pl, clesPlan, true); if (!silence) notifier(`${ecrireReference({ code, c })} noté comme lu dans ton plan`); } };
  const finDuPlan = () => { flammeVive(); notifier(portee === 'retard' ? 'Retard rattrapé. Bravo !' : portee ? 'Lecture terminée. Bravo !' : 'Lecture du jour terminée. Bravo !'); retourVers('bible/plan'); };
  const continuerPlan = (ecoute) => { noterLu(true); if (etapeSuivante) remplacer(lienEtape(etapeSuivante, ecoute)); else finDuPlan(); };

  // Arrivé en bas du chapitre : il est noté comme lu dans le plan, sans avoir à revenir cocher.
  useEffect(() => {
    if (!chap || !clesPlan.length || dejaLu) return;
    const f = () => { const d = document.documentElement; if (d.scrollTop + innerHeight >= d.scrollHeight - 140) { noterLu(); removeEventListener('scroll', f); } };
    // Chapitre court, qui tient dans l'écran : pas de défilement, il est noté comme lu après 20 secondes.
    const t = setTimeout(f, 20000);
    addEventListener('scroll', f, { passive: true }); return () => { clearTimeout(t); removeEventListener('scroll', f); };
  }, [chap, code, c, dejaLu]);
  // Garder le verset où l'on est arrivé : « Reprendre ma lecture » y ramène.
  useEffect(() => {
    if (!chap) return; let t;
    const f = () => { clearTimeout(t); t = setTimeout(() => { const v = versetVisible(); if (v) memoriserPosition(code, c, v); }, 700); };
    addEventListener('scroll', f, { passive: true }); return () => { clearTimeout(t); removeEventListener('scroll', f); };
  }, [chap, code, c]);

  // Pendant l'écoute, le verset lu monte en douceur en haut de l'écran ; le suivant prend sa place. En pause, on défile librement.
  useEffect(() => {
    if (vx.id !== `bible-${code}-${c}` || !vx.lecture) return;
    const t = setTimeout(() => {
      const el = document.querySelector(`.lecture [data-voix="${vx.index}"]`); if (!el) return;
      const haut = (document.querySelector('.entete')?.getBoundingClientRect().bottom || 0) + (document.querySelector('.lecture__barre')?.offsetHeight || 0) + 10;
      const d = el.getBoundingClientRect().top - haut;
      if (Math.abs(d) > 4) scrollBy({ top: d, behavior: 'smooth' });
    }, 60);
    return () => clearTimeout(t);
  }, [vx.id, vx.index, vx.lecture, code, c]);

  // Fin de l'écoute : le chapitre est noté comme lu ; on enchaîne (plan : lecture suivante du jour ; sinon chapitre suivant), ou on relit en boucle.
  useEffect(() => {
    if (!(vx.id === `bible-${code}-${c}` && vx.termine)) return;
    noterLu();
    if (arretFinChapitre()) { notifier('Minuterie : la lecture s\'arrête ici. Bonne nuit !'); return; }
    if (reglages.valeur.boucleBible) { setTimeout(() => lireAVoixHaute(`bible-${code}-${c}`, blocsLecture), 1200); return; }
    if (depuisPlan && iEtape >= 0) { if (etapeSuivante) { notifier('Lecture suivante : ' + etapeSuivante.libelle); setTimeout(() => continuerPlan(true), 1500); } else finDuPlan(); return; }
    if (reglages.valeur.enchainerBible !== false && suiv) { notifier('Chapitre suivant : ' + PAR_CODE[suiv[0]].nom + ' ' + suiv[1]); setTimeout(() => { enchaine = true; aller(`bible/lire/${suiv[0]}/${suiv[1]}?ecouter=1`); }, 1500); }
  }, [vx.termine, vx.id]);
  const blocsLecture = chap ? [{ texte: (code === 'PSA' ? ecrireReference({ code, c }) : ecrireReference({ code, c }).replace(/ (\d+)$/, ', chapitre $1')) + '.' }, ...chap.map((t) => ({ texte: (t || '').replace(/\n/g, ' ') }))] : [];
  blocsLectureRef.current = blocsLecture;
  // Le verset du jour, celui de « Ma journée avec Dieu », est coloré dans le texte. Le surlignage choisi par la personne passe avant.
  const vj = lireReference(pasDuJour().pas.find((x) => x[0] === 'verset')?.[4] || '');
  const duJour = (v) => !!vj && vj.code === code && vj.c === c && v >= vj.v && v <= (vj.fin || vj.v);
  if (!livre) return <div class="page"><p>Livre inconnu.</p></div>;
  const prec = voisin(code, c, -1), suiv = voisin(code, c, 1);
  const cle = sel ? cleVerset(code, c, sel) : null;
  const cles = sels.map((v) => cleVerset(code, c, v));
  const a = cle ? notes[cle] || {} : {};
  const tousFavoris = cles.length && cles.every((k) => notes[k]?.favori);
  const texteSel = chap ? sels.map((v) => (sels.length > 1 ? v + ' ' : '') + chap[v - 1].replace(/\n/g, ' ')).join(' ') : '';
  // « Matthieu 5:3-5, 8 » : plages de versets consécutifs
  const plages = []; sels.forEach((v) => { const p = plages[plages.length - 1]; if (p && v === p[1] + 1) p[1] = v; else plages.push([v, v]); });
  const refSel = sels.length ? `${ecrireReference({ code, c })}:${plages.map(([d, f]) => (d === f ? d : `${d}-${f}`)).join(', ')}` : '';
  const retourA = pile[pile.length - 1];
  const revenir = () => { const p = lirePile(); const r = p.pop(); ecrirePile(p); if (r) aller(`bible/lire/${r.code}/${r.c}${r.v ? '/' + r.v : ''}`); };

  const debutAppui = (v) => { appui.current = setTimeout(() => { basculer(v); appui.current = 'fait'; navigator.vibrate?.(15); }, 450); };
  const finAppui = () => { if (appui.current !== 'fait') clearTimeout(appui.current); };

  return (
    <div class="lecture">

      {choix && <Selecteur code={code} c={c} fermer={() => setChoix(false)} />}
      {versions && <ChoixVersion fermer={() => setVersions(false)} />}
      {retourA && !(retourA.code === code && retourA.c === c) && (
        <button class="revenir-passage" onClick={revenir}><Icone nom="precedent" taille={16} /> Revenir à {ecrireReference({ code: retourA.code, c: retourA.c, v: retourA.v || undefined })}</button>
      )}
      <div class="lecture__barre">
        <BarreChapitre lacher={lacherBarre} key={code + c} />
      </div>
      <article class="page lecture__texte" lang={langue}>
        {depuisPlan && iEtape >= 0 && <div class="plan-ligne">
          <p><b>{portee === 'retard' ? 'Je rattrape mon retard' : portee.startsWith('avance:') ? 'Je lis plus loin' : portee ? 'Plan de lecture, jour ' + portee.slice(5) : 'Lecture du jour'}</b><span>{lusPlan} chapitre{lusPlan > 1 ? 's' : ''} sur {etapes.length}</span></p>
          <i aria-hidden="true"><u style={{ width: (lusPlan / etapes.length) * 100 + '%' }} /></i>
          {etapes[iEtape].theme && <small>{etapes[iEtape].theme}</small>}</div>}
        {c === 1 && <PresentationLivre code={code} />}
        <h2 class="lecture__titre lu-seul">{ecrireReference({ code, c })}</h2>
        {erreur && <p class="verset__erreur">{erreur}</p>}
        {!chap && !erreur && <p class="verset__attente">Chargement…</p>}
        {chap && chap.map((t, i) => {
          if (!t) return null;
          const v = i + 1, k = cleVerset(code, c, v), an = notes[k] || {};
          return (
            <p id={'v' + v} {...va(v)} class={'v' + (sels.includes(v) ? ' v--sel' : '') + (an.couleur ? ' v--surligne' : duJour(v) ? ' v--jour' : '')} style={an.couleur ? { background: COULEURS[an.couleur] } : undefined}
              onClick={() => { if (appui.current === 'fait') { appui.current = null; return; } basculer(v); setPalette(false); setNote(null); }}
              onTouchStart={() => debutAppui(v)} onTouchEnd={finAppui} onTouchMove={finAppui}
              role="button" tabIndex={0} aria-pressed={sels.includes(v)} onKeyDown={(e) => e.key === 'Enter' && basculer(v)}>
              <sup class="v__n">{v}</sup>
              {t.split('\n').map((ligne, j) => <span class={j ? 'v__vers' : ''}>{ligne}{' '}</span>)}
              {an.favori && <Icone nom="coeur" taille={14} class="v__marque" />}
              {an.note && <Icone nom="note" taille={14} class="v__marque" />}
            </p>
          );
        })}
        {chap && depuisPlan && iEtape >= 0 ? (
          <section class="carte bloc plan-suite">
            <p class="ligne__desc" style="margin-top:0">{dejaLu ? '✓ Noté comme lu dans ton plan.' : 'En arrivant en bas du chapitre, il est noté comme lu.'}</p>
            {etapeSuivante
              ? <button class="bouton bouton--or" style="width:100%" onClick={() => continuerPlan(false)}><Icone nom="verifie" taille={18} /> J'ai lu · Suivant : {etapeSuivante.libelle}</button>
              : <button class="bouton bouton--or" style="width:100%" onClick={() => { noterLu(true); finDuPlan(); }}><Icone nom="verifie" taille={18} /> J'ai lu · {portee ? 'Terminer' : 'Terminer la lecture du jour'}</button>}
            <button class="lien" style="margin-top:8px" onClick={() => retourVers('bible/plan')}>Revenir à mon plan</button>
          </section>
        ) : <>
          {chap && clesPlan.length > 0 && <button class={'bouton lecture__suivant ' + (dejaLu ? 'bouton--contour' : 'bouton--or')} onClick={() => basculerLu(pl, clesPlan, !dejaLu)}>
            <Icone nom="verifie" taille={18} /> {dejaLu ? 'Lu (plan de lecture)' : 'J\'ai lu ce chapitre'}</button>}
          {chap && suiv && (
            <button class="bouton bouton--contour lecture__suivant" onClick={() => aller(`bible/lire/${suiv[0]}/${suiv[1]}`)}>
              Chapitre suivant : {PAR_CODE[suiv[0]].nom} {suiv[1]} <Icone nom="chevron" taille={18} />
            </button>
          )}
        </>}
      </article>

      {sel && note === null && <>
        {/* Verset touché : la bande du haut devient la barre d'actions (comme dans les Bibles sur téléphone). La flèche déroule les autres actions. */}
        <div class="bande-verset" role="toolbar" aria-label={'Actions pour ' + refSel}>
          <button class="rond rond--haut rond--plat" onClick={() => { setSels([]); setPalette(false); setPlusActions(false); }} aria-label="Fermer"><Icone nom="verifie" taille={22} /></button>
          <span class="bande-verset__ref">{refSel}{sels.length > 1 && <b class="bande-verset__nb">{sels.length}</b>}</span>
          {vx.id === `bible-${code}-${c}` && vx.lecture
            ? <button class="rond rond--haut rond--plat" onClick={() => { pauseVoix(); setSels([]); }} aria-label="Pause"><Icone nom="pause" taille={21} /></button>
            : <button class="rond rond--haut rond--plat" onClick={() => { lireAVoixHaute(`bible-${code}-${c}`, blocsLectureRef.current, Math.min(...sels)); decrireVoix(location.hash, ecrireReference({ code, c })); setSels([]); }} aria-label="Lire d'ici à voix haute"><Icone nom="son" taille={21} /></button>}
          <button class={'rond rond--haut rond--plat' + (tousFavoris ? ' bande-verset--actif' : '')} onClick={() => { basculerFavori(cles, !tousFavoris); notifier(tousFavoris ? 'Retiré des favoris' : sels.length > 1 ? sels.length + ' versets ajoutés aux favoris' : 'Ajouté aux favoris'); }} aria-label="Favori"><Icone nom="coeur" taille={21} /></button>
          <button class="rond rond--haut rond--plat" onClick={async () => notifier((await copier(`« ${texteSel} » — ${refSel} (LSG)`)) ? 'Verset copié' : 'Copie impossible')} aria-label="Copier"><Icone nom="copier" taille={21} /></button>
          <button class="rond rond--haut rond--plat" onClick={() => partager({ titre: refSel, texte: `« ${texteSel} » — ${refSel} (LSG)`, chemin: `bible/lire/${code}/${c}/${sel}` })} aria-label="Partager"><Icone nom="partager" taille={21} /></button>
          <button class={'rond rond--haut rond--plat bande-verset__deroule' + (plusActions ? ' bande-verset__deroule--ouvert' : '')} onClick={() => { setPlusActions(!plusActions); setPalette(false); }} aria-label="Autres actions" aria-expanded={plusActions}><Icone nom="chevron" taille={22} /></button>
        </div>
        {plusActions && (
          <div class="colonne-verset" role="menu" aria-label="Autres actions">
            <button role="menuitem" class={palette ? 'actif' : ''} onClick={() => setPalette(!palette)}><Icone nom="surligner" /><span>Surligner</span></button>
            {sels.length === 1 && <button role="menuitem" onClick={() => { setPlusActions(false); setNote(a.note || ''); }}><Icone nom="note" /><span>Note</span></button>}
            <button role="menuitem" onClick={async () => { setPlusActions(false); const r = await partagerImageVerset({ texte: texteSel, reference: refSel }); if (r === 'telecharge') notifier('Image enregistrée'); }}><Icone nom="appareil" /><span>Image</span></button>
            <a role="menuitem" href={`#/montrer/${code}/${c}/${plages[0][0]}${plages.length === 1 && plages[0][1] > plages[0][0] ? '-' + plages[0][1] : ''}`}><Icone nom="agrandir" /><span>Montrer</span></a>
          </div>
        )}
        {palette && (
          <div class="palette palette--haut">
            {Object.entries(COULEURS).map(([nom, coul]) => (
              <button style={{ background: coul }} aria-label={'Surligner en ' + nom} aria-pressed={cles.every((k) => notes[k]?.couleur === nom)}
                onClick={() => { surligner(cles, nom); setPalette(false); setPlusActions(false); setSels([]); notifier(sels.length > 1 ? sels.length + ' versets surlignés' : 'Verset surligné'); }} />
            ))}
            {cles.some((k) => notes[k]?.couleur) && <button class="palette__effacer" onClick={() => { surligner(cles, null); setPalette(false); }}>Effacer</button>}
          </div>
        )}
      </>}

      {sel && note !== null && (
        <div class="actions-verset note-edition">
          <label class="ligne__titre" for="note">Ma note sur {refSel}</label>
          <textarea id="note" class="champ" rows="4" maxLength={500} value={note} onInput={(e) => setNote(e.currentTarget.value)} autoFocus />
          <div class="note-edition__pied">
            <span class="ligne__desc">{note.length} / 500</span>
            {a.note && <button class="bouton bouton--contour bouton--petit" onClick={() => { ecrireNote(cle, ''); setNote(null); notifier('Note supprimée'); }}>Supprimer</button>}
            <button class="bouton bouton--contour bouton--petit" onClick={() => setNote(null)}>Annuler</button>
            <button class="bouton bouton--plein bouton--petit" onClick={() => { ecrireNote(cle, note); setNote(null); notifier('Note enregistrée'); }}>Enregistrer</button>
          </div>
        </div>
      )}
    </div>
  );
}

// Redirige « bible/lire » sans paramètre vers la dernière position ou Genèse 1.
export function allerLecture(pos) { remplacer(pos ? `bible/lire/${pos.code}/${pos.c}` : 'bible/lire/GEN/1'); }

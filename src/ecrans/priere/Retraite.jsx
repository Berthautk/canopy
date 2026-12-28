import { useEffect, useRef, useState } from 'preact/hooks';
import { Icone, Vignette } from '../../composants/Icone.jsx';
import { CarteCitation, cheminLire } from '../../composants/Verset.jsx';
import { lireReference, ecrireReference } from '../../bible/references.js';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { useSignal } from '../../outils/signal.js';
import { RETRAITE as R } from '../../donnees/contenu.js';
import { ChoixJour, long, maj } from './Jeune.jsx';
import { retraite, modifierRetraite, dureeDe, etapesDe, minutesDe, jourDeRetraite, commencerRetraite, modifierEnCours, allerEtape, garderRetraite, rappelRetraite, garderLivres } from '../../donnees/retraite.js';

// Retraite spirituelle (validé le 23 déc. 2026) : ma prochaine retraite, bien me préparer, comprendre ; puis une étape à la fois.
// Tous les textes viennent de l'enseignement « La retraite spirituelle : s'isoler avec Dieu » (content/retraite.json).
export const TITRES_RETRAITE = { maintenant: 'Ma retraite', preparer: 'Bien me préparer', situation: 'Dans ma situation', exemples: 'Ils se sont retirés', pieges: 'Les pièges et les fruits' };
const Ligne = ({ lien, image, titre, texte }) => <a class="mq-ligne" href={'#/' + lien}><Vignette image={image} /><span><b>{titre}</b><small>{texte}</small></span><Icone nom="chevron" taille={20} /></a>;
const A = (n) => `/assets/${n}.webp`;
const enTemps = (m) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}` : `${m} min`);
const heure = (t) => { const d = new Date(t); return `${d.getHours()} h${d.getMinutes() ? ' ' + String(d.getMinutes()).padStart(2, '0') : ''}`; };
const Blocs = ({ blocs }) => blocs.map((b) => (b.sous_titre ? <h3>{b.sous_titre}</h3> : b.verset ? (b.verset.includes(':') ? <CarteCitation reference={b.verset} /> : <p><TexteRefs texte={`(${b.verset})`} /></p>) : <p><TexteRefs texte={b.texte} /></p>));

function MaProchaine() {
  const r = useSignal(retraite), [choix, setChoix] = useState(false), duree = dureeDe(r.duree), choisi = jourDeRetraite(r);
  if (r.enCours) return (
    <section class="jn-carte" aria-label="Ma retraite"><small>Ma retraite est commencée</small><h2>{etapesDe(r.enCours.duree)[r.enCours.n]?.titre || 'Garder ce que Dieu m\'a montré'}</h2>
      <div class="jn-boutons"><a class="jn-or" href="#/priere/retraite/maintenant">Continuer</a></div></section>);
  return (
    <section class="jn-carte" aria-label="Ma prochaine retraite">
      <small>Ma prochaine retraite</small><h2>{choisi ? maj(long(choisi)) : 'Combien de temps ?'}</h2>
      <div class="rt-durees" role="group" aria-label="Combien de temps">{R.durees.map((d) => <button type="button" aria-pressed={d === duree} onClick={() => modifierRetraite({ duree: d.id })}>{d.titre}<small>{d.detail}</small></button>)}</div>
      <div class="jn-boutons">
        <a class="jn-or" href="#/priere/retraite/maintenant" onClick={() => commencerRetraite(duree.id)}>Commencer</a>
        <button type="button" aria-expanded={choix} onClick={() => setChoix(!choix)}>{choisi ? 'Changer de jour' : 'Choisir mon jour'}</button>
      </div>
      {choix && <ChoixJour choisi={choisi} nombre={28} choisir={(j) => { modifierRetraite({ choisi: j, duree: duree.id }); setChoix(false); garderLivres(duree.id); notifier('C\'est noté : ' + long(j)); }} />}
      <details class="rt-programme"><summary>Voir le programme · {enTemps(minutesDe(duree.id))}</summary><ol>{etapesDe(duree.id).map((e) => <li><b>{e.titre}</b><small>{enTemps(e.minutes)}</small></li>)}</ol><p>{R.intro}</p></details>
    </section>);
}

function MesRetraites() {
  const l = useSignal(retraite).faites || [];
  if (!l.length) return null;
  return (
    <section class="pj-bloc"><h2 class="mq-titre">Mes retraites</h2>
      {l.map((f, i) => <details class="rt-faite" open={i === 0 && f.decisions.length > 0}><summary><b>{maj(long(f.jour))}</b><small>{dureeDe(f.duree).titre}</small><Icone nom="chevron" taille={20} /></summary>
        {f.decisions.length > 0 && <><h3>Ce que je mets en pratique</h3><ol>{f.decisions.map((d) => <li>{d}</li>)}</ol></>}
        {f.notes.map((n) => <><h3>{n.titre}</h3><p>{n.texte}</p></>)}
        {!f.decisions.length && !f.notes.length && <p>Pas de note pour cette retraite.</p>}</details>)}
    </section>);
}

export function Retraite() {
  return (
    <div class="page mq jn">
      <section class="mq-prierehero ba-hero jn-hero rt-hero"><img src={A('paysages/chemin-oliviers')} alt="" /><div><h1>Retraite spirituelle</h1><p>Seul avec Dieu, loin du bruit.</p></div></section>
      <MaProchaine />
      <MesRetraites />
      <details class="couv-plus comprendre"><summary>Bien me préparer</summary>
      <section class="pj-bloc">
        <div class="rt-deux"><div><b>J'emporte</b><p>Bible, cahier, stylo, eau, nourriture simple</p></div><div><b>Je laisse</b><p>Téléphone en mode avion, travail, soucis</p></div></div>
        <Ligne lien="priere/retraite/preparer" image="f-preparer" titre="Où aller, comment me préparer" texte="Une pièce, une colline, une église vide" />
        <Ligne lien="priere/retraite/situation" image="f-situation" titre="Dans ma situation" texte="Enfants, peu de temps, peu de moyens, fatigue" />
      </section>
      <section class="pj-bloc">
        <h2 class="mq-titre">Comprendre</h2>
        <Ligne lien={'grandir/enseignement/' + R.enseignement} image="f-enseignements" titre="Un murmure après le feu" texte="L'enseignement complet · 26 min · avec quiz" />
        <Ligne lien="priere/retraite/exemples" image="f-exemples" titre="Ils se sont retirés" texte="Jésus, Moïse, Élie, Paul" />
        <Ligne lien="priere/retraite/pieges" image="f-pieges" titre="Les pièges et les fruits" texte="Ce qui abîme une retraite, ce qu'elle produit" />
        <Ligne lien="grandir/enseignement/classique-murray-3-seul-avec-dieu" image="f-lecon" titre="Ferme la porte, quelqu'un t'attend" texte="Un enseignement d'Andrew Murray · 15 min" />
        <Ligne lien="grandir/enseignement/jeune-2-consecration" image="f-jeune" titre="Retraite et jeûne" texte="Le jeûne de consécration" />
      </section>
      </details>
    </div>);
}

// ---------- Pendant la retraite ----------
let ctx = null;   // une cloche douce, faite par le téléphone (aucun fichier audio)
const preparerSon = () => { try { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); } catch { /* pas de son */ } };
const cloche = () => { preparerSon(); if (!ctx) return; try { for (const [f, r] of [[523, 0], [784, .35], [1046, .7]]) { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + r; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .02); g.gain.exponentialRampToValueAtTime(.0008, t + 2.6); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 2.7); } } catch { /* pas de son */ } };

function useEcranAllume(actif) {
  useEffect(() => {
    if (!actif) return;
    let v = null, fini = false;
    const prendre = async () => { try { v = await navigator.wakeLock?.request('screen'); if (fini) v?.release(); } catch { /* non disponible */ } }, f = () => document.visibilityState === 'visible' && prendre();
    prendre(); document.addEventListener('visibilitychange', f);
    return () => { fini = true; document.removeEventListener('visibilitychange', f); try { v?.release(); } catch { /* déjà rendu */ } };
  }, [actif]);
}

export function RetraiteEnCours() {
  const r = useSignal(retraite), e = r.enCours, [, tic] = useState(0), [note, setNote] = useState(false), sonnee = useRef(null);
  const etapes = e ? etapesDe(e.duree) : [], x = etapes[e?.n], fin = e && e.tEtape + (x?.minutes || 0) * 60e3;
  useEcranAllume(!!(e?.sonner && x));
  const [prets, setPrets] = useState(null);
  useEffect(() => { let la = true; if (e) garderLivres(e.duree).then((v) => la && setPrets(v)); return () => { la = false; }; }, [e?.duree]);
  useEffect(() => { scrollTo(0, 0); setNote(false); }, [e?.n]);
  useEffect(() => {
    if (!x) return;
    const t = setInterval(() => { tic((n) => n + 1); if (retraite.valeur.enCours?.sonner && Date.now() >= fin && sonnee.current !== fin) { sonnee.current = fin; if (Date.now() - fin < 60e3) cloche(); } }, 1000);
    return () => clearInterval(t);
  }, [fin, !!x]);
  if (!e) return (<div class="page mq jn"><section class="jn-carte" style="margin-top:14px"><small>Ma retraite</small><h2>Aucune retraite en cours</h2><div class="jn-boutons"><a class="jn-or" href="#/priere/retraite">Préparer ma retraite</a></div></section></div>);
  if (!x) return <Fin e={e} />;
  const reste = Math.ceil((fin - Date.now()) / 60e3), quand = etapes.map((y, i) => fin + etapes.slice(e.n + 1, i).reduce((n, z) => n + z.minutes, 0) * 60e3);
  const derniere = e.n === etapes.length - 1;
  return (
    <div class="page mq jn">
      <section class="jn-carte rt-etape" style="margin-top:14px">
        <small>Étape {e.n + 1} sur {etapes.length} · {enTemps(x.minutes)}</small><h2>{x.titre}</h2>
        {x.blocs.filter((b) => b.texte).map((b) => <p><TexteRefs texte={b.texte} /></p>)}
        <p class="rt-reste" aria-live="off">{reste > 0 ? `Encore ${enTemps(reste)}, jusqu'à ${heure(fin)}` : 'Le temps prévu est passé. Reste encore si tu veux.'}</p>
        <div class="jn-boutons"><button type="button" class="jn-or" onClick={() => { allerEtape(e.n + 1); }}>{derniere ? 'Terminer' : 'Étape suivante'}</button><button type="button" aria-expanded={note} onClick={() => setNote(!note)}>{e.notes?.[x.id] ? 'Ma note' : 'Écrire une note'}</button></div>
        {note && <textarea class="jn-champ" rows="5" maxLength={3000} style="margin-top:10px" value={e.notes?.[x.id] || ''} onInput={(v) => modifierEnCours({ notes: { ...e.notes, [x.id]: v.currentTarget.value } })} placeholder="Ce que Dieu me montre…" aria-label="Ma note" />}
      </section>
      {x.blocs.filter((b) => b.verset && !b.verset.includes(':')).map((b) => { const f = lireReference(b.verset); return <a class="mq-ligne" href={'#/' + cheminLire(f)}><Vignette image="f-bible" /><span><b>Lire le {ecrireReference(f)}</b><small>Ouvrir dans la Bible</small></span><Icone nom="chevron" taille={20} /></a>; })}
      {x.blocs.filter((b) => b.verset?.includes(':')).map((b) => <CarteCitation reference={b.verset} />)}
      <label class="jn-sante rt-sonner"><Icone nom="cloche" taille={26} /><span><b>Sonner à la fin de l'étape</b><small>L'écran reste alors allumé. {prets === false ? 'Connecte-toi un instant pour garder les textes de la Bible.' : prets ? 'Les textes sont gardés : tu peux mettre le mode avion.' : 'Je garde les textes de la Bible…'}</small></span>
        <input type="checkbox" checked={!!e.sonner} onChange={(v) => { modifierEnCours({ sonner: v.currentTarget.checked }); if (v.currentTarget.checked) cloche(); }} /></label>
      <section class="pj-bloc"><h2 class="mq-titre">Ma retraite</h2>
        <ol class="rt-liste">{etapes.map((y, i) => <li class={i < e.n ? 'rt-fait' : i === e.n ? 'rt-ici' : ''}><em>{i > e.n ? heure(quand[i]) : i === e.n ? 'Maintenant' : <Icone nom="verifie" taille={18} />}</em><b>{y.titre}</b><small>{enTemps(y.minutes)}</small></li>)}</ol></section>
      <div class="jn-boutons">{e.n > 0 && <button type="button" onClick={() => allerEtape(e.n - 1)}>Étape précédente</button>}{!derniere && <button type="button" onClick={() => confirm('Terminer ta retraite maintenant ? Tes notes sont gardées.') && allerEtape(etapes.length)}>Finir maintenant</button>}</div>
    </div>);
}

function Fin({ e }) {
  const d = e.decisions || ['', '', ''], notes = etapesDe(e.duree).filter((y) => e.notes?.[y.id]?.trim());
  return (
    <div class="page mq jn">
      <section class="jn-carte" style="margin-top:14px"><small>Ta retraite se termine</small><h2>Remercie Dieu</h2><p>Une retraite qui ne change rien à la vie ordinaire n'est qu'un beau souvenir.</p></section>
      <section class="pj-bloc"><h2 class="mq-titre">Trois choses à vivre dans les sept jours</h2>
        {[0, 1, 2].map((i) => <input class="jn-champ" type="text" maxLength={200} value={d[i]} aria-label={'Décision ' + (i + 1)} placeholder={['Ce que je commence…', 'Ce que j\'arrête…', 'À qui je parle…'][i]} onInput={(v) => modifierEnCours({ decisions: d.map((y, k) => (k === i ? v.currentTarget.value : y)) })} />)}
      </section>
      {notes.length > 0 && <section class="pj-bloc jn-fiche"><h2 class="mq-titre">Mes notes</h2>{notes.map((y) => <div class="carte"><h3>{y.titre}</h3><p style="white-space:pre-wrap">{e.notes[y.id]}</p></div>)}</section>}
      <div class="jn-boutons"><a class="jn-or" href="#/priere/retraite" onClick={() => { garderRetraite(); notifier('Ta retraite est gardée sur ce téléphone.'); }}>Garder ma retraite</a></div>
      <p class="ligne__desc" style="text-align:center">Tu peux laisser des lignes vides. Tout reste sur ton téléphone.</p>
    </div>);
}

export const FicheRetraite = ({ id }) => <div class="page mq jn"><div class="jn-fiche rt-fiche" style="margin-top:14px"><Blocs blocs={R.fiches[id]} /></div></div>;

export function ligneRetraite(r) {
  const q = rappelRetraite(r);
  if (!q) return null;
  const [sur, titre, l] = { enCours: ['Ma retraite', 'Continuer là où j\'en suis', '/maintenant'], aujourdhui: ['Aujourd\'hui, ta retraite avec Dieu', dureeDe(r.duree).titre, ''], demain: ['Demain, ta retraite avec Dieu', 'Préparer mes affaires et prévenir mes proches', '/preparer'] }[q];
  return { sur, titre, icone: 'retraite', lien: '#/priere/retraite' + l };
}
export function RappelRetraite() {
  const x = ligneRetraite(useSignal(retraite));
  return x ? <Ligne lien={x.lien.slice(2)} image="f-retraite" titre={x.sur} texte={x.titre} /> : null;
}

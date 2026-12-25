import { useEffect, useState } from 'preact/hooks';
import VERSETS from '../content/versets.json';
import { lireReference } from './bible/references.js';
import { useVoix, ecouter, pause, reprendreVoix, sauter, arreter } from './voix.js';

const T = {
  jour: <><circle cx="12" cy="13" r="4" /><path d="M12 4v2M4.5 7l1.5 1.4M19.5 7 18 8.4M3 20h18M3 13h2M19 13h2" /></>,
  parcours: <><path d="M6 20c0-5 12-3 12-8S6 9 6 4" /><circle cx="6" cy="4" r="1.6" fill="currentColor" /><circle cx="6" cy="20" r="1.6" fill="currentColor" /></>,
  secours: <><path d="M12 3 4.5 6v5.5c0 4.6 3.2 7.8 7.5 9.5 4.3-1.7 7.5-4.9 7.5-9.5V6z" /><path d="M12 8.5v6M9 11.5h6" /></>,
  carnet: <><path d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6zM6 3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2M9.5 8H15M9.5 12H15" /></>,
  bible: <><path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5z" /><path d="M12 6.5v13" /></>,
  livres: <><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></>,
  loupe: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>, coeur: <path d="M12 20S4 15 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3C20 15 12 20 12 20z" />,
  copier: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></>, partager: <><path d="M12 15V4M8 7.5 12 4l4 3.5" /><path d="M6 12v7h12v-7" /></>,
  image: <><rect x="4" y="5" width="16" height="14" rx="2" /><path d="m5 17 5-5 4 4 2-2 3 3" /></>, agrandir: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />, vague: <path d="M2 14c3 0 3-5 6-5s3 5 6 5 3-5 6-5M2 19c3 0 3-3 6-3s3 3 6 3 3-3 6-3" />, soin: <><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M12 8v8M8 12h8" /></>,
  plus: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
  retour: <path d="M19 12H5M12 19l-7-7 7-7" />, chevron: <path d="m9 6 6 6-6 6" />, fait: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  cadenas: <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  tel: <path d="M5 4h4l1.5 5-2.2 1.5a12 12 0 0 0 5.2 5.2L15 13.5 20 15v4a1.5 1.5 0 0 1-1.6 1.5C10.5 20 4 13.5 3.5 5.6A1.5 1.5 0 0 1 5 4z" />,
  lire: <path d="M7 4.5v15l12.5-7.5z" fill="currentColor" />, pause: <path d="M8 5v14M16 5v14" stroke-width="3.5" />, fermer: <path d="M6 6l12 12M18 6 6 18" />,
};
export const Icone = ({ n, t = 22 }) => <svg class="ic" viewBox="0 0 24 24" width={t} height={t} fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{T[n]}</svg>;

// Un titre finit toujours par un point.
export const pt = (t) => (/[.!?…»]$/.test(t.trim()) ? t.trim() : t.trim() + '.');
const insecables = (t) => t.replace(/« /g, '«\u00a0').replace(/ ([»:;!?%])/g, '\u00a0$1');

// Fenêtre du bas : le verset cité, en Louis Segond 1910.
let ouvrir = () => {};
export function Fenetre() {
  const [r, f] = useState(null); ouvrir = f;
  useEffect(() => { if (!r) return; const e = (x) => x.key === 'Escape' && f(null), h = () => f(null); addEventListener('keydown', e); addEventListener('hashchange', h); return () => { removeEventListener('keydown', e); removeEventListener('hashchange', h); }; }, [r]);
  if (!r) return null;
  return <div class="voile" onClick={() => f(null)}><section class="fenetre" role="dialog" aria-label={r} onClick={(e) => e.stopPropagation()}>
    <header><h2>{pt(r)}</h2><button aria-label="Fermer" onClick={() => f(null)}><Icone n="fermer" /></button></header>
    {VERSETS[r].map(([n, t]) => <p><sup>{n}</sup> {t}</p>)}<small>Louis Segond 1910</small><a class="bouton contour" href={((x) => `#/bible/lire/${x.code}/${x.c}/${x.v}`)(lireReference(r))}>Lire dans la Bible</a></section></div>;
}
const RE = /((?:Cantique des cantiques|(?:[1-3]\s?)?[A-ZÉÈ][a-zéèëêïîôûüç]+\.?)\s\d{1,3}:\d{1,3}(?:\s?[-–]\s?\d{1,3})?)/g;
const Refs = ({ x }) => insecables(x).split(RE).map((m, i) => { const k = m.replace(/\s/g, ' '); return i % 2 && VERSETS[k] ? <button class="ref" onClick={() => ouvrir(k)}>{m}</button> : m; });

// **gras** et références à toucher.
export const Texte = ({ x }) => x.split('**').map((m, i) => (i % 2 ? <b><Refs x={m} /></b> : <Refs x={m} />));

export function useTexte(charge, cle) {
  const [e, f] = useState({});
  useEffect(() => { let ok = true; f({}); charge(cle).then((d) => ok && f({ d }), () => ok && f({ ko: true })); return () => { ok = false; }; }, [cle]);
  return e;
}
export const Attente = ({ e }) => <main class="page"><p class="doux">{e.ko ? "Ce texte n'est pas encore sur ton téléphone. Connecte-toi une fois : il restera ensuite disponible sans réseau." : 'Chargement…'}</p></main>;

export function Ecoute({ id, blocs }) {
  const v = useVoix(), moi = v.id === id;
  useEffect(() => () => arreter(), [id]);
  return <div class={'ecoute' + (moi ? ' on' : '')}>
    {!moi ? <button class="ecoute-go" onClick={() => ecouter(id, blocs)}><Icone n="lire" /> Écouter</button> : <>
      <button aria-label="Paragraphe précédent" onClick={() => sauter(-1)}>‹</button>
      <button class="ecoute-go" onClick={() => (v.lecture ? pause() : reprendreVoix())}><Icone n={v.lecture ? 'pause' : 'lire'} /> {v.lecture ? 'Pause' : 'Reprendre'}</button>
      <button aria-label="Paragraphe suivant" onClick={() => sauter(1)}>›</button><button aria-label="Arrêter" onClick={arreter}><Icone n="fermer" t={18} /></button></>}
    {v.muet && moi && <p class="doux">La voix de ton téléphone ne répond pas. Installe une voix française dans les réglages de ton téléphone, puis réessaie.</p>}
  </div>;
}
// Marque le paragraphe que la voix est en train de lire.
export const useMarque = (id) => { const v = useVoix(); return (i) => ({ 'data-voix': i, class: v.id === id && v.i === i ? 'lu' : '' }); };

// Le soleil monte à mesure que les jours sont vécus.
export function Soleil({ faits }) {
  const y = 118 - (faits / 90) * 78, r = 30 + (faits / 90) * 10;
  return <svg class="soleil" viewBox="0 0 360 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#182534" /><stop offset=".6" stop-color="#3B3A4A" /><stop offset="1" stop-color={faits > 45 ? '#F2A154' : '#A85F45'} /></linearGradient><radialGradient id="lueur"><stop offset="0" stop-color="#F9C78B" stop-opacity=".75" /><stop offset="1" stop-color="#F9C78B" stop-opacity="0" /></radialGradient></defs>
    <rect width="360" height="150" fill="url(#ciel)" /><circle cx="262" cy={y} r={r * 2.7} fill="url(#lueur)" /><circle cx="262" cy={y} r={r} fill="#F9B975" />
    <path d="M0 122c60-22 110-14 170-6s120-16 190-4v38H0z" fill="#101A25" /><g fill="#101A25"><circle cx="262" cy="88" r="5.5" /><path d="M262 95c-5 0-8 3.5-8 8v16h16v-16c0-4.5-3-8-8-8z" /></g></svg>;
}

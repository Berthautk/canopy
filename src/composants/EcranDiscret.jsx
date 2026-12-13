import { useEffect, useState } from 'preact/hooks';
import { Icone } from './Icone.jsx';
import { discret, couvert, cacherMaintenant, montrerApplication } from '../donnees/discret.js';
import { useSignal } from '../outils/signal.js';

// Une vraie petite calculatrice. Le code secret suivi de « = » rouvre l'application.
const TOUCHES = ['C', '±', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', '.', '⌫', '='];
const calcul = (a, op, b) => (op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : op === '÷' ? (b === 0 ? NaN : a / b) : b);
const formater = (n) => { if (!isFinite(n)) return 'Erreur'; const s = String(Math.round(n * 1e9) / 1e9); return s.length > 12 ? n.toExponential(5) : s; };

export function EcranDiscret() {
  const cache = useSignal(couvert), reg = useSignal(discret);
  const [aff, setAff] = useState('0'), [acc, setAcc] = useState(null), [op, setOp] = useState(null), [neuf, setNeuf] = useState(true);
  useEffect(() => {
    if (!cache) return;
    const titre = document.title; document.title = 'Calculatrice';
    setAff('0'); setAcc(null); setOp(null); setNeuf(true);
    return () => { document.title = titre; };
  }, [cache]);
  if (!cache) return null;
  const touche = (t) => {
    if (/\d/.test(t)) { setAff(neuf || aff === '0' ? t : (aff + t).slice(0, 12)); setNeuf(false); }
    else if (t === '.') { if (neuf) { setAff('0.'); setNeuf(false); } else if (!aff.includes('.')) setAff(aff + '.'); }
    else if (t === 'C') { setAff('0'); setAcc(null); setOp(null); setNeuf(true); }
    else if (t === '⌫') { setAff(aff.length > 1 && !neuf ? aff.slice(0, -1) : '0'); }
    else if (t === '±') setAff(aff.startsWith('-') ? aff.slice(1) : aff === '0' ? aff : '-' + aff);
    else if (t === '%') setAff(formater(parseFloat(aff) / 100));
    else if (t === '=') {
      // Le code secret ouvre l'application ; sinon, c'est un vrai calcul.
      if (!op && aff === reg.code) { montrerApplication(); return; }
      if (op && acc !== null) { setAff(formater(calcul(acc, op, parseFloat(aff)))); setAcc(null); setOp(null); setNeuf(true); }
    } else {
      const v = parseFloat(aff);
      const r = op && acc !== null && !neuf ? calcul(acc, op, v) : v;
      setAcc(r); setAff(formater(r)); setOp(t); setNeuf(true);
    }
  };
  return (
    <div class="calc" role="application" aria-label="Calculatrice">
      <div class="calc__ecran" aria-live="polite">{aff}</div>
      <div class="calc__touches">{TOUCHES.map((t) => (
        <button type="button" class={'calc__t' + (/[÷×−+=]/.test(t) ? ' calc__t--op' : /[C±%⌫]/.test(t) ? ' calc__t--haut' : '') + (t === '0' ? '' : '')} onClick={() => touche(t)}>{t}</button>))}</div>
    </div>
  );
}

// Petit bouton toujours à portée de pouce : un toucher, et l'écran se couvre.
export function BoutonDiscret() {
  const reg = useSignal(discret), cache = useSignal(couvert);
  if (!reg.actif || !reg.code || cache) return null;
  return <button type="button" class="discret-bouton" aria-label="Cacher l'application" title="Cacher l'application" onClick={cacherMaintenant}><Icone nom="oeil" taille={20} /></button>;
}

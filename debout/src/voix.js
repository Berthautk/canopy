// Lecture à voix haute avec la voix du téléphone, paragraphe par paragraphe.
import { useEffect, useState } from 'preact/hooks';
const S = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;
let v = { id: null, i: 0, lecture: false, muet: !S }, blocs = [], apres = null, tour = 0, veille = null; const ab = new Set();
const maj = (c) => { v = { ...v, ...c }; ab.forEach((f) => f(v)); };
export const useVoix = () => { const [x, f] = useState(v); useEffect(() => { f(v); ab.add(f); return () => ab.delete(f); }, []); return x; };
const dire = (t) => t.replace(/(\d+):(\d+)(?:\s?[-–]\s?(\d+))?/g, (_, c, a, b) => `${c}, verset ${a}${b ? ' à ' + b : ''}`).replace(/[«»*_]/g, '').replace(/\s[—–]\s/g, ', ').trim();
const phrases = (t) => { const l = []; for (const p of (t.match(/[^.!?;:]+[.!?;:]*/g) || [t])) { let s = p.trim(); while (s.length > 200) { const k = s.lastIndexOf(' ', 190); l.push(s.slice(0, k > 60 ? k : 190)); s = s.slice(k > 60 ? k : 190).trim(); } if (s) l.push(s); } return l; };
const garder = async (on) => { try { if (on) veille ||= await navigator.wakeLock?.request('screen'); else { await veille?.release(); veille = null; } } catch { veille = null; } };
function lireBloc(i, t) {
  if (t !== tour) return;
  if (i >= blocs.length) { const f = apres; arreter(); f?.(); return; }
  maj({ i, lecture: true });
  document.querySelector(`[data-voix="${i}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  const l = phrases(dire(blocs[i])); let k = 0;
  const suite = () => {
    if (t !== tour) return;
    if (k >= l.length) { setTimeout(() => lireBloc(i + 1, t), 350); return; }
    const u = new SpeechSynthesisUtterance(l[k++]); u.lang = 'fr-FR'; const f = S.getVoices().find((x) => /^fr/i.test(x.lang)); if (f) u.voice = f;
    let parti = false; const g = setTimeout(() => { if (!parti && t === tour) { tour++; S.cancel(); garder(false); maj({ lecture: false, muet: true }); } }, 9000);
    u.onstart = () => { parti = true; clearTimeout(g); }; u.onend = () => { clearTimeout(g); suite(); };
    u.onerror = (e) => { clearTimeout(g); if (t !== tour || /interrupted|canceled/.test(e.error)) return; tour++; garder(false); maj({ lecture: false, muet: true }); };
    S.speak(u);
  };
  suite();
}
export function ecouter(id, l, i = 0, fin = null) { if (!S) { maj({ muet: true }); return; } S.cancel(); tour++; blocs = l; apres = fin; maj({ id, muet: false }); garder(true); lireBloc(i, tour); }
export function pause() { tour++; S?.cancel(); garder(false); maj({ lecture: false }); }
export function reprendreVoix() { ecouter(v.id, blocs, v.i, apres); }
export function sauter(s) { ecouter(v.id, blocs, Math.max(0, Math.min(blocs.length - 1, v.i + s)), apres); }
export function arreter(seul) { if (typeof seul === 'string' && v.id !== seul) return; tour++; apres = null; S?.cancel(); garder(false); maj({ id: null, i: 0, lecture: false }); }

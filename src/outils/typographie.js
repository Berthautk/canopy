// Typographie française dans toute l'application : « » : ; ! ? ne se retrouvent jamais seuls
// en début ou en fin de ligne. On remplace l'espace ordinaire voisin par une espace insécable,
// directement dans le texte affiché (les textes viennent de nombreux écrans et contenus).
import { enPoint } from '../bible/references.js';

const RE = /« | [»:;!?]|\d:\d/;
const corriger0 = (t) => t.replace(/« /g, '« ').replace(/ ([»:;!?])/g, ' $1');

// Un texte qui suit un lien vers un verset (« Jean 3.16 » ; 4:5) continue la même référence.
const corriger = (n) => { const t = n.data, u = corriger0(/\d:\d/.test(t) ? enPoint(t, !!n.previousSibling?.matches?.('.ref-inline:not(.ref-source)')) : t); if (u !== t) n.data = u; };

function traiter(n) {
  if (n.nodeType === 3) { if (RE.test(n.data)) corriger(n); return; }
  if (n.nodeType !== 1 || n.nodeName === 'SCRIPT' || n.nodeName === 'STYLE' || n.nodeName === 'TEXTAREA' || n.isContentEditable) return;
  const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
  for (let t = w.nextNode(); t; t = w.nextNode()) if (RE.test(t.data) && t.parentNode?.nodeName !== 'TEXTAREA') corriger(t);
}

export function typographieFrancaise(racine) {
  if (!racine || typeof MutationObserver === 'undefined') return;
  traiter(racine);
  new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === 'characterData') traiter(m.target);
      else m.addedNodes.forEach(traiter);
    }
  }).observe(racine, { childList: true, subtree: true, characterData: true });
}

// « Tu vas apprendre : comprendre… ; savoir… » : les objectifs commencent par un verbe à l'infinitif,
// qu'on écrit en minuscule au milieu de la phrase (les noms propres gardent leur majuscule).
export function listeObjectifs(objectifs, n = 3) {
  return objectifs.slice(0, n).map((o) => {
    const t = o.replace(/[.;]\s*$/, '');
    return /^[A-ZÀ-Ý][a-zà-ÿ]+(er|ir|re|oir)\b/.test(t) && !/^(Pierre|Esther|Lazare)\b/.test(t) ? t[0].toLowerCase() + t.slice(1) : t;
  }).join(' ; ');
}

// À l'écran, un titre ne finit jamais par un point (« ? », « ! » et « … » restent). Les textes d'origine ne changent pas : la voix garde le point, pour marquer l'arrêt.
// « es-tu » ne se coupe pas au trait d'union : un signe invisible (U+2060) tient les deux mots ensemble.
export const sansPoint = (t) => (typeof t === 'string' ? t.replace(/([^.…])\s*\.\s*$/, '$1').replace(/-(?=(?:t-)?(?:tu|vous|nous|il|elle|on|ils|elles|je|ce|moi|toi|le|la|les|lui|leur|en|y)(?![\wà-ÿ-]))/gi, '-\u2060') : t);

// Un verset cité seul peut commencer ou finir au milieu d'une phrase : les points de suspension le montrent. Aucun mot n'est changé.
export const citer = (t) => {
  const x = String(t || '').trim();
  return (/^[a-zà-öø-ÿœæ]/.test(x) ? '… ' : '') + (/[.!?…»”"’]$/.test(x) ? x : x.replace(/\s*[,;:]$/, '') + '…');
};

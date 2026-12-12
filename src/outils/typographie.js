// Typographie française dans toute l'application : « » : ; ! ? ne se retrouvent jamais seuls
// en début ou en fin de ligne. On remplace l'espace ordinaire voisin par une espace insécable,
// directement dans le texte affiché (les textes viennent de nombreux écrans et contenus).
const RE = /« | [»:;!?]/;
const corriger = (t) => t.replace(/« /g, '« ').replace(/ ([»:;!?])/g, ' $1');

function traiter(n) {
  if (n.nodeType === 3) { if (RE.test(n.data)) n.data = corriger(n.data); return; }
  if (n.nodeType !== 1 || n.nodeName === 'SCRIPT' || n.nodeName === 'STYLE' || n.nodeName === 'TEXTAREA' || n.isContentEditable) return;
  const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
  for (let t = w.nextNode(); t; t = w.nextNode()) if (RE.test(t.data) && t.parentNode?.nodeName !== 'TEXTAREA') t.data = corriger(t.data);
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

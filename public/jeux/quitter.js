// La croix « Quitter », en haut à droite, toujours visible dans tous les jeux : on entre, on sort quand on veut.
// Au menu, elle ferme tout de suite. En pleine partie, elle met le jeu en pause et demande d'abord.
(() => {
  const st = document.createElement('style');
  st.textContent = `#croix{position:fixed;z-index:85;top:max(12px,env(safe-area-inset-top));right:max(10px,env(safe-area-inset-right));width:44px;height:44px;min-height:44px;padding:0;border:0;border-radius:50%;display:grid;place-items:center;background:rgba(10,44,134,.72);color:#fff;cursor:pointer}
#croix:focus-visible,#feuille button:focus-visible{outline:3px solid #fff;outline-offset:3px}
/* place réservée à la croix dans les barres du haut */.v .h,.ma>.h{padding-right:46px}#hud{padding-right:64px!important}
#feuille{position:fixed;inset:0;z-index:95;display:grid;place-items:center;padding:20px;background:rgba(8,12,26,.72)}
#feuille div{width:min(340px,100%);display:grid;gap:12px;padding:24px 20px;border-radius:22px;background:#0A2C86;color:#fff;text-align:center;font:500 16px/1.45 Poppins,system-ui,sans-serif}
#feuille h2{margin:0;font:700 24px/1.25 'Playfair Display',Georgia,serif;color:#fff}#feuille p{margin:0 0 4px}
#feuille button{min-height:52px;border-radius:26px;border:0;font:700 16px Poppins,system-ui,sans-serif;cursor:pointer;background:#FFBE1A;color:#0A1F5C}#feuille button+button{background:none;color:#fff;box-shadow:inset 0 0 0 2px rgba(255,255,255,.55)}`;
  document.head.append(st);
  const x = document.createElement('button'); x.id = 'croix'; x.type = 'button'; x.setAttribute('aria-label', 'Quitter le jeu');
  x.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
  document.body.append(x);
  const partir = () => { try { speechSynthesis.cancel(); } catch { /* pas de voix */ } location.replace(window.J_RETOUR || '/#/jouer'); };
  // au menu, le bouton « Quitter » du jeu est affiché : aucune partie n'est en cours
  const auMenu = () => [...document.querySelectorAll('#sortir,[data-a="quitter"]')].some((e) => e.getClientRects().length);
  const pause = (o) => { if (o) Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); else delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); };
  let f = null; const fermer = () => { if (!f) return; f.remove(); f = null; pause(false); x.focus(); };
  x.addEventListener('click', (e) => {
    e.stopPropagation(); if (f) return; if (auMenu()) return partir();
    pause(true); f = document.createElement('div'); f.id = 'feuille'; f.setAttribute('role', 'dialog'); f.setAttribute('aria-modal', 'true'); f.setAttribute('aria-label', 'Quitter le jeu ?');
    f.innerHTML = '<div><h2>Quitter le jeu ?</h2><p>La partie en cours s\'arrêtera ici.</p><button type="button">Continuer à jouer</button><button type="button">Quitter le jeu</button></div>';
    document.body.append(f); const [a, b] = f.querySelectorAll('button'); a.onclick = fermer; b.onclick = partir; f.onclick = (g) => { g.stopPropagation(); if (g.target === f) fermer(); }; a.focus();
  });
  for (const t of ['pointerdown', 'touchstart', 'mousedown']) x.addEventListener(t, (e) => e.stopPropagation());
  addEventListener('keydown', (e) => { if (!f) return; if (e.key === 'Escape') fermer(); e.stopPropagation(); }, true);
})();

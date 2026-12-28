// Au toucher d'un bouton ou d'une carte : une onde claire part du doigt, en 150 ms (l'enfoncement, lui, est dans base.css).
// Pendant la prière et la lecture, l'écran reste calme : aucune onde.
export const CALME = '.prier-plein, .priere-guidee, .lecture, .lecture-islam, .lecteur, .cp-seance';
const CIBLE = 'button, a.carte, a.tuile, .bouton, summary.carte, [role="button"], a[class]';

export function ondeAuToucher() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  addEventListener('pointerdown', (e) => {
    const el = e.button ? null : e.target.closest?.(CIBLE);
    if (!el || el.disabled || el.closest(CALME)) return;
    const r = el.getBoundingClientRect();
    if (r.width < 40 || r.height < 30 || r.height > innerHeight * .7) return;
    const cadre = document.createElement('div'), onde = document.createElement('i');
    const x = e.clientX - r.left, y = e.clientY - r.top, d = 2 * Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y));
    cadre.className = 'onde'; cadre.setAttribute('aria-hidden', 'true');
    cadre.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(el).borderRadius}`;
    onde.style.cssText = `left:${x - d / 2}px;top:${y - d / 2}px;width:${d}px;height:${d}px`;
    cadre.appendChild(onde); document.body.appendChild(cadre);
    const retirer = () => cadre.remove();
    setTimeout(retirer, 260);
    addEventListener('pointercancel', retirer, { once: true });   // le doigt fait défiler la page : pas d'onde
  }, { passive: true });
}

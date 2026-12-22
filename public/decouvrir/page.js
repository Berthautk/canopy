// Page de présentation : partage du lien et apparition douce des blocs. Sans ce fichier, la page reste lisible.
const url = location.origin + '/decouvrir/', texte = 'Découvre Yeshaya : prière, Bible et enseignements, gratuit et sans compte.';
document.querySelectorAll('[data-partager]').forEach((b) => b.addEventListener('click', async () => {
  if (navigator.share) { try { await navigator.share({ title: 'Yeshaya', text: texte, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); const a = document.querySelector('.avis'); a.hidden = false; setTimeout(() => { a.hidden = true; }, 2200); }
  catch { open('https://wa.me/?text=' + encodeURIComponent(texte + '\n' + url), '_blank', 'noopener'); }
}));
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('anime');
  const o = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { x.target.classList.replace('vu-pas', 'vu'); o.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('main section:not(.hero) h2, .pas li, .lignes li, .tel, .photo').forEach((e) => { e.classList.add('vu-pas'); o.observe(e); });
}

// « J'ai prié » ou jour terminé : la flamme du logo visible à l'écran monte et bouge pendant une seconde, avec une petite vibration.
// Même mouvement que l'ouverture (index.html), sur le tracé officiel du logo : rien n'est redessiné.
const lim = (x) => Math.max(0, Math.min(1, x));
const elan = (x) => { x = lim(x) - 1; return 1 + 2.2 * x * x * x + 1.2 * x * x; };
const X = 316.2, DUREE = 1.1;

function onduler(morceaux, t, g, force) {
  return morceaux.map((m, i) => {
    if (i % 2 === 0) return m;
    let [x, y] = m.split(' ').map(Number);
    const h = lim((300 - y) / 267), k = h * h * force;
    x += k * (11 * Math.sin(t * 7 - y * .022) + 5 * Math.sin(t * 12.5 - y * .04)) + h * force * 2.5 * Math.sin(t * 9 + x * .05);
    y -= k * (8 * Math.sin(t * 8.3) + 5 * Math.sin(t * 13.7 + x * .03));
    return (X + (x - X) * (.45 + .55 * g)).toFixed(1) + ' ' + (300 + (y - 300) * g).toFixed(1);
  }).join('');
}

// Le logo réellement visible : celui de l'écran posé au-dessus des autres.
function logoVisible() {
  return [...document.querySelectorAll('svg[data-flamme], img[src*="yeshaya-symbole"]')].reverse().find((im) => {
    const r = im.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (!r.width || y < 0 || y > innerHeight) return false;
    const e = document.elementFromPoint(x, y);
    return e && (e === im || e.contains(im) || im.parentElement.contains(e));
  });
}

let derniere = 0;
export function flammeVive() {
  const n = Date.now();
  if (n - derniere < 1500) return;   // une prière qui termine aussi le jour : une seule fois
  derniere = n;
  try { navigator.vibrate?.(35); } catch { /* téléphone sans vibration */ }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  setTimeout(jouer, 250);            // le temps que l'écran de fin s'affiche
}

async function jouer() {
  let svg, img;
  try {
    img = logoVisible();
    if (!img) return;
    if (img.tagName !== 'IMG') return bouger(img);
    const doc = new DOMParser().parseFromString(await (await fetch(img.getAttribute('src'))).text(), 'image/svg+xml');
    svg = document.importNode(doc.documentElement, true);
    const chemin = svg.querySelector('path'), morceaux = chemin.getAttribute('d').split(/(-?[\d.]+ -?[\d.]+)/), r = img.getBoundingClientRect();
    svg.setAttribute('class', 'flamme-vive'); svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    document.body.appendChild(svg);
    img.style.visibility = 'hidden';
    const fin = () => { svg.remove(); img.style.visibility = ''; };
    setTimeout(fin, DUREE * 1000 + 400);   // toujours remis en place, même si l'écran change
    let t0;
    requestAnimationFrame(function image(n) {
      t0 ??= n; const t = (n - t0) / 1000;
      if (t >= DUREE || !img.isConnected) return fin();
      chemin.setAttribute('d', onduler(morceaux, t, Math.max(.05, elan(t / .5)), lim((DUREE - t) / .3)));
      requestAnimationFrame(image);
    });
  } catch { svg?.remove(); if (img) img.style.visibility = ''; }
}

// La flamme de l'accueil est déjà un dessin de la page : elle bouge sur place, puis reprend sa forme exacte.
function bouger(svg) {
  const feu = svg.querySelector('[data-feu]'); if (!feu) return;
  const d = feu.getAttribute('d'), morceaux = d.split(/(-?[\d.]+ -?[\d.]+)/);
  let t0;
  requestAnimationFrame(function image(n) {
    t0 ??= n; const t = (n - t0) / 1000;
    if (t >= DUREE || !feu.isConnected) { feu.setAttribute('d', d); return; }
    feu.setAttribute('d', onduler(morceaux, t, 1, lim(t / .2) * lim((DUREE - t) / .3)));
    requestAnimationFrame(image);
  });
}

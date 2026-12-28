import { enPoint } from '../bible/references.js';

// Partage : Web Share API, sinon WhatsApp (wa.me), sinon copie.
export function lienApp(chemin) { return `${location.origin}/#/${chemin}`; }

export async function partager({ titre, texte, chemin }) {
  titre = enPoint(titre); texte = enPoint(texte);   // « Jean 3.16 », comme à l'écran
  const url = chemin ? lienApp(chemin) : undefined;
  if (navigator.share) {
    try { await navigator.share({ title: titre, text: texte, url }); return 'partage'; }
    catch (e) { if (e?.name === 'AbortError') return 'annule'; }
  }
  open(`https://wa.me/?text=${encodeURIComponent(texte + (url ? '\n' + url : ''))}`, '_blank', 'noopener');
  return 'whatsapp';
}

export async function copier(texte) {
  texte = enPoint(texte);
  try { await navigator.clipboard.writeText(texte); return true; }
  catch {
    const t = document.createElement('textarea'); t.value = texte; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); return ok;
  }
}

// Image d'un verset, en hauteur (statuts et groupes WhatsApp) : une vraie photo, un voile prune léger derrière le texte seulement, le verset, la référence dorée, « YESHAYA » en bas.
export async function imageVerset({ texte, reference, photo: [fond, cadre] }) {
  const L = 1080, H = 1350, c = document.createElement('canvas'); c.width = L; c.height = H;
  const x = c.getContext('2d'), coul = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();   // les couleurs viennent de styles/couleurs.css
  x.fillStyle = coul('--principal'); x.fillRect(0, 0, L, H);
  try { const im = new Image(); im.src = fond; await im.decode(); const r = Math.max(L / im.width, H / im.height), [px, py] = cadre.split(' ').map((n) => parseFloat(n) / 100); x.imageSmoothingQuality = 'high'; x.drawImage(im, (L - im.width * r) * px, (H - im.height * r) * py, im.width * r, im.height * r); } catch { /* sans la photo : le fond prune */ }
  await Promise.all(['500 60px Literata', '800 44px Figtree Variable'].map((f) => document.fonts?.load(f).catch(() => {})));
  // Le texte descend de taille jusqu'à tenir entier : rien n'est jamais coupé.
  const phrase = ('« ' + texte + ' »').replace(/« /g, '«\u00a0').replace(/ ([»:;!?])/g, '\u00a0$1').split(' '); let t = 76, lignes = [];
  const couper = () => { x.font = `500 ${t}px Literata, Georgia, serif`; lignes = []; let l = ''; for (const m of phrase) { const n = l ? l + ' ' + m : m; if (l && x.measureText(n).width > L - 150) { lignes.push(l); l = m; } else l = n; } lignes.push(l); return lignes.length * t * 1.42; };
  while (couper() > 930 && t > 22) t -= 2;
  const pas = t * 1.42, h = lignes.length * pas, y = Math.max(110, Math.min(230, (H - 330 - h) / 2)), bas = y + h + 100;
  const v = x.createLinearGradient(0, 0, 0, Math.min(H, bas + 130)), voile = coul('--voile-photo-rgb'), a = (o) => `rgba(${voile}, ${o})`;
  v.addColorStop(0, a(.5)); v.addColorStop(.12, a(.62)); v.addColorStop(.8, a(.58)); v.addColorStop(1, a(0)); x.fillStyle = v; x.fillRect(0, 0, L, Math.min(H, bas + 130));
  const pied = x.createLinearGradient(0, H - 150, 0, H); pied.addColorStop(0, a(0)); pied.addColorStop(1, a(.75)); x.fillStyle = pied; x.fillRect(0, H - 150, L, 150);
  x.textAlign = 'center'; x.shadowColor = a(.7); x.shadowBlur = 14; x.shadowOffsetY = 3; x.fillStyle = coul('--blanc');
  lignes.forEach((l, i) => x.fillText(l, L / 2, y + t + i * pas));
  x.font = '800 46px "Figtree Variable", Figtree, sans-serif'; x.fillStyle = coul('--or-sur-prune'); x.fillText(enPoint(reference), L / 2, y + h + 74);
  x.font = '700 34px "Figtree Variable", Figtree, sans-serif'; x.fillStyle = coul('--blanc'); try { x.letterSpacing = '10px'; } catch { /* ancien navigateur */ } x.fillText('YESHAYA', L / 2 + 5, H - 42);
  return new Promise((ok) => c.toBlob(ok, 'image/jpeg', .92));
}
const fichier = (blob) => new File([blob], 'verset-yeshaya.jpg', { type: 'image/jpeg' });
export const peutPartagerImage = (blob) => { try { return !!navigator.canShare?.({ files: [fichier(blob)] }); } catch { return false; } };
// Le téléphone ne sait pas partager un fichier : l'image est enregistrée.
export function enregistrerImage(blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'verset-yeshaya.jpg'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return 'enregistre'; }
export async function envoyerImage(blob, titre) {
  try { await navigator.share({ files: [fichier(blob)], title: enPoint(titre) }); return 'partage'; }
  catch (e) { return e?.name === 'AbortError' ? 'annule' : enregistrerImage(blob); }
}

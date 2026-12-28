// Partager Yeshaya : la vidéo de 30 secondes, le lien et le message qui les accompagne.
export const LIEN = 'https://yeshaya.pages.dev/decouvrir';   // la page qui joue la vidéo, puis ouvre l'application
// Le message de Yeshaya : l'Éternel sauve (Ésaïe 45.22, mot pour mot dans public/bible/23-ISA.json).
export const MESSAGE = [
  'L\'Éternel sauve.',
  '« Tournez-vous vers moi, et vous serez sauvés,\nVous tous qui êtes aux extrémités de la terre ! »\nÉsaïe 45.22',
  'Jésus est venu pour te sauver. Découvre-le dans Yeshaya.',
  'Pour prier, lire la Bible et affermir les nouveaux convertis. Gratuit, sans publicité et sans compte.',
].join('\n\n');
// ?v= : à augmenter quand la vidéo ou la carte change, sinon les téléphones gardent l'ancienne une semaine.
export const VIDEO = '/partage/yeshaya.mp4?v=8', POIDS = '2 Mo';
let video = null;
// La vidéo est chargée en entier, seulement à la demande : l'hébergement ne sait pas l'envoyer par morceaux, et l'iPhone l'exige.
export async function chargerVideo() {
  if (video) return video;
  const r = await fetch(VIDEO);
  if (!r.ok || (r.headers.get('content-type') || '').includes('text/html')) throw new Error('video');
  const b = await r.blob();
  return (video = new File([b], 'yeshaya.mp4', { type: 'video/mp4' }));
}
export const videoPrete = () => video;
export async function envoyerVideo(f) {
  const d = { files: [f], text: MESSAGE + '\n' + LIEN };
  if (navigator.canShare?.(d)) {
    try { await navigator.share(d); return 'partage'; }
    catch (e) { if (e?.name === 'AbortError') return 'annule'; if (e?.name === 'NotAllowedError') return 'retoucher'; }
  }
  const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = 'yeshaya.mp4'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  return 'enregistre';
}
export async function envoyerLien() {
  if (navigator.share) { try { await navigator.share({ title: 'Yeshaya', text: MESSAGE, url: LIEN }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
  open('https://wa.me/?text=' + encodeURIComponent(MESSAGE + '\n' + LIEN), '_blank', 'noopener');
}

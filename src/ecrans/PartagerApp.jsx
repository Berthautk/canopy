import { useEffect, useState } from 'preact/hooks';
import { Icone } from '../composants/Icone.jsx';
import { copier } from '../outils/partage.js';
import { LIEN, MESSAGE, POIDS, chargerVideo, videoPrete, envoyerVideo, envoyerLien } from '../donnees/partageApp.js';

// Partager Yeshaya : voir la vidéo, l'envoyer, ou envoyer seulement le lien.
export function PartagerApp() {
  const [src, setSrc] = useState(''), [etat, setEtat] = useState(videoPrete() ? 'prete' : ''), [mot, setMot] = useState('');
  useEffect(() => () => { if (src) URL.revokeObjectURL(src); }, [src]);
  const charger = async () => {
    setMot(''); if (!videoPrete()) setEtat('charge');
    try { const f = await chargerVideo(); setEtat('prete'); return f; }
    catch { setEtat(''); setMot('La vidéo n\'a pas pu se charger. Vérifie ta connexion, ou envoie seulement le lien.'); return null; }
  };
  const voir = async () => { const f = await charger(); if (f) setSrc(URL.createObjectURL(f)); };
  const envoyer = async () => {
    const f = await charger(); if (!f) return;
    // Après un long chargement, le téléphone demande un nouveau toucher avant d'ouvrir le partage.
    if (navigator.userActivation && !navigator.userActivation.isActive) { setMot('La vidéo est prête. Touche encore « Envoyer la vidéo ».'); return; }
    const r = await envoyerVideo(f);
    if (r === 'retoucher') setMot('La vidéo est prête. Touche encore « Envoyer la vidéo ».');
    if (r === 'enregistre') { const c = await copier(MESSAGE + '\n' + LIEN); setMot('La vidéo est enregistrée sur ton appareil. Joins-la dans WhatsApp ou Facebook' + (c ? ', puis colle le message : il est déjà copié.' : '.')); }
  };
  return (
    <div class="page pa">
      <h1>Fais connaître Yeshaya</h1>
      <p class="pa-intro">Une vidéo de 30 secondes pour inviter un ami, un nouveau converti, ta famille ou ton groupe.</p>
      <div class="pa-video">
        {src ? <video src={src} controls autoplay playsinline poster="/partage/apercu.jpg?v=2" />
          : <button type="button" onClick={voir} disabled={etat === 'charge'} aria-label={'Voir la vidéo, ' + POIDS}>
            <img src="/partage/apercu.jpg?v=2" alt="" width="720" height="1280" /><i aria-hidden="true"><Icone nom="lecture" taille={34} /></i></button>}
      </div>
      <div class="pa-actions">
        <button type="button" class="bouton bouton--or" onClick={envoyer} disabled={etat === 'charge'}><Icone nom="partager" taille={22} />{etat === 'charge' ? 'Je prépare la vidéo…' : 'Envoyer la vidéo'}</button>
        <small>{etat === 'prete' ? 'Avec le message et le lien' : `${POIDS} à télécharger, une seule fois`}</small>
        <button type="button" class="bouton bouton--contour" onClick={envoyerLien}><Icone nom="partager" taille={20} />Envoyer seulement le lien</button>
        <button type="button" class="lien-texte" onClick={async () => setMot(await copier(MESSAGE + '\n' + LIEN) ? 'Le message et le lien sont copiés. Colle-les où tu veux.' : 'Copie ce lien : ' + LIEN)}>Copier le message et le lien</button>
        <p class="pa-mot" role="status">{mot}</p>
      </div>
      <section class="carte pa-apercu" aria-label="Ce que la personne reçoit">
        <h2>Ce que la personne reçoit avec le lien</h2>
        <div><img src="/partage/carte.jpg?v=2" alt="Yeshaya : fais un pas avec Jésus aujourd'hui" width="1200" height="630" loading="lazy" /><p>{MESSAGE}</p></div>
      </section>
    </div>
  );
}

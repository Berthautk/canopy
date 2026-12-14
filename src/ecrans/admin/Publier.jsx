import { useEffect, useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { PublicationCarte } from '../Publications.jsx';
import { urlMedia, miniatureYouTube, chargerPublications } from '../../donnees/publications.js';

// Espace admin › Publier : témoignages et annonces (vidéo YouTube, audio, photos, texte).
// Repris de Vainqueur et DCCI : lien YouTube → miniature, photo réduite sur le téléphone, brouillon par défaut,
// aperçu avant publication, saisie gardée sur le téléphone, suppression avec confirmation.

// Dates de l'accueil : le champ du téléphone parle en heure locale, le serveur en heure universelle.
const enLocal = (iso) => { if (!iso) return ''; if (iso.length === 10) return iso + 'T23:59'; const d = new Date(iso); if (isNaN(d)) return ''; const z = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`; };
const enIso = (loc) => { if (!loc) return ''; const d = new Date(loc); return isNaN(d) ? '' : d.toISOString(); };
const VIDE = { genre: 'temoignage', titre: '', sous_titre: '', texte: '', video: '', audio: '', images: [], lien: '', lien_texte: '', fin: '', debut: '' };
const CLE_SAISIE = 'yeshaya:admin-saisie';
const TYPES_PAR_EXTENSION = { mp3: 'audio/mpeg', m4a: 'audio/mp4', mp4: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', opus: 'audio/ogg', oga: 'audio/ogg', wav: 'audio/wav', webm: 'audio/webm' };
const mo = (o) => (o / 1048576).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' Mo';

// Même lecture des liens YouTube que le serveur (youtu.be, watch?v=, shorts, live, embed…).
export function idYouTube(v) {
  const s = String(v || '').trim(); if (!s) return '';
  if (/^[\w-]{11}$/.test(s)) return s;
  let u; try { u = new URL(s.startsWith('http') ? s : 'https://' + s); } catch { return null; }
  if (!/^((www|m|music)\.)?youtube\.com$|^youtu\.be$|^(www\.)?youtube-nocookie\.com$/.test(u.hostname.toLowerCase())) return null;
  let id = u.hostname === 'youtu.be' ? u.pathname.slice(1).split('/')[0] : u.searchParams.get('v') || (u.pathname.match(/^\/(?:shorts|embed|live|v)\/([\w-]{11})/) || [])[1];
  return /^[\w-]{11}$/.test(id || '') ? id : null;
}

// Photo réduite dans le téléphone avant l'envoi : 1280 px au plus, JPEG, moins de 300 Ko (comme DCCI).
async function reduire(fichier) {
  const bmp = await createImageBitmap(fichier);
  let echelle = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  for (let essai = 0; essai < 6; essai++) {
    const l = Math.round(bmp.width * echelle), h = Math.round(bmp.height * echelle);
    const c = document.createElement('canvas'); c.width = l; c.height = h;
    c.getContext('2d').drawImage(bmp, 0, 0, l, h);
    for (const q of [0.8, 0.7, 0.6]) {
      const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', q));
      if (b && b.size < 300 * 1024) return b;
    }
    echelle *= 0.8;
  }
  throw new Error('Photo impossible à réduire.');
}

// Envoi en morceaux (512 Ko) : réessaie chaque morceau 3 fois, pour les réseaux qui coupent.
async function envoyerFichier(blob, type, mdp, progres) {
  const ent = { authorization: 'Bearer ' + mdp };
  const r = await fetch(`/api/media?type=${encodeURIComponent(type)}&taille=${blob.size}`, { method: 'POST', headers: ent });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.ok) throw new Error(d.erreur || 'Envoi refusé (' + r.status + ').');
  const n = Math.ceil(blob.size / d.morceau);
  for (let i = 0; i < n; i++) {
    const morceau = blob.slice(i * d.morceau, Math.min(blob.size, (i + 1) * d.morceau));
    let ok = false, erreur = '';
    for (let essai = 0; essai < 3 && !ok; essai++) {
      let statut = 0;
      try {
        const x = await fetch(`/api/media?id=${d.id}&n=${i}`, { method: 'PUT', headers: { ...ent, 'content-type': 'application/octet-stream' }, body: morceau });
        const y = await x.json().catch(() => ({}));
        statut = x.status; ok = x.ok && y.ok; erreur = y.erreur || '';
      } catch { erreur = ''; }
      if (ok) break;
      if (statut === 401 || statut === 404 || statut === 429 || (statut === 400 && erreur && !erreur.includes('réessaie'))) break;   // inutile de réessayer
      await new Promise((res) => setTimeout(res, 1500 * (essai + 1)));
    }
    if (!ok) throw new Error(erreur || 'Le réseau a coupé pendant l\'envoi. Réessaie.');
    progres?.((i + 1) / n);
  }
  return d.id;
}

function Formulaire({ initial, mdp, fermer }) {
  const [f, setF] = useState(() => {
    if (initial.id) return { ...VIDE, ...initial, fin: enLocal(initial.fin), debut: initial.date && Date.parse(initial.date) > Date.now() ? enLocal(initial.date) : '' };
    try { const s = JSON.parse(localStorage.getItem(CLE_SAISIE) || 'null'); if (s && (s.titre || s.texte)) return { ...VIDE, ...s, repris: true }; } catch {}
    return { ...VIDE, ...initial };
  });
  const [envoi, setEnvoi] = useState({});      // { photo: 0..1, audio: 0..1, erreur }
  const [apercu, setApercu] = useState(false);
  const [enreg, setEnreg] = useState({});
  const maj = (k, v) => setF((x) => ({ ...x, [k]: v }));
  // La saisie d'une nouvelle publication reste sur le téléphone jusqu'à l'enregistrement.
  useEffect(() => { if (!f.id) try { localStorage.setItem(CLE_SAISIE, JSON.stringify({ ...f, repris: undefined, audioLocal: undefined })); } catch {} }, [f]);
  const yt = idYouTube(f.video);

  async function ajouterPhotos(fichiers) {
    const liste = [...fichiers].slice(0, 6 - f.images.length);
    for (const [i, fi] of liste.entries()) {
      try {
        setEnvoi({ photo: 0, quoi: `Photo ${i + 1} sur ${liste.length}` });
        const b = await reduire(fi);
        const id = await envoyerFichier(b, 'image/jpeg', mdp, (p) => setEnvoi({ photo: p, quoi: `Photo ${i + 1} sur ${liste.length}` }));
        setF((x) => ({ ...x, images: [...x.images, id] }));
      } catch (e) { setEnvoi({ erreur: e.message || 'Photo non envoyée.' }); return; }
    }
    setEnvoi({});
  }
  async function choisirAudio(fi) {
    if (!fi) return;
    const ext = (fi.name.split('.').pop() || '').toLowerCase();
    const type = TYPES_PAR_EXTENSION[ext] || (fi.type || '').split(';')[0];
    if (!type.startsWith('audio/') || !Object.values(TYPES_PAR_EXTENSION).includes(type)) { setEnvoi({ erreur: 'Format audio non lu par les téléphones. Choisis un MP3, M4A, OGG ou OPUS (une note vocale WhatsApp convient).' }); return; }
    if (fi.size > 12 * 1048576) { setEnvoi({ erreur: `Audio trop lourd (${mo(fi.size)}, 12 Mo au maximum). Pour un long témoignage, mets-le sur YouTube et colle le lien dans « Vidéo ».` }); return; }
    try {
      setEnvoi({ audio: 0, quoi: 'Audio, ' + mo(fi.size) });
      const id = await envoyerFichier(fi, type, mdp, (p) => setEnvoi({ audio: p, quoi: 'Audio, ' + mo(fi.size) }));
      setF((x) => ({ ...x, audio: id, audioLocal: URL.createObjectURL(fi) }));
      setEnvoi({});
    } catch (e) { setEnvoi({ erreur: e.message || 'Audio non envoyé.' }); }
  }

  async function enregistrer(statut) {
    if (yt === null) { setEnreg({ erreur: 'Le lien vidéo n\'est pas un lien YouTube.' }); return; }
    setEnreg({ charge: statut });
    try {
      const corps = { ...f, fin: enIso(f.fin), debut: enIso(f.debut), statut, video: yt || '', audioLocal: undefined, repris: undefined };
      const r = await fetch('/api/publications', { method: 'POST', headers: { authorization: 'Bearer ' + mdp, 'content-type': 'application/json' }, body: JSON.stringify(corps) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) { setEnreg({ erreur: d.erreur || 'Enregistrement refusé (' + r.status + ').' }); return; }
      if (!f.id) try { localStorage.removeItem(CLE_SAISIE); } catch {}
      notifier(statut === 'publie' ? 'Publié : visible dans l\'app dans une minute environ' : 'Enregistré en brouillon : personne ne le voit');
      chargerPublications(true);
      fermer(true);
    } catch { setEnreg({ erreur: 'Pas de connexion : ta saisie reste sur ce téléphone. Réessaie quand le réseau revient.' }); }
  }

  const occupe = envoi.photo != null || envoi.audio != null;
  if (apercu) return (
    <div>
      <p class="ligne__desc" style="margin:10px 4px">Aperçu : voici ce que verront les utilisateurs.</p>
      <PublicationCarte p={{ ...f, video: yt || '', epingle: false }} entiere apercu />
      <div class="verset__actions" style="margin-top:12px">
        <button class="bouton bouton--contour" onClick={() => setApercu(false)}>Revenir modifier</button>
        <button class="bouton bouton--plein" onClick={() => enregistrer('publie')} disabled={!!enreg.charge}>{enreg.charge ? 'Envoi…' : 'Publier maintenant'}</button>
      </div>
      {enreg.erreur && <p class="admin-media__erreur">{enreg.erreur}</p>}
    </div>
  );
  return (
    <form class="carte bloc admin-form" onSubmit={(e) => e.preventDefault()}>
      <h3>{f.id ? 'Modifier la publication' : f.genre === 'annonce' ? 'Nouvelle annonce' : 'Nouveau témoignage'}</h3>
      {f.repris && <p class="ligne__desc">Ta saisie précédente a été reprise. <button type="button" class="bouton bouton--petit bouton--contour" onClick={() => { try { localStorage.removeItem(CLE_SAISIE); } catch {} setF({ ...VIDE, genre: f.genre }); }}>Tout effacer</button></p>}
      <div class="segments" role="group" aria-label="Type">
        <button type="button" aria-pressed={f.genre === 'temoignage'} onClick={() => maj('genre', 'temoignage')}>Témoignage</button>
        <button type="button" aria-pressed={f.genre === 'annonce'} onClick={() => maj('genre', 'annonce')}>Annonce</button>
      </div>
      <label><span>Titre</span><input class="champ" maxLength={160} value={f.titre} onInput={(e) => maj('titre', e.currentTarget.value)} placeholder={f.genre === 'annonce' ? 'Ex. : Nuit de prière vendredi' : 'Ex. : Guérie après 10 ans de maladie'} /></label>
      <label><span>Ligne sous le titre <i>(facultatif)</i></span><input class="champ" maxLength={160} value={f.sous_titre} onInput={(e) => maj('sous_titre', e.currentTarget.value)} placeholder={f.genre === 'annonce' ? 'Ex. : Vendredi 19 décembre, 21 h' : 'Ex. : Marie, Garoua'} /></label>

      <div class="admin-media">
        <span class="admin-media__titre"><Icone nom="video" taille={20} /> Vidéo YouTube <i>(facultatif)</i></span>
        <input class="champ" inputMode="url" value={f.video} onInput={(e) => maj('video', e.currentTarget.value)} placeholder="Colle ici le lien (YouTube › Partager › Copier le lien)" />
        {yt && <><img src={miniatureYouTube(yt)} alt="" style="width:160px;border-radius:8px" /><span class="admin-media__ok">C'est bon : la vidéo sera lue dans l'app quand on touche ▶. Une vidéo « non répertoriée » marche aussi.</span></>}
        {yt === null && <span class="admin-media__erreur">Ce n'est pas un lien YouTube.</span>}
      </div>

      <div class="admin-media">
        <span class="admin-media__titre"><Icone nom="musique" taille={20} /> Audio <i>(facultatif, 12 Mo au plus)</i></span>
        {f.audio ? <>
          <audio controls preload="none" src={f.audioLocal || urlMedia(f.audio)} style="width:100%" />
          <button type="button" class="bouton bouton--petit bouton--contour" onClick={() => setF((x) => ({ ...x, audio: '', audioLocal: undefined }))}>Retirer l'audio</button>
        </> : <label class="bouton bouton--contour bouton--petit" style="align-self:flex-start">
          <input type="file" accept="audio/*,.mp3,.m4a,.ogg,.opus,.aac,.wav" hidden disabled={occupe} onChange={(e) => choisirAudio(e.currentTarget.files[0])} /> Choisir un audio
        </label>}
        <small>MP3, M4A, OGG ou une note vocale WhatsApp (OPUS). 10 minutes de note vocale pèsent environ 1 Mo.</small>
        {envoi.audio != null && <><small>{envoi.quoi} : envoi en cours…</small><div class="admin-progres"><i style={{ width: Math.round(envoi.audio * 100) + '%' }} /></div></>}
      </div>

      <div class="admin-media">
        <span class="admin-media__titre"><Icone nom="photo" taille={20} /> Photos <i>(facultatif, 6 au plus)</i></span>
        {f.images.length > 0 && <div class="admin-vignettes">{f.images.map((id) => <span><img src={urlMedia(id)} alt="" /><button type="button" aria-label="Retirer la photo" onClick={() => setF((x) => ({ ...x, images: x.images.filter((y) => y !== id) }))}><Icone nom="fermer" taille={16} /></button></span>)}</div>}
        {f.images.length < 6 && <label class="bouton bouton--contour bouton--petit" style="align-self:flex-start">
          <input type="file" accept="image/*" multiple hidden disabled={occupe} onChange={(e) => ajouterPhotos(e.currentTarget.files)} /> Ajouter une photo
        </label>}
        <small>La photo est réduite sur ton téléphone avant l'envoi (moins de 300 Ko).</small>
        {envoi.photo != null && <><small>{envoi.quoi} : envoi en cours…</small><div class="admin-progres"><i style={{ width: Math.round(envoi.photo * 100) + '%' }} /></div></>}
      </div>
      {envoi.erreur && <p class="admin-media__erreur">{envoi.erreur}</p>}

      <label><span>Texte <i>{f.video || f.audio || f.images.length ? '(facultatif)' : ''}</i></span>
        <textarea class="champ champ--zone" maxLength={12000} value={f.texte} onInput={(e) => maj('texte', e.currentTarget.value)} placeholder={f.genre === 'annonce' ? 'Le texte de l\'annonce' : 'Le témoignage, ou quelques mots pour présenter la vidéo ou l\'audio'} />
        <small>Une ligne vide = un nouveau paragraphe. Pour du gras : **ainsi**.</small></label>
      <label><span>Lien d'un bouton <i>(facultatif)</i></span><input class="champ" inputMode="url" value={f.lien} onInput={(e) => maj('lien', e.currentTarget.value)} placeholder="https://…" /></label>
      {f.lien && <label><span>Texte du bouton</span><input class="champ" maxLength={40} value={f.lien_texte} onInput={(e) => maj('lien_texte', e.currentTarget.value)} placeholder="Ex. : Nous écrire sur WhatsApp" /></label>}
      <label><span>Afficher à partir du <i>(facultatif : sinon, dès la publication)</i></span><input class="champ" type="datetime-local" value={f.debut} onInput={(e) => maj('debut', e.currentTarget.value)} /></label>
      <label><span>Rester à l'accueil jusqu'au <i>(facultatif : sinon, jusqu'à ce que tu le retires ou que tu en publies un autre)</i></span><input class="champ" type="datetime-local" value={f.fin} onInput={(e) => maj('fin', e.currentTarget.value)} /></label>
      <p class="ligne__desc">À l'accueil, tout le monde le voit, même après l'avoir ouvert, jusqu'à la date de fin. Si tu cliques sur « Mettre à la une », il passe devant les autres.</p>

      {enreg.erreur && <p class="admin-media__erreur">{enreg.erreur}</p>}
      <div class="verset__actions">
        <button type="button" class="bouton bouton--contour" disabled={occupe || !!enreg.charge} onClick={() => enregistrer('brouillon')}>{enreg.charge === 'brouillon' ? 'Envoi…' : 'Garder en brouillon'}</button>
        <button type="button" class="bouton bouton--contour" disabled={occupe} onClick={() => setApercu(true)}>Aperçu</button>
        <button type="button" class="bouton bouton--plein" disabled={occupe || !!enreg.charge} onClick={() => enregistrer('publie')}>{enreg.charge === 'publie' ? 'Envoi…' : 'Publier'}</button>
      </div>
      <button type="button" class="bouton bouton--petit bouton--contour" style="align-self:flex-start" onClick={() => fermer(false)}>Annuler</button>
    </form>
  );
}

export function Publier({ mdp }) {
  const [etat, setEtat] = useState({ charge: true });
  const [form, setForm] = useState(null);
  const ent = { authorization: 'Bearer ' + mdp };
  async function charger() {
    try {
      const r = await fetch('/api/publications?tout=1', { headers: ent, cache: 'no-store', signal: AbortSignal.timeout?.(20000) });
      const d = await r.json().catch(() => ({}));
      setEtat(r.ok && d.ok ? { liste: d.publications, place: d.place } : { erreur: d.erreur || 'Service indisponible (' + r.status + ').' });
    } catch { setEtat({ erreur: 'Pas de connexion internet.' }); }
  }
  useEffect(() => { charger(); }, []);
  const action = async (q, msg) => { await fetch('/api/publications?' + q, { method: q.startsWith('id=') && msg === 'supprimer' ? 'DELETE' : 'PATCH', headers: ent }); chargerPublications(true); charger(); };

  if (form) return <Formulaire initial={form} mdp={mdp} fermer={(ok) => { setForm(null); if (ok) charger(); window.scrollTo(0, 0); }} />;
  const liste = etat.liste || [];
  return (
    <div>
      <div class="admin-nouveau">
        <button class="bouton bouton--plein" onClick={() => setForm({ genre: 'temoignage' })}><Icone nom="radio" taille={18} /> Nouveau témoignage</button>
        <button class="bouton bouton--contour" onClick={() => setForm({ genre: 'annonce' })}><Icone nom="annonce" taille={18} /> Nouvelle annonce</button>
      </div>
      <p class="ligne__desc" style="margin:8px 4px">Une vidéo reste sur YouTube (même « non répertoriée ») : Yeshaya garde seulement le lien. Photos, audios et textes sont gardés dans la base gratuite de Yeshaya.</p>
      {etat.charge && <p class="ligne__desc">Chargement…</p>}
      {etat.erreur && <p class="admin-media__erreur">{etat.erreur}</p>}
      {!etat.charge && !etat.erreur && !liste.length && <p class="ligne__desc" style="margin:12px 4px">Rien n'est encore publié. Commence par un témoignage.</p>}
      {liste.map((p) => {
        const vignette = p.video ? miniatureYouTube(p.video) : p.images?.[0] ? urlMedia(p.images[0]) : null;
        return (
          <section class="carte admin-pub">
            <div class="admin-pub__haut">
              {vignette && <img src={vignette} alt="" loading="lazy" />}
              <div>
                <span class="admin-etiquette">{p.genre === 'annonce' ? 'Annonce' : 'Témoignage'}</span>
                <span class={'admin-etiquette' + (p.statut === 'publie' ? ' admin-etiquette--publie' : '')}>{p.statut === 'publie' ? 'Publié' : 'Brouillon'}</span>
                {p.epingle && <span class="admin-etiquette">À la une</span>}
                <p class="ligne__titre" style="margin:4px 0 0">{p.titre}</p>
                <p class="ligne__desc">{[p.video && 'vidéo', p.audio && 'audio', p.images?.length && p.images.length + ' photo' + (p.images.length > 1 ? 's' : ''), p.texte && 'texte'].filter(Boolean).join(' · ')}{(p.date && Date.parse(p.date) > Date.now() ? ' · programmée pour le ' + new Date(p.date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '') + (p.fin ? ' · retirée après le ' + (p.fin.length === 10 ? new Date(p.fin).toLocaleDateString('fr-FR') : new Date(p.fin).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })) : '')}</p>
              </div>
            </div>
            <div class="verset__actions">
              <button class="bouton bouton--petit bouton--contour" onClick={() => setForm(p)}>Modifier</button>
              <button class="bouton bouton--petit bouton--contour" onClick={() => action(`id=${p.id}&statut=${p.statut === 'publie' ? 'brouillon' : 'publie'}`)}>{p.statut === 'publie' ? 'Remettre en brouillon' : 'Publier'}</button>
              <button class="bouton bouton--petit bouton--contour" onClick={() => action(`id=${p.id}&epingle=${p.epingle ? 0 : 1}`)}>{p.epingle ? 'Retirer de la une' : 'Mettre à la une'}</button>
              <button class="bouton bouton--petit bouton--contour" onClick={() => confirm('Supprimer « ' + p.titre + ' » ? Ses photos et son audio seront effacés aussi. La vidéo reste sur YouTube.') && action('id=' + p.id, 'supprimer')}>Supprimer</button>
            </div>
          </section>
        );
      })}
      {etat.place && <p class="admin-place">Place utilisée par les photos et audios : {mo(etat.place.octets)} sur {mo(etat.place.budget)} gratuits.</p>}
    </div>
  );
}

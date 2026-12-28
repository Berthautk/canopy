import { useEffect, useRef, useState } from 'preact/hooks';
import { Icone } from './Icone.jsx';
import { notifier } from './Notification.jsx';
import { useRetourFerme } from './PileCartes.jsx';
import { useSignal, signal } from '../outils/signal.js';
import { partager, copier, imageVerset, envoyerImage, enregistrerImage, peutPartagerImage } from '../outils/partage.js';
import { ecrireReference } from '../bible/references.js';
import { photoVerset } from '../donnees/photosVerset.js';

// « Partager ce verset » : la même feuille partout où un verset se partage (Lire, Bible, leçons, chemin du salut…).
// r : { code, c, v, fin } ; texte : le verset ; reference, version, chemin et avant (une ligne au-dessus du verset) sont facultatifs.
const ouverte = signal(null);
export const partagerVerset = (v) => { ouverte.valeur = v; };
export const cheminVerset = (r) => `bible/lire/${r.code}/${r.c}${r.v ? '/' + r.v : ''}`;

export function FeuillePartage() {
  const v = useSignal(ouverte);
  useEffect(() => { const f = () => { ouverte.valeur = null; }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);   // on change d'écran : la feuille se ferme
  return v && <Feuille {...v} fermer={() => { ouverte.valeur = null; }} />;
}

function Feuille({ r, texte, reference = ecrireReference(r), version = 'LSG', chemin = cheminVerset(r), avant = '', fermer }) {
  useRetourFerme(fermer);
  const [image, setImage] = useState(null), boite = useRef();   // { blob, url } : prête avant l'appui, sinon le téléphone refuse de la partager
  useEffect(() => {
    let vif = true, url;
    imageVerset({ texte, reference, photo: photoVerset(r) }).then((blob) => { if (vif && blob) { url = URL.createObjectURL(blob); setImage({ blob, url }); } }).catch(() => {});
    boite.current?.focus();
    return () => { vif = false; if (url) URL.revokeObjectURL(url); };
  }, []);
  const phrase = `${avant ? avant + '\n' : ''}« ${texte} » — ${reference} (${version})`, envoie = !image || peutPartagerImage(image.blob);
  const enImage = async () => {
    if (!image) return;
    const s = envoie ? await envoyerImage(image.blob, reference) : enregistrerImage(image.blob);
    if (s === 'enregistre') notifier('Image enregistrée sur ton téléphone');
    if (s !== 'annule') fermer();
  };
  const enLien = async () => { if ((await partager({ titre: reference, texte: phrase, chemin })) !== 'annule') fermer(); };
  const copie = async () => { notifier((await copier(phrase)) ? 'Verset copié' : 'Copie impossible'); fermer(); };
  const Rang = ({ icone, couleur, titre, texte: t, faire, attend }) => (
    <button type="button" class="mq-ligne mq-ligne--carre" onClick={faire} disabled={attend}><i class={'carre carre--' + couleur}><Icone nom={icone} taille={23} /></i><span><b>{titre}</b><small>{t}</small></span><Icone nom="chevron" taille={22} trait={2.4} /></button>);
  return (
    <div class="pv-voile" onClick={(e) => e.target === e.currentTarget && fermer()}>
      <section class="pv" role="dialog" aria-modal="true" aria-label="Partager ce verset" tabIndex={-1} ref={boite}>
        <div class="pv__tete"><h2>Partager ce verset</h2><button type="button" class="pas-rond" onClick={fermer} aria-label="Fermer"><Icone nom="fermer" taille={20} /></button></div>
        <div class="pv__image">{image ? <img src={image.url} alt={'Image du verset, ' + reference} width="178" height="222" /> : <span role="status">L'image se prépare…</span>}</div>
        <Rang icone="photo" couleur="prune" titre="En image" texte={envoie ? 'Pour un statut ou un groupe' : "Enregistrer l'image sur ton téléphone"} faire={enImage} attend={!image} />
        <Rang icone="lien" couleur="bleu" titre="En lien" texte="Ouvre le verset dans Yeshaya" faire={enLien} />
        <Rang icone="copier" couleur="orange" titre="Copier le texte" texte="Le verset et sa référence" faire={copie} />
      </section>
    </div>);
}

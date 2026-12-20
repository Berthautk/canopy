import { useState, useEffect } from 'preact/hooks';
import { etatsVersions, verifierVersion, telechargerVersion } from '../../bible/bible.js';
import { notifier } from '../../composants/Notification.jsx';
import { Banniere } from '../../composants/Banniere.jsx';
import { Icone } from '../../composants/Icone.jsx';
import { positionLecture } from '../../donnees/annotations.js';
import { PAR_CODE } from '../../bible/references.js';
import { useSignal } from '../../outils/signal.js';
import { aller } from '../../outils/routeur.js';
import { CartePlanJour } from './Plan.jsx';
import { ReprendreLecture } from './ReprendreLecture.jsx';
import { PuceVersion, ChoixVersion } from './Versions.jsx';
import { versionActive, PAR_ID } from '../../bible/versions.js';
import { reglages } from '../../donnees/reglages.js';

// Les entrées de la Bible, avec des mots que tout le monde comprend. « Lire la Bible » est en grand, tout en haut.
const ENTREES = [
  ['bible/meditation', '/assets/plus/meditation-v3.webp', 'Méditation du jour', 'Un verset, quelques mots pour le comprendre, une prière'],
  ['bible/plan', '/assets/plus/plan-bible-v3.webp', 'Étudier la Bible en 1 an', 'Un petit passage chaque jour, de la Genèse à l\'Apocalypse'],
  ['bible/recherche', '/assets/etude-biblique/loupe-et-carte.webp', 'Rechercher dans la Bible', 'Un mot, une phrase ou une référence (Jean 3:16)'],
  ['bible/ressources', '/assets/plus/favoris-v3.webp', 'Mes favoris et mes notes', 'Les versets que tu as surlignés ou écrits'],
  ['bible/chemin', '/assets/objets-bibliques/croix-sur-colline.webp', 'Le chemin du salut', 'Comprendre comment être sauvé, verset par verset'],
];

// « La Bible sur mon téléphone » : un toucher la télécharge en entier (version choisie), pour la lire sans réseau.
function BibleHorsLigne() {
  useSignal(reglages);
  const version = versionActive(), e = useSignal(etatsVersions)[version] || {};
  useEffect(() => { verifierVersion(version); }, [version]);
  const nom = PAR_ID[version]?.nom || 'Louis Segond';
  if (e.statut === 'complet') return <p class="bb-horsligne bb-horsligne--ok"><Icone nom="verifie" taille={18} /> La Bible {nom} est sur ton téléphone : tu peux la lire sans internet.</p>;
  if (!e.statut || e.statut === 'indisponible') return null;
  const enCours = e.statut === 'en-cours';
  const lancer = async () => { await telechargerVersion(version); const f = etatsVersions.valeur[version]; notifier(f?.statut === 'complet' ? 'La Bible est maintenant sur ton téléphone' : 'Connexion interrompue : touche pour reprendre'); };
  return (
    <section class="carte bb-horsligne">
      <div class="bb-horsligne__haut"><span class="ligne__icone"><Icone nom="telecharger" /></span>
        <div><b>Lire la Bible sans internet</b>
          <small>{enCours ? `Téléchargement… ${e.fait} / ${e.total} livres` : e.statut === 'erreur' ? `Connexion interrompue (${e.fait} / ${e.total} livres).` : `Télécharge-la une seule fois (environ 4,5 Mo), de préférence avec le wifi.${e.fait ? ` Déjà ${e.fait} livres sur 66.` : ''}`}</small></div></div>
      {enCours && <div class="progression progression--fine"><span style={{ width: Math.max(2, (e.fait / e.total) * 100) + '%' }} /></div>}
      {!enCours && <button class="bouton bouton--contour" style="width:100%" onClick={lancer}><Icone nom="telecharger" taille={18} /> {e.statut === 'erreur' || e.fait ? 'Terminer le téléchargement' : 'Télécharger la Bible'}</button>}
    </section>
  );
}

// Écran 15 : accueil de la Bible.
export function BibleAccueil() {
  useSignal(reglages);
  return (
    <div class="page bible-accueil">
      <ReprendreLecture />
      <a class="bb-lire" href="#/bible/livres">
        <img src="/assets/photos/prier-femme-bible-matin.webp" alt="" />
        <span class="bb-lire__texte">
          <b>Lire la Bible</b>
          <small>Choisis un livre, un chapitre, et lis la Parole de Dieu</small>
          <span class="bb-lire__go">Ouvrir la Bible <Icone nom="chevron" taille={18} /></span>
        </span>
      </a>
      <CartePlanJour style="margin-top:12px" />
      <ul class="bb-entrees">
        {ENTREES.map(([lien, img, t, d]) => (
          <li><a href={'#/' + lien}><img src={img} alt="" width="64" height="64" loading="lazy" /><span><b>{t}</b><small>{d}</small></span><Icone nom="chevron" taille={18} /></a></li>
        ))}
      </ul>
      <BibleHorsLigne />
    </div>
  );
}

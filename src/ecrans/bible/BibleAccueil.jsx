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
import { PuceVersion, ChoixVersion } from './Versions.jsx';
import { versionActive, PAR_ID } from '../../bible/versions.js';
import { reglages } from '../../donnees/reglages.js';

// Les autres façons d'entrer dans la Bible : une liste calme, toutes les lignes pareilles, chacune avec son illustration.
const AUTRES = [
  ['bible/livres', '/assets/objets-bibliques/bible-ouverte.webp', 'Lire un livre'],
  ['bible/recherche', '/assets/etude-biblique/loupe-et-carte.webp', 'Rechercher'],
  ['bible/meditation', '/assets/plus/meditation-v3.webp', 'Méditation du jour'],
  ['bible/plan', '/assets/plus/plan-bible-v3.webp', 'Plan en 1 an'],
  ['bible/ressources', '/assets/plus/favoris-v3.webp', 'Mes favoris et notes'],
  ['bible/chemin', '/assets/objets-bibliques/croix-sur-colline.webp', 'Le chemin du salut'],
];

// « Ma lecture en cours » (maquette 10) : le livre en cours, le chapitre, et où on en est dans le livre.
function LectureEnCours({ pos }) {
  const code = pos?.code || 'JHN';
  const livre = PAR_CODE[code];
  const c = pos?.c || 1;
  const nb = livre.chapitres.length;
  const pct = pos ? Math.round((c / nb) * 100) : 0;
  const lien = `#/bible/lire/${code}/${c}${pos?.v ? '/' + pos.v : ''}`;
  const nom = code === 'PSA' ? 'Psaume' : livre.nom;
  return (
    <section class="bb-encours">
      <h2 class="bb-encours__titre"><Icone nom="bible" taille={22} /> {pos ? 'Reprendre ma lecture' : 'Commencer ma lecture'}</h2>
      <div class="bb-encours__corps">
        <a class="bb-encours__img" href={lien}><img src="/assets/paysages/arbre-coucher-de-soleil.webp" alt="" loading="lazy" /><b>{livre.nom}</b></a>
        <div class="bb-encours__info">
          <b>{nom} {c}{pos?.v ? ':' + pos.v : ''}</b>
          <div class="bb-encours__ligne"><div class="progression progression--fine"><span style={{ width: Math.max(pct, 2) + '%' }} /></div><i>{pct} %</i></div>
          <small>{pos ? `Chapitre ${c} sur ${nb}` : 'Commence par l\'Évangile de Jean'}</small>
        </div>
      </div>
      <a class="bb-encours__go" href={lien}><Icone nom="lecture" taille={20} /> {pos ? `Reprendre : ${nom} ${c}` : 'Commencer la lecture'}</a>
    </section>
  );
}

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
  const pos = useSignal(positionLecture);
  useSignal(reglages);

  return (
    <div class="page bible-accueil">
      <section class="bb-hero bb-hero--compact">
        <img src="/assets/photos/prier-femme-bible-matin.webp" alt="" />
        <div class="bb-hero__texte">
          <h1>Bible</h1>
          <p>Lis, médite, comprends et vis la Parole de Dieu.</p>
        </div>
      </section>
      <LectureEnCours pos={pos} />
      <CartePlanJour style="margin-top:12px" />
      <section class="mq-liste-bloc" style="margin-top:16px">
        <h2 class="mq-liste-titre">Aussi</h2>
        <ul class="mq-liste">
          {AUTRES.map(([lien, img, t]) => (
            <li><a href={'#/' + lien}><img class="mq-liste__img" src={img} alt="" width="56" height="56" loading="lazy" /><b>{t}</b><Icone nom="chevron" taille={18} /></a></li>
          ))}
        </ul>
      </section>
      <BibleHorsLigne />
    </div>
  );
}

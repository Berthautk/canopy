import { Icone } from '../composants/Icone.jsx';
import { Avatar } from '../composants/Avatar.jsx';
import { profil } from '../donnees/profil.js';
import { useSignal } from '../outils/signal.js';
import { RendezVous } from './Accueil.jsx';
import { lienDisciple } from '../donnees/suivi.js';
import { lectures } from '../donnees/lectures.js';
import { parcours } from '../donnees/priere.js';
import { ENSEIGNEMENTS, DECOUVRIR_JESUS } from '../donnees/contenu.js';

// Mon espace (on y arrive en touchant le logo) : mon profil, mes outils, et l'espace réservé aux responsables.
// Les nouveaux convertis, le disciple et l'islam sont dans Accompagner, les jeux dans Bible.
const GROUPES = [
  ['Pour toi', [
    ['#/priere/demander', 'coeur', 'Un fardeau ? Nous prions pour toi', "Écris ton sujet de prière en toute discrétion."],
  ]],
  ["Yeshaya", [
    ['#/a-propos', 'info', 'À propos de Yeshaya', 'Qui sommes-nous ? Pour qui ? Pourquoi ?'],
    ['#/confidentialite', 'bouclier', 'Confidentialité', 'Ce que nous ne collectons pas.'],
  ]],
];

const TUILES = [
  ['#/priere/journal', 'note', 'Mon journal spirituel', 'Mes prières, réflexions et décisions', '/assets/photos/plus-bible-cahier.webp'],
  ['#/bible/ressources', 'coeur', 'Mes favoris', 'Mes versets, enseignements et prières sauvegardés', '/assets/photos/bible-surligner.webp'],
  ['#/telechargements', 'telecharger', 'Mes téléchargements', 'Enseignements, Bible et plans à lire sans internet', '/assets/photos/bible-etagere-eglise.webp'],
  ['#/fidelite', 'rejouer', 'Mon historique', 'Ce que j\'ai lu, prié et terminé', '/assets/photos/prier-colline-soleil.webp'],
  ['#/equilibre', 'cible', 'Mes objectifs', 'Mon rythme de prière et de lecture de la Bible', '/assets/photos/plus-lecture-banc.webp'],
  ['#/parametres', 'reglages', 'Paramètres', 'Texte, voix, notifications, apparence', '/assets/photos/plus-telephone.webp'],
];

// Page « Mon espace », d'après la maquette : en-tête avec ma photo, mon parcours, six tuiles, aide.
export function Plus() {
  const p = useSignal(profil);
  const lien = useSignal(lienDisciple);
  // Progression globale : enseignements lus et jours des deux parcours (Fondations et Nouveau converti) terminés.
  const lu = useSignal(lectures), pa = useSignal(parcours);
  const fait = (lu.lus || []).length + (pa.faits || []).length + (pa.dj || []).length;
  const total = ENSEIGNEMENTS.length + 30 + DECOUVRIR_JESUS.length;
  const pct = Math.min(100, Math.round((fait / total) * 100));
  return (
    <div class="page mq me">
      <section class="me-hero">
        <img src="/assets/photos/prier-colline-soleil.webp" alt="" />
        <div class="me-hero__corps">
          <a href="#/parametres" class="me-hero__avatar" aria-label="Modifier mon profil"><Avatar taille={92} /></a>
          <div class="me-hero__texte">
            <h1>Mon espace</h1>
            {p.prenom && <b>{p.prenom}</b>}
            <p>« Je puis tout par celui qui me fortifie. » <small>Philippiens 4:13</small></p>
          </div>
        </div>
        <a class="me-hero__edit" href="#/parametres"><Icone nom="note" taille={16} /> Modifier mon profil</a>
      </section>
      <a class="me-parcours" href="#/fidelite">
        <span class="me-parcours__icone"><Icone nom="trophee" taille={26} /></span>
        <span class="ligne__corps"><b>Mon parcours spirituel</b><small>Ma progression globale</small>
          <span class="me-parcours__barre"><span class="progression progression--fine"><span style={{ width: Math.max(pct, 2) + '%' }} /></span></span></span>
        <b class="me-parcours__pct">{pct} %</b>
        <Icone nom="chevron" taille={22} />
      </a>
      {lien && <a class="me-parcours" href="#/accompagner/disciple"><span class="me-parcours__icone"><Icone nom="cible" taille={26} /></span><span class="ligne__corps"><b>Mon programme de nouveau converti</b><small>Mes gestes du jour et mon thème de la semaine</small></span><Icone nom="chevron" taille={22} /></a>}
      <RendezVous />
      <div class="me-tuiles">
        {TUILES.map(([lien, ic, t, d, img]) => (
          <a class="me-tuile" href={lien}>
            <img src={img} alt="" loading="lazy" />
            <span class="me-tuile__ic"><Icone nom={ic} taille={26} /></span>
            <b>{t}</b><small>{d}</small>
            <span class="me-tuile__go"><Icone nom="chevron" taille={16} /></span>
          </a>))}
      </div>
      <div class="me-aide">
        <span class="me-aide__ic"><Icone nom="ampoule" taille={26} /></span>
        <span class="ligne__corps"><b>Aide et contact</b><small>Une question, un souci ? Écris-nous.</small></span>
        <a class="me-aide__wa" href="https://wa.me/237675026643?text=Bonjour%2C%20je%20t%27%C3%A9cris%20depuis%20l%27application%20Yeshaya." target="_blank" rel="noopener">Écris-nous sur WhatsApp</a>
      </div>
      {GROUPES.map(([titre, lignes]) => (
        <section>
          <h2 class="titre-section">{titre}</h2>
          <div class="liste">
            {lignes.map(([lien, icone, t, d]) => (
              <a class="carte ligne" href={lien}>
                <span class="ligne__icone"><Icone nom={icone} /></span>
                <span class="ligne__corps"><span class="ligne__titre" style="display:block">{t}</span><span class="ligne__desc">{d}</span></span>
                <Icone nom="chevron" taille={20} />
              </a>
            ))}
          </div>
        </section>
      ))}
      <section class="espace-reserve">
        <h2 class="titre-section">Espace réservé</h2>
        <div class="liste">
          <a class="carte ligne espace-reserve__admin" href="#/admin">
            <span class="ligne__icone"><Icone nom="cadenas" /></span>
            <span class="ligne__corps"><span class="ligne__titre" style="display:block">Espace administrateur</span><span class="ligne__desc">Pour les responsables de Yeshaya. Un mot de passe est demandé.</span></span>
            <Icone nom="chevron" taille={20} />
          </a>
          <a class="carte ligne" href="#/accompagner/essai">
            <span class="ligne__icone"><Icone nom="note" /></span>
            <span class="ligne__corps"><span class="ligne__titre" style="display:block">Fiche d'essai des bergers</span><span class="ligne__desc">Pour les bergers qui testent l'application.</span></span>
            <Icone nom="chevron" taille={20} />
          </a>
        </div>
      </section>
    </div>
  );
}

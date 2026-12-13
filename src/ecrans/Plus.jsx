import { Icone } from '../composants/Icone.jsx';
import { Avatar } from '../composants/Avatar.jsx';
import { profil } from '../donnees/profil.js';
import { useSignal } from '../outils/signal.js';
import { RendezVous, MesChiffres } from './Accueil.jsx';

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
  ['#/priere/journal', 'note', 'Mon journal', 'Mes prières et mes requêtes', '/assets/photos/plus-bible-cahier.webp'],
  ['#/bible/ressources', 'coeur', 'Mes favoris', 'Versets gardés, surlignés, notes', '/assets/photos/bible-surligner.webp'],
  ['#/telechargements', 'telecharger', 'Mes téléchargements', 'Pour lire sans internet', '/assets/photos/bible-etagere-eglise.webp'],
  ['#/fidelite', 'flamme', 'Ma fidélité', 'Ma série de jours et ce que j\'ai terminé', '/assets/photos/prier-colline-soleil.webp'],
  ['#/equilibre', 'soleil', 'Mon équilibre', 'Mon rythme de prière et de Parole', '/assets/photos/plus-lecture-banc.webp'],
  ['#/parametres', 'reglages', 'Réglages', 'Texte, voix, thème, mes données', '/assets/photos/plus-telephone.webp'],
];

// Page « Mon espace », d'après la maquette : en-tête avec ma photo, mon parcours, six tuiles, aide.
export function Plus() {
  const p = useSignal(profil);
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
      <a class="me-parcours" href="#/grandir/enseignements">
        <span class="me-parcours__icone"><Icone nom="cible" taille={26} /></span>
        <span class="ligne__corps"><b>Mon parcours spirituel</b><small>Mon niveau et mes leçons, une à une</small></span>
        <Icone nom="chevron" taille={22} />
      </a>
      <RendezVous />
      <MesChiffres />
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
        <a class="me-aide__wa" href="https://wa.me/message/MLZROIFZLESLK1" target="_blank" rel="noopener">Écris-nous sur WhatsApp</a>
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

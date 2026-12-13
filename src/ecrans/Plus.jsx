import { Icone } from '../composants/Icone.jsx';
import { Avatar } from '../composants/Avatar.jsx';
import { profil } from '../donnees/profil.js';
import { useSignal } from '../outils/signal.js';
import { RendezVous, MesChiffres } from './Accueil.jsx';

// Mon espace (on y arrive en touchant le logo) : mon profil, mes outils, et l'espace réservé aux responsables.
// Les nouveaux convertis, le disciple et l'islam sont dans Accompagner, les jeux dans Bible.
const GROUPES = [
  ['Moi', [
    ['#/grandir/enseignements', 'cible', 'Mon chemin', 'Mon niveau et mes leçons, une à une.'],
    ['#/fidelite', 'flamme', 'Ma fidélité', 'Ma série de jours et ce que j\'ai terminé.'],
    ['#/priere/demander', 'coeur', 'Un fardeau ? Nous prions pour toi', "Écris ton sujet de prière en toute discrétion."],
    ['#/equilibre', 'soleil', 'Mon équilibre avec Dieu', 'Mon rythme de prière et de Parole, mes rappels.'],
    ['#/priere/journal', 'note', 'Mon journal de prière', 'Mes requêtes et mes prières exaucées.'],
    ['#/bible/ressources', 'surligner', 'Mes favoris et mes notes', 'Les versets que j\'ai gardés, surlignés ou annotés.'],
    ['#/telechargements', 'telecharger', 'Mes téléchargements', 'Pour lire sans internet.'],
    ['#/parametres', 'reglages', 'Mes réglages', 'Taille du texte, voix, thème, mes données.'],
  ]],
  ["Yeshaya", [
    ['#/a-propos', 'info', 'À propos de Yeshaya', 'Qui sommes-nous ? Pour qui ? Pourquoi ?'],
    ['#/confidentialite', 'bouclier', 'Confidentialité', 'Ce que nous ne collectons pas.'],
    ['https://wa.me/message/MLZROIFZLESLK1', 'ampoule', 'Une idée, une question ?', 'Écris-nous sur WhatsApp.'],
  ]],
];

// Page « Mon espace ».
export function Plus() {
  const p = useSignal(profil);
  return (
    <div class="page">
      <a class="carte ligne" href="#/parametres">
        <Avatar taille={48} />
        <span class="ligne__corps"><span class="ligne__titre" style="display:block">{p.prenom ? 'Bonjour ' + p.prenom : 'Mon profil'}</span>
          <span class="ligne__desc">Modifier ma photo et mon prénom</span></span>
        <Icone nom="chevron" taille={20} />
      </a>
      <RendezVous />
      <MesChiffres />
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

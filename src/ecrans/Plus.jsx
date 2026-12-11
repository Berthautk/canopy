import { Icone } from '../composants/Icone.jsx';
import { Avatar } from '../composants/Avatar.jsx';
import { profil } from '../donnees/profil.js';
import { useSignal } from '../outils/signal.js';

// Menu (bouton en haut à droite) : tout ce qui ne mérite pas un onglet, avec des mots simples.
// Les nouveaux convertis, le disciple et l'islam sont dans Accompagner, les jeux dans Bible.
const GROUPES = [
  ['Moi', [
    ['#/fidelite', 'prier-colline-soleil', 'Ma fidélité', 'Ma série de jours, ce que j\'ai commencé et terminé ces 30 derniers jours.'],
    ['#/priere/demander', 'fardeau-paix-retrouvee', 'Un fardeau ? Nous prions pour toi', "Écris ton sujet de prière en toute discrétion."],
    ['#/equilibre', 'prier-femme-bible-matin', 'Mon équilibre avec Dieu', 'Mon rythme de prière, de Parole et de méditation, avec rappels.'],
    ['#/priere/journal', 'plus-bible-cahier', 'Mon journal de prière', 'Mes requêtes et mes prières exaucées.'],
    ['#/bible/ressources', 'bible-surligner', 'Mes favoris et mes notes', 'Les versets que j\'ai gardés, surlignés ou annotés.'],
    ['#/telechargements', 'plus-telephone', 'Mes téléchargements', 'Garder Yeshaya, la Bible et les enseignements sur mon téléphone, sans internet.'],
    ['#/parametres', 'plus-marche', 'Mes réglages', 'Mon prénom, la taille du texte, la voix, le thème, mes données.'],
  ]],
  ["Yeshaya", [
    ['#/a-propos', 'plus-famille-eglise', 'À propos de Yeshaya', 'Qui sommes-nous ? Pour qui ? Pourquoi ?'],
    ['#/confidentialite', 'plus-lecture-banc', 'Confidentialité', 'Ce qui reste sur ton téléphone et ce que nous ne collectons pas.'],
    ['https://wa.me/message/MLZROIFZLESLK1', 'partager-conversation-boutique', 'Une question ? Un problème ?', 'Écris-nous sur WhatsApp.'],
  ]],
];

// Onglet « Plus ».
export function Plus() {
  const p = useSignal(profil);
  return (
    <div class="page">
      <a class="carte ligne" href="#/parametres" style="margin-top:12px">
        <Avatar taille={48} />
        <span class="ligne__corps"><span class="ligne__titre" style="display:block">{p.prenom ? 'Bonjour ' + p.prenom : 'Mon profil'}</span>
          <span class="ligne__desc">Modifier ma photo et mon prénom</span></span>
        <Icone nom="chevron" taille={20} />
      </a>
      {GROUPES.map(([titre, lignes]) => (
        <section>
          <h2 class="titre-section">{titre}</h2>
          <div class="liste">
            {lignes.map(([lien, photo, t, d]) => (
              <a class="carte ligne ligne--plus" href={lien}>
                <img class="ligne__photo" src={photo.startsWith('/') ? photo : '/assets/photos/' + photo + '.webp'} alt="" loading="lazy" />
                <span class="ligne__corps"><span class="ligne__titre" style="display:block">{t}</span><span class="ligne__desc">{d}</span></span>
                <Icone nom="chevron" taille={20} />
              </a>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

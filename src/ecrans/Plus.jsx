import { Icone } from '../composants/Icone.jsx';
import { Avatar } from '../composants/Avatar.jsx';
import { profil } from '../donnees/profil.js';
import { useSignal } from '../outils/signal.js';

// Tout ce qui ne mérite pas un onglet, rangé en trois groupes, avec des mots simples.
const GROUPES = [
  ['Parcours et suivi', [
    ['#/accompagner', '/assets/photos/grandir-accompagnement.webp', 'Suivi des nouveaux convertis', 'Je suis un nouveau converti, ou je suis un berger : un pas par semaine, puis une rencontre à deux.'],
    ['#/grandir/decouvrir-jesus', '/assets/jesus/jesus-main-tendue.webp', 'Découvrir Jésus : 10 leçons', 'Pour connaître Jésus pas à pas, à ton rythme.'],
    ['#/grandir/nouveau-converti', '/assets/nouveau-converti/joie-de-la-rencontre.webp', 'Nouveau converti : 30 jours', 'Un jour, un enseignement, une prière : tes 30 premiers jours.'],
    ['#/grandir/formation', '/assets/symboles/croix-coucher-de-soleil.webp', 'Leçons d\'affermissement : 38 leçons', 'L\'affermissement sur deux ans : enseignements, questions et travail de la semaine, à deux.'],
    ['#/orizon', '/assets/temoignage/chaines-brisees.webp', '90 jours pour se libérer', 'Vaincre la masturbation et la pornographie : un enseignement et une prière chaque jour.'],
    ['#/disciple', '/assets/nouveau-converti/liste-de-progres.webp', 'Mes outils de disciple', 'Défis de 21 jours, verset de la semaine, témoignages, ma liste des 5.'],
  ]],
  ['Partager et apprendre en jouant', [
    ['#/evangeliser', 'partager-marche-village', 'Évangéliser', "Partager ma foi, parler de Jésus avec amour : approches, dialogues, témoignage."],
    ['#/jouer', 'jouer-duel', 'Jouer et apprendre', 'Quiz, défis et jeux bibliques, pour les petits et les grands.'],
  ]],
  ['Pour moi', [
    ['#/priere/demander', 'fardeau-paix-retrouvee', 'Un fardeau ? Nous prions pour toi', "Écris ton sujet de prière en toute discrétion."],
    ['#/equilibre', 'prier-femme-bible-matin', 'Mon équilibre avec Dieu', 'Mon rythme de prière, de Parole et de méditation, avec rappels.'],
    ['#/priere/journal', 'plus-bible-cahier', 'Mon journal de prière', 'Mes requêtes et mes prières exaucées.'],
  ]],
  ["Mon application", [
    ['#/telechargements', 'plus-telephone', 'Installer et utiliser sans internet', 'Garder Yeshaya sur ton téléphone, avec la Bible et les enseignements.'],
    ['#/parametres', 'plus-marche', 'Paramètres', 'Mon prénom, la taille du texte, la voix, le thème, mes données.'],
    ['#/a-propos', 'plus-famille-eglise', 'À propos de Yeshaya', 'Qui sommes-nous ? Pour qui ? Pourquoi ?'],
    ['#/confidentialite', 'plus-lecture-banc', 'Confidentialité', 'Ce qui reste sur ton téléphone et ce que nous ne collectons pas.'],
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
              <a class="carte ligne" href={lien}>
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

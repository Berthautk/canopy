import { Icone, LogoComplet } from '../composants/Icone.jsx';

const ENGAGEMENTS = [
  ['bible', 'Une Parole fiable', 'La Bible Louis Segond 1910 et des enseignements fondés sur l\'Écriture.', '/assets/objets-bibliques/bible-ouverte.webp'],
  ['grandir', 'Une croissance réelle', 'T\'accompagner dans ta marche quotidienne avec Dieu.', '/assets/symboles/jeune-pousse.webp'],
  ['groupe', 'Un témoignage concret', 'T\'équiper pour annoncer l\'Évangile avec confiance et simplicité.', '/assets/evangelisation/dialogue-avec-un-ancien.webp'],
  ['horsligne', 'Un accès pour tous', 'Des contenus légers, disponibles hors ligne, même sans internet.', '/assets/personnages/femme-souriante.webp'],
  ['bouclier', 'Un usage sûr et respectueux', 'Sans compte, sans publicité, et respectueux de ta vie privée.', null],
];

const PRINCIPES = ['100 % gratuit', 'Aucune publicité', 'Aucun compte', 'Ton journal et tes notes restent sur ton téléphone', 'Fonctionne sans internet'];

// Écran 14 : à propos.
export function APropos() {
  return (
    <div class="page apropos">
      <div class="apropos__hero">
        <img src="/assets/symboles/bible-dans-la-lumiere.webp" alt="" />
      </div>

      <section class="carte apropos__nom">
        <h2><LogoComplet carte class="apropos__embleme" width="190" height="190" /></h2>
        <span class="pastille pastille--or">Signification du nom</span>
        <p class="apropos__sauve">L'Éternel sauve.</p>
        <p>Ce salut est en Jésus :</p>
        <blockquote>« tu lui donneras le nom de Jésus ; c’est lui qui sauvera son peuple de ses péchés. »<small>Matthieu 1.21</small></blockquote>
        <p>Yeshaya est le nom hébreu du prophète Ésaïe. Il signifie : « l'Éternel est salut ».</p>
      </section>

      <nav class="mn-bloc" aria-label="Nouveautés"><a class="mq-ligne mq-ligne--carre" href="#/nouveautes"><i class="carre carre--orange"><Icone nom="nouveautes" taille={22} /></i><span><b>Nouveautés</b><small>Ce qui a changé dans l'application</small></span><Icone nom="chevron" taille={22} /></a></nav>

      <h2 class="titre-section">Pourquoi Yeshaya ?</h2>
      <section class="carte apropos__texte">
        <p>Beaucoup de chrétiens ont un téléphone simple, une connexion lente et peu de données.
          Yeshaya leur offre gratuitement la Bible, la prière, des enseignements et des outils pour partager leur foi,
          dans une application légère qui fonctionne même sans internet.</p>
      </section>

      <h2 class="titre-section">Notre vision</h2>
      <section class="carte apropos__texte">
        <p>Conduire chaque personne à Jésus-Christ, l'affermir dans la foi, et en faire un disciple qui prie, qui grandit dans la sainteté et qui annonce l'Évangile autour de lui.</p>
      </section>

      <section class="carte apropos__mission">
        <span class="apropos__mission-icone"><Icone nom="cible" taille={30} /></span>
        <div>
          <h3>Notre mission</h3>
          <p>T'aider à connaître Jésus-Christ, à grandir dans la foi et à partager l'Évangile autour de toi,
            de façon simple, pratique et accessible.</p>
        </div>
      </section>

      <h2 class="titre-section">Pour qui est Yeshaya ?</h2>
      <section class="carte apropos__texte">
        <p>Yeshaya est un outil d'évangélisation, d'affermissement et d'accompagnement des nouveaux convertis.
          Il aide chaque croyant à grandir dans la foi.</p>
        <p>Yeshaya ne fait pas le travail à ta place.
          Il demande de lire, d'écouter, de prier et de mettre en pratique, un peu chaque jour.</p>
        <p>Si tu veux développer ta relation avec Dieu et t'y engager, Yeshaya va t'aider.</p>
      </section>

      <a class="bouton bouton--or pa-bouton" href="#/partager"><Icone nom="partager" taille={22} />Partager Yeshaya</a>

      <h2 class="titre-section titre-orne">Nos 5 engagements</h2>
      <ol class="engagements">
        {ENGAGEMENTS.map(([icone, titre, texte, image], i) => (
          <li class="carte engagement">
            <span class="engagement__icone"><Icone nom={icone} /></span>
            <div class="engagement__corps">
              <h3><span class="engagement__num">{i + 1}</span> {titre}</h3>
              <p>{texte}</p>
            </div>
            {image && <img src={image} alt="" loading="lazy" />}
          </li>
        ))}
      </ol>

      <h2 class="titre-section">Nos principes</h2>
      <ul class="carte principes">
        {PRINCIPES.map((p) => <li><Icone nom="verifie" taille={20} /> {p}</li>)}
      </ul>

      <section class="carte radio">
        <span class="ligne__icone"><Icone nom="radio" /></span>
        <div class="ligne__corps">
          <h3>Radio Yeshaya</h3>
          <p class="ligne__desc">Une écoute continue d'enseignements et de louanges.</p>
        </div>
        <span class="pastille pastille--or">Bientôt</span>
      </section>

      <h2 class="titre-section">Crédits</h2>
      <section class="carte apropos__texte credits">
        <p><strong>Bible :</strong> Louis Segond 1910, domaine public. Autres versions proposées dans la lecture (Darby, David Martin 1744, Perret-Gentil et Rilliet 1872, King James 1769) : textes du domaine public, d'après le projet libre « bible_databases » (scrollmapper).</p>
        <p><strong>Enseignements, prières et parcours :</strong> rédigés pour Yeshaya, à relire par un pasteur. Les programmes « Prier pour un proche » viennent de fiches de prière utilisées en famille. Les classiques (Spurgeon, Murray, Bounds) sont du domaine public, traduits pour Yeshaya.</p>
        <p><strong>Polices :</strong> Figtree et Literata (SIL Open Font License), hébergées dans l'application. Icônes : Lucide (licence ISC).</p>
        <p><strong>Icônes :</strong> dessinées pour Yeshaya, dans le style de Lucide (licence ISC).</p>
        <p><strong>Illustrations :</strong> créées pour Yeshaya.</p>
        <p class="ligne__desc">Version {__VERSION__}</p>
      </section>
    </div>
  );
}

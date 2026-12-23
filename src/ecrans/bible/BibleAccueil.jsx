import { leJour } from '../../outils/jour.js';
import { useState, useEffect } from 'preact/hooks';
import { etatsVersions, verifierVersion, telechargerVersion } from '../../bible/bible.js';
import { notifier } from '../../composants/Notification.jsx';
import { Icone } from '../../composants/Icone.jsx';
import { cheminLire } from '../../composants/Verset.jsx';
import { positionLecture, lectureFermee, annotations } from '../../donnees/annotations.js';
import { PAR_CODE, lireReference } from '../../bible/references.js';
import { useSignal } from '../../outils/signal.js';
import { aller } from '../../outils/routeur.js';
import { lectureAReprendre } from './ReprendreLecture.jsx';
import { plan, bilan, etapesDuJour, joursManques, grouper, lienLecture } from '../../bible/plans.js';
import { versionActive, PAR_ID } from '../../bible/versions.js';
import { reglages } from '../../donnees/reglages.js';
import { SUJETS } from '../../donnees/contenu.js';
import { ficheDuJour, ficheAujourdhui, aLecon } from '../../donnees/priereDuJour.js';

const Titre = ({ titre, lien, texte }) => <div class="mq-equipe__entete"><h2 class="mq-titre">{titre}</h2>{lien && <a href={lien}>{texte} ›</a>}</div>;
const Ligne = ({ lien, image, titre, texte, children }) => (
  <a class="mq-ligne" href={lien}><img src={image} alt="" loading="lazy" /><span><b>{titre}</b><small>{texte}</small>{children}</span><Icone nom="chevron" taille={20} /></a>);

// Un seul champ : une référence ouvre le passage, un mot ouvre la recherche.
function Chercher() {
  const [q, setQ] = useState('');
  const envoyer = (e) => {
    e.preventDefault();
    const t = q.trim(), r = t && lireReference(t);
    aller(r ? cheminLire(r) : 'bible/recherche' + (t ? '?q=' + encodeURIComponent(t) : ''));
  };
  return (
    <form class="ba-cherche" role="search" onSubmit={envoyer}>
      <Icone nom="recherche" taille={20} />
      <input type="search" value={q} onInput={(e) => setQ(e.currentTarget.value)} placeholder="Jean 3.16, paix, pardon…" aria-label="Chercher un verset, un mot ou un sujet" enterkeyhint="search" />
      <button type="submit">Chercher</button>
    </form>
  );
}

// La lecture en cours. Jamais rien lu : l'Évangile de Jean. Rappel fermé par la personne : elle choisit son livre.
function MaLecture() {
  const pos = useSignal(positionLecture); useSignal(lectureFermee);
  const p = lectureAReprendre(), l = p && PAR_CODE[p.code], nb = l?.chapitres.length;
  const c = p ? { quand: 'Continue ta lecture', titre: `${p.code === 'PSA' ? 'Psaume' : l.nom} ${p.c}`, sous: [p.v && 'Verset ' + p.v, nb > 1 && `chapitre ${p.c} sur ${nb}`].filter(Boolean).join(' · '), bouton: 'Continuer', lien: `#/bible/lire/${p.code}/${p.c}${p.v ? '/' + p.v : ''}`, ecoute: `#/bible/lire/${p.code}/${p.c}?ecouter=1` }
    : pos ? { quand: 'Lire la Bible', titre: 'Choisis un livre', sous: "66 livres, de la Genèse à l'Apocalypse", bouton: 'Ouvrir la Bible', lien: '#/bible/livres' }
      : { quand: 'Par où commencer ?', titre: "L'Évangile de Jean", sous: `${PAR_CODE.JHN.chapitres.length} chapitres · Découvre qui est Jésus`, bouton: 'Commencer', lien: '#/bible/lire/JHN/1', ecoute: '#/bible/lire/JHN/1?ecouter=1' };
  return (
    <section class="pj ba-lecture" aria-label={c.quand}>
      <img src="/assets/photos/bible-ouverte-table.webp" alt="" />
      <p class="pj__quand">{c.quand}</p>
      <h2>{c.titre}</h2>
      <p class="pj__passage">{c.sous.charAt(0).toUpperCase() + c.sous.slice(1)}</p>
      <div class={'ba-boutons' + (c.ecoute ? '' : ' ba-boutons--un')}>
        <a class="mq-bouton" href={c.lien}>{c.bouton}</a>
        {c.ecoute && <a class="ba-ecouter" href={c.ecoute}><Icone nom="son" taille={20} /> Écouter</a>}
      </div>
    </section>
  );
}

function MonPlan() {
  const p = useSignal(plan), image = '/assets/plus/plan-bible-v3.webp';
  if (!p) return <Ligne lien="#/bible/plan" image={image} titre="Lire la Bible en un an" texte="Quelques chapitres par jour, à ton rythme" />;
  const b = bilan(p), suite = etapesDuJour(p).find((x) => !x.lu), jour = grouper(b.aujourdhui).map((g) => g.libelle).join(', '), retard = joursManques(p).length;
  return (
    <Ligne lien={suite && !retard ? lienLecture(suite) : '#/bible/plan'} image={image} titre={'Ma Bible en un an · jour ' + b.jour}
      texte={(suite ? "Aujourd'hui : " + jour : jour ? 'Lecture du jour terminée' : "Rien de prévu aujourd'hui") + (retard ? ` · ${retard} jour${retard > 1 ? 's' : ''} à rattraper` : '')}>
      <i class="pj-barre" aria-hidden="true"><u style={{ width: Math.max(b.lus ? 1 : 0, (b.lus / b.total) * 100) + '%' }} /></i>
    </Ligne>
  );
}

function MaMeditation() {
  useSignal(ficheDuJour);
  const f = ficheAujourdhui();
  return <Ligne lien="#/bible/meditation" image="/assets/plus/meditation-v3.webp" titre="Méditation du jour" texte={aLecon(f) ? `${f.passage} · ${f.lecon.titre}` : 'Un verset, quelques mots pour le comprendre, une prière'} />;
}

const SIX_SUJETS = ['paix', 'peur', 'pardon', 'maladie', 'famille', 'esperance'];
const SIX_LIVRES = ['GEN', 'PSA', 'PRO', 'MAT', 'JHN', 'ROM'];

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
    <section class="mq-carte ba-horsligne">
      <span><b>Lire sans internet</b>
        <small>{enCours ? `Téléchargement… ${e.fait} / ${e.total} livres` : e.statut === 'erreur' ? `Connexion interrompue (${e.fait} / ${e.total} livres)` : e.fait ? `Déjà ${e.fait} livre${e.fait > 1 ? 's' : ''} sur 66` : 'Environ 4,5 Mo, une seule fois'}</small></span>
      {!enCours && <button type="button" onClick={lancer}>{e.statut === 'erreur' || e.fait ? 'Terminer' : 'Télécharger'}</button>}
      {enCours && <i class="pj-barre" aria-hidden="true"><u style={{ width: Math.max(2, (e.fait / e.total) * 100) + '%' }} /></i>}
    </section>
  );
}

// Écran 15 : accueil de la Bible. Chercher, lire, ouvrir un livre, trouver un verset, retrouver ce qu'on a gardé.
export function BibleAccueil() {
  useSignal(reglages); useSignal(leJour);
  const notes = Object.values(useSignal(annotations)), gardes = notes.filter((a) => a.favori || a.couleur).length, ecrites = notes.filter((a) => a.note).length;
  const pluriel = (n, mot) => n > 0 && `${n} ${mot.split(' ').map((m) => m + (n > 1 ? 's' : '')).join(' ')}`;
  return (
    <div class="page mq bible-accueil">
      <section class="mq-prierehero ba-hero">
        <img src="/assets/photos/bible-vieil-homme.webp" alt="" />
        <div><h1>Bible</h1><p>Dieu te parle<br />par sa Parole.</p></div>
      </section>
      <Chercher />
      <MaLecture />
      <section class="pj-bloc">
        <Titre titre="Ouvrir la Bible" lien="#/bible/livres" texte="Les 66 livres" />
        <nav class="ba-sujets ba-portes" aria-label="Les deux Testaments">
          <a href="#/bible/livres/AT"><img src="/assets/objets-bibliques/rouleau-parchemin.webp" alt="" /><b>Ancien Testament<small>39 livres · dès la Genèse</small></b></a>
          <a href="#/bible/livres/NT"><img src="/assets/objets-bibliques/bible-ouverte.webp" alt="" /><b>Nouveau Testament<small>27 livres · dès Matthieu</small></b></a>
        </nav>
        <nav class="ba-livres" aria-label="Livres">{SIX_LIVRES.map((c) => <a href={'#/bible/livres/' + c}>{PAR_CODE[c].nom}</a>)}</nav>
      </section>
      <MonPlan />
      <MaMeditation />
      <section class="pj-bloc">
        <Titre titre="Un verset pour ce que tu vis" lien="#/bible/sujets" texte={SUJETS.length + ' sujets'} />
        <nav class="ba-sujets" aria-label="Versets par sujet">
          {SIX_SUJETS.map((id) => SUJETS.find((s) => s.id === id)).filter(Boolean).map((s) => <a href={'#/bible/sujets/' + s.id}><img src={s.image} alt="" loading="lazy" /><b>{s.titre}</b></a>)}
        </nav>
      </section>
      <section class="pj-bloc">
        <Titre titre="Garder et partager" />
        <Ligne lien="#/bible/ressources" image="/assets/plus/favoris-v3.webp" titre="Mes favoris et mes notes" texte={[pluriel(gardes, 'verset gardé'), pluriel(ecrites, 'note')].filter(Boolean).join(' · ') || 'Touche un verset en lisant pour le garder'} />
        <Ligne lien="#/bible/chemin" image="/assets/objets-bibliques/croix-sur-colline.webp" titre="Le chemin du salut" texte="Comprendre comment être sauvé, en 8 étapes" />
        <BibleHorsLigne />
      </section>
    </div>
  );
}

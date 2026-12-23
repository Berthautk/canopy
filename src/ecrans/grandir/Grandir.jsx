import { useState, useEffect } from 'preact/hooks';
import { Fermable } from '../../composants/Fermable.jsx';
import { Banniere } from '../../composants/Banniere.jsx';
import { Icone } from '../../composants/Icone.jsx';
import { BoutonLecture, BoutonTelecharger } from '../../composants/Audio.jsx';
import { BanniereNiveaux } from '../Accueil.jsx';
import { enseignementDuJour } from '../../donnees/contenu.js';
import { ENSEIGNEMENTS, AUDIOS, JOURS_PARCOURS, NIVEAUX, suiteDuNiveau, lienDe, ORIGINE_ENS } from '../../donnees/contenu.js';
import { parcours } from '../../donnees/priere.js';
import { useSignal } from '../../outils/signal.js';
import { lectures } from '../../donnees/lectures.js';
import { aller, route } from '../../outils/routeur.js';

function Enseignement({ e, n }) {
  const piste = AUDIOS[e.id], lu = useSignal(lectures).lus.includes(e.id);
  const lien = piste ? '#/ecouter/' + e.id : '#/grandir/enseignement/' + e.id;
  return (
    <article class="carte enseignement">
      <a href={lien} tabindex="-1" aria-hidden="true"><img src={e.image} alt="" loading="lazy" /></a>
      <a class="ligne__corps" href={lien}>
        <span class="ligne__titre" style="display:block">{n && <span class={'enseignement__num' + (lu ? ' enseignement__num--lu' : '')}>{lu ? <Icone nom="verifie" taille={13} /> : n}</span>}{e.titre} {e.exemple && <span class="etiquette-exemple">EXEMPLE</span>}</span>
        <span class="ligne__desc" style="display:block">{e.resume}</span>
        <span class="enseignement__meta"><Icone nom={piste ? 'musique' : 'bible'} taille={13} /> {piste ? `${e.auteur}${e.duree ? ' · ' + e.duree : ''}` : `À lire ou écouter · ${e.lecture_minutes} min${e.video ? ' · vidéo' : ''}`}</span>
      </a>
      {piste && <div class="enseignement__boutons"><BoutonLecture piste={piste} taille={40} /><BoutonTelecharger piste={piste} compact /></div>}
    </article>
  );
}

const PARCOURS = {
  'decouvrir-jesus': { lien: '#/grandir/decouvrir-jesus', image: '/assets/jesus/jesus-main-tendue.webp', titre: 'Découvrir Jésus : 10 leçons', desc: (p) => (p.dj?.length ? `${p.dj.length} leçon${p.dj.length > 1 ? 's' : ''} sur 10 terminée${p.dj.length > 1 ? 's' : ''}` : 'Qui est Jésus ? Comment lui donner ta vie ?'), progres: (p) => (p.dj?.length || 0) / 10 },
  'nouveau-converti': { lien: '#/grandir/nouveau-converti', image: '/assets/nouveau-converti/joie-de-la-rencontre.webp', titre: 'Nouveau converti : 30 jours', desc: (p) => (p.faits.length ? `${p.faits.length} jour${p.faits.length > 1 ? 's' : ''} sur ${JOURS_PARCOURS} terminé${p.faits.length > 1 ? 's' : ''}` : 'Bien commencer sa marche avec Jésus.'), progres: (p) => p.faits.length / JOURS_PARCOURS },
  accompagner: { lien: '#/accompagner', image: '/assets/photos/grandir-accompagnement.webp', titre: 'Accompagner', desc: () => 'À deux : un thème par semaine, puis une rencontre avec ton berger. Carnet, bilan de vie, fiches du berger.' },
  formation: { lien: '#/grandir/formation', image: '/assets/symboles/croix-coucher-de-soleil.webp', titre: 'Leçons d\'affermissement · 38 leçons', desc: () => "L'affermissement sur deux ans : enseignements, questions et travail de la semaine." },
  orizon: { lien: '#/orizon', image: '/assets/temoignage/chaines-brisees.webp', titre: '90 jours pour se libérer de la masturbation et de la pornographie', desc: () => 'Vaincre en 90 jours : chaque jour, un enseignement et une prière.' },
};

function CarteParcours({ id, p }) {
  const x = PARCOURS[id]; if (!x) return null;
  return (
    <a class="carte parcours-carte" href={x.lien} style="margin-bottom:10px">
      <img src={x.image} alt="" />
      <span class="ligne__corps">
        <span class="ligne__titre" style="display:block">{x.titre}</span>
        <span class="ligne__desc" style="display:block">{x.desc(p)}</span>
        {x.progres && <span class="progression progression--fine"><span style={{ width: x.progres(p) * 100 + '%' }} /></span>}
      </span>
      <Icone nom="chevron" taille={20} />
    </a>
  );
}

const seriesDe = (N) => N.groupes?.length ? N.groupes : [{ titre: N.nom + ' · ' + N.sous_titre, description: N.description, enseignements: N.enseignements }];

// Carte d'une série : grande, visible, avec le nombre d'enseignements et la progression.
function CarteSerie({ niv, gi, g, parId, lus }) {
  const l = g.enseignements.filter((id) => parId[id]), faits = l.filter((id) => lus.includes(id)).length, img = parId[l[0]]?.image;
  const prevus = g.plan?.length || 0;   // plan complet annoncé : on montre aussi ce qui reste à venir
  if (!l.length && !prevus) return null;   // série encore en préparation
  return (
    <a class="carte serie-carte" href={`#/grandir/serie/${niv}/${gi}`}>
      {img && <img src={img} alt="" loading="lazy" />}
      <span class="serie-carte__corps">
        <b>{g.titre}</b>
        <span class="serie-carte__nb">{prevus ? `${prevus} leçon${prevus > 1 ? 's' : ''} · ${l.length} prête${l.length > 1 ? 's' : ''}` : `${l.length} enseignement${l.length > 1 ? 's' : ''}`}{faits ? ` · ${faits} lu${faits > 1 ? 's' : ''}` : ''}</span>
        {faits > 0 && <span class="progression progression--fine"><span style={{ width: (faits / l.length) * 100 + '%' }} /></span>}
      </span>
      <Icone nom="chevron" taille={20} />
    </a>
  );
}

// Page d'une série : tous ses enseignements, dans l'ordre conseillé.
export function SerieEnseignements({ niv, gi }) {
  const N = NIVEAUX.find((x) => x.id === niv); const series = N ? seriesDe(N) : []; const g = series[+gi];
  const parId = Object.fromEntries(ENSEIGNEMENTS.map((e) => [e.id, e]));
  if (!g) return <div class="page"><p class="ligne__desc" style="margin-top:16px">Série introuvable.</p></div>;
  const l = g.enseignements.filter((id) => parId[id]), suivante = series[+gi + 1];
  return (
    <div class="page">
      <p class="pastille pastille--or" style="margin-top:12px;display:inline-block">{N.nom} · série {+gi + 1} sur {series.length}</p>
      <h2 style="margin:8px 4px 4px">{g.titre}</h2>
      <p class="ligne__desc" style="margin:0 4px 12px">{g.description} L'ordre est conseillé, mais tout est libre.</p>
      <div class="liste">{g.plan?.length
        ? g.plan.map((x, i) => parId[x.id]
          ? <Enseignement e={parId[x.id]} n={i + 1} />
          : <div class="carte ligne" style="opacity:.65"><span class="ligne__corps"><span class="ligne__titre" style="display:block">{i + 1}. {x.titre}</span><span class="ligne__desc">Bientôt disponible.</span></span></div>)
        : l.map((id, i) => <Enseignement e={parId[id]} n={i + 1} />)}</div>
      {suivante
        ? <a class="bouton bouton--contour" style="width:100%;margin-top:14px" href={`#/grandir/serie/${niv}/${+gi + 1}`}>Série suivante : {suivante.titre} <Icone nom="chevron" taille={18} /></a>
        : <a class="bouton bouton--contour" style="width:100%;margin-top:14px" href="#/grandir/enseignements">Voir les autres niveaux</a>}
    </div>
  );
}

// Faire descendre l'écran jusqu'à un endroit, sous l'en-tête (après que le contenu a changé).
const allerA = (id) => setTimeout(() => {
  const el = document.getElementById(id); if (!el) return;
  const haut = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--haut-entete')) || 110;
  scrollTo({ top: el.getBoundingClientRect().top + scrollY - haut - 8, behavior: 'smooth' });
}, 60);

const simple = (t) => (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Écran 6 : Grandir. Les enseignements sont rangés par niveaux qui montent (Fondations, puis Maturité 1, 2, 3).
// Tout reste libre : on peut ouvrir n'importe quel enseignement, dans n'importe quel ordre.
const PHOTOS_NIVEAUX = ['/assets/photos/grandir-planter-arbre.webp', '/assets/photos/grandir-groupe-manguier.webp', '/assets/photos/grandir-etude-bureau.webp', '/assets/photos/prier-colline-soleil.webp', '/assets/photos/grandir-notes-lampe.webp', '/assets/photos/grandir-accompagnement.webp', '/assets/photos/banniere-grandir.webp'];

// Explorer par thèmes (maquette 14) : six grands thèmes, trouvés par mots dans le titre, le résumé et le thème.
const THEMES_ENS = [
  ['priere', 'priere', 'Prière et intimité avec Dieu', '/assets/maquette/h-priere-homme.webp', /pri[eè]re|intimit|adoration|louange|je[uû]ne|prier/],
  ['famille', 'accueil', 'Famille, foyer et relations', '/assets/temoignage/famille-restauree.webp', /\bfamilles?\b|\bfoyers?\b|mariage|\bcouples?\b|\benfants?\b|\bparents\b|copinage|celibat|fian[cç]|\bami(s|tie)\b|\bepou/],
  ['travail', 'cible', 'Travail, argent et projets', '/assets/temoignage/reussite-au-travail.webp', /travail|argent|riche|prosperit|dime|finance|projet|metier|pauvre|dette|economi/],
  ['delivrance', 'bouclier', 'Délivrance et combat spirituel', '/assets/temoignage/chaines-brisees.webp', /delivr|combat|demon|diable|sorcel|occult|satan|ennemi|armure|liberat/],
  ['foi', 'etoile', 'Foi, espérance et caractère', '/assets/symboles/jeune-pousse.webp', /\bfoi\b|esper|caract|sanctif|saintet|purete|humil|patience|pardon|colere|fruit/],
  ['eglise', 'groupe', 'Église, service et évangélisation', '/assets/photos/plus-famille-eglise.webp', /\beglises?\b|\bservi(r|ce|teur)|evangel|mission|temoign|annoncer/],
];
const dansTheme = (e, re) => re.test(simple(e.titre + ' ' + e.resume + ' ' + e.theme));

// Mon parcours en cours (maquette 14) : la série où l'on en est, la leçon, la progression et « Continuer ».
function ParcoursEnCours({ lus, p, dernier }) {
  let n = null, suite = [], e = null;
  const niv = dernier ? NIVEAUX.find((x) => suiteDuNiveau(x).some((y) => y.id === dernier)) : null;
  for (const x of niv ? [niv, ...NIVEAUX] : NIVEAUX) {
    const s = suiteDuNiveau(x), faits = s.filter((y) => estFait(y, lus, p)).length;
    if (faits < s.length && (x === niv || faits > 0)) { n = x; suite = s; break; }
  }
  if (!n) { n = NIVEAUX[0]; suite = suiteDuNiveau(n); }
  e = (dernier && suite.find((y) => y.id === dernier && !estFait(y, lus, p))) || suite.find((y) => !estFait(y, lus, p)) || suite[0];
  if (!e) return null;
  const faits = suite.filter((y) => estFait(y, lus, p)).length, pct = Math.round((faits / suite.length) * 100);
  const rang = suite.indexOf(e) + 1;
  return (
    <section class="cat-encours">
      <a class="cat-encours__img" href={lienDe(e)}><img src={e.image || PHOTOS_NIVEAUX[0]} alt="" loading="lazy" /></a>
      <div class="cat-encours__info">
        <span class="pastille pastille--or pastille--mini">Série : {n.nom}</span>
        <b>{n.sous_titre}</b>
        <small>Leçon {rang} sur {suite.length} : {e.titre}</small>
        <div class="bb-encours__ligne"><div class="progression progression--fine"><span style={{ width: Math.max(pct, 2) + '%' }} /></div><i>{pct} %</i></div>
      </div>
      <a class="cat-encours__go" href={lienDe(e)}><Icone nom="lecture" taille={18} /> {faits ? 'Continuer' : 'Commencer'}</a>
    </section>
  );
}

export function Enseignements() {
  const [q, setQ] = useState(() => route.valeur.params.q || '');
  const theme = THEMES_ENS.find((t) => t[0] === route.valeur.params.theme);
  const p = useSignal(parcours), { lus, dernier, dernierLe } = useSignal(lectures);
  const parId = Object.fromEntries(ENSEIGNEMENTS.map((e) => [e.id, e]));
  const mot = simple(q.trim());
  const trouves = theme && mot.length < 2 ? ENSEIGNEMENTS.filter((e) => dansTheme(e, theme[4])) : mot.length > 1 ? ENSEIGNEMENTS.filter((e) => simple(e.titre + ' ' + e.resume + ' ' + e.theme + ' ' + e.auteur).includes(mot))
    .sort((a, b) => simple(b.titre).includes(mot) - simple(a.titre).includes(mot)) : null;
  const reprise = dernier && !lus.includes(dernier) ? parId[dernier] : null;
  return (
    <div class="page cat">
      <section class="cat-hero">
        <img src="/assets/photos/grandir-pasteur-enseigne.webp" alt="" />
        <div class="cat-hero__texte">
          <h1>Enseignements</h1>
          <p>Des leçons simples et profondes pour grandir avec Dieu.</p>
        </div>
        <form class="barre-recherche" onSubmit={(e) => e.preventDefault()} role="search">
          <Icone nom="recherche" taille={18} />
          <input class="barre-recherche__champ" type="search" value={q} onInput={(e) => setQ(e.currentTarget.value)} placeholder="Rechercher un enseignement…" aria-label="Chercher un enseignement" />
        </form>
      </section>

      {trouves ? <>
        <a class="cat-retour" href="#/grandir/enseignements"><Icone nom="retour" taille={18} /> Tous les enseignements</a>
        {theme && mot.length < 2 && <h2 class="titre-section en-titre">{theme[2]}</h2>}
        <p class="ligne__desc" style="margin:10px 4px">{trouves.length} enseignement{trouves.length > 1 ? 's' : ''} trouvé{trouves.length > 1 ? 's' : ''}</p>
        <div class="liste">{trouves.map((e) => <Enseignement e={e} />)}</div>
      </> : <>

      <ParcoursEnCours lus={lus} p={p} dernier={dernier} />

      <section class="mq-liste-bloc" style="margin-top:20px">
        <h2 class="mq-liste-titre">Les niveaux, dans l'ordre</h2>
        <p class="ligne__desc" style="margin:0 4px">Commence par le premier. Rien n'est verrouillé : tu peux ouvrir celui que tu veux.</p>
        <ul class="mq-liste">
          {NIVEAUX.map((n, i) => {
            const suite = suiteDuNiveau(n), faits = suite.filter((x) => estFait(x, lus, p)).length;
            return (
              <li><a href={'#/grandir/niveau/' + n.id}>
                <span class="mq-liste__rang" aria-hidden="true">{i + 1}</span>
                <img class="mq-liste__img" src={PHOTOS_NIVEAUX[i]} alt="" width="56" height="56" loading="lazy" />
                <span class="mq-liste__txt"><b>{n.nom}</b><small>{n.sous_titre}</small><small>{suite.length} enseignements{faits ? ` · ${faits} lu${faits > 1 ? 's' : ''}` : ''}</small></span>
                <Icone nom="chevron" taille={18} />
              </a></li>);
          })}
        </ul>
      </section>

      <section class="mq-liste-bloc" style="margin-top:20px">
        <h2 class="mq-liste-titre">Leçons du jour</h2>
        <ul class="mq-liste">
          <li><a href="#/grandir/lecons-du-jour">
            <img class="mq-liste__img" src="/assets/photos/prier-colline-soleil.webp" alt="" width="56" height="56" loading="lazy" />
            <span class="mq-liste__txt"><b>Leçons du jour</b><small>Les leçons de Prier comme Paul déjà parues, à relire ou à réécouter</small></span>
            <Icone nom="chevron" taille={18} />
          </a></li>
        </ul>
      </section>

      <section class="mq-liste-bloc" style="margin-top:20px">
        <h2 class="mq-liste-titre">Ou choisis un sujet</h2>
        <ul class="mq-liste">
          {THEMES_ENS.map(([id, , nom, img, re]) => (
            <li><a href={'#/grandir/enseignements?theme=' + id}>
              <img class="mq-liste__img" src={img} alt="" width="56" height="56" loading="lazy" />
              <span class="mq-liste__txt"><b>{nom}</b><small>{ENSEIGNEMENTS.filter((e) => dansTheme(e, re)).length} enseignements</small></span>
              <Icone nom="chevron" taille={18} />
            </a></li>))}
          <li><a href="#/grandir/tous">
            <img class="mq-liste__img" src={PHOTOS_NIVEAUX[6]} alt="" width="56" height="56" loading="lazy" />
            <span class="mq-liste__txt"><b>Tous les enseignements</b><small>La liste complète ({ENSEIGNEMENTS.length}), par auteur ou par thème</small></span>
            <Icone nom="chevron" taille={18} />
          </a></li>
        </ul>
      </section>

      </>}
    </div>
  );
}

// La liste complète : par thème, par auteur, ou tous. Page à part (avec retour), ouverte par « Voir tout ».
export function TousEnseignements() {
  const [vue, setVue] = useState('themes');
  const cle = vue === 'themes' ? 'theme' : 'serie';
  const groupes = [...new Set(ENSEIGNEMENTS.map((e) => e[cle] || 'Autres'))];
  return (
    <div class="page cat">
      <header class="niveau-page__tete niveau-page__tete--photo" style={{ backgroundImage: `linear-gradient(180deg, rgba(14, 20, 40, .66), rgba(14, 20, 40, .9)), url(${PHOTOS_NIVEAUX[6]})` }}>
        <h1>Tous les enseignements</h1>
        <p class="niveau-page__sous">Par thème, par auteur, ou la liste complète</p>
        <p class="ligne__desc"><b>{ENSEIGNEMENTS.length} enseignements</b></p>
      </header>
      <div class="onglets-internes" role="tablist" style="margin-top:12px">
        <button role="tab" aria-selected={vue === 'themes'} onClick={() => setVue('themes')}>Par thème</button>
        <button role="tab" aria-selected={vue === 'series'} onClick={() => setVue('series')}>Auteurs</button>
        <button role="tab" aria-selected={vue === 'tous'} onClick={() => setVue('tous')}>Tous<span class="onglets-internes__nb">{ENSEIGNEMENTS.length}</span></button>
      </div>
      {vue === 'tous'
        ? <div class="liste" style="margin-top:10px">{ENSEIGNEMENTS.map((e) => <Enseignement e={e} />)}</div>
        : groupes.map((g) => (
          <section>
            <h2 class="titre-section">{g}</h2>
            <div class="liste">{ENSEIGNEMENTS.filter((e) => (e[cle] || 'Autres') === g).map((e) => <Enseignement e={e} />)}</div>
          </section>
        ))}
    </div>
  );
}

// Les sujets que les lecteurs ouvrent le plus (d'après les statistiques anonymes de l'espace administrateur).
const PLUS_LUS = ['affermissement-1-le-salut', 'enseignement-religieux-ou-chretien', 'enseignement-chretien-et-copinage'];


// Un élément de la suite est « fait » selon sa nature : enseignement lu, leçon ou jour terminé.
const estFait = (x, lus, p) => (x.type === 'nc' ? (p.faits || []).includes(x.n) : x.type === 'dj' ? (p.dj || []).includes(x.n) : x.type === 'orizon' ? false : lus.includes(x.id));

// Une carte par niveau : on voit tout de suite où l'on en est (« 5 lus sur 42 »).
function CarteNiveau({ n, i, lus, p }) {
  const suite = suiteDuNiveau(n), faits = suite.filter((x) => estFait(x, lus, p)).length;
  const img = ENSEIGNEMENTS.find((e) => e.id === suite.find((x) => x.type === 'ens')?.id)?.image;
  return (
    <a class={'carte niveau-carte niveau-carte--' + i} href={'#/grandir/niveau/' + n.id}>
      {img && <img src={img} alt="" loading="lazy" />}
      <span class="ligne__corps">
        <span class="niveau-carte__marche" aria-hidden="true">{Array.from({ length: i + 1 }, () => <i />)}</span>
        <span class="ligne__titre" style="display:block">{n.nom}</span>
        <span class="ligne__desc" style="display:block">{n.sous_titre}</span>
        <span class="ligne__desc" style="display:block"><b>{suite.length} enseignements</b>{faits ? ` · ${faits} lu${faits > 1 ? 's' : ''}` : ''}</span>
        {faits > 0 && <span class="progression progression--fine"><span style={{ width: (faits / suite.length) * 100 + '%' }} /></span>}
      </span>
      <Icone nom="chevron" taille={20} />
    </a>
  );
}

// Une ligne de la suite d'un niveau : ENS3 + le titre. On sait tout de suite lequel est lu.
function LigneEns({ x, lu, suivant }) {
  const e = x.type === 'ens' ? ENSEIGNEMENTS.find((y) => y.id === x.id) : null, piste = x.type === 'ens' ? AUDIOS[x.id] : null;
  const detail = x.type === 'ens' || !ORIGINE_ENS[x.type] ? `${piste ? 'À écouter' : 'À lire ou écouter'}${e?.lecture_minutes ? ` · ${e.lecture_minutes} min` : ''}` : `${ORIGINE_ENS[x.type]}${x.n ? ' ' + x.n : ''}`;
  return (
    <a class={'carte ligne ens-ligne' + (lu ? ' ens-ligne--lu' : '') + (suivant ? ' ens-ligne--suivant' : '')} href={lienDe(x)}>
      <span class="ens-ligne__num" aria-hidden="true">{lu ? <Icone nom="verifie" taille={16} /> : <b>{x.num}</b>}</span>
      <span class="ligne__corps">
        <span class="ligne__titre" style="display:block">{x.titre}</span>
        <span class="ligne__desc">{detail}</span>
        {suivant && <span class="pastille pastille--or pastille--mini" style="margin-top:4px;justify-self:start">À faire maintenant</span>}
      </span>
      <Icone nom="chevron" taille={20} />
    </a>
  );
}

// La page d'un niveau : son nom en grand, puis tous ses enseignements, numérotés dans l'ordre, du premier au dernier.
export function NiveauEnseignements({ id }) {
  const n = NIVEAUX.find((x) => x.id === id), { lus } = useSignal(lectures), p = useSignal(parcours);
  const [ouverte, setOuverte] = useState(null);
  useEffect(() => { if (n) try { localStorage.setItem('yeshaya:niveau-grandir', n.id); } catch { /* stockage indisponible */ } }, [id]);   // la leçon du jour suit le dernier niveau ouvert
  if (!n) return <div class="page"><p class="ligne__desc" style="margin-top:16px">Niveau introuvable.</p></div>;
  const i = NIVEAUX.indexOf(n), suite = suiteDuNiveau(n), faits = suite.filter((x) => estFait(x, lus, p)).length;
  const prochain = suite.find((x) => !estFait(x, lus, p)), suivantNiveau = NIVEAUX[i + 1];
  return (
    <div class="page niveau-page">
      <header class="niveau-page__tete niveau-page__tete--photo" style={{ backgroundImage: `linear-gradient(180deg, rgba(14, 20, 40, .66), rgba(14, 20, 40, .9)), url(${PHOTOS_NIVEAUX[i]})` }}>
        <span class="niveau-carte__marche" aria-hidden="true">{Array.from({ length: i + 1 }, () => <i />)}</span>
        <h1>{n.nom}</h1>
        <p class="niveau-page__sous">{n.sous_titre}</p>
        <p>{n.description}</p>
        <p class="ligne__desc"><b>{suite.length} enseignements</b> · {faits} lu{faits > 1 ? 's' : ''}</p>
        <div class="progression progression--fine"><span style={{ width: (faits / Math.max(1, suite.length)) * 100 + '%' }} /></div>
        {prochain && <a class="bouton bouton--or" style="width:100%;margin-top:12px" href={lienDe(prochain)}><span class="bouton__duo"><b>{faits ? 'Continuer' : 'Commencer'}</b><small>{prochain.titre}</small></span> <Icone nom="chevron" taille={18} /></a>}
      </header>
      {n.outils && (
        <section class="mq-liste-bloc" style="margin-top:14px">
          <h2 class="mq-liste-titre">{n.outils.titre}</h2>
          <p class="ligne__desc" style="margin:0 4px">{n.outils.texte}</p>
          <div class="bb-outils" role="list">
            {n.outils.items.map((o) => (
              <a role="listitem" href={o.lien}><span class="mq-liste__ic"><Icone nom={o.icone} /></span><b>{o.titre}</b><small>{o.texte}</small></a>))}
          </div>
        </section>)}
      {n.etapes.map((et, ei) => {
        const l = suite.filter((x) => x.etape === ei); if (!l.length) return null;
        const lusIci = l.filter((x) => estFait(x, lus, p)).length, est = ouverte === ei;
        // Pas d'étapes nommées : la liste s'affiche telle quelle.
        if (!et.titre) return <div class="liste" style="margin-top:12px">{l.map((x) => <LigneEns x={x} lu={estFait(x, lus, p)} suivant={prochain?.id === x.id} />)}</div>;
        return (
          <section class={'carte niveau-etape' + (est ? ' niveau-etape--ouverte' : '')}>
            <button class="niveau-etape__titre" aria-expanded={est} onClick={() => setOuverte(est ? -1 : ei)}>
              <span class="niveau-etape__num">{lusIci === l.length ? <Icone nom="verifie" taille={16} /> : ei + 1}</span>
              <span class="ligne__corps"><b>{et.titre}</b><small>{l.length} enseignement{l.length > 1 ? 's' : ''}{lusIci ? ` · ${lusIci} lu${lusIci > 1 ? 's' : ''}` : ''}</small></span>
              <span class="accordeon__rond"><Icone nom="chevron" taille={20} /></span>
            </button>
            {est && <div class="niveau-etape__corps">
              {et.description && <p class="ligne__desc" style="margin:0 2px 10px">{et.description}</p>}
              <div class="liste">{l.map((x) => <LigneEns x={x} lu={estFait(x, lus, p)} suivant={prochain?.id === x.id} />)}</div>
            </div>}
          </section>
        );
      })}
      {suivantNiveau
        ? <a class="bouton bouton--contour" style="width:100%;margin-top:14px" href={'#/grandir/niveau/' + suivantNiveau.id}>Niveau suivant : {suivantNiveau.nom} <Icone nom="chevron" taille={18} /></a>
        : null}
      <a class="bouton bouton--contour" style="width:100%;margin-top:8px" href="#/grandir">Tous les niveaux</a>
    </div>
  );
}

// Écran 6 : Grandir. On ne voit que les blocs (Fondations, Maturité 1, 2…) ; chaque enseignement se cache derrière son bloc.
// En bas : le suivi des nouveaux convertis, les outils du disciple, le parcours de 90 jours.
export function Grandir() {
  const { lus, dernier, dernierLe } = useSignal(lectures), p = useSignal(parcours);
  const [q, setQ] = useState('');
  const reprise = dernier && !lus.includes(dernier) ? ENSEIGNEMENTS.find((e) => e.id === dernier) : null;
  const cherche = (e) => { e.preventDefault(); if (q.trim()) aller('grandir/enseignements?q=' + encodeURIComponent(q.trim())); };
  return (
    <div class="page">
      <Banniere image="/assets/photos/banniere-grandir.webp" titre="Les enseignements" sous="Pour t'affermir dans la foi, niveau après niveau." />

      {reprise && (
        <Fermable cle="grandir-reprise" date={dernierLe} enfants={
        <a class="carte ligne carte-parcours" href={'#/grandir/enseignement/' + reprise.id} style="margin-top:12px">
          <img src={reprise.image} alt="" loading="lazy" />
          <span class="ligne__corps"><span class="pastille pastille--or pastille--mini">Reprendre</span>
            <span class="ligne__titre" style="display:block">{reprise.titre}</span>
            <span class="ligne__desc">Là où tu t'es arrêté</span></span>
          <Icone nom="chevron" taille={20} />
        </a>} />
      )}

      <div style="margin-top:12px"><BanniereNiveaux /></div>
      {(() => { const e = enseignementDuJour(new Date()); return e && (
        <a class="carte ligne carte-parcours" href={'#/grandir/enseignement/' + e.id} style="margin-top:12px">
          <img src={e.image} alt="" loading="lazy" />
          <span class="ligne__corps"><span class="pastille pastille--or pastille--mini">Enseignement du jour</span>
            <span class="ligne__titre" style="display:block">{e.titre}</span>
            <span class="ligne__desc">{e.lecture_minutes ? e.lecture_minutes + ' min de lecture' : ''}</span></span>
          <Icone nom="chevron" taille={20} />
        </a>); })()}

      <form class="barre-recherche" style="margin-top:16px" onSubmit={cherche} role="search">
        <Icone nom="recherche" taille={18} />
        <input class="barre-recherche__champ" type="search" value={q} onInput={(e) => setQ(e.currentTarget.value)} placeholder={`Chercher parmi les ${ENSEIGNEMENTS.length} enseignements`} aria-label="Chercher un enseignement" />
      </form>

      <h2 class="titre-section">Choisis ton niveau</h2>
      <p class="ligne__desc" style="margin:-6px 4px 10px">Touche un niveau pour voir ses enseignements, dans l'ordre. Les niveaux montent comme des marches ; rien n'est verrouillé.</p>
      <div class="liste">{NIVEAUX.map((n, i) => <CarteNiveau n={n} i={i} lus={lus} p={p} />)}</div>

    </div>
  );
}

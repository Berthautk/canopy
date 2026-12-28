import { leJour } from '../../outils/jour.js';
import { useState, useEffect } from 'preact/hooks';
import { Fermable } from '../../composants/Fermable.jsx';
import { Banniere } from '../../composants/Banniere.jsx';
import { Icone, Vignette } from '../../composants/Icone.jsx';
import { BoutonLecture, BoutonTelecharger } from '../../composants/Audio.jsx';
import { BanniereNiveaux, leconJesus, leconDeLaSerie } from '../Accueil.jsx';
import { sansPoint } from '../../outils/typographie.js';
import { ouEnEsTu } from '../../donnees/ouEnEsTu.js';
import { repriseLecture } from '../../composants/Lecteur.jsx';
import { ficheDuJour, ficheAujourdhui, aLecon, passageMedite } from '../../donnees/priereDuJour.js';
import { enseignementDuJour } from '../../donnees/contenu.js';
import { nomAuteur, ENSEIGNEMENTS, AUDIOS, JOURS_PARCOURS, NIVEAUX, NOMS_NIVEAUX, suiteDuNiveau, lienDe, ORIGINE_ENS, NOUVEAU_CONVERTI, DECOUVRIR_JESUS, DJ_FONDUS } from '../../donnees/contenu.js';
import { parcours } from '../../donnees/priere.js';
import { useSignal } from '../../outils/signal.js';
import { lectures } from '../../donnees/lectures.js';
import { ancienParcours } from '../../donnees/ancienParcours.js';
import { aller, remplacer, route } from '../../outils/routeur.js';
import { sujetDe } from '../../donnees/sujetDe.js';

function Enseignement({ e, n }) {
  const piste = AUDIOS[e.id], lu = useSignal(lectures).lus.includes(e.id);
  const lien = piste ? '#/ecouter/' + e.id : '#/grandir/enseignement/' + e.id;
  return (
    <article class="carte enseignement">
      <a href={lien} tabindex="-1" aria-hidden="true"><img src={e.image} alt="" loading="lazy" /></a>
      <a class="ligne__corps" href={lien}>
        <span class="ligne__titre" style="display:block">{n && <span class={'enseignement__num' + (lu ? ' enseignement__num--lu' : '')}>{lu ? <Icone nom="verifie" taille={13} /> : n}</span>}{e.titre} {e.exemple && <span class="etiquette-exemple">EXEMPLE</span>}</span>
        <span class="ligne__desc" style="display:block">{e.resume}</span>
        <span class="enseignement__meta"><Icone nom={piste ? 'musique' : 'bible'} taille={13} /> {piste ? `${nomAuteur(e.auteur)}${e.duree ? ' · ' + e.duree : ''}` : `À lire ou écouter · ${e.lecture_minutes} min${e.video ? ' · vidéo' : ''}`}</span>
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
  ['priere', 'priere', 'Prière et intimité avec Dieu', '/assets/maquette/h-priere-homme.webp', /pri[eè]re|intimit|adoration|louange|je[uû]ne|prier/, 'Prière'],
  ['famille', 'accueil', 'Famille, foyer et relations', '/assets/temoignage/famille-restauree.webp', /\bfamilles?\b|\bfoyers?\b|mariage|\bcouples?\b|\benfants?\b|\bparents\b|copinage|celibat|fian[cç]|\bami(s|tie)\b|\bepou/, 'Famille'],
  ['travail', 'cible', 'Travail, argent et projets', '/assets/temoignage/reussite-au-travail.webp', /travail|argent|riche|prosperit|dime|finance|projet|metier|pauvre|dette|economi/, 'Travail et argent'],
  ['delivrance', 'bouclier', 'Délivrance et combat spirituel', '/assets/temoignage/chaines-brisees.webp', /delivr|combat|demon|diable|sorcel|occult|satan|ennemi|armure|liberat/, 'Délivrance'],
  ['foi', 'etoile', 'Foi, espérance et caractère', '/assets/symboles/jeune-pousse.webp', /\bfoi\b|esper|caract|sanctif|saintet|purete|humil|patience|pardon|colere|fruit/, 'Foi et caractère'],
  ['eglise', 'groupe', 'Église, service et évangélisation', '/assets/photos/plus-famille-eglise.webp', /\beglises?\b|\bservi(r|ce|teur)|evangel|mission|temoign|annoncer/, 'Église et service'],
];
const dansTheme = (e, re) => re.test(simple(e.titre + ' ' + sujetDe(e.id) + ' ' + e.resume + ' ' + e.theme));

// Le vrai nom de chaque niveau : il dit de quoi il parle. « Maturité 1 » reste écrit dans la page du niveau.
const nomDe = (n) => NOMS_NIVEAUX[n.id] || n.sous_titre;

// La leçon à faire : celle qu'on a ouverte sans la finir, sinon la suivante du niveau en cours, sinon la toute première.
function maLecon(lus, p, dernier, profil) {
  // Pour la personne qui découvre Jésus : ses leçons d'abord.
  const l = profil === 'decouvre' && leconJesus(p, lus);
  if (l) {
    const x = DJ_FONDUS[l.jour] ? { type: 'ens', id: DJ_FONDUS[l.jour] } : { type: 'dj', n: l.jour };
    return { x: { ...x, titre: l.titre }, ou: `Découvrir Jésus, leçon ${l.jour} sur ${DECOUVRIR_JESUS.length}`, part: (l.jour - 1) / DECOUVRIR_JESUS.length, debut: l.jour === 1 };
  }
  const suites = NIVEAUX.map((n) => ({ n, suite: suiteDuNiveau(n) })).map((y) => ({ ...y, reste: y.suite.filter((x) => !estFait(x, lus, p)) }));
  const ici = dernier && suites.find((y) => y.suite.some((x) => x.id === dernier));
  const y = (ici?.reste.length && ici) || suites.find((z) => z.reste.length && z.reste.length < z.suite.length) || suites.find((z) => z.reste.length);
  if (!y) return null;
  const x = y.reste.find((z) => z.id === dernier) || y.reste[0];
  const debut = !dernier && !lus.length && !(p.faits || []).length && !(p.dj || []).length;
  return { x, debut, ou: `${nomDe(y.n)}, leçon ${y.suite.indexOf(x) + 1} sur ${y.suite.length}`, part: (y.suite.length - y.reste.length) / y.suite.length };
}

// Pour « Mon espace » : le niveau de la dernière leçon ouverte, sinon le premier commencé et pas fini.
export function niveauEnCours(lus, p, dernier) {
  const tous = NIVEAUX.map((n) => { const s = suiteDuNiveau(n); return { nom: nomDe(n), total: s.length, faits: s.filter((x) => estFait(x, lus, p)).length, ici: !!dernier && s.some((x) => x.id === dernier) }; });
  return tous.find((n) => n.ici && n.faits) || tous.find((n) => n.faits && n.faits < n.total) || tous.filter((n) => n.faits).pop() || null;
}

// Seulement pour les personnes qui avaient commencé l'ancien parcours de 90 jours : leurs réponses sont gardées.
function AncienParcours() {
  const [la, setLa] = useState(false);
  useEffect(() => { ancienParcours().then((o) => setLa(!!o)); }, []);
  return la && <a class="mq-ligne" style="margin-top:14px" href="#/orizon"><i class="vig"><Icone nom="info" taille={26} /></i><span><b>Ton parcours de 90 jours déménage</b><small>Tes réponses sont gardées sur ce téléphone</small></span><Icone nom="chevron" taille={20} /></a>;
}

// La leçon à faire, en grand : un appui l'ouvre à l'endroit où l'on s'est arrêté.
function CarteLecon() {
  const p = useSignal(parcours), { lus, dernier } = useSignal(lectures), m = maLecon(lus, p, dernier, useSignal(ouEnEsTu));
  if (!m) return null;
  const { x, ou, part, debut } = m;
  const { partie = 0, total } = repriseLecture(x.type === 'nc' ? 'nouveau-converti-' + x.n : x.type === 'dj' ? 'decouvrir-jesus-' + x.n : x.id) || {};
  const reprise = partie >= 2;
  return (
    <section class="lc-carte" aria-label="Ta prochaine leçon">
      <p class="lc-carte__sur">{reprise ? 'Continue ta leçon' : 'Ta prochaine leçon'}</p>
      <h2>{x.titre}</h2>
      <p>{ou}{reprise ? ` · partie ${partie}${total ? ' sur ' + total : ''}` : ''}</p>
      <i class="lc-carte__part" aria-hidden="true"><u style={{ width: Math.max(2, part * 100) + '%' }} /></i>
      <a class="mq-bouton" href={lienDe(x) + '?reprendre=1'}>{debut ? 'Commencer' : 'Continuer'} <Icone nom="chevron" taille={20} trait={2.6} /></a>
    </section>
  );
}

// « Ton chemin » : les niveaux, dans l'ordre, reliés par un trait. Rien n'est verrouillé.
function TonChemin() {
  const p = useSignal(parcours), { lus, dernier } = useSignal(lectures);
  const etats = NIVEAUX.map((n) => { const suite = suiteDuNiveau(n), faits = suite.filter((x) => estFait(x, lus, p)).length; return { n, total: suite.length, faits, fini: suite.length > 0 && faits === suite.length, ici: !!dernier && suite.some((x) => x.id === dernier) }; });
  const ici = etats.find((e) => e.ici && !e.fini) || etats.find((e) => e.faits && !e.fini) || etats.find((e) => !e.fini);
  return (
    <section class="lc-chemin">
      <h2 class="mq-titre">Ton chemin</h2>
      <nav aria-label="Les niveaux">
        {etats.map((e, i) => (
          <a href={'#/grandir/niveau/' + e.n.id} class={e.fini ? 'lc-fini' : e === ici ? 'lc-ici' : ''} aria-current={e === ici ? 'step' : undefined}>
            <i aria-hidden="true">{e.fini ? <Icone nom="verifie" taille={20} trait={2.6} /> : i + 1}</i>
            <span><b>{nomDe(e.n)}</b><small>{e.fini ? 'Terminé' : e.faits ? `${e.faits} leçon${e.faits > 1 ? 's' : ''} sur ${e.total}` : e.total + ' leçons'}</small></span>
            <Icone nom="chevron" taille={22} trait={2.2} />
          </a>))}
      </nav>
    </section>
  );
}

// « À lire aujourd'hui » : la leçon du jour, prise dans une série suivie (bouton « Suivre » d'une leçon) ou dans le niveau en cours,
// et les deux leçons que Yeshaya propose toujours : naître de nouveau, et s'examiner (demande du responsable : ne pas les retirer).
const TOUJOURS = [['enseignement-nouvelle-naissance', 'Es-tu né de nouveau ?', 'coeur', 'rose'], ['enseignement-examine-toi', "Et si c'était cette nuit ?", 'lampe', 'orange']];
function ALire() {
  useSignal(leJour); const par = Object.fromEntries(ENSEIGNEMENTS.map((e) => [e.id, e])), e = leconDeLaSerie(par);
  const Rang = ({ x, sur, icone, couleur }) => <a class="mq-ligne mq-ligne--carre" href={'#/grandir/enseignement/' + x.id}><i class={'carre carre--' + couleur}><Icone nom={icone} taille={23} /></i><span><small>{sur}</small><b>{sansPoint(x.titre)}</b></span><Icone nom="chevron" taille={22} /></a>;
  return (
    <section class="pj-bloc lc-alire">
      <h2 class="mq-titre">À lire aujourd'hui</h2>
      {e && !TOUJOURS.some(([id]) => id === e.id) && <Rang x={e} sur="Leçon du jour" icone="enseignements" couleur="prune" />}
      {TOUJOURS.map(([id, sur, icone, couleur]) => par[id] && <Rang x={par[id]} sur={sur} icone={icone === 'lampe' ? 'lune' : icone} couleur={couleur} />)}
      <a class="mq-ligne mq-ligne--carre" href="#/grandir/lecons-du-jour"><i class="carre carre--bleu"><Icone nom="calendrier" taille={22} /></i><span><b>Les leçons des jours passés</b></span><Icone nom="chevron" taille={22} /></a>
    </section>);
}

// L'onglet Leçons : la leçon à faire, puis le chemin. La recherche est en haut, à droite du titre.
export function Enseignements() {
  if (route.valeur.params.q || route.valeur.params.theme) return <TousEnseignements />;   // anciens liens de recherche
  return <div class="page lc"><CarteLecon /><AncienParcours /><TonChemin /></div>;
}

// Chercher une leçon : par mot, par sujet, par auteur, ou dans la liste complète.
export function TousEnseignements() {
  const r = useSignal(route), [vue, setVue] = useState('themes'), [q, setQ] = useState(r.params.q || '');
  const theme = THEMES_ENS.find((t) => t[0] === r.params.theme), mot = simple(q.trim());
  const trouves = mot.length > 1 ? ENSEIGNEMENTS.filter((e) => simple(e.titre + ' ' + sujetDe(e.id) + ' ' + e.resume + ' ' + e.theme + ' ' + e.auteur).includes(mot))
    .sort((a, b) => simple(b.titre + ' ' + sujetDe(b.id)).includes(mot) - simple(a.titre + ' ' + sujetDe(a.id)).includes(mot)) : theme ? ENSEIGNEMENTS.filter((e) => dansTheme(e, theme[4])) : null;
  const cle = vue === 'themes' ? 'theme' : 'serie', groupes = [...new Set(ENSEIGNEMENTS.map((e) => e[cle] || 'Autres'))];
  return (
    <div class="page lc-recherche">
      <form class="ba-cherche" onSubmit={(e) => { e.preventDefault(); document.activeElement?.blur(); }} role="search">
        <Icone nom="recherche" taille={20} />
        <input type="search" value={q} onInput={(e) => setQ(e.currentTarget.value)} placeholder="Pardon, mariage, argent…" aria-label="Chercher une leçon" enterkeyhint="search" />
        <button type="submit">Chercher</button>
      </form>
      {trouves ? <>
        {theme && mot.length < 2 && <h2 class="titre-section">{theme[2]}</h2>}
        <p class="ligne__desc" style="margin:10px 4px" role="status">{trouves.length ? `${trouves.length} leçon${trouves.length > 1 ? 's' : ''} trouvée${trouves.length > 1 ? 's' : ''}` : 'Aucune leçon avec ce mot. Essaie un mot plus simple.'}</p>
        <div class="liste">{trouves.map((e) => <Enseignement e={e} />)}</div>
        <button class="bouton bouton--contour" style="width:100%;margin-top:14px" onClick={() => { setQ(''); if (theme || r.params.q) remplacer('grandir/tous'); }}>Toutes les leçons</button>
      </> : <>
        <ALire />
        <section class="pj-bloc">
          <h2 class="mq-titre">Un sujet qui te parle</h2>
          <nav class="ba-sujets" aria-label="Leçons par sujet">
            {THEMES_ENS.map(([id, , nom, img, , court]) => <a href={'#/grandir/tous?theme=' + id} aria-label={nom}><img src={img} alt="" loading="lazy" /><b>{court}</b></a>)}
          </nav>
        </section>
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
      </>}
    </div>
  );
}

// Les sujets que les lecteurs ouvrent le plus (d'après les statistiques anonymes de l'espace administrateur).
const PLUS_LUS = ['affermissement-1-le-salut', 'enseignement-religieux-ou-chretien', 'enseignement-chretien-et-copinage'];


// Un élément de la suite est « fait » selon sa nature : enseignement lu, leçon ou jour terminé.
const estFait = (x, lus, p) => (x.type === 'nc' ? (p.faits || []).includes(x.n) : x.type === 'dj' ? (p.dj || []).includes(x.n) : lus.includes(x.id));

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
  const n = NIVEAUX.find((x) => x.id === id), { lus, dernier } = useSignal(lectures), p = useSignal(parcours);
  // En arrivant (ou en revenant d'une leçon), l'étape où l'on se trouve est déjà ouverte : on voit tout de suite la suite.
  const [ouverte, setOuverte] = useState(() => { if (!n) return null; const s = suiteDuNiveau(n), x = s.find((y) => y.id === dernier && !estFait(y, lus, p)) || s.find((y) => !estFait(y, lus, p)); return x ? x.etape : null; });
  useEffect(() => { if (n) try { localStorage.setItem('yeshaya:niveau-grandir', n.id); } catch { /* stockage indisponible */ } }, [id]);   // la leçon du jour suit le dernier niveau ouvert
  if (!n) return <div class="page"><p class="ligne__desc" style="margin-top:16px">Niveau introuvable.</p></div>;
  const i = NIVEAUX.indexOf(n), suite = suiteDuNiveau(n), faits = suite.filter((x) => estFait(x, lus, p)).length;
  const prochain = suite.find((x) => x.id === dernier && !estFait(x, lus, p)) || suite.find((x) => !estFait(x, lus, p)), suivantNiveau = NIVEAUX[i + 1];
  return (
    <div class="page niveau-page">
      <header class="niveau-page__tete niveau-page__tete--photo" style={{ backgroundImage: `linear-gradient(180deg, rgba(var(--voile-rgb), .88), rgba(var(--voile-rgb), .96)), url(${PHOTOS_NIVEAUX[i]})` }}>
        <span class="niveau-carte__marche" aria-hidden="true">{Array.from({ length: i + 1 }, () => <i />)}</span>
        <p class="niveau-page__sous">Niveau {i + 1} sur {NIVEAUX.length} · {n.nom}</p>
        <h1>{nomDe(n)}</h1>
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
        ? <a class="bouton bouton--contour" style="width:100%;margin-top:14px" href={'#/grandir/niveau/' + suivantNiveau.id}>Niveau suivant : {nomDe(suivantNiveau)} <Icone nom="chevron" taille={18} /></a>
        : null}
      <a class="bouton bouton--contour" style="width:100%;margin-top:8px" href="#/grandir">Tous les niveaux</a>
    </div>
  );
}

// Écran 6 : Grandir. On ne voit que les blocs (Fondations, Maturité 1, 2…) ; chaque enseignement se cache derrière son bloc.
// En bas : le suivi des nouveaux convertis, les outils du disciple, le parcours de 90 jours.
export function Grandir() {
  useSignal(leJour);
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

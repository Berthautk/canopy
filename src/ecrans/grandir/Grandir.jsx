import { leJour, jourTexte } from '../../outils/jour.js';
import { useState, useEffect } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { BoutonLecture, BoutonTelecharger } from '../../composants/Audio.jsx';
import { leconDeLaSerie } from '../Accueil.jsx';
import { chemin, monChemin } from '../../donnees/paix.js';
import { sansPoint } from '../../outils/typographie.js';
import { repriseLecture } from '../../composants/Lecteur.jsx';
import { estFait, etapesDe, nomNiveau } from '../../donnees/suiteEns.js';
import { nomAuteur, ENSEIGNEMENTS, AUDIOS, NIVEAUX, suiteDuNiveau, lienDe, cleEns } from '../../donnees/contenu.js';
import { parcours } from '../../donnees/priere.js';
import { useSignal } from '../../outils/signal.js';
import { lectures } from '../../donnees/lectures.js';
import { ancienParcours } from '../../donnees/ancienParcours.js';
import { remplacer, route } from '../../outils/routeur.js';
import { ListeLeconsDuJour } from '../priere/LeconPaul.jsx';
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
        <span class="serie-carte__nb">{prevus ? `${prevus} enseignement${prevus > 1 ? 's' : ''} · ${l.length} prêt${l.length > 1 ? 's' : ''}` : `${l.length} enseignement${l.length > 1 ? 's' : ''}`}{faits ? ` · ${faits} lu${faits > 1 ? 's' : ''}` : ''}</span>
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

const simple = (t) => (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Écran 6 : Grandir. Les enseignements sont rangés par niveaux qui montent (Fondations, puis Maturité 1, 2, 3).
// Tout reste libre : on peut ouvrir n'importe quel enseignement, dans n'importe quel ordre.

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
const nomDe = nomNiveau;

// La leçon à faire : celle qu'on a ouverte sans la finir, sinon la suivante du niveau en cours, sinon la toute première.
function maLecon(lus, p, dernier, m) {
  // Sur un chemin vers la prière : ses enseignements d'abord.
  if (m?.suivante) return { x: m.suivante, ou: `${m.titre}, ${m.rang} sur ${m.total}`, part: m.faits / m.total, debut: !m.faits };
  const suites = NIVEAUX.map((n) => ({ n, suite: suiteDuNiveau(n) })).map((y) => ({ ...y, reste: y.suite.filter((x) => !estFait(x, lus, p)) }));
  const ici = dernier && suites.find((y) => y.suite.some((x) => cleEns(x) === dernier));
  const y = (ici?.reste.length && ici) || suites.find((z) => z.reste.length && z.reste.length < z.suite.length) || suites.find((z) => z.reste.length);
  if (!y) return null;
  const x = y.reste.find((z) => cleEns(z) === dernier) || y.reste[0];
  const debut = !dernier && !lus.length && !(p.faits || []).length && !(p.dj || []).length;
  return { x, debut, ou: `${nomDe(y.n)}, ${y.suite.indexOf(x) + 1} sur ${y.suite.length}`, part: (y.suite.length - y.reste.length) / y.suite.length };
}

// Pour « Mon espace » : le niveau de la dernière leçon ouverte, sinon le premier commencé et pas fini.
export function niveauEnCours(lus, p, dernier) {
  const tous = NIVEAUX.map((n) => { const s = suiteDuNiveau(n); return { nom: nomDe(n), total: s.length, faits: s.filter((x) => estFait(x, lus, p)).length, ici: !!dernier && s.some((x) => cleEns(x) === dernier) }; });
  return tous.find((n) => n.ici && n.faits) || tous.find((n) => n.faits && n.faits < n.total) || tous.filter((n) => n.faits).pop() || null;
}

// Seulement pour les personnes qui avaient commencé l'ancien parcours de 90 jours : leurs réponses sont gardées.
function AncienParcours() {
  const [la, setLa] = useState(false);
  useEffect(() => { ancienParcours().then((o) => setLa(!!o)); }, []);
  return la && <a class="mq-ligne" style="margin-top:14px" href="#/orizon"><i class="vig"><Icone nom="info" taille={26} /></i><span><b>Ton parcours de 90 jours déménage</b><small>Tes réponses sont gardées sur ce téléphone</small></span><Icone nom="chevron" taille={20} /></a>;
}

// La leçon à faire, en grand : un appui l'ouvre à l'endroit où l'on s'est arrêté.
// La croix la ferme pour la journée ; elle revient le lendemain.
const CLE_CARTE = 'yeshaya:carte-ens-fermee', lireFermee = () => { try { return localStorage.getItem(CLE_CARTE); } catch { return null; } };
function CarteLecon() {
  const [fermee, setFermee] = useState(lireFermee); useSignal(leJour);
  const p = useSignal(parcours), { lus, dernier } = useSignal(lectures), m = maLecon(lus, p, dernier, monChemin(useSignal(chemin)));
  if (!m || fermee === jourTexte()) return null;
  const { x, ou, part, debut } = m, fermer = () => { const j = jourTexte(); try { localStorage.setItem(CLE_CARTE, j); } catch { /* stockage indisponible */ } setFermee(j); };
  const { partie = 0, total, etape, pages } = repriseLecture(cleEns(x)) || {};
  const reprise = partie >= 2 || pages > 0;
  return (
    <section class="lc-carte" aria-label="Ton prochain enseignement">
      <button type="button" class="lc-carte__x" onClick={fermer} aria-label="Fermer pour aujourd'hui"><Icone nom="fermer" taille={20} trait={2.4} /></button>
      <p class="lc-carte__sur">{reprise ? 'Continue ton enseignement' : 'Ton prochain enseignement'}</p>
      <h2>{x.titre}</h2>
      <p>{ou}{reprise ? pages ? ` · page ${Math.min(etape + 1, pages)} sur ${pages}` : ` · point ${partie}${total ? ' sur ' + total : ''}` : ''}</p>
      <i class="lc-carte__part" aria-hidden="true"><u style={{ width: Math.max(2, part * 100) + '%' }} /></i>
      <div class="lc-carte__deux"><a class="mq-bouton" href={lienDe(x) + '?reprendre=1'}>{debut ? 'Commencer' : 'Continuer'} <Icone nom="chevron" taille={20} trait={2.6} /></a>
        <a class="lc-carte__son" href={lienDe(x) + '?ecouter=1'} aria-label="Écouter l'enseignement"><Icone nom="son" taille={24} /></a></div>
    </section>
  );
}

// Ce que montre la carte de chaque niveau : le nom court, une phrase simple, son dessin. Les couleurs sont dans couleurs.css (--niveau-1 à 6).
export const CARTES_NIVEAUX = {
  fondations: ['Les fondations', 'Bien commencer avec Jésus', 'debut'], 'maturite-1': ['Marcher avec Dieu', 'Vivre la foi chaque jour', 'marche'], 'maturite-2': ['Le caractère de Christ', 'Lui ressembler', 'coeur'],
  'maturite-3': ['La sainteté', 'Vivre à part pour Dieu', 'flamme'], 'maturite-4': ['Les apôtres', "Ce qu'ils ont enseigné", 'rouleau'], 'maturite-5': ["Comprendre l'islam", 'Connaître pour mieux aimer', 'accompagner'],
};

// « Ton chemin » : les niveaux en grandes cartes de couleur, avec la progression réelle. Rien n'est verrouillé.
function TonChemin() {
  const p = useSignal(parcours), { lus } = useSignal(lectures);
  return (
    <section class="lc-chemin">
      <h2 class="mq-titre">Ton chemin</h2>
      <nav class="lc-niveaux" aria-label="Les niveaux">
        {NIVEAUX.map((n, i) => {
          const suite = suiteDuNiveau(n), faits = suite.filter((x) => estFait(x, lus, p)).length, [nom, phrase, dessin] = CARTES_NIVEAUX[n.id] || [nomDe(n), '', 'enseignements'];
          return (
            <a class={'lc-niveau niveau-c' + (i + 1)} href={'#/grandir/niveau/' + n.id}>
              <em aria-hidden="true"><Icone nom={dessin} taille={84} trait={1.3} /></em>
              <u aria-hidden="true">{faits && faits === suite.length ? <Icone nom="verifie" taille={17} trait={3} /> : i + 1}</u>
              <b>{nom}</b><small>{phrase}</small>
              <i aria-hidden="true"><s style={{ width: (faits / Math.max(1, suite.length)) * 100 + '%' }} /></i>
              <span>{!faits ? enseignements(suite.length) : faits === suite.length ? 'Terminé' : `${faits} sur ${suite.length}`}</span>
            </a>);
        })}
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
      {e && !TOUJOURS.some(([id]) => id === e.id) && <Rang x={e} sur="Enseignement du jour" icone="enseignements" couleur="prune" />}
      {TOUJOURS.map(([id, sur, icone, couleur]) => par[id] && <Rang x={par[id]} sur={sur} icone={icone === 'lampe' ? 'lune' : icone} couleur={couleur} />)}
    </section>);
}

// L'onglet Leçons : la leçon à faire, puis le chemin. La recherche est en haut, à droite du titre.
export function Enseignements() {
  if (route.valeur.params.q || route.valeur.params.theme) return <TousEnseignements />;   // anciens liens de recherche
  return <div class="page lc"><CarteLecon /><AncienParcours /><TonChemin /></div>;
}

// Chercher une leçon : par mot, par sujet, par auteur, ou dans la liste complète.
export function TousEnseignements() {
  const r = useSignal(route), [vue, setVue] = useState('toi'), [q, setQ] = useState(r.params.q || '');
  const theme = THEMES_ENS.find((t) => t[0] === r.params.theme), mot = simple(q.trim());
  const trouves = mot.length > 1 ? ENSEIGNEMENTS.filter((e) => simple(e.titre + ' ' + sujetDe(e.id) + ' ' + e.resume + ' ' + e.theme + ' ' + e.auteur).includes(mot))
    .sort((a, b) => simple(b.titre + ' ' + sujetDe(b.id)).includes(mot) - simple(a.titre + ' ' + sujetDe(a.id)).includes(mot)) : theme ? ENSEIGNEMENTS.filter((e) => dansTheme(e, theme[4])) : null;
  const cle = vue === 'series' ? 'serie' : 'theme', groupes = [...new Set(ENSEIGNEMENTS.map((e) => e[cle] || 'Autres'))];
  return (
    <div class="page lc-recherche">
      <form class="ba-cherche" onSubmit={(e) => { e.preventDefault(); document.activeElement?.blur(); }} role="search">
        <Icone nom="recherche" taille={20} />
        <input type="search" value={q} onInput={(e) => setQ(e.currentTarget.value)} placeholder="Pardon, mariage, argent…" aria-label="Chercher un enseignement" enterkeyhint="search" />
        <button type="submit">Chercher</button>
      </form>
      {trouves ? <>
        {theme && mot.length < 2 && <h2 class="titre-section">{theme[2]}</h2>}
        <p class="ligne__desc" style="margin:10px 4px" role="status">{trouves.length ? `${trouves.length} enseignement${trouves.length > 1 ? 's' : ''} trouvé${trouves.length > 1 ? 's' : ''}` : 'Aucun enseignement avec ce mot. Essaie un mot plus simple.'}</p>
        <div class="liste">{trouves.map((e) => <Enseignement e={e} />)}</div>
        <button class="bouton bouton--contour" style="width:100%;margin-top:14px" onClick={() => { setQ(''); if (theme || r.params.q) remplacer('grandir/tous'); }}>Tous les enseignements</button>
      </> : <>
        <div class="lc-filtres" role="tablist" aria-label="Trier les enseignements">
          {[['toi', 'Pour toi'], ['themes', 'Par thème'], ['series', 'Par auteur'], ['passees', 'Jours passés'], ['tous', 'Tous']].map(([k, t]) => <button role="tab" aria-selected={vue === k} onClick={() => setVue(k)}>{t}</button>)}
        </div>
        {vue === 'toi' && <><ALire />
          <section class="pj-bloc">
            <h2 class="mq-titre">Un sujet qui te parle</h2>
            <nav class="ba-sujets" aria-label="Enseignements par sujet">
              {THEMES_ENS.map(([id, , nom, img, , court]) => <a href={'#/grandir/tous?theme=' + id} aria-label={nom}><img src={img} alt="" loading="lazy" /><b>{court}</b></a>)}
            </nav>
          </section></>}
        {vue === 'passees' && <ListeLeconsDuJour />}
        {vue === 'tous' && <><p class="ligne__desc" style="margin:12px 4px 0">{ENSEIGNEMENTS.length} enseignements</p><div class="liste" style="margin-top:10px">{ENSEIGNEMENTS.map((e) => <Enseignement e={e} />)}</div></>}
        {(vue === 'themes' || vue === 'series') && groupes.map((g) => (
          <section>
            <h2 class="titre-section">{g}</h2>
            <div class="liste">{ENSEIGNEMENTS.filter((e) => (e[cle] || 'Autres') === g).map((e) => <Enseignement e={e} />)}</div>
          </section>
        ))}
      </>}
    </div>
  );
}

// Où la personne en est : l'enseignement qu'elle a ouvert en dernier, s'il n'est pas terminé ; sinon le premier qui reste.
const premier = (l, lus, p, dernier) => { const reste = l.filter((x) => !estFait(x, lus, p)); return reste.find((x) => cleEns(x) === dernier) || reste[0]; };
const enseignements = (n) => `${n} enseignement${n > 1 ? 's' : ''}`;

// La page d'un niveau : « Continuer », puis les étapes, en chemin. Rien d'autre. « Continuer » ouvre le premier enseignement qui n'est pas terminé.
export function NiveauEnseignements({ id }) {
  const n = NIVEAUX.find((x) => x.id === id), { lus, dernier } = useSignal(lectures), p = useSignal(parcours);
  useEffect(() => { if (n) try { localStorage.setItem('yeshaya:niveau-grandir', n.id); } catch { /* stockage indisponible */ } }, [id]);   // l'enseignement du jour suit le dernier niveau ouvert
  if (!n) return <div class="page"><p class="ligne__desc" style="margin-top:16px">Niveau introuvable.</p></div>;
  const etapes = etapesDe(n), ici = etapes.find((e) => e.l.some((y) => cleEns(y) === dernier && !estFait(y, lus, p))) || etapes.find((e) => premier(e.l, lus, p)), x = ici && premier(ici.l, lus, p, dernier), apres = NIVEAUX[NIVEAUX.indexOf(n) + 1];
  const commence = (x && cleEns(x) === dernier) || etapes.some((e) => e.l.some((y) => estFait(y, lus, p)));
  return (
    <div class="page nv">
      {x ? <section class="nv-carte"><p>Étape {ici.num} sur {etapes.length}</p><h2>{sansPoint(x.titre)}</h2>
          <a class="mq-bouton" href={lienDe(x) + '?reprendre=1'}>{commence ? 'Continuer' : 'Commencer'} <Icone nom="chevron" taille={21} trait={2.6} /></a></section>
        : <section class="nv-carte"><p>Bravo</p><h2>Tu as terminé ce niveau</h2>
          <a class="mq-bouton" href={apres ? '#/grandir/niveau/' + apres.id : '#/grandir/enseignements'}>{apres ? 'Niveau suivant' : 'Mes enseignements'} <Icone nom="chevron" taille={21} trait={2.6} /></a></section>}
      <ol class="nv-chemin">
        {etapes.map((e) => {
          const faits = e.l.filter((y) => estFait(y, lus, p)).length, fini = faits === e.l.length;
          return <li class={fini ? 'nv-fini' : e === ici ? 'nv-ici' : ''}><a href={`#/grandir/niveau/${id}/${e.num}`}>
            <i aria-hidden="true">{fini ? <Icone nom="verifie" taille={22} trait={3} /> : e.num}</i>
            <span><b>{sansPoint(e.titre)}</b><small>{fini ? 'Terminé' : faits ? `${faits} sur ${e.l.length}` : enseignements(e.l.length)}</small></span><Icone nom="chevron" taille={22} /></a></li>;
        })}
      </ol>
    </div>
  );
}

// Le « i » en haut à droite d'un niveau : à quoi il sert.
export function InfoNiveau({ id }) {
  const [vu, setVu] = useState(false), n = NIVEAUX.find((x) => x.id === id);
  return n?.description ? <>
    <button type="button" class="entete__rond" onClick={() => setVu(!vu)} aria-expanded={vu} aria-label="À propos de ce niveau"><Icone nom="info" taille={22} trait={2.1} /></button>
    {vu && <><div class="en-menu__fond" onClick={() => setVu(false)} /><p class="nv-info" role="note">{n.description}</p></>}
  </> : null;
}

// La page d'une étape : la liste de ses enseignements dans une seule carte, et « Continuer », toujours visible en bas.
export const titreEtape = (id, k) => { const n = NIVEAUX.find((x) => x.id === id); return n && sansPoint(etapesDe(n)[k - 1]?.titre || nomNiveau(n)); };
export function EtapeEnseignements({ id, k }) {
  const n = NIVEAUX.find((x) => x.id === id), { lus, dernier } = useSignal(lectures), p = useSignal(parcours);
  useEffect(() => { if (n) try { localStorage.setItem('yeshaya:niveau-grandir', n.id); } catch { /* stockage indisponible */ } }, [id]);
  const etapes = n ? etapesDe(n) : [], e = etapes[k - 1];
  if (!e) return <div class="page"><p class="ligne__desc" style="margin-top:16px">Étape introuvable.</p></div>;
  const x = premier(e.l, lus, p, dernier), ouvert = !!x && cleEns(x) === dernier, faits = e.l.filter((y) => estFait(y, lus, p)).length, apres = etapes[k], niv = NIVEAUX[NIVEAUX.indexOf(n) + 1];
  return (
    <div class="page nv nv--etape">
      <p class="nv-compte" role="status">{faits} terminé{faits > 1 ? 's' : ''} sur {e.l.length}</p>
      <ol class="nv-liste">
        {e.l.map((y, i) => {
          const fait = estFait(y, lus, p);
          return <li class={fait ? 'nv-fini' : y === x ? 'nv-ici' : ''}><a href={lienDe(y)}><i aria-hidden="true">{fait ? <Icone nom="verifie" taille={21} trait={3} /> : i + 1}</i><b>{sansPoint(y.titre)}{fait && <span class="lb-cache">, terminé</span>}{y === x && <small>{ouvert ? 'Tu en es ici' : faits ? 'Le prochain' : 'Commence ici'}</small>}</b><Icone nom="chevron" taille={22} /></a></li>;
        })}
      </ol>
      <div class="nv-bas">{x ? <a class="mq-bouton" href={lienDe(x) + '?reprendre=1'}>{faits || ouvert ? 'Continuer' : 'Commencer'} <Icone nom="chevron" taille={21} trait={2.6} /></a>
        : <a class="mq-bouton" href={apres ? `#/grandir/niveau/${id}/${apres.num}` : niv ? '#/grandir/niveau/' + niv.id : '#/grandir/enseignements'}>{apres ? 'Étape suivante' : niv ? 'Niveau suivant' : 'Mes enseignements'} <Icone nom="chevron" taille={21} trait={2.6} /></a>}</div>
    </div>
  );
}

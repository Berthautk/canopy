import { useState } from 'preact/hooks';
import { Banniere } from '../../composants/Banniere.jsx';
import { Icone } from '../../composants/Icone.jsx';
import { BoutonLecture, BoutonTelecharger } from '../../composants/Audio.jsx';
import { ENSEIGNEMENTS, AUDIOS, JOURS_PARCOURS, NIVEAUX } from '../../donnees/contenu.js';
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
  accompagner: { lien: '#/accompagner', image: '/assets/photos/grandir-accompagnement.webp', titre: 'Suivi des nouveaux convertis', desc: () => 'À deux : un pas par semaine, puis une rencontre avec ton berger. Carnet, bilan de vie, fiches du berger.' },
  formation: { lien: '#/grandir/formation', image: '/assets/symboles/croix-coucher-de-soleil.webp', titre: 'Leçons d\'affermissement · 38 leçons', desc: () => "L'affermissement sur deux ans : enseignements, questions et travail de la semaine." },
  disciple: { lien: '#/disciple', image: '/assets/nouveau-converti/liste-de-progres.webp', titre: 'Mes outils de disciple', desc: () => 'Défis de 21 jours, verset de la semaine, témoignages, ma liste des 5.' },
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
  if (!l.length) return null;   // série encore en préparation
  return (
    <a class="carte serie-carte" href={`#/grandir/serie/${niv}/${gi}`}>
      {img && <img src={img} alt="" loading="lazy" />}
      <span class="serie-carte__corps">
        <b>{g.titre}</b>
        <span class="serie-carte__nb">{l.length} enseignement{l.length > 1 ? 's' : ''}{faits ? ` · ${faits} lu${faits > 1 ? 's' : ''}` : ''}</span>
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
      <div class="liste">{l.map((id, i) => <Enseignement e={parId[id]} n={i + 1} />)}</div>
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

const lireNiveau = () => { try { return localStorage.getItem('yeshaya:niveau-grandir') || 'fondations'; } catch { return 'fondations'; } };
const simple = (t) => (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Écran 6 : Grandir. Les enseignements sont rangés par niveaux qui montent (Fondations, puis Maturité 1, 2, 3).
// Tout reste libre : on peut ouvrir n'importe quel enseignement, dans n'importe quel ordre.
export function Enseignements() {
  const [niv, setNiv] = useState(lireNiveau);
  const [vue, setVue] = useState('themes');
  const [q, setQ] = useState(() => route.valeur.params.q || '');
  const p = useSignal(parcours), { lus, dernier } = useSignal(lectures);
  const choisir = (n) => { setNiv(n); try { localStorage.setItem('yeshaya:niveau-grandir', n); } catch {} };
  const N = NIVEAUX.find((x) => x.id === niv);
  const parId = Object.fromEntries(ENSEIGNEMENTS.map((e) => [e.id, e]));
  const cle = vue === 'themes' ? 'theme' : 'serie';
  const mot = simple(q.trim());
  const trouves = mot.length > 1 ? ENSEIGNEMENTS.filter((e) => simple(e.titre + ' ' + e.resume + ' ' + e.theme + ' ' + e.auteur).includes(mot))
    .sort((a, b) => simple(b.titre).includes(mot) - simple(a.titre).includes(mot)) : null;
  const reprise = dernier && !lus.includes(dernier) ? parId[dernier] : null;
  const groupes = [...new Set(ENSEIGNEMENTS.map((e) => e[cle] || 'Autres'))];
  return (
    <div class="page">
      <Banniere image="/assets/photos/grandir-pasteur-enseigne.webp" titre="Les enseignements" sous="Rangés par niveaux, du nouveau converti au chrétien mûr." bas="20%" />

      <form class="barre-recherche" style="margin-top:12px" onSubmit={(e) => e.preventDefault()} role="search">
        <Icone nom="recherche" taille={18} />
        <input class="barre-recherche__champ" type="search" value={q} onInput={(e) => setQ(e.currentTarget.value)} placeholder={`Chercher parmi les ${ENSEIGNEMENTS.length} enseignements`} aria-label="Chercher un enseignement" />
      </form>

      {trouves ? <>
        <p class="ligne__desc" style="margin:10px 4px">{trouves.length} enseignement{trouves.length > 1 ? 's' : ''} trouvé{trouves.length > 1 ? 's' : ''}</p>
        <div class="liste">{trouves.map((e) => <Enseignement e={e} />)}</div>
      </> : <>

      {reprise && (
        <a class="carte ligne carte-parcours" href={'#/grandir/enseignement/' + reprise.id} style="margin-top:12px">
          <img src={reprise.image} alt="" loading="lazy" />
          <span class="ligne__corps"><span class="pastille pastille--or pastille--mini">Reprendre</span>
            <span class="ligne__titre" style="display:block">{reprise.titre}</span>
            <span class="ligne__desc">Là où tu t'es arrêté</span></span>
          <Icone nom="chevron" taille={20} />
        </a>
      )}

      <h2 class="titre-section">Choisis ton niveau</h2>
      <div class="niveaux" role="tablist" aria-label="Niveaux">
        {NIVEAUX.map((n, i) => (
          <button role="tab" aria-selected={niv === n.id} class={'niveau-onglet niveau-onglet--' + i} onClick={() => { choisir(n.id); allerA('niveau-contenu'); }}>
            <span class="niveau-onglet__marche" aria-hidden="true">{Array.from({ length: i + 1 }, () => <i />)}</span>
            <b>{n.nom} <small class="niveau-onglet__nb">{n.enseignements.filter((id) => parId[id]).length}</small></b><span>{n.sous_titre}</span>
          </button>
        ))}
        <button role="tab" aria-selected={niv === 'tout'} class="niveau-onglet niveau-onglet--tout" onClick={() => { choisir('tout'); allerA('niveau-contenu'); }}>
          <span class="niveau-onglet__marche" aria-hidden="true"><Icone nom="liste" taille={16} /></span>
          <b>Tout voir <small class="niveau-onglet__nb">{ENSEIGNEMENTS.length}</small></b><span>Par thème, par auteur, ou la liste complète</span>
        </button>
      </div>

      <div id="niveau-contenu" />
      {N && <>
        <h2 class="niveau-titre"><span class="niveau-titre__marche" aria-hidden="true">{Array.from({ length: NIVEAUX.indexOf(N) + 1 }, () => <i />)}</span>{N.nom} <small>{N.sous_titre}</small></h2>
        <p class="niveau-description">{N.description}</p>
        {N.parcours.includes('formation') && <><h2 class="titre-section">Commence ici</h2><CarteParcours id="formation" p={p} /></>}
        <h2 class="titre-section" id="series">{N.nom} : {N.enseignements.filter((id) => parId[id]).length} enseignements en {seriesDe(N).length} série{seriesDe(N).length > 1 ? 's' : ''}</h2>
        <p class="ligne__desc" style="margin:-4px 4px 10px">Touche une série pour voir tous ses enseignements.</p>
        <div class="series-grille">{seriesDe(N).map((g, gi) => <CarteSerie niv={N.id} gi={gi} g={g} parId={parId} lus={lus} />)}</div>
        {NIVEAUX[NIVEAUX.indexOf(N) + 1] && <button class="bouton bouton--contour" style="width:100%;margin-top:12px" onClick={() => { choisir(NIVEAUX[NIVEAUX.indexOf(N) + 1].id); allerA('niveau-contenu'); }}>
          Niveau suivant : {NIVEAUX[NIVEAUX.indexOf(N) + 1].nom} <Icone nom="chevron" taille={18} /></button>}
      </>}

      {niv === 'tout' && <>
          <h2 class="niveau-titre">Tous les enseignements <small>par thème, par auteur, ou la liste complète</small></h2>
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
      </>}
    </div>
  );
}

// Les sujets que les lecteurs ouvrent le plus (d'après les statistiques anonymes de l'espace administrateur).
const PLUS_LUS = ['enseignement-origine-islam', 'affermissement-1-le-salut', 'enseignement-religieux-ou-chretien', 'enseignement-chretien-et-copinage'];

const ouvrirNiveau = (n) => { try { localStorage.setItem('yeshaya:niveau-grandir', n); } catch {} aller('grandir/enseignements'); };

// Une carte par niveau : on voit tout de suite où l'on en est (« 5 lus sur 42 »).
function CarteNiveau({ n, i, parId, lus }) {
  const ids = n.enseignements.filter((id) => parId[id]), faits = ids.filter((id) => lus.includes(id)).length;
  const img = parId[ids[0]]?.image;
  return (
    <button class={'carte niveau-carte niveau-carte--' + i} onClick={() => ouvrirNiveau(n.id)}>
      {img && <img src={img} alt="" loading="lazy" />}
      <span class="ligne__corps">
        <span class="niveau-carte__marche" aria-hidden="true">{Array.from({ length: i + 1 }, () => <i />)}</span>
        <span class="ligne__titre" style="display:block">{n.nom} · {n.sous_titre}</span>
        <span class="ligne__desc" style="display:block">{ids.length} enseignements{faits ? ` · ${faits} lu${faits > 1 ? 's' : ''}` : ''}</span>
        {faits > 0 && <span class="progression progression--fine"><span style={{ width: (faits / ids.length) * 100 + '%' }} /></span>}
      </span>
      <Icone nom="chevron" taille={20} />
    </button>
  );
}

// Écran 6 : Grandir. Seulement les enseignements d'affermissement, bien rangés :
// où j'en suis, chercher, les niveaux, les leçons sur deux ans, les plus lus.
// (Le suivi des nouveaux convertis, les parcours guidés et les outils de disciple sont dans « Plus ».)
export function Grandir() {
  const p = useSignal(parcours), { lus, dernier } = useSignal(lectures);
  const [q, setQ] = useState('');
  const parId = Object.fromEntries(ENSEIGNEMENTS.map((e) => [e.id, e]));
  const reprise = dernier && !lus.includes(dernier) ? parId[dernier] : null;
  const cherche = (e) => { e.preventDefault(); if (q.trim()) aller('grandir/enseignements?q=' + encodeURIComponent(q.trim())); };
  return (
    <div class="page">
      <Banniere image="/assets/photos/banniere-grandir.webp" titre="Grandir dans la foi" sous="Les enseignements pour t'affermir, niveau après niveau." />

      <form class="barre-recherche" style="margin-top:12px" onSubmit={cherche} role="search">
        <Icone nom="recherche" taille={18} />
        <input class="barre-recherche__champ" type="search" value={q} onInput={(e) => setQ(e.currentTarget.value)} placeholder={`Chercher parmi les ${ENSEIGNEMENTS.length} enseignements`} aria-label="Chercher un enseignement" />
      </form>

      {reprise && (
        <a class="carte ligne carte-parcours" href={'#/grandir/enseignement/' + reprise.id} style="margin-top:12px">
          <img src={reprise.image} alt="" loading="lazy" />
          <span class="ligne__corps"><span class="pastille pastille--or pastille--mini">Reprendre</span>
            <span class="ligne__titre" style="display:block">{reprise.titre}</span>
            <span class="ligne__desc">Là où tu t'es arrêté</span></span>
          <Icone nom="chevron" taille={20} />
        </a>
      )}

      <h2 class="titre-section">Choisis ton niveau</h2>
      <p class="ligne__desc" style="margin:-6px 4px 10px">Les niveaux montent comme des marches. Tout est libre : tu peux ouvrir n'importe quel enseignement.</p>
      <div class="liste">{NIVEAUX.map((n, i) => <CarteNiveau n={n} i={i} parId={parId} lus={lus} />)}</div>

      <h2 class="titre-section">Sur deux ans</h2>
      <CarteParcours id="formation" p={p} />

      <h2 class="titre-section">Autres façons de chercher</h2>
      <a class="carte parcours-carte" href="#/grandir/enseignements" style="margin-bottom:10px" onClick={() => { try { localStorage.setItem('yeshaya:niveau-grandir', 'tout'); } catch {} }}>
        <img src="/assets/photos/bible-ouverte-table.webp" alt="" />
        <span class="ligne__corps"><span class="ligne__titre" style="display:block">Tous les enseignements</span>
          <span class="ligne__desc" style="display:block">{ENSEIGNEMENTS.length} enseignements : par thème, par auteur, ou la liste complète.</span></span>
        <Icone nom="chevron" taille={20} />
      </a>

      <h2 class="titre-section">Les plus lus en ce moment</h2>
      <div class="plus-lus">
        {PLUS_LUS.map((id) => parId[id]).filter(Boolean).map((e) => (
          <a class="plus-lu" href={'#/grandir/enseignement/' + e.id}><img src={e.image} alt="" loading="lazy" /><b>{e.titre}</b><span>{e.lecture_minutes} min</span></a>
        ))}
      </div>
    </div>
  );
}

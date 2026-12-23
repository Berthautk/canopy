import { lireDisciples } from '../donnees/carnet.js';
import { useState, useEffect, useRef, useLayoutEffect } from 'preact/hooks';
import { Icone } from './Icone.jsx';
import { route, viaOnglet, provenance } from '../outils/routeur.js';
import { useSignal, signal } from '../outils/signal.js';
import { partager } from '../outils/partage.js';
import { numeroEns } from '../donnees/contenu.js';

// Navigation façon « grande app » : 4 boutons en bas + ⋮, une petite barre de rubriques au-dessus du bouton actif
// (on la tire vers le haut pour tout voir, vers le bas pour la cacher), et une grille « Plus » qui permet de
// choisir ses 4 boutons. Chaque rubrique est une vraie page de l'app : rien n'est perdu de l'ancienne organisation.

// [id, libellé, icône, description, route, autres débuts de route qui allument cette rubrique, élément à montrer]
// Icônes de la barre du bas, tirées de la planche validée (16 déc.) : une image par onglet.
// Les autres onglets que l'on peut choisir gardent leur icône dessinée.
const ICONES_BARRE = { accueil: 'accueil', priere: 'priere', bible: 'bible', grandir: 'enseignements' };

export const RUBRIQUES = {
  accueil: { libelle: 'Accueil', icone: 'accueil', route: 'accueil', subs: [
    ['auj', 'Aujourd\'hui', 'soleil', 'Prier maintenant, la Parole du jour', 'accueil', ['ecouter']],
    ['chemin', 'Mon chemin', 'cible', 'Mes 15 minutes avec Dieu et ma leçon du jour', 'accueil', [], '.mon-chemin'],
    ['fid', 'Ma fidélité', 'flamme', 'Ma série de jours, ce que j\'ai commencé et terminé', 'fidelite', []],
    ['equi', 'Mon équilibre', 'calendrier', 'Mon rythme de prière, de Parole et de méditation, avec rappels', 'equilibre', []],
    ['temoins', 'Témoignages', 'radio', 'Des vies changées, en vidéo, en audio ou par écrit', 'temoignages', []],
    ['annonces', 'Annonces', 'annonce', 'Les nouvelles et les rendez-vous de l\'équipe', 'annonces', []],
    ['nouv', 'Nouveautés', 'cloche', 'Ce qui vient d\'arriver dans Yeshaya', 'nouveautes', []],
  ] },
  priere: { libelle: 'Prière', icone: 'priere', route: 'priere', subs: [
    ['maintenant', 'Prière du jour', 'soleil', 'Prier comme Paul : une fiche par jour, et la nuit de prière', 'priere/jour/aujourdhui', ['priere', 'priere/jour', 'priere/jours', 'priere/veille', 'priere/maintenant', 'priere/nuit', 'priere/sommeil', 'priere/section/veilles', 'priere/besoin', 'priere/theme', 'priere/chercher']],
    ['proche', 'Prier pour un proche', 'groupe', 'Prier pour quelqu\'un, un jour à la fois', 'priere/pour-quelqu-un', ['priere/section/proche']],
    ['jeune', 'Jeûne', 'lune', 'Mon rythme de jeûne, les programmes, l\'enseignement', 'priere/jeune', []],
    ['evangelisation', 'Prier pour l\'évangélisation', 'evangeliser', 'Des sujets de prière à prier avant d\'évangéliser', 'priere/section/evangelisation', ['priere/combat', 'priere/section/combat']],
    ['journal', 'Mon journal', 'note', 'Mes requêtes, les réponses de Dieu, demander la prière', 'priere/section/journal', ['priere/journal', 'priere/demander']],
  ] },
  bible: { libelle: 'Bible', icone: 'bible', route: 'bible', subs: [
    ['lire', 'Lire', 'bible', 'Tous les livres, chapitre par chapitre, avec la voix', 'bible', ['bible/lire', 'bible/livres', 'montrer']],
    ['cherche', 'Rechercher', 'recherche', 'Un mot, un verset, une phrase', 'bible/recherche', []],
    ['salut', 'Chemin du salut', 'croix', 'L\'Évangile en quelques versets', 'bible/chemin', []],
    ['favoris', 'Mes favoris', 'surligner', 'Mes versets gardés, surlignés, annotés', 'bible/ressources', []],
  ] },
  grandir: { libelle: 'Enseignements', icone: 'couches', route: 'grandir', subs: [
    ['niveaux', 'Par niveau', 'liste', 'Du nouveau converti au serviteur, série par série', 'grandir', ['grandir/enseignements', 'grandir/tous', 'grandir/niveau', 'grandir/serie', 'grandir/enseignement', 'grandir/formation']],
    ['fondations', 'Fondations', 'grandir', 'Les bases : qui est Dieu, Jésus, le salut, la marche avec Dieu, la Bible', 'grandir/niveau/fondations', ['grandir/decouvrir-jesus', 'grandir/nouveau-converti']],
    ['maturite', 'Maturité', 'etoile', 'Prière, caractère, combat, missions : les niveaux suivants', 'grandir/niveau/maturite-1', ['grandir/niveau/maturite-2', 'grandir/niveau/maturite-3', 'grandir/niveau/maturite-4', 'grandir/niveau/maturite-5']],
  ] },
  evangeliser: { libelle: 'Évangéliser', icone: 'evangeliser', route: 'evangeliser/methodes', subs: [
    ['methodes', 'Méthodes faciles', 'cible', 'Des méthodes faciles pour parler de Jésus', 'evangeliser/methodes', []],
    ['annoncer', 'Tout voir', 'evangeliser', 'Toutes les rubriques : annoncer l\'Évangile, pourquoi partager, apprendre à témoigner', 'evangeliser', ['evangeliser/article', 'evangeliser/outil', 'evangeliser/rubrique/presenter', 'evangeliser/rubrique/motivation', 'evangeliser/rubrique/formation', 'evangeliser/rubrique/suite', 'evangeliser/rubrique/temoignages']],
    ['conv', 'Conversations', 'groupe', 'Des exemples pour savoir quoi dire', 'evangeliser/rubrique/dialogues', ['evangeliser/dialogue', 'evangeliser/conversation']],
    ['questions', 'Questions difficiles', 'info', 'Répondre avec douceur et vérité', 'evangeliser/rubrique/objection', ['evangeliser/article/objection-']],
    ['religion', 'Selon sa religion', 'bible', 'Parler de Jésus avec respect', 'evangeliser/rubrique/approches', ['evangeliser/approche']],
    ['temoin', 'Mon témoignage', 'note', 'Mon témoignage en 3 minutes', 'evangeliser/temoignage', []],
    ['islam', 'Comprendre l\'islam', 'bible', 'Le Coran et les hadiths en français', 'islam', []],
  ] },
};

// Éléments simples de la grille Plus (une seule page, pas de petite barre).
const SIMPLES = [
  ['De l\'équipe', [
    ['temoignages', 'radio', 'Témoignages', 'temoignages'],
    ['annonces', 'annonce', 'Annonces', 'annonces'],
    ['nouveautes', 'cloche', 'Nouveautés', 'nouveautes'],
  ]],
  ['Moi', [
    ['disciples', 'groupe', 'Mes disciples', 'accompagner/encadreur'],
    ['journal', 'note', 'Mon journal', 'priere/journal'],
    ['demander', 'coeur', 'Demander la prière', 'priere/demander'],
    ['favoris', 'surligner', 'Mes favoris', 'bible/ressources'],
    ['telephone', 'telecharger', 'Installer l\'application', 'telechargements'],
    ['espace', 'cible', 'Mon espace', 'plus'],
    ['reglages', 'reglages', 'Réglages', 'parametres'],
  ]],
  ['Yeshaya', [
    ['partager', 'partager', 'Partager l\'app', null],
    ['ecrire', 'info', 'Nous écrire', 'ecrire'],
    ['apropos', 'info', 'À propos', 'a-propos'],
    ['confid', 'cadenas', 'Confidentialité', 'confidentialite'],
  ]],
];
// Rubriques importantes qui n'étaient pas visibles : elles ouvrent directement leur espace, à côté d'« Accompagner ».
const RACCOURCIS = [
  ['accompagner', 'groupe', 'Accompagner', 'accompagner'],
  ['jeux', 'jeu', 'Jeux', 'jouer'],
  ['ecouter', 'casque', 'Écouter', 'ecouter'],
  ['vaincre', 'drapeau', 'Vaincre en 90 jours', 'orizon'],
  ['plan', 'calendrier', 'Plan Bible 1 an', 'bible/plan'],
  ['meditation', 'ampoule', 'Méditation', 'bible/meditation'],
  ['jeune', 'lune', 'Jeûne', 'priere/jeune'],
  ['proche', 'groupe', 'Prier pour un proche', 'priere/pour-quelqu-un'],
  ['equilibre', 'balance', 'Mon équilibre', 'equilibre'],
  ['fidelite', 'flamme', 'Ma fidélité', 'fidelite'],
  ['islam', 'bible', 'Comprendre l\'islam', 'islam'],
];
// Les images du panneau « Plus » (public/assets/plus/).
const IMAGES = { accompagner: 'accompagner', evangeliser: 'evangeliser', jeux: 'jeux', ecouter: 'ecouter', vaincre: 'vaincre90', outils: 'outils-disciple', plan: 'plan-bible', meditation: 'meditation', jeune: 'jeune', proche: 'prier-proche', equilibre: 'equilibre', fidelite: 'fidelite', islam: 'islam',
  temoignages: 'temoignages', annonces: 'annonces', nouveautes: 'nouveautes', disciples: 'disciples', journal: 'journal', demander: 'demander-priere', favoris: 'favoris', telephone: 'installer', espace: 'mon-espace', reglages: 'reglages', partager: 'partager', ecrire: 'nous-ecrire', apropos: 'a-propos', confid: 'confidentialite' };
const SIMPLE = Object.fromEntries([...SIMPLES.flatMap(([, l]) => l), ...RACCOURCIS].map((x) => [x[0], x]));
const DEFAUT = ['accueil', 'priere', 'bible', 'grandir'];
const CLE = 'yeshaya:barre-du-bas';
// Les quatre onglets sont les mêmes pour tout le monde (on peut s'entraider et s'expliquer plus facilement).
const barre = signal(DEFAUT);
// Accueil et Prière n'ont plus de petite barre : tout est sur la page.
const SANS_PETITE_BARRE = ['accueil', 'priere', 'grandir'];

// Mode « concentré » : un écran de prière ou d'enseignement en plein écran cache toute la navigation.
export const concentre = signal(0);
// Ouvrir le panneau « Plus » depuis une page (« Tout voir » sur l'accueil).
const demandePlus = signal(0);
export const ouvrirPlus = () => { demandePlus.valeur = demandePlus.valeur + 1; };

// Onglet et rubrique de la page ouverte.
const debut = (chemin, r) => chemin === r || chemin.startsWith(r + '/') || chemin.startsWith(r + '?') || (r.endsWith('-') && chemin.startsWith(r));
export function rubriqueDe(chemin, onglet) {
  const t = RUBRIQUES[onglet]; if (!t) return null;
  // Un enseignement allume la rubrique de son niveau (Fondations, Maturité…), pas « Par niveau ».
  if (chemin.startsWith('grandir/serie/')) chemin = 'grandir/niveau/' + chemin.split('/')[2];
  if (chemin.startsWith('grandir/enseignement/')) { const n = numeroEns(chemin.slice(21).split('?')[0]); if (n) chemin = 'grandir/niveau/' + n.niv; }
  let meilleur = null, long = -1;
  for (const s of t.subs) for (const r of [s[4], ...s[5]]) {
    if (debut(chemin, r) && r.length > long && !s[6]) { meilleur = s; long = r.length; }
  }
  return meilleur;
}

const Glyphe = ({ nom, taille = 22 }) => nom === 'whatsapp'
  ? <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.4z" /><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.3-1.8-1-1 .8c-1-.4-1.8-1.2-2.2-2.2l.8-1-1-1.8z" /></svg>
  : nom === 'points'
    ? <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5h.01M12 12h.01M12 19h.01" /></svg>
    : <Icone nom={nom} taille={taille} />;

// Pendant une fiche de suivi, aller à la Bible est un détour : la fiche reste ouverte et on y revient à la même place.
const estFiche = (h) => /^#\/accompagner\/pas\//.test(h || '');
export function ouvrirRoute(r, ancre) {
  const versBible = /^bible(\/|$)/.test(r || '');
  const depuisFiche = estFiche(route.valeur.hash) || (route.valeur.segments[0] === 'bible' && estFiche(provenance.valeur?.hash));
  if (!(versBible && depuisFiche)) viaOnglet();
  else if (r === 'bible' && estFiche(route.valeur.hash)) r = 'bible/lire';  // reprendre la lecture là où on l'avait laissée
  if (/^https?:/.test(r)) { open(r, '_blank', 'noopener'); return; }
  const h = '#/' + r;
  const montrer = () => { if (!ancre) return; let n = 0; const essai = () => { const el = document.querySelector(ancre); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); else if (n++ < 20) setTimeout(essai, 80); }; setTimeout(essai, 60); };
  if (location.hash === h) { if (!ancre) scrollTo({ top: 0, behavior: 'smooth' }); montrer(); } else { location.hash = h; montrer(); }
}

function Plus({ ouvert, fermer }) {
  const b = useSignal(barre);
  const edit = false;
  useEffect(() => { if (!ouvert) return; const k = (e) => e.key === 'Escape' && fermer(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [ouvert]);
  const lib = (id) => RUBRIQUES[id] ? [RUBRIQUES[id].icone, RUBRIQUES[id].libelle] : [SIMPLE[id][1], SIMPLE[id][2]];
  const choisir = (id) => {
    fermer();
    if (id === 'partager') { partager({ titre: 'Yeshaya', texte: 'Je te recommande Yeshaya : prière, Bible et enseignements, gratuit et sans compte.', chemin: 'accueil' }); return; }
    ouvrirRoute(RUBRIQUES[id] ? RUBRIQUES[id].route : SIMPLE[id][3]);
  };
  const Case = ({ id }) => { const [ic, l] = lib(id); return <button class={'plus-grille__el' + (edit ? ' plus-grille__el--choix' : '')} onClick={() => choisir(id)}><span class="plus-grille__ic">{IMAGES[id] ? <img src={'/assets/plus/' + IMAGES[id] + '-v3.webp'} alt="" width="70" height="70" decoding="async" /> : <Glyphe nom={ic} taille={24} />}</span><span>{l}</span></button>; };
  const horsBarre = Object.keys(RUBRIQUES).filter((id) => !b.includes(id));
  return (
    <>
      <div class={'plus-voile' + (ouvert ? ' plus-voile--ouvert' : '')} onClick={fermer} />
      <div class={'plus-feuille' + (ouvert ? ' plus-feuille--ouverte' : '')} role="dialog" aria-modal="true" aria-label="Plus" aria-hidden={!ouvert}>
        <div class="plus-feuille__poignee" aria-hidden="true"><i /></div>
        <div class="plus-feuille__tete">
          <h2>Plus</h2>
          <button class="plus-feuille__fermer" onClick={fermer} aria-label="Fermer"><Icone nom="fermer" taille={20} /></button>
        </div>
        <div class="plus-grille">
          {<><h3>{edit ? 'Boutons principaux' : 'Rubriques'}</h3><Case id="accompagner" />{horsBarre.map((id) => <Case id={id} />)}{RACCOURCIS.filter((x) => x[0] !== 'accompagner').map((x) => <Case id={x[0]} />)}</>}
          {SIMPLES.map(([g, l]) => { const v = l.filter((x) => (x[0] !== 'disciples' || lireDisciples().length > 0) && (!edit || (!b.includes(x[0]) && x[3] && !/^https?:/.test(x[3])))); return v.length ? <><h3>{g}</h3>{v.map((x) => <Case id={x[0]} />)}</> : null; })}
        </div>
      </div>
    </>
  );
}

export function BarreOnglets({ actif }) {
  const r = useSignal(route), b = useSignal(barre), c = useSignal(concentre);
  const [etat, setEtat] = useState('ligne');   // ligne | ouvert | cache
  const [plus, setPlus] = useState(false);
  useEffect(() => demandePlus.abonner(() => setPlus(true)), []);
  const pile = useRef(null), ligne = useRef(null), feuille = useRef(null), glisse = useRef(0);
  const onglet = RUBRIQUES[actif] ? actif : null;
  // Pendant la lecture de la Bible, la petite barre se range dans la bande du haut (menu ⋮) : le texte respire.
  const lectureBible = r.segments[0] === 'bible' && r.segments[1] === 'lire';
  // L'écran d'accueil de la Bible montre déjà toutes ses rubriques : la petite barre n'y paraît pas (elle reste sur les pages intérieures).
  const accueilBible = r.segments[0] === 'bible' && !r.segments[1];
  const t = onglet && !SANS_PETITE_BARRE.includes(onglet) && !lectureBible && !accueilBible && RUBRIQUES[onglet];
  const sub = t ? rubriqueDe(r.chemin, onglet) : null;
  // Rubrique allumée : celle de la page, sinon la première (page d'accueil de l'onglet).
  const allumee = sub ? sub[0] : t ? t.subs[0][0] : null;

  // Hauteur réelle de la pile du bas : le contenu garde de la place en dessous.
  useLayoutEffect(() => {
    const el = pile.current; if (!el) return;
    const maj = () => document.documentElement.style.setProperty('--barre-h', (c ? 0 : el.getBoundingClientRect().height) + 'px');
    maj(); if (typeof ResizeObserver === 'undefined') return;
    const o = new ResizeObserver(maj); o.observe(el); return () => o.disconnect();
  }, [c]);
  // Nouvel onglet : la petite barre repart du début, avec la première rubrique bien visible.
  useLayoutEffect(() => { if (ligne.current) ligne.current.scrollLeft = 0; setEtat((e) => e === 'cache' ? 'cache' : 'ligne'); }, [onglet]);
  // Rubrique choisie plus loin dans la barre : on la ramène dans l'écran.
  useEffect(() => {
    const ramener = () => {
      const l = ligne.current; if (!l) return;
      const on = l.querySelector('[aria-current="page"]'); if (!on) return;
      if (on === l.firstElementChild) { l.scrollLeft = 0; return; }
      const a = on.getBoundingClientRect().left - l.getBoundingClientRect().left + l.scrollLeft, z = a + on.offsetWidth;
      if (a < l.scrollLeft || z > l.scrollLeft + l.clientWidth - 8) l.scrollTo({ left: Math.max(0, a - 24), behavior: 'smooth' });
    };
    const t = setTimeout(ramener, 120);
    return () => clearTimeout(t);
  }, [allumee, onglet]);

  // Tirer la petite barre vers le haut (tout voir) ou vers le bas (la cacher).
  useEffect(() => {
    const el = feuille.current; if (!el) return;
    let y0 = null, x0 = 0, tire = false, id = null;
    const bas = (e) => { y0 = e.clientY; x0 = e.clientX; tire = false; id = e.pointerId; };
    const bouge = (e) => {
      if (y0 == null || e.pointerId !== id) return; const dy = e.clientY - y0, dx = e.clientX - x0;
      if (!tire && Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { tire = true; try { el.setPointerCapture(id); } catch {} }
      if (tire) el.style.transform = `translateY(${Math.max(-40, Math.min(40, dy / 3))}px)`;
    };
    const fin = (e) => {
      if (y0 == null) return; const dy = e.clientY - y0; el.style.transform = '';
      if (tire) { glisse.current = Date.now() + 350; setEtat((s) => dy < -30 ? (s === 'cache' ? 'ligne' : 'ouvert') : dy > 30 ? (s === 'ouvert' ? 'ligne' : 'cache') : s); }
      y0 = null; tire = false;
    };
    el.addEventListener('pointerdown', bas); el.addEventListener('pointermove', bouge);
    el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin);
    return () => { el.removeEventListener('pointerdown', bas); el.removeEventListener('pointermove', bouge); el.removeEventListener('pointerup', fin); el.removeEventListener('pointercancel', fin); };
  }, [!!t]);

  const allerSub = (s) => { if (Date.now() < glisse.current) return; setEtat('ligne'); ouvrirRoute(s[4], s[6]); };
  const toucherOnglet = (id, e) => {
    e.preventDefault();
    if (SIMPLE[id]) { const x = SIMPLE[id]; if (!x[3]) { partager({ titre: 'Yeshaya', texte: 'Je te recommande Yeshaya : prière, Bible et enseignements, gratuit et sans compte.', chemin: 'accueil' }); return; } ouvrirRoute(x[3]); return; }
    // Toucher le bouton déjà actif : la petite barre s'ouvre, puis se referme.
    if (id === onglet && t && r.chemin === RUBRIQUES[id].route) { setEtat((s) => s === 'cache' ? 'ligne' : s === 'ligne' ? 'ouvert' : 'ligne'); return; }
    setEtat('ligne'); ouvrirRoute(RUBRIQUES[id].route);
  };

  return (
    <>
      <div class={'pile-bas' + (c ? ' pile-bas--cachee' : '')} ref={pile}>
        {t && (
          <div class={'sous-barre sous-barre--' + etat} ref={feuille}>
            <button class="sous-barre__poignee" aria-label={etat === 'ouvert' ? 'Réduire les rubriques' : etat === 'cache' ? 'Montrer les rubriques' : 'Voir toutes les rubriques'}
              onClick={() => { if (Date.now() < glisse.current) return; setEtat((s) => s === 'cache' ? 'ligne' : s === 'ligne' ? 'ouvert' : 'ligne'); }}><i /></button>
            {etat === 'ligne' && (
              <div class="sous-barre__ligne">
                <div class="sous-barre__subs" ref={ligne}>
                  {t.subs.map((s) => <a href={'#/' + s[4]} class="sous-barre__sub" aria-current={s[0] === allumee ? 'page' : undefined} onClick={(e) => { e.preventDefault(); allerSub(s); }}>{s[1]}</a>)}
                </div>
                <button class="sous-barre__chev" onClick={() => setEtat('ouvert')} aria-label="Voir toutes les rubriques"><Icone nom="chevron" taille={20} /></button>
              </div>
            )}
            {etat === 'ouvert' && (
              <div class="sous-barre__panneau">
                <div class="sous-barre__tete"><h2>{t.libelle}</h2><button class="sous-barre__chev sous-barre__chev--bas" onClick={() => setEtat('ligne')} aria-label="Réduire"><Icone nom="chevron" taille={20} /></button></div>
                <div class="sous-barre__grille">
                  {t.subs.map((s) => (
                    <a href={'#/' + s[4]} class="sous-barre__tuile" aria-current={s[0] === allumee ? 'page' : undefined} onClick={(e) => { e.preventDefault(); allerSub(s); }}>
                      <Icone nom={s[2]} taille={22} /><b>{s[1]}</b><small>{s[3]}</small>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        <nav class="onglets" aria-label="Navigation principale">
          {b.map((id) => {
            const R = RUBRIQUES[id], S = SIMPLE[id];
            const on = R ? actif === id : S && S[3] && debut(r.chemin, S[3]);
            return (
              <a class="onglet" href={'#/' + (R ? R.route : S[3] || 'accueil')} onClick={(e) => toucherOnglet(id, e)} aria-current={on ? 'page' : undefined}>
                <span class="onglet__ic">{ICONES_BARRE[id]
                  ? <img src={'/assets/barre/' + (on && id === 'accueil' ? 'accueil-actif' : ICONES_BARRE[id]) + '.webp'} alt="" width="30" height="30" />
                  : <Glyphe nom={R ? R.icone : S[1]} taille={22} />}</span>
                <span class="onglet__lib">{R ? R.libelle : S[2]}</span>
              </a>
            );
          })}
          <button class="onglet onglet--plus" onClick={() => setPlus(true)} aria-label="Plus : autres rubriques et personnaliser la barre" aria-expanded={plus}>
            <span class="onglet__ic"><img src="/assets/barre/plus.webp" alt="" width="30" height="30" /></span>
            <span class="onglet__lib">Plus</span>
          </button>
        </nav>
      </div>
      <Plus ouvert={plus} fermer={() => setPlus(false)} />
    </>
  );
}

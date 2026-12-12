import { Fermable } from '../../composants/Fermable.jsx';
import { Banniere } from '../../composants/Banniere.jsx';
import { useState, useEffect } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { CarteVerset, usePassage, cheminLire } from '../../composants/Verset.jsx';
import { ecrireReference } from '../../bible/references.js';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { BoutonLecture, BoutonTelecharger } from '../../composants/Audio.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { SujetsACocher, blocsSujets } from './Veille.jsx';
import { ChampPrier } from './Mesure.jsx';
import { SerieDeVeilles, SemaineDePriere, PrierEnsemble, MesDernieresNotes } from './Veille.jsx';
import { lireEnCours } from '../../donnees/veilleEnCours.js';
import { statistiques } from '../../donnees/priere.js';
import { CYCLE_VEILLES } from '../../donnees/contenu.js';
import { jourDuCycle } from '../../donnees/veilles.js';
import { BarreEcoute, useVoixActive } from '../../composants/Ecouter.jsx';
import { PRIERES, COMBAT, VEILLES, AUDIOS, veilleDuMoment, A_UNE_LECON, chargerLeconPriere } from '../../donnees/contenu.js';
import { DemarrerPriere, PrierPlein } from './PrierPlein.jsx';
import { PileCartes, effacerProgres } from '../../composants/PileCartes.jsx';
import { LecteurConcentre, cartesAvantLecture, repriseLecture, voixLectureAvant } from '../../composants/Lecteur.jsx';
import { aiPrie, noterPriere, journal } from '../../donnees/priere.js';
import { useSignal, useMemoire } from '../../outils/signal.js';
import { partager } from '../../outils/partage.js';
import { BESOINS, besoinDeLaSemaine, prieresDu, combatsDu } from '../../donnees/besoins.js';

const FACONS = [
  ['#/priere/section/veilles', '/assets/photos/prier-colline-soleil.webp', 'Les veilles du jour'],
  ['#/priere/section/themes', '/assets/photos/prier-famille-repas.webp', 'Tous les sujets de prière'],
  ['#/priere/section/proche', '/assets/photos/prier-pour-un-ami.webp', 'Prier pour un proche'],
  ['#/priere/section/combat', '/assets/photos/prier-eglise-genoux.webp', 'Combat spirituel'],
  ['#/priere/nuit', '/assets/objets-bibliques/lanterne.webp', 'Nuit de prière'],
  ['#/priere/jeune', '/assets/photos/grandir-notes-lampe.webp', 'Jeûne et prière'],
  ['#/priere/section/journal', '/assets/photos/plus-bible-cahier.webp', 'Mon journal de prière'],
  ['#/priere/demander', '/assets/photos/fardeau-paix-retrouvee.webp', 'Demander la prière'],
];

// Ce que chaque veille veut dire, en une phrase : on choisit celle qui convient à l'heure.
const EXPLICATION = {
  'veille-aube': "À faire au réveil. Tu annules la nuit, tu adores, puis tu pries le Notre Père pour ta journée.",
  'veille-midi': "Au milieu de la journée. Tu t'arrêtes, tu fais le point, et tu pries pour tenir bon jusqu'au soir.",
  'veille-soir': "Avant de dormir. Tu fais le bilan, tu pardonnes, tu remercies, et tu déposes ta journée devant Dieu.",
};


// Écran 3 : prier maintenant, thèmes par catégorie, combat spirituel.
export function Priere({ section = null }) {
  const j = useSignal(journal), priees = useSignal(aiPrie), jourC = CYCLE_VEILLES.find((x) => x.numero === jourDuCycle());
  const enCours = lireEnCours(), st = useSignal(statistiques);
  const sujetsSemaine = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return st.sujets?.[d.toISOString().slice(0, 10)] || 0; }).reduce((a, b) => a + b, 0);
  const [ouvert, setOuvert] = useMemoire('categorie', null);       // catégorie dépliée
  const v = veilleDuMoment();
  const categories = [...new Set(PRIERES.map((p) => p.categorie))];
  const enPriere = j.filter((r) => !r.exaucee).length, exaucees = j.length - enPriere;
  return (
    <div class="page">
      {!section && <Banniere image="/assets/photos/banniere-priere.webp" titre="Prière" sous="Approche-toi de Dieu, parle-lui et intercède pour les autres." />}
      {v && !section && (
        <a class="carte prier-maintenant" href={'#/priere/veille/' + v.id.replace('veille-', '')}>
          <img src={v.image} alt="" />
          <span class="prier-maintenant__voile" />
          <span class="prier-maintenant__texte">
            <span class="pastille pastille--or">Prier maintenant · {v.heures}</span>
            <span class="prier-maintenant__titre">{v.titre}</span>
            {jourC && <span class="prier-maintenant__jour">Aujourd'hui : {jourC.priere}</span>}
            <span class="prier-maintenant__bouton"><Icone nom="lecture" taille={18} /> Ouvrir et prier</span>
          </span>
        </a>
      )}

      {!section && enCours && (
        <Fermable cle="priere-veille" date={enCours.maj} enfants={
        <a class="carte veille-reprise" href={enCours.lien}>
          <span class="ligne__icone"><Icone nom="lecture" /></span>
          <span class="ligne__corps"><b>Tu as laissé ta prière à l'étape {enCours.etape} sur {enCours.total}.</b><span>{enCours.titre} : veux-tu continuer maintenant ?</span></span>
          <Icone nom="chevron" taille={20} />
        </a>} />)}

      {!section && <GrilleBesoins />}

      {!section && <>
        <h2 class="titre-section">Choisis ta façon de prier</h2>
        <div class="grille-besoins">
          {FACONS.map(([lien, image, titre]) => (
            <a class="carte besoin-tuile" href={lien}>
              <img src={image} alt="" loading="lazy" />
              <span class="besoin-tuile__titre">{titre}</span>
            </a>))}
        </div>
        <ChampPrier />

        <h2 class="titre-section">Ma vie de prière</h2>
        <SerieDeVeilles aiPrie={priees} />
        <section class="carte bloc semaine-carte">
          <h3 style="margin:0 0 8px;font-size:.95rem">Cette semaine</h3>
          <SemaineDePriere aiPrie={priees} />
          <p class="ligne__desc" style="margin:8px 0 0">{sujetsSemaine > 0 ? `${sujetsSemaine} sujet${sujetsSemaine > 1 ? 's' : ''} prié${sujetsSemaine > 1 ? 's' : ''} ces 7 derniers jours.` : "Aucun sujet prié ces 7 derniers jours : commence par une veille courte."}</p>
        </section>
        <p class="ligne__desc" style="margin:6px 4px 0">Ces chiffres restent sur ton téléphone, pour t'aider à rester fidèle.</p>
        {v && <PrierEnsemble id={v.id} />}
      </>}
      {section === 'veilles' && <>
        <h2 class="titre-section">Les trois veilles</h2>
        <p class="ligne__desc" style="margin:-6px 4px 10px">Chaque jour a son thème de prière. Choisis la veille qui te convient : tu peux prier 7 minutes, 20 minutes ou plus.</p>
        <div class="liste">{VEILLES.map((x) => (
          <a class={'carte theme' + (v && x.id === v.id ? ' theme--maintenant' : '')} href={'#/priere/veille/' + x.id.replace('veille-', '')}>
            <img src={x.image} alt="" loading="lazy" />
            <span class="ligne__corps">
              <span class="ligne__titre" style="display:block">{x.titre}{v && x.id === v.id && <span class="pastille pastille--or pastille--mini">Maintenant</span>}</span>
              <span class="ligne__desc"><b>{x.heures}</b> · {EXPLICATION[x.id]}</span>
            </span>
            <Icone nom="chevron" taille={20} />
          </a>))}</div>
        <a class="carte theme" href="#/priere/nuit" style="margin-top:8px">
          <img src="/assets/objets-bibliques/lanterne.webp" alt="" loading="lazy" />
          <span class="ligne__corps"><span class="ligne__titre" style="display:block">Nuit de prière</span><span class="ligne__desc">Veiller avec Dieu, étape par étape, selon le thème de la semaine.</span></span>
          <Icone nom="chevron" taille={20} />
        </a>
      </>}
      {section === 'proche' && <>
      <h2 class="titre-section" id="p-proche">Prier pour un proche</h2>
      <a class="carte theme pq-carte" href="#/priere/pour-quelqu-un">
        <img src="/assets/priere/priere-en-famille.webp" alt="" loading="lazy" />
        <span class="ligne__corps"><span class="ligne__titre" style="display:block">Programmes pour les familles et les couples</span>
          <span class="ligne__desc">Maladie, foyer en crise, enfant prodigue, salut d'un proche, emploi, examen. Écris son prénom : chaque jour, les sujets s'adaptent.</span></span>
        <Icone nom="chevron" taille={20} />
      </a>
      <a class="carte ligne" href="#/grandir/enseignement/jeune-0-troisieme-force" style="margin-top:8px">
        <span class="ligne__icone"><Icone nom="ampoule" /></span>
        <span class="ligne__corps"><span class="ligne__titre" style="display:block">Enseignement : le jeûne</span>
          <span class="ligne__desc">Les cinq jeûnes de la Bible : repentance, consécration, puissance, riposte, intercession.</span></span>
        <Icone nom="chevron" taille={20} />
      </a>

      </>}
      {section === 'themes' && <>
      <h2 class="titre-section" id="p-themes">Prier pour…</h2>
      <p class="ligne__desc" style="margin:-4px 4px 8px">Touche un thème pour voir ses sujets de prière.</p>
      {categories.map((c) => {
        const liste = PRIERES.filter((p) => p.categorie === c), deplie = ouvert === c || liste.length <= 2;
        if (liste.length === 1) return (
          <section class="categorie-priere">
            <a class="categorie-priere__tete" href={'#/priere/theme/' + liste[0].id}>
              <span>{c}</span><span class="onglets-internes__nb">1</span><span class="categorie-priere__voir">Ouvrir</span><Icone nom="chevron" taille={18} />
            </a>
          </section>
        );
        return (
          <section class="categorie-priere">
            <button class="categorie-priere__tete" aria-expanded={deplie} onClick={() => setOuvert(ouvert === c ? null : c)}>
              <span>{c}</span><span class="onglets-internes__nb">{liste.length}</span><span class="categorie-priere__voir">{deplie ? 'Masquer' : 'Voir'}</span><Icone nom="chevron" taille={18} class={deplie ? 'tourne' : ''} />
            </button>
            {deplie && <div class="liste">{liste.map((p) => <CarteTheme p={p} lien={'#/priere/theme/' + p.id} />)}</div>}
          </section>
        );
      })}

      </>}
      {section === 'journal' && <>
      <h2 class="titre-section" id="p-journal">Mon journal et mes demandes</h2>
      <a class="carte ligne journal-lien" href="#/priere/journal">
        <span class="ligne__icone"><Icone nom="note" /></span>
        <span class="ligne__corps"><span class="ligne__titre" style="display:block">Mon journal de prière</span>
          <span class="ligne__desc">{j.length ? `${enPriere} en prière · ${exaucees} exaucée${exaucees > 1 ? 's' : ''}` : 'Écris tes requêtes et note les réponses de Dieu.'}</span></span>
        <Icone nom="chevron" taille={20} />
      </a>
      <a class="carte ligne journal-lien" href="#/priere/demander" style="margin-top:8px">
        <span class="ligne__icone"><Icone nom="priere" /></span>
        <span class="ligne__corps"><span class="ligne__titre" style="display:block">Demander la prière</span>
          <span class="ligne__desc">Confie ton sujet à l'équipe de Yeshaya, nous prierons pour toi.</span></span>
        <Icone nom="chevron" taille={20} />
      </a>
      <MesDernieresNotes />

      </>}
      {section === 'combat' && <>
      <h2 class="titre-section" id="p-combat">Combat spirituel</h2>
      <p class="ligne__desc" style="margin:-4px 4px 8px">Des fiches de prière à prier avec persévérance. Rédigées par l'évangéliste Sophonie Blaise, ministère AJ (Amoureux de Jésus), et publiées avec son autorisation.</p>
      <div class="liste">{COMBAT.map((c) => <CarteCombat c={c} />)}</div>
      </>}
    </div>
  );
}

// « De quoi as-tu besoin ? » : les sept besoins concrets, en tête de la page Prière.
function GrilleBesoins() {
  const semaine = besoinDeLaSemaine();
  return (
    <section class="besoins">
      <h2 class="titre-section">De quoi as-tu besoin aujourd'hui ?</h2>
      <a class="carte besoin-semaine" href={'#/priere/besoin/' + semaine.id}>
        <img src={semaine.image} alt="" loading="lazy" />
        <span class="besoin-semaine__voile" />
        <span class="besoin-semaine__texte">
          <span class="pastille pastille--or">Le besoin de la semaine</span>
          <span class="besoin-semaine__titre">{semaine.titre}</span>
          <span class="besoin-semaine__desc">{semaine.desc}</span>
        </span>
      </a>
      <div class="grille-besoins">
        {BESOINS.filter((b) => b.id !== semaine.id).map((b) => (
          <a class="carte besoin-tuile" href={'#/priere/besoin/' + b.id}>
            <img src={b.image} alt="" loading="lazy" />
            <span class="besoin-tuile__titre">{b.titre}</span>
          </a>))}
      </div>
    </section>
  );
}

// Un besoin ouvert : les prières qui existent déjà pour ce besoin, puis les fiches de combat et les versets.
export function BesoinPriere({ id }) {
  const b = BESOINS.find((x) => x.id === id);
  if (!b) return <div class="page"><p class="ligne__desc">Ce besoin n'existe pas.</p><a class="bouton bouton--contour" href="#/priere">Revenir à la prière</a></div>;
  const prieres = prieresDu(b), combats = combatsDu(b);
  return (
    <div class="page">
      <Banniere image={b.image} titre={b.titre} sous={b.desc} />
      <h2 class="titre-section">Prier pour ce besoin</h2>
      <div class="liste">{prieres.map((p) => <CarteTheme p={p} lien={'#/priere/theme/' + p.id} />)}</div>
      {b.liens?.map(([lien, titre]) => (
        <a class="carte ligne" href={lien} style="margin-top:8px">
          <span class="ligne__icone"><Icone nom="coeur" /></span>
          <span class="ligne__corps"><span class="ligne__titre" style="display:block">{titre}</span></span>
          <Icone nom="chevron" taille={20} />
        </a>))}
      {combats.length > 0 && <>
        <h2 class="titre-section">Combat spirituel</h2>
        <div class="liste">{combats.map((c) => <CarteCombat c={c} />)}</div>
      </>}
      <a class="carte ligne" href={'#/bible/sujets/' + b.sujet} style="margin-top:14px">
        <span class="ligne__icone"><Icone nom="bible" /></span>
        <span class="ligne__corps"><span class="ligne__titre" style="display:block">Les versets pour ce besoin</span><span class="ligne__desc">Des promesses de la Bible à lire et à garder.</span></span>
        <Icone nom="chevron" taille={20} />
      </a>
    </div>
  );
}

// Une carte de sujet de prière : toujours la même forme (nom, une phrase, ce qu'on y trouve).
const sansPrefixe = (t) => (t || '').replace(/^Sujets de prière( pour)?\s*:\s*/i, '').replace(/,? en suivant le Notre Père\.?$/i, '').replace(/^./, (c) => c.toUpperCase());
const contenuDe = (p) => {
  const n = p.phases ? p.phases.reduce((a, ph) => a + ph.sujets.length, 0) : (p.sujets || []).length;
  if (A_UNE_LECON.has(p.id)) return `Enseignement et prière · ${n} sujets`;
  if (!p.enseignement && !p.versets?.length && !p.chaine) return `Fiche de prière · ${n} sujets`;
  return [p.enseignement && 'Enseignement', p.phases ? p.phases.length + ' temps de prière' : n + ' sujets de prière'].filter(Boolean).join(' · ');
};
const norme = (t) => (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const premierePhrase = (t) => { const m = (t || '').match(/^.*?[.!?](\s|$)/); return (m ? m[0] : t || '').trim(); };
// La phrase sous le nom : la première qui dit quelque chose de plus que le nom lui-même.
const phraseDe = (p) => {
  const nom = norme(p.nom_court || p.titre), redit = (t) => { const n = norme(t); return !n || nom.includes(n); };
  return [p.titre, sansPrefixe(p.resume), premierePhrase(p.enseignement)].find((t) => !redit(t)) || (p.phases ? `Une prière en ${p.phases.length} temps, dans l'ordre du Notre Père.` : sansPrefixe(p.resume));
};
function CarteTheme({ p, lien }) {
  const phrase = phraseDe(p);
  return (
    <a class="carte theme theme--uniforme" href={lien}>
      <img src={p.image} alt="" loading="lazy" />
      <span class="ligne__corps">
        <span class="ligne__titre" style="display:block">{p.nom_court || p.titre} {p.exemple && <span class="etiquette-exemple">EXEMPLE</span>}</span>
        <span class="ligne__desc theme__phrase">{phrase}</span>
        <span class="theme__contenu">{contenuDe(p)}</span>
      </span>
      <Icone nom="chevron" taille={20} />
    </a>
  );
}

// La barre « 1 Comprendre · 2 Prier · 3 Terminer » reste visible juste sous l'en-tête, quelle que soit sa hauteur.
function useHauteurEntete() {
  useEffect(() => {
    const e = document.querySelector('.entete');
    if (!e) return;
    const poser = () => document.documentElement.style.setProperty('--haut-entete', e.offsetHeight + 'px');
    poser();
    const r = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(poser) : null;
    r?.observe(e);
    return () => r?.disconnect();
  }, []);
}

// Une fiche de combat dans une liste : la même carte que les autres sujets de prière.
function CarteCombat({ c }) {
  return (
    <a class="carte theme theme--uniforme" href={'#/priere/combat/' + c.id}>
      <span class="theme__emoji" aria-hidden="true">{c.emoji}</span>
      <span class="ligne__corps">
        <span class="ligne__titre" style="display:block">{c.titre}</span>
        <span class="ligne__desc theme__phrase">{premierePhrase(c.introduction) || 'Une fiche à prier avec persévérance.'}</span>
        <span class="theme__contenu">Combat spirituel · {c.sujets.length} sujets de prière</span>
      </span>
      <Icone nom="chevron" taille={20} />
    </a>
  );
}

// Un passage cité, lu dans la Bible du téléphone, placé juste sous l'enseignement qui l'annonce.
function PassageCite({ reference }) {
  const e = usePassage(reference);
  return (
    <blockquote class="passage-cite">
      <p>{e.texte ? '« ' + e.texte + ' »' : e.erreur ? e.erreur : 'Chargement…'}</p>
      <a class="passage-cite__ref" href={e.ref ? '#/' + cheminLire(e.ref) : undefined}><Icone nom="bible" taille={16} /> {e.ref ? ecrireReference(e.ref) : reference}</a>
    </blockquote>
  );
}


// Écran 4 : page d'un sujet de prière. Toujours le même plan, quel que soit le sujet :
// 1. Comprendre (l'enseignement, puis les passages qu'il annonce), 2. Prier (temps après temps), 3. Terminer.
export function ThemePriere({ id, guide }) {
  const p0 = PRIERES.find((x) => x.id === id);
  // Bulletins adaptables : le nom de la ville ou de la localité remplace « {lieu} » dans les sujets.
  const [lieu, setLieu] = useState(() => { try { return localStorage.getItem('yeshaya:lieu-' + id) || ''; } catch { return ''; } });
  const [priere, setPriere] = useState(null);            // { rythme, avecVoix } quand l'écran de prière est ouvert
  const [lecon, setLecon] = useState(null);
  useHauteurEntete();
  useEffect(() => {
    setLecon(null); setPriere(null);
    if (!A_UNE_LECON.has(id)) return;
    let actif = true;
    chargerLeconPriere(id).then((l) => actif && setLecon(l)).catch(() => {});
    return () => { actif = false; };
  }, [id]);
  useEffect(() => { if (guide && p0) setPriere({ rythme: 60, avecVoix: true }); }, [id]);
  if (!p0) return <div class="page"><p class="ligne__desc">Thème introuvable.</p></div>;
  const nomLieu = lieu.trim() || 'notre ville';
  const p = p0.lieu_modifiable ? JSON.parse(JSON.stringify(p0).replaceAll('{lieu}', JSON.stringify(nomLieu).slice(1, -1))) : p0;
  const piste = AUDIOS[p.id];
  const sujets = p.phases ? p.phases.flatMap((ph, k) => ph.sujets.map((x) => ({ ...x, phase: `Temps ${k + 1} · ${ph.titre}` }))) : p.sujets || [];
  const aLecon = A_UNE_LECON.has(id);
  const comprendre = aLecon || !!(p.enseignement || piste || p.versets?.length || p.enseignement_lie || p.chaine);
  const memes = PRIERES.filter((x) => x.categorie === p0.categorie), suivant = memes[memes.indexOf(p0) + 1] || null;
  const nom = p.nom_court || p.titre;
  const etapes = [comprendre && ['t-comprendre', 'Enseignement'], ['t-prier', 'Prière']].filter(Boolean);
  const allerA = (ancre) => document.getElementById(ancre)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const appel = lecon?.appel || (p.phases ? `Cette prière se fait en ${p.phases.length} temps, dans l'ordre du Notre Père (Matthieu 6:9-13). Un sujet s'affiche à la fois.` : 'Un sujet s\'affiche à la fois. Lis-le, prie avec tes propres mots, puis passe au suivant.');
  const pleinEcran = priere && <PrierPlein id={p.id} titre={nom} sujets={sujets} rythme={priere.rythme} avecVoix={priere.avecVoix} priereFinale={p.priere} appel={appel}
    fermer={() => setPriere(null)} retour={comprendre ? "Revenir à l'enseignement" : 'Revenir à la fiche'}
    suivant={suivant && { titre: suivant.nom_court || suivant.titre, lien: '#/priere/theme/' + suivant.id }}
    partage={{ titre: p.titre, chemin: 'priere/theme/' + p.id, texte: `Prions ensemble : ${p.titre}\n\n${sujets.slice(0, 8).map((x) => '• ' + (x.titre || x.texte)).join('\n')}` }} />;
  if (!comprendre) return <FichePriere p={p} sujets={sujets} ouvrir={setPriere} suivant={suivant}>{pleinEcran}</FichePriere>;
  return (
    <div class="page theme-page">
      <div class="theme-hero">
        <img src={p.image} alt="" />
        <div class="theme-hero__texte"><span class="pastille pastille--or">{comprendre ? 'Enseignement et prière' : 'Prière'}{aLecon && lecon?.lecture_minutes ? ` · ${lecon.lecture_minutes} min` : ''}</span><h2>{p.titre}</h2></div>
      </div>
      {!norme(p.titre).includes(norme(sansPrefixe(p.resume))) && <p class="theme-page__resume">{sansPrefixe(p.resume)}</p>}
      {etapes.length > 1 && <nav class="theme-plan" aria-label="Plan de la page">
        {etapes.map(([ancre, n], k) => <button class="theme-plan__pas" onClick={() => allerA(ancre)}><b>{k + 1}</b> {n}</button>)}
      </nav>}
      {p.exemple && <p style="margin:8px 4px 0"><span class="etiquette-exemple">EXEMPLE</span> Contenu de démonstration.</p>}

      {aLecon && <section id="t-comprendre" class="theme-etape">{lecon ? <LeconPriere id={id} l={lecon} titre={p.titre} /> : <p class="verset__attente">Chargement de l'enseignement…</p>}
        {p.enseignement_lie && <MessageLie id={p.enseignement_lie} />}</section>}
      {!aLecon && comprendre && (
        <section id="t-comprendre" class="theme-etape">
          <h2 class="theme-etape__titre"><span class="theme-etape__num">1</span> Enseignement</h2>
          <div class="carte bloc theme-etape__corps">
            {p.enseignement && <p><TexteRefs texte={p.enseignement} /></p>}
            {p.versets?.length > 0 && <>
              <p class="theme-etape__intertitre">Ce que dit la Bible</p>
              {p.versets.map((r) => <PassageCite reference={r} />)}
            </>}
            {p.chaine && <><p class="theme-etape__intertitre">{p.chaine.titre}</p><p>{p.chaine.texte}</p></>}
            {piste && (
              <div class="bloc__audio">
                <BoutonLecture piste={piste} taille={44} />
                <a class="ligne__corps" href={'#/ecouter/' + piste.id}><span class="ligne__titre" style="display:block">Écouter l'enseignement</span>
                  <span class="ligne__desc">{piste.auteur}{piste.duree ? ' · ' + piste.duree : ''}</span></a>
                <BoutonTelecharger piste={piste} compact />
              </div>
            )}
            {p.enseignement_lie && <MessageLie id={p.enseignement_lie} />}
          </div>
        </section>
      )}

      <section id="t-prier" class="theme-etape">
        {p0.lieu_modifiable && <section class="carte bloc lieu-priere">
          <label class="ligne__titre" for="lieu">Pour quelle ville ou localité pries-tu ?</label>
          <input id="lieu" class="champ" value={lieu} maxLength={60} placeholder="Ex. : Bafoussam, Douala, mon quartier…" onInput={(e) => { const v = e.currentTarget.value; setLieu(v); try { localStorage.setItem('yeshaya:lieu-' + id, v); } catch {} }} />
          <p class="ligne__desc" style="margin:6px 0 0">Le nom sera repris dans chaque sujet de prière{lieu.trim() ? ` : « ${nomLieu} »` : ''}.</p>
        </section>}
        <DemarrerPriere sujets={sujets} ouvrir={setPriere} appel={appel} />
      </section>

      {suivant && <a class="carte ligne theme-suivant" href={'#/priere/theme/' + suivant.id}>
        <img class="ligne__photo" src={suivant.image} alt="" loading="lazy" />
        <span class="ligne__corps"><span class="pastille pastille--mini">Sujet suivant · {p0.categorie}</span>
          <span class="ligne__titre" style="display:block">{suivant.nom_court || suivant.titre}</span></span>
        <Icone nom="chevron" taille={20} />
      </a>}
      <a class="lien theme-page__retour" href="#/priere/section/themes">Voir tous les sujets de prière</a>
      {p.source && <p class="source-mention">Source : {p.auteur}</p>}
      {pleinEcran}
    </div>
  );
}

// Le message audio lié à un sujet (campagne d'évangélisation, mon pays).
function MessageLie({ id }) {
  return (
    <a class="carte ligne" href={'#/grandir/enseignement/' + id} style="margin-top:10px">
      <span class="ligne__icone"><Icone nom="ampoule" /></span>
      <span class="ligne__corps"><span class="ligne__titre" style="display:block">Écouter aussi le message</span>
        <span class="ligne__desc">« Dieu s'étonne que personne n'intercède » · 16 min</span></span>
      <Icone nom="chevron" taille={20} />
    </a>
  );
}

// Fiche de prière (sujet sans enseignement) : une page à part, sombre, qui dit tout de suite quoi faire et comment.
function FichePriere({ p, sujets, ouvrir, suivant, children }) {
  const temps = p.phases || [];
  return (
    <div class="page fiche-priere">
      <section class="fiche-priere__carte">
        <div class="fiche-priere__tete">
          <img src={p.image} alt="" />
          <div>
            <span class="pastille pastille--or">Fiche de prière</span>
            <h2>{p.titre}</h2>
            <p>{temps.length ? `${temps.length} temps · ${sujets.length} sujets, dans l'ordre du Notre Père` : `${sujets.length} sujets de prière`}</p>
          </div>
        </div>
        <DemarrerPriere sujets={sujets} ouvrir={ouvrir} />
        <details class="fiche-priere__contenu">
          <summary>Voir les {sujets.length} sujets de cette fiche</summary>
          {temps.length ? temps.map((ph, k) => (
            <div class="fiche-priere__temps"><p class="fiche-priere__temps-titre">Temps {k + 1} · {ph.titre}</p>
              <ul>{ph.sujets.map((x) => <li>{x.titre || x.texte}</li>)}</ul></div>
          )) : <ul>{sujets.map((x) => <li>{x.titre || x.texte}</li>)}</ul>}
        </details>
      </section>
      {suivant && <a class="carte ligne theme-suivant" href={'#/priere/theme/' + suivant.id}>
        <img class="ligne__photo" src={suivant.image} alt="" loading="lazy" />
        <span class="ligne__corps"><span class="pastille pastille--mini">Sujet suivant · {p.categorie}</span>
          <span class="ligne__titre" style="display:block">{suivant.nom_court || suivant.titre}</span></span>
        <Icone nom="chevron" taille={20} />
      </a>}
      <a class="lien theme-page__retour" href="#/priere/section/themes">Voir tous les sujets de prière</a>
      {p.source && <p class="source-mention">Source : {p.auteur}</p>}
      {children}
    </div>
  );
}

// L'enseignement d'un sujet de prière, sur le modèle UB David : objectifs, introduction, points numérotés,
// les versets dans le fil du texte. On peut l'écouter. Aucun sujet de prière ici : ils viennent ensuite, un par un.
function planLecon(l, titre) {
  const blocs = [], pos = {};
  const ajout = (cle, b) => { pos[cle] = blocs.length; blocs.push(b); };
  ajout('titre', { texte: titre + '.' });
  if (l.objectifs?.length) ajout('objectifs', { texte: 'Dans cet enseignement, tu vas apprendre. ' + l.objectifs.join(' ') });
  if (l.introduction) ajout('intro', { texte: l.introduction });
  l.sections.forEach((s, i) => {
    ajout(`s${i}`, { texte: `Point ${s.numero}. ${s.titre}` });
    s.blocs.forEach((b, j) => ajout(`s${i}b${j}`, b.verset ? { reference: b.verset } : { texte: b.texte || b.sous_titre + '.' }));
  });
  if (l.appel) ajout('appel', { texte: l.appel });
  return { blocs, pos };
}
function LeconPriere({ id, l, titre }) {
  const vid = id + '-lecon';
  const va = useVoixActive(vid);
  const [pile, setPile] = useState(false);
  const [lecture, setLecture] = useState(null);
  const [voixChoisie, setVoixChoisie] = useState(voixLectureAvant);
  const { blocs, pos } = planLecon(l, titre);
  const r = repriseLecture(vid), nb = l.sections.length;
  const ouvrir = (d) => { setPile(false); setLecture(d); };
  return (
    <div class="lecon-priere">
      <button class="carte ouvrir-lecture" onClick={() => setPile(true)}>
        <span class="ouvrir-lecture__icone"><Icone nom={r ? 'rejouer' : 'lecture'} taille={28} /></span>
        <span class="ligne__corps">
          <span class="ouvrir-lecture__titre">{r ? 'Continuer l\'enseignement' : 'Lire l\'enseignement'}</span>
          <span class="ligne__desc">{r?.partie >= 2 ? `Tu es à la partie ${r.partie} sur ${nb}` : `${nb} partie${nb > 1 ? 's' : ''}${l.lecture_minutes ? ` · environ ${l.lecture_minutes} min` : ''} · à lire ou à écouter`}</span>
        </span>
        <Icone nom="chevron" taille={22} />
      </button>
      {pile && <PileCartes etiquette={'Avant de lire : ' + titre} fermer={() => setPile(false)} libelleFin="Commencer la lecture"
        terminer={() => ouvrir({ partie: 0, voix: voixChoisie, depuisDebut: true })}
        cartes={cartesAvantLecture({ id: vid, titre, icone: 'priere', voixChoisie, choisirVoix: setVoixChoisie, ouvrir,
          texte: l.objectifs?.length ? 'Tu vas apprendre : ' + l.objectifs.slice(0, 3).map((o) => o.replace(/[.;]$/, '')).join(' ; ') + '. Ensuite, tu prieras.' : 'Lis l\'enseignement, puis passe à la prière.' })} />}
      {lecture && (
        <LecteurConcentre id={vid} titre={titre} blocs={blocs} depart={lecture} nbParties={nb} fermer={() => setLecture(null)} libelleFin="J'ai fini : passer à la prière"
          finir={() => { effacerProgres('lecture:' + vid); setLecture(null); setTimeout(() => document.getElementById('t-prier')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80); }}>
          <h1 class="lecteur__grand-titre">{titre}</h1>
          {l.objectifs?.length > 0 && (
            <section class="lecteur__objectifs" {...va(pos.objectifs)}><h3>Dans cet enseignement, tu vas apprendre</h3>
              <ul class="objectifs">{l.objectifs.map((o) => <li><Icone nom="verifie" taille={16} /><span><TexteRefs texte={o} /></span></li>)}</ul></section>
          )}
          {l.introduction && <div class="ens-intro" {...va(pos.intro)}>{l.introduction.split('\n\n').map((t) => <p class="section-ens__texte"><TexteRefs texte={t} /></p>)}</div>}
          {l.sections.map((s, i) => (
            <section class="section-ens lecon-priere__point" data-partie={i + 1}>
              <h2 class="phase__titre ens-point" {...va(pos[`s${i}`])}><span class="phase__num">{s.numero}</span>{s.titre}</h2>
              {s.blocs.map((b, j) => {
                const attr = va(pos[`s${i}b${j}`]);
                return b.verset ? <div {...attr}><CarteVerset reference={b.verset} /></div>
                  : b.sous_titre ? <h3 class="section-ens__sous" {...attr}>{b.sous_titre}</h3>
                  : <p class="section-ens__texte" {...attr}><TexteRefs texte={b.texte} /></p>;
              })}
            </section>
          ))}
        </LecteurConcentre>
      )}
    </div>
  );
}

// Fiche de combat spirituel : le même plan qu'un sujet de prière (Comprendre, Prier, Terminer).
export function FicheCombat({ id, guide }) {
  const c = COMBAT.find((x) => x.id === id);
  const [priere, setPriere] = useState(null);
  useHauteurEntete();
  useEffect(() => { setPriere(guide && c ? { rythme: 60, avecVoix: true } : null); }, [id]);
  if (!c) return <div class="page"><p class="ligne__desc">Fiche introuvable.</p></div>;
  const comprendre = !!(c.introduction || c.versets.length);
  const i = COMBAT.indexOf(c), suivant = COMBAT[i + 1] || null;
  const etapes = [comprendre && ['c-comprendre', 'Enseignement'], ['c-prier', 'Prière']].filter(Boolean);
  const allerA = (ancre) => document.getElementById(ancre)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <div class="page theme-page">
      <div class="bandeau-titre"><span class="combat-emoji" aria-hidden="true">{c.emoji}</span><div><h2>{c.titre}</h2><p>Combat spirituel · {c.sujets.length} sujets · {c.auteur}{c.ministere ? ', ' + c.ministere : ''}</p></div></div>
      <nav class="theme-plan" aria-label="Plan de la page">
        {etapes.map(([ancre, nom], k) => <button class="theme-plan__pas" onClick={() => allerA(ancre)}><b>{k + 1}</b> {nom}</button>)}
      </nav>
      {comprendre && (
        <section id="c-comprendre" class="theme-etape">
          <h2 class="theme-etape__titre"><span class="theme-etape__num">1</span> Enseignement</h2>
          <div class="carte bloc theme-etape__corps">
            {c.introduction && <p><TexteRefs texte={c.introduction} /></p>}
            {c.versets.length > 0 && <><p class="theme-etape__intertitre">Ce que dit la Bible</p>{c.versets.map((r) => <PassageCite reference={r} />)}</>}
          </div>
        </section>
      )}
      <section id="c-prier" class="theme-etape">
        <DemarrerPriere sujets={c.sujets} ouvrir={setPriere}
          appel="Prie chaque sujet avec foi, à voix haute si possible. Remplace « [...] » par les noms des personnes concernées. Un sujet s'affiche à la fois." />
      </section>
      {suivant && <a class="carte ligne theme-suivant" href={'#/priere/combat/' + suivant.id}>
        <span class="ligne__icone" aria-hidden="true">{suivant.emoji}</span>
        <span class="ligne__corps"><span class="pastille pastille--mini">Fiche suivante · Combat spirituel</span>
          <span class="ligne__titre" style="display:block">{suivant.titre}</span></span>
        <Icone nom="chevron" taille={20} />
      </a>}
      <a class="lien theme-page__retour" href="#/priere/section/combat">Voir toutes les fiches de combat</a>
      <p class="source-mention">{c.source || 'Source : ' + c.auteur}</p>
      {priere && <PrierPlein id={c.id} titre={c.titre} sujets={c.sujets} rythme={priere.rythme} avecVoix={priere.avecVoix} fermer={() => setPriere(null)}
        appel="Prie chaque sujet avec foi, à voix haute si possible. Remplace « [...] » par les noms des personnes concernées." retour="Revenir à la fiche"
        suivant={suivant && { titre: suivant.titre, lien: '#/priere/combat/' + suivant.id }}
        partage={{ titre: c.titre, chemin: 'priere/combat/' + c.id, texte: `${c.titre}\n\n${c.sujets.slice(0, 6).map((x, k) => `${k + 1}. ${x.texte}`).join('\n')}` }} />}
    </div>
  );
}

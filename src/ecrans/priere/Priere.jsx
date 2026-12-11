import { Fermable } from '../../composants/Fermable.jsx';
import { Banniere } from '../../composants/Banniere.jsx';
import { useState, useEffect } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { CarteVerset, usePassage, cheminLire } from '../../composants/Verset.jsx';
import { ecrireReference } from '../../bible/references.js';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { BoutonLecture, BoutonTelecharger } from '../../composants/Audio.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { SujetsACocher, GuidePhase, blocsSujets } from './Veille.jsx';
import { SujetsUnParUn } from './SujetsUnParUn.jsx';
import { ChampPrier } from './Mesure.jsx';
import { Accordeon } from '../../composants/Accordeon.jsx';
import { PriereGuidee } from '../../composants/PriereGuidee.jsx';
import { SerieDeVeilles, SemaineDePriere, PrierEnsemble, MesDernieresNotes } from './Veille.jsx';
import { lireEnCours } from '../../donnees/veilleEnCours.js';
import { statistiques } from '../../donnees/priere.js';
import { CYCLE_VEILLES } from '../../donnees/contenu.js';
import { jourDuCycle } from '../../donnees/veilles.js';
import { BarreEcoute } from '../../composants/Ecouter.jsx';
import { PRIERES, COMBAT, VEILLES, AUDIOS, veilleDuMoment } from '../../donnees/contenu.js';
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

function PiedPriere({ id, titre, texte, chemin }) {
  const fois = useSignal(aiPrie)[id] || [];
  return (
    <>
      <button class="bouton bouton--or j-ai-prie" onClick={() => { noterPriere(id); notifier('Merci ! Dieu entend ta prière.'); }}>
        <Icone nom="verifie" taille={20} /> J'ai prié</button>
      <p class="ligne__desc" style="text-align:center;margin-top:6px">
        {fois.length ? `Tu as prié pour ce sujet ${fois.length} fois. La dernière fois : ${new Date(fois[fois.length - 1]).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}.` : 'Prends le temps de prier, à ton rythme.'}
      </p>
      <div class="verset__actions" style="justify-content:center;margin-top:10px">
        <a class="bouton bouton--contour bouton--petit" href="#/priere/journal?nouveau=1"><Icone nom="note" taille={18} /> Ajouter à mon journal</a>
        <button class="bouton bouton--contour bouton--petit" onClick={() => partager({ titre, texte, chemin })}><Icone nom="partager" taille={18} /> Partager</button>
      </div>
    </>
  );
}

// Écran 4 : page d'un sujet de prière. Toujours le même plan, quel que soit le sujet :
// 1. Comprendre (l'enseignement, puis les passages qu'il annonce), 2. Prier (temps après temps), 3. Terminer.
export function ThemePriere({ id, guide }) {
  const p0 = PRIERES.find((x) => x.id === id);
  // Bulletins adaptables : le nom de la ville ou de la localité remplace « {lieu} » dans les sujets.
  const [lieu, setLieu] = useState(() => { try { return localStorage.getItem('yeshaya:lieu-' + id) || ''; } catch { return ''; } });
  useHauteurEntete();
  if (!p0) return <div class="page"><p class="ligne__desc">Thème introuvable.</p></div>;
  const nomLieu = lieu.trim() || 'notre ville';
  const p = p0.lieu_modifiable ? JSON.parse(JSON.stringify(p0).replaceAll('{lieu}', JSON.stringify(nomLieu).slice(1, -1))) : p0;
  const piste = AUDIOS[p.id];
  const tous = p.phases ? p.phases.flatMap((ph) => ph.sujets) : p.sujets || [];
  const comprendre = !!(p.enseignement || piste || p.versets?.length || p.enseignement_lie || p.chaine);
  const memes = PRIERES.filter((x) => x.categorie === p0.categorie), suivant = memes[memes.indexOf(p0) + 1] || null;
  const temps = p.phases ? p.phases.map((ph, j) => ({ titre: ph.titre, sujets: ph.sujets, num: ph.num, j })) : [{ titre: 'Les ' + tous.length + ' sujets de prière', sujets: tous, j: 0 }];
  const etapes = [comprendre && ['t-comprendre', 'Comprendre'], ['t-prier', 'Prier'], ['t-terminer', 'Terminer']].filter(Boolean);
  const allerA = (ancre) => document.getElementById(ancre)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <div class="page theme-page">
      <div class="theme-hero">
        <img src={p.image} alt="" />
        <div class="theme-hero__texte"><span class="pastille pastille--or">{p.categorie}</span><h2>{p.titre}</h2></div>
      </div>
      {!norme(p.titre).includes(norme(sansPrefixe(p.resume))) && <p class="theme-page__resume">{sansPrefixe(p.resume)}</p>}
      <nav class="theme-plan" aria-label="Plan de la page">
        {etapes.map(([ancre, nom], k) => <button class="theme-plan__pas" onClick={() => allerA(ancre)}><b>{k + 1}</b> {nom}</button>)}
      </nav>
      {p.exemple && <p style="margin:8px 4px 0"><span class="etiquette-exemple">EXEMPLE</span> Contenu de démonstration.</p>}

      {comprendre && (
        <section id="t-comprendre" class="theme-etape">
          <h2 class="theme-etape__titre"><span class="theme-etape__num">1</span> Comprendre</h2>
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
            {p.enseignement_lie && <a class="carte ligne" href={'#/grandir/enseignement/' + p.enseignement_lie} style="margin-top:10px">
              <span class="ligne__icone"><Icone nom="ampoule" /></span>
              <span class="ligne__corps"><span class="ligne__titre" style="display:block">Écouter d'abord le message</span>
                <span class="ligne__desc">« Dieu s'étonne que personne n'intercède » · 16 min</span></span>
              <Icone nom="chevron" taille={20} />
            </a>}
          </div>
        </section>
      )}

      <section id="t-prier" class="theme-etape">
        <h2 class="theme-etape__titre"><span class="theme-etape__num">{comprendre ? 2 : 1}</span> Prier</h2>
        {p0.lieu_modifiable && <section class="carte bloc lieu-priere">
          <label class="ligne__titre" for="lieu">Pour quelle ville ou localité pries-tu ?</label>
          <input id="lieu" class="champ" value={lieu} maxLength={60} placeholder="Ex. : Bafoussam, Douala, mon quartier…" onInput={(e) => { const v = e.currentTarget.value; setLieu(v); try { localStorage.setItem('yeshaya:lieu-' + id, v); } catch {} }} />
          <p class="ligne__desc" style="margin:6px 0 0">Le nom sera repris dans chaque sujet de prière{lieu.trim() ? ` : « ${nomLieu} »` : ''}.</p>
        </section>}
        <p class="guide-phase"><Icone nom="info" taille={18} /><span>{p.phases
          ? <>Cette prière se fait en <b>{p.phases.length} temps</b>, dans l'ordre du <b>Notre Père</b> (Matthieu 6:9-13). Ouvre le temps 1, prie chaque sujet, puis passe au temps suivant.</>
          : <>Prie les <b>{tous.length} sujets</b> un par un : lis la consigne, prie avec tes mots, puis touche la flèche.</>}</span></p>
        <PriereGuidee auto={guide} id={p.id} titre={p.titre} introduction={p.enseignement} etapes={temps.map((t) => ({ titre: t.titre, sujets: t.sujets }))} />
        <Accordeon ouvert={p.phases ? null : 0} mention="Touche pour prier" volets={temps.map((t) => ({ id: t.j,
          titre: p.phases ? `Temps ${t.j + 1} sur ${temps.length} · ${t.titre}` : t.titre, icone: 'priere',
          contenu: (ouvrirSuivant) => <>
            {p.phases && <GuidePhase num={t.num} />}
            <SujetsUnParUn sujets={t.sujets} voixId={p.phases ? `${p.id}-ph${t.j}` : p.id} intro={t.titre + '.'} libelle={p.phases ? 'Écouter seulement ce temps' : 'Écouter à partir de ce sujet'} />
            {ouvrirSuivant && <button class="bouton bouton--contour theme-etape__suivant" onClick={ouvrirSuivant}>Passer au temps {t.j + 2} : {temps[t.j + 1].titre} <Icone nom="chevron" taille={18} /></button>}
          </> }))} />
        {p.priere && <section class="carte bloc priere-modele"><h3><span class="ligne__icone"><Icone nom="priere" /></span> Prière</h3><p><em>{p.priere}</em></p></section>}
      </section>

      <section id="t-terminer" class="theme-etape">
        <h2 class="theme-etape__titre"><span class="theme-etape__num">{etapes.length}</span> Terminer</h2>
        <PiedPriere id={p.id} titre={p.titre} chemin={'priere/theme/' + p.id}
          texte={`Prions ensemble : ${p.titre}\n\n${tous.slice(0, 8).map((s) => '• ' + (s.titre || s.texte)).join('\n')}`} />
      </section>

      {suivant && <a class="carte ligne theme-suivant" href={'#/priere/theme/' + suivant.id}>
        <img class="ligne__photo" src={suivant.image} alt="" loading="lazy" />
        <span class="ligne__corps"><span class="pastille pastille--mini">Sujet suivant · {p0.categorie}</span>
          <span class="ligne__titre" style="display:block">{suivant.nom_court || suivant.titre}</span></span>
        <Icone nom="chevron" taille={20} />
      </a>}
      <a class="lien theme-page__retour" href="#/priere/section/themes">Voir tous les sujets de prière</a>
      {p.source && <p class="source-mention">Source : {p.auteur}</p>}
    </div>
  );
}

// Fiche de combat spirituel : le même plan qu'un sujet de prière (Comprendre, Prier, Terminer).
export function FicheCombat({ id, guide }) {
  const c = COMBAT.find((x) => x.id === id);
  useHauteurEntete();
  if (!c) return <div class="page"><p class="ligne__desc">Fiche introuvable.</p></div>;
  const comprendre = !!(c.introduction || c.versets.length);
  const i = COMBAT.indexOf(c), suivant = COMBAT[i + 1] || null;
  const etapes = [comprendre && ['c-comprendre', 'Comprendre'], ['c-prier', 'Prier'], ['c-terminer', 'Terminer']].filter(Boolean);
  const allerA = (ancre) => document.getElementById(ancre)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <div class="page theme-page">
      <div class="bandeau-titre"><span class="combat-emoji" aria-hidden="true">{c.emoji}</span><div><h2>{c.titre}</h2><p>Combat spirituel · {c.sujets.length} sujets · {c.auteur}{c.ministere ? ', ' + c.ministere : ''}</p></div></div>
      <nav class="theme-plan" aria-label="Plan de la page">
        {etapes.map(([ancre, nom], k) => <button class="theme-plan__pas" onClick={() => allerA(ancre)}><b>{k + 1}</b> {nom}</button>)}
      </nav>
      {comprendre && (
        <section id="c-comprendre" class="theme-etape">
          <h2 class="theme-etape__titre"><span class="theme-etape__num">1</span> Comprendre</h2>
          <div class="carte bloc theme-etape__corps">
            {c.introduction && <p><TexteRefs texte={c.introduction} /></p>}
            {c.versets.length > 0 && <><p class="theme-etape__intertitre">Ce que dit la Bible</p>{c.versets.map((r) => <PassageCite reference={r} />)}</>}
          </div>
        </section>
      )}
      <section id="c-prier" class="theme-etape">
        <h2 class="theme-etape__titre"><span class="theme-etape__num">{comprendre ? 2 : 1}</span> Prier</h2>
        <p class="guide-phase"><Icone nom="info" taille={18} /><span>Prie les <b>{c.sujets.length} sujets</b> un par un, avec foi, à voix haute si possible. Remplace « [...] » par les noms des personnes concernées.</span></p>
        <PriereGuidee auto={guide} id={c.id} titre={c.titre} introduction={c.introduction} etapes={[{ titre: c.titre, sujets: c.sujets }]} />
        <Accordeon ouvert={0} mention="Touche pour prier" volets={[{ id: 0, titre: 'Les ' + c.sujets.length + ' sujets de prière', icone: 'priere',
          contenu: <SujetsUnParUn sujets={c.sujets} voixId={c.id} intro={c.titre + '.'} /> }]} />
      </section>
      <section id="c-terminer" class="theme-etape">
        <h2 class="theme-etape__titre"><span class="theme-etape__num">{etapes.length}</span> Terminer</h2>
        <PiedPriere id={c.id} titre={c.titre} chemin={'priere/combat/' + c.id} texte={`${c.titre}\n\n${c.sujets.slice(0, 6).map((s, i) => `${i + 1}. ${s.texte}`).join('\n')}`} />
      </section>
      {suivant && <a class="carte ligne theme-suivant" href={'#/priere/combat/' + suivant.id}>
        <span class="ligne__icone" aria-hidden="true">{suivant.emoji}</span>
        <span class="ligne__corps"><span class="pastille pastille--mini">Fiche suivante · Combat spirituel</span>
          <span class="ligne__titre" style="display:block">{suivant.titre}</span></span>
        <Icone nom="chevron" taille={20} />
      </a>}
      <a class="lien theme-page__retour" href="#/priere/section/combat">Voir toutes les fiches de combat</a>
      <p class="source-mention">{c.source || 'Source : ' + c.auteur}</p>
    </div>
  );
}

import { jourTexte, leJour } from '../../outils/jour.js';
import { Fermable } from '../../composants/Fermable.jsx';
 '../../composants/Fermable.jsx';
import { Banniere } from '../../composants/Banniere.jsx';
 '../../composants/Banniere.jsx';
import { useState, useEffect, useRef } from 'preact/hooks';
 'preact/hooks';
import { Icone, Vignette } from '../../composants/Icone.jsx';
 '../../composants/Icone.jsx';
import { CarteCitation, usePassage, cheminLire } from '../../composants/Verset.jsx';
 '../../composants/Verset.jsx';
import { ecrireReference } from '../../bible/references.js';
 '../../bible/references.js';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
 '../../composants/TexteRefs.jsx';
import { BoutonLecture, BoutonTelecharger } from '../../composants/Audio.jsx';
 '../../composants/Audio.jsx';
import { notifier } from '../../composants/Notification.jsx';
 '../../composants/Notification.jsx';
import { SujetsACocher, blocsSujets } from './Veille.jsx';
 './Veille.jsx';
import { SerieDeVeilles, SemaineDePriere, MesDernieresNotes } from './Veille.jsx';
 './Veille.jsx';
import { statistiques } from '../../donnees/priere.js';
 '../../donnees/priere.js';
import { numeroDuJour, themeDuJour, avantLeDebut, dateDuJour, dateLongue, joursEcoules, ficheDeRang, dejaPriee, dateLongueDuRang, jourDuMoisDuRang } from '../../donnees/priereDuJour.js';
 '../../donnees/priereDuJour.js';
import { BarreEcoute, useVoixActive } from '../../composants/Ecouter.jsx';
 '../../composants/Ecouter.jsx';
import { PRIERES, AUDIOS, A_UNE_LECON, POUR_QUELQUUN, chargerLeconPriere } from '../../donnees/contenu.js';
 '../../donnees/contenu.js';
import { DemarrerPriere, PrierPlein } from './PrierPlein.jsx';
import { CartePriere, voixChoisie } from './PriereDuJour.jsx';
import { pq, profilDe, commences, faitsDe, jourCourantPQ, etatJourPQ, debutCycleBloque } from '../../donnees/pourQuelquun.js';
import { OUVERTURES, lienPQ } from '../../donnees/ouverturesPriere.js';
import { lien, mesHeures, maFinDuJour, autreAujourdhui, prenomDe, direHeure, AUTRE } from '../../donnees/couple.js';
import { prochaineNuit } from '../../donnees/nuit.js';
 './PrierPlein.jsx';
import { PileCartes, effacerProgres, lireProgres } from '../../composants/PileCartes.jsx';
 '../../composants/PileCartes.jsx';
import { LecteurConcentre, cartesAvantLecture, repriseLecture, voixLectureAvant } from '../../composants/Lecteur.jsx';
 '../../composants/Lecteur.jsx';
import { aiPrie, noterPriere, journal, cleSujet, noterSujetPerso } from '../../donnees/priere.js';
 '../../donnees/priere.js';
import { useSignal, useMemoire } from '../../outils/signal.js';
 '../../outils/signal.js';
import { partager } from '../../outils/partage.js';
 '../../outils/partage.js';
import { listeObjectifs } from '../../outils/typographie.js';
 '../../outils/typographie.js';

// Écran 3 : prier maintenant, thèmes par catégorie, combat spirituel.
export function Priere({ section = null }) {
  const j = useSignal(journal), priees = useSignal(aiPrie);
  const st = useSignal(statistiques); useSignal(leJour);
  const sujetsSemaine = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return st.sujets?.[jourTexte(d)] || 0; }).reduce((a, b) => a + b, 0);
  const [ouvert, setOuvert] = useMemoire('categorie', null);       // catégorie dépliée
  const enPriere = j.filter((r) => !r.exaucee).length, exaucees = j.length - enPriere;
  return (
    <div class={'page' + (section ? '' : ' mq')}>
      {!section && <EnteteHero />}
      {!section && <>
        <CartePriere />
        <ChambreDePriere sujets={j.filter((r) => !r.exaucee)} />
        <AllerPlusLoin />
        <SemainePaul faits={priees} />
      </>}
      {section === 'veilles' && <>
        <h2 class="titre-section">Prier maintenant</h2>
        <CartePriereDuJour avecAutres />
        <CarteNuit />
      </>}
      {section === 'proche' && <>
      <h2 class="titre-section" id="p-proche">Prier pour un proche</h2>
      <a class="carte theme pq-carte" href="#/priere/pour-quelqu-un">
        <img src="/assets/priere/priere-en-famille.webp" alt="" loading="lazy" />
        <span class="ligne__corps"><span class="ligne__titre" style="display:block">Programmes pour les familles et les couples</span>
          <span class="ligne__desc">Maladie, foyer en crise, enfant prodigue, salut d'un proche, emploi, examen. Écris son prénom : chaque jour, les sujets s'adaptent.</span></span>
        <Icone nom="chevron" taille={20} />
      </a>


      </>}
      {section === 'journal' && <>
      <Banniere image="/assets/photos/prier-femme-bible-matin.webp" titre="Journal et demandes" sous="Ce que tu confies à Dieu, et ses réponses." retour="priere" />
      <div class="liste" id="p-journal">
        <a class="carte theme" href="#/priere/journal">
          <img src="/assets/photos/grandir-notes-lampe.webp" alt="" loading="lazy" />
          <span class="ligne__corps"><span class="ligne__titre" style="display:block">Mon journal de prière</span>
            <span class="ligne__desc">{j.length ? `${enPriere} en prière · ${exaucees} exaucée${exaucees > 1 ? 's' : ''}` : 'Écris tes requêtes et note les réponses de Dieu.'}</span></span>
          <Icone nom="chevron" taille={20} />
        </a>
        <a class="carte theme" href="#/priere/demander">
          <img src="/assets/photos/prier-pour-un-ami.webp" alt="" loading="lazy" />
          <span class="ligne__corps"><span class="ligne__titre" style="display:block">Demander la prière</span>
            <span class="ligne__desc">Confie ton sujet à l'équipe de Yeshaya, nous prierons pour toi.</span></span>
          <Icone nom="chevron" taille={20} />
        </a>
      </div>
      <MesDernieresNotes />
      <h2 class="titre-section">Ma vie de prière</h2>
      <SerieDeVeilles aiPrie={priees} />
      <section class="carte bloc semaine-carte">
        <h3 style="margin:0 0 8px;font-size:.95rem">Cette semaine</h3>
        <SemaineDePriere aiPrie={priees} />
        <p class="ligne__desc" style="margin:8px 0 0">{sujetsSemaine > 0 ? `${sujetsSemaine} sujet${sujetsSemaine > 1 ? 's' : ''} prié${sujetsSemaine > 1 ? 's' : ''} ces 7 derniers jours.` : "Aucun sujet prié ces 7 derniers jours : commence par la prière du jour."}</p>
      </section>
      <p class="ligne__desc" style="margin:6px 4px 0">Ces chiffres restent sur ton téléphone, pour t'aider à rester fidèle.</p>

      </>}
      {(section === 'evangelisation' || section === 'combat') && <>
      <h2 class="titre-section" id="p-evangelisation">Prier pour l'évangélisation</h2>
      <p class="ligne__desc" style="margin:-4px 4px 8px">Des sujets de prière à prier avant de partir évangéliser, et pour que les perdus soient sauvés.</p>
      <div class="liste">{PRIERES.map((p) => <CarteTheme p={p} lien={'#/priere/theme/' + p.id} />)}</div>
      {!PRIERES.length && <p class="ligne__desc" style="margin:8px 4px">Les sujets arrivent bientôt.</p>}
      </>}
    </div>
  );
}

// « De quoi as-tu besoin ? » : les sept besoins concrets, en tête de la page Prière.
function EnteteHero() {
  return (
    <section class="mq-prierehero">
      <img src="/assets/maquette/h-priere-homme.webp" alt="" />
      <div><h1>Prière</h1><p>Parle à Dieu,<br />Il t'écoute.</p><i aria-hidden="true" /></div>
    </section>
  );
}

// « Prière du jour » : la fiche de « Prier comme Paul » d'aujourd'hui, un seul gros bouton.
function CartePriereDuJour({ avecAutres = false }) {
  const n = numeroDuJour() || 1, t = themeDuJour(), avant = avantLeDebut();
  if (!t) return null;
  return (
    <section class="mq-pm-bloc">
      <div class="mq-pm mq-pm--photo mq-pm--calme">
        <img class="mq-pm__plein" src="/assets/priere/mains-levees.webp" alt="" />
        <div class="mq-pm__texte">
          <p class="mq-pm__quand">Prier comme Paul · {avant ? 'Dès le ' + dateDuJour(1) : dateLongue(n)}</p>
          <small>Thème du jour :</small>
          <h2>{t.titre}</h2>
          <a class="mq-bouton mq-bouton--gauche mq-bouton--grand" href={avant ? '#/priere/jours' : '#/priere/jour/aujourdhui'}><Icone nom="lecture" taille={24} /> {avant ? 'Voir le parcours' : 'Commencer'}</a>
        </div>
      </div>
      {avecAutres && <nav class="mq-autres" aria-label="Autres moments de prière">
        <b>Aussi :</b>
        <a href="#/priere/jours">Tous les jours</a><a href="#/priere/nuit">Nuit de prière</a>
      </nav>}
    </section>
  );
}

function CarteNuit() {
  return (
    <a class="carte theme" href="#/priere/nuit" style="margin:10px 0">
      <Vignette image="f-nuit" />
      <span class="ligne__corps"><span class="ligne__titre" style="display:block">Nuit de prière</span><span class="ligne__desc">Veiller avec Dieu, étape par étape.</span></span>
      <Icone nom="chevron" taille={20} />
    </a>
  );
}

// « Ma chambre de prière » : tout ce que la personne porte devant Dieu, au même endroit (demande du 26 décembre 2026).
// La prière à deux, les personnes suivies jour après jour, ses propres sujets, puis les autres portes.
function ChambreDePriere({ sujets }) {
  const v = useSignal(pq); useSignal(mesHeures); useSignal(lien);
  const encours = commences(v).filter((id) => id !== 'couple-31').sort((a, b) => (b === v.etape) - (a === v.etape)).slice(0, 2);
  const couple = !!profilDe('couple-31', v), autre = lien.valeur?.relie && autreAujourdhui(), prie = maFinDuJour();
  return (
    <section class="pj-bloc" aria-label="Ma chambre de prière">
      <TitreLien titre="Ma chambre de prière." lien="#/priere/section/journal" texte="Mon journal" />
      <div class="mq-carte pj-chambre">
        <a class="pj-rang" href="#/priere/couple"><img class="pq-vignette" src={`/assets/${OUVERTURES['couple-31'].image}.webp`} alt="" />
          <span><b>Prier en couple</b><small>{!couple ? 'Un jour, une prière, à deux' : prie ? `Prié à ${direHeure(prie.fin)}. La suite à minuit` : autre ? `${prenomDe(AUTRE[lien.valeur.moi])} ${autre.fin ? 'a prié. À ton tour' : 'est dans la prière'}` : 'La prière d\'aujourd\'hui vous attend'}</small></span>
          <Icone nom="chevron" taille={20} /></a>
        {encours.map((id) => <EnCours id={id} v={v} />)}
        <MesSujets sujets={sujets} />
        <nav class="pj-portes" aria-label="Prier pour">
          <Tuile lien="#/priere/pour-quelqu-un" image="prier-proche" titre="Un proche" texte="Maladie, foyer, emploi" />
          <Tuile lien="#/priere/section/evangelisation" image="evangeliser" titre="Les perdus" texte="Avant d'évangéliser" />
          <Tuile lien="#/priere/demander" image="demander-priere" titre="Demander la prière" texte="L'équipe prie pour toi" />
        </nav>
      </div>
    </section>);
}
// « Prier pour Esther · jour 5 sur 21 » : un programme commencé.
function EnCours({ id, v }) {
  const e = POUR_QUELQUUN.etapes.find((x) => x.id === id), c = profilDe(id, v);
  if (!e) return null;
  const faits = faitsDe(id, v), n = jourCourantPQ(id, e.duree, v);
  const attend = debutCycleBloque(id, v) || etatJourPQ(id, n, v) === 'demain', fini = !e.perpetuel && faits.length >= e.duree;
  return (
    <a class="pj-rang" href={lienPQ(id, attend || fini ? 0 : n)}>
      <img class="pq-vignette" src={`/assets/${OUVERTURES[id].image}.webp`} alt="" />
      <span><b>{`Prier pour ${c.nom}`}</b>
        <small>{fini ? `${e.duree} jours terminés` : attend ? `Prié aujourd'hui · jour ${n} demain` : `Jour ${n} sur ${e.duree}`}</small>
        <i class="pj-barre" aria-hidden="true"><u style={{ width: Math.min(100, (faits.length / e.duree) * 100) + '%' }} /></i></span>
      <Icone nom="chevron" taille={20} />
    </a>);
}

const TitreLien = ({ titre, lien, texte }) => <div class="mq-equipe__entete"><h2 class="mq-titre">{titre}</h2>{lien && <a href={lien}>{texte} ›</a>}</div>;
const estAujourdhui = (x) => new Date(x).toDateString() === new Date().toDateString();

// Les sujets écrits dans le journal, à prier ici même. Ils restent sur le téléphone.
function MesSujets({ sujets }) {
  const faits = useSignal(aiPrie), [prie, setPrie] = useState(null);
  return (
    <div class="pj-sujets">
          {sujets.slice(0, 3).map((r) => { const ok = (faits[cleSujet(r.id)] || []).some(estAujourdhui); return (
            <div class="pj-sujet" key={r.id}><span><b>{r.titre}</b><small>Depuis le {new Date(r.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</small></span>
              <button type="button" class={ok ? 'pj-sujet--fait' : ''} onClick={() => setPrie(r)} aria-label={(ok ? 'Prié aujourd\'hui, prier encore : ' : 'Prier : ') + r.titre}>{ok ? <><Icone nom="verifie" taille={16} /> Prié</> : 'Prier'}</button></div>); })}
          {sujets.length > 3 && <a class="pj-ajout" href="#/priere/journal">Voir mes {sujets.length} sujets</a>}
          <a class="pj-ajout" href="#/priere/journal?nouveau=1"><Icone nom="ajouter" taille={18} /> {sujets.length ? 'Ajouter un sujet' : 'Écrire mon premier sujet'}</a>
      {prie && <PrierPlein id={cleSujet(prie.id)} titre={prie.titre} rythme={0} avecVoix={voixChoisie()} fermer={() => setPrie(null)} retour="Revenir à l'écran Prière" surFin={() => noterSujetPerso(prie.id)}
        sujets={[{ titre: prie.titre, texte: prie.detail || 'Parle à Dieu de ce sujet, avec tes propres mots.' }]} />}
    </div>
  );
}

const Tuile = ({ lien, image, titre, texte }) => <a href={lien}><span class="mq-portes__ic"><Icone nom={'f-' + image} /></span><b>{titre}</b><small>{texte}</small></a>;
const nuitCommencee = () => { try { const e = JSON.parse(localStorage.getItem('yeshaya:nuit-en-cours')); return !!e && Date.now() - e.depuis < 20 * 3600e3; } catch { return false; } };
function AllerPlusLoin() {
  const v = prochaineNuit(new Date());
  return (
    <section class="pj-bloc">
      <TitreLien titre="Aller plus loin" />
      <a class="mq-ligne" href="#/priere/nuit"><Vignette image="f-nuit" />
        <span><b>Nuit de prière</b><small>{nuitCommencee() ? 'Ta nuit est commencée : continue' : 'Nuit conseillée : ' + v.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</small></span><Icone nom="chevron" taille={20} /></a>
      <a class="mq-ligne" href="#/priere/jeune"><Vignette image="f-jeune" />
        <span><b>Jeûne</b><small>Apprendre, choisir, commencer</small></span><Icone nom="chevron" taille={20} /></a>
      <a class="mq-ligne" href="#/priere/retraite"><Vignette image="f-retraite" />
        <span><b>Retraite spirituelle</b><small>Deux heures, une matinée ou une journée</small></span><Icone nom="chevron" taille={20} /></a>
    </section>
  );
}

// La semaine de « Prier comme Paul », du lundi au dimanche. Le jour 1 était un mardi : le lundi de la semaine est donc « jours écoulés » moins son reste par 7.
function SemainePaul({ faits }) {
  const auj = joursEcoules(), lundi = auj - (((auj % 7) + 7) % 7);
  return (
    <section class="pj-bloc">
      <TitreLien titre="Prier comme Paul" lien="#/priere/jours" texte="Toutes les prières" />
      <div class="mq-carte pj-semaine">
        {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((l, i) => {
          const r = lundi + i, n = ficheDeRang(r), fait = r >= 1 && r <= auj && dejaPriee(faits, n, r), ouvert = r >= 1 && r <= auj;
          const T = ouvert ? 'a' : 'span';
          return <T {...(ouvert ? { href: '#/priere/jour/' + n } : { 'aria-disabled': 'true' })} aria-label={dateLongueDuRang(r) + (fait ? ', priée' : ouvert ? '' : ', pas encore ouverte')} class={(r === auj ? 'pj-auj' : '') + (fait ? ' pj-ok' : '')}><small>{l}</small><b>{fait ? <Icone nom="verifie" taille={18} /> : jourDuMoisDuRang(r)}</b></T>;
        })}
      </div>
    </section>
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
export function useHauteurEntete() {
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

export function PassageCite({ reference }) {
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
  const [lieu, setLieu] = useState(() => { try { return localStorage.getItem('yeshaya:lieu-priere') || ''; } catch { return ''; } });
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
  const leconL = lecon && p0.lieu_modifiable ? JSON.parse(JSON.stringify(lecon).replaceAll('{lieu}', JSON.stringify(nomLieu).slice(1, -1))) : lecon;
  const piste = AUDIOS[p.id];
  const sujets = p.phases ? p.phases.flatMap((ph, k) => ph.sujets.map((x) => ({ ...x, phase: `Temps ${k + 1} · ${ph.titre}` }))) : p.sujets || [];
  const aLecon = A_UNE_LECON.has(id);
  const comprendre = aLecon || !!(p.enseignement || piste || p.versets?.length || p.enseignement_lie || p.chaine);
  const suivant = PRIERES[PRIERES.indexOf(p0) + 1] || null;
  const nom = p.nom_court || p.titre;
  const etapes = [comprendre && ['t-comprendre', 'Enseignement'], ['t-prier', 'Prière']].filter(Boolean);
  const allerA = (ancre) => document.getElementById(ancre)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const appel = leconL?.appel || (p.phases ? `Cette prière se fait en ${p.phases.length} temps, dans l'ordre du Notre Père (Matthieu 6:9-13). Un sujet s'affiche à la fois.` : 'Un sujet s\'affiche à la fois. Lis-le, prie avec tes propres mots, puis passe au suivant.');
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
      {p0.lieu_modifiable && <section class="carte bloc lieu-priere">
          <label class="ligne__titre" for="lieu">Pour quelle ville ou localité pries-tu ?</label>
          <input id="lieu" class="champ" value={lieu} maxLength={60} placeholder="Ex. : Bafoussam, Yaoundé, Garoua…" onInput={(e) => { const v = e.currentTarget.value; setLieu(v); try { localStorage.setItem('yeshaya:lieu-priere', v); } catch {} }} />
          <p class="ligne__desc" style="margin:6px 0 0">Ce nom sera repris dans l'enseignement et dans chaque sujet de prière, et lu par la voix{lieu.trim() ? ` : « ${nomLieu} »` : ' (sans nom, on dira « notre ville »)'}. Il est gardé sur ton téléphone ; tu peux le changer quand tu veux.</p>
        </section>}
      {!norme(p.titre).includes(norme(sansPrefixe(p.resume))) && <p class="theme-page__resume">{sansPrefixe(p.resume)}</p>}
      {etapes.length > 1 && <PlanTheme etapes={etapes} />}
      {p.exemple && <p style="margin:8px 4px 0"><span class="etiquette-exemple">EXEMPLE</span> Contenu de démonstration.</p>}

      {aLecon && <section id="t-comprendre" class="theme-etape">{leconL ? <LeconPriere id={id} l={leconL} titre={p.titre} lancer={() => setPriere({})} /> : <p class="verset__attente">Chargement de l'enseignement…</p>}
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
        <DemarrerPriere sujets={sujets} ouvrir={setPriere} appel={appel} />
      </section>

      {suivant && <a class="carte ligne theme-suivant" href={'#/priere/theme/' + suivant.id}>
        <img class="ligne__photo" src={suivant.image} alt="" loading="lazy" />
        <span class="ligne__corps"><span class="pastille pastille--mini">Sujet suivant · Prier pour l'évangélisation</span>
          <span class="ligne__titre" style="display:block">{suivant.nom_court || suivant.titre}</span></span>
        <Icone nom="chevron" taille={20} />
      </a>}
      <a class="lien theme-page__retour" href="#/priere/section/evangelisation">Voir toutes les prières d'évangélisation</a>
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
        <span class="ligne__desc">« Entre les morts et les vivants » · 29 min</span></span>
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
        <span class="ligne__corps"><span class="pastille pastille--mini">Sujet suivant · Prier pour l'évangélisation</span>
          <span class="ligne__titre" style="display:block">{suivant.nom_court || suivant.titre}</span></span>
        <Icone nom="chevron" taille={20} />
      </a>}
      <a class="lien theme-page__retour" href="#/priere/section/evangelisation">Voir toutes les prières d'évangélisation</a>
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
  if (l.objectifs?.length) ajout('objectifs', { texte: 'Dans cet enseignement, tu vas apprendre\n' + l.objectifs.join('\n') });
  if (l.introduction) ajout('intro', { texte: l.introduction });
  l.sections.forEach((s, i) => {
    ajout(`s${i}`, { texte: `Point ${s.numero}. ${s.titre}` });
    s.blocs.forEach((b, j) => ajout(`s${i}b${j}`, b.verset ? { reference: b.verset } : { texte: b.texte || b.sous_titre + '.' }));
  });
  if (l.appel) ajout('appel', { texte: l.appel });
  return { blocs, pos };
}
function LeconPriere({ id, l, titre, lancer }) {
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
          texte: l.objectifs?.length ? 'Tu vas apprendre : ' + listeObjectifs(l.objectifs) + '. Ensuite, tu prieras.' : 'Lis l\'enseignement, puis passe à la prière.' })} />}
      {lecture && (
        <LecteurConcentre id={vid} titre={titre} blocs={blocs} depart={lecture} nbParties={nb} fermer={() => setLecture(null)} libelleFin="J'ai fini : passer à la prière"
          passer={lancer ? () => { effacerProgres('lecture:' + vid); setLecture(null); lancer(); } : undefined}
          priere={lancer ? { ouvrir: () => { effacerProgres('lecture:' + vid); setLecture(null); lancer(); } } : undefined}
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
                return b.verset ? <div {...attr}><CarteCitation reference={b.verset} /></div>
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

// Plan collant d'une fiche : l'étape où l'on se trouve (Enseignement ou Prière) est en surbrillance.
export function PlanTheme({ etapes }) {
  const [actif, setActif] = useState(etapes[0][0]);
  const verrou = useRef(0);
  useEffect(() => {
    const maj = () => {
      if (Date.now() < verrou.current) return;
      const ligne = innerHeight * 0.45;
      let a = etapes[0][0];
      for (const [ancre] of etapes) { const el = document.getElementById(ancre); if (el && el.getBoundingClientRect().top <= ligne) a = ancre; }
      setActif(a);
    };
    maj();
    addEventListener('scroll', maj, { passive: true });
    return () => removeEventListener('scroll', maj);
  }, [etapes.map((e) => e[0]).join()]);
  const allerA = (ancre) => { verrou.current = Date.now() + 900; setActif(ancre); document.getElementById(ancre)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  return (
    <nav class="theme-plan" aria-label="Plan de la page">
      {etapes.map(([ancre, nom], k) => <button class={'theme-plan__pas' + (actif === ancre ? ' theme-plan__pas--actif' : '')} aria-current={actif === ancre ? 'step' : undefined} onClick={() => allerA(ancre)}><b>{k + 1}</b> {nom}</button>)}
    </nav>
  );
}

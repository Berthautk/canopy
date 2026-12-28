import { jourTexte, leJour } from '../../outils/jour.js';
import { Fermable } from '../../composants/Fermable.jsx';
import { Banniere } from '../../composants/Banniere.jsx';
import { useState, useEffect, useRef } from 'preact/hooks';
import { Icone, Vignette } from '../../composants/Icone.jsx';
import { CarteCitation, usePassage, cheminLire } from '../../composants/Verset.jsx';
import { ecrireReference } from '../../bible/references.js';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { BoutonLecture, BoutonTelecharger } from '../../composants/Audio.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { SujetsACocher, blocsSujets } from './Veille.jsx';
import { SerieDeVeilles, SemaineDePriere, MesDernieresNotes } from './Veille.jsx';
import { statistiques } from '../../donnees/priere.js';
import { numeroDuJour, themeDuJour, avantLeDebut, dateDuJour, dateLongue, joursEcoules, ficheDeRang, dejaPriee, dateLongueDuRang, jourDuMoisDuRang } from '../../donnees/priereDuJour.js';
import { BarreEcoute, useVoixActive } from '../../composants/Ecouter.jsx';
import { VEILLES, VEILLES_OUVERTES, veilleDuMoment, PRIERES, AUDIOS, A_UNE_LECON, POUR_QUELQUUN, chargerLeconPriere } from '../../donnees/contenu.js';
import { PrierPlein } from './PrierPlein.jsx';
import { CartePriere, voixChoisie } from './PriereDuJour.jsx';
import { pq, profilDe, commences, faitsDe, jourCourantPQ, etatJourPQ, debutCycleBloque } from '../../donnees/pourQuelquun.js';
import { OUVERTURES, lienPQ } from '../../donnees/ouverturesPriere.js';
import { lien, mesHeures, maFinDuJour, autreAujourdhui, prenomDe, direHeure, AUTRE } from '../../donnees/couple.js';
import { prochaineNuit } from '../../donnees/nuit.js';
import { effacerProgres, lireProgres } from '../../composants/PileCartes.jsx';
import { LecteurConcentre, Couverture, repriseLecture } from '../../composants/Lecteur.jsx';
import { aiPrie, noterPriere, journal, cleSujet, noterSujetPerso } from '../../donnees/priere.js';
import { useSignal, useMemoire } from '../../outils/signal.js';
import { partager } from '../../outils/partage.js';
import { listeObjectifs } from '../../outils/typographie.js';

// Écran 3 : prier maintenant, thèmes par catégorie, combat spirituel.
export function Priere({ section = null }) {
  if (section === 'veilles' && !VEILLES_OUVERTES) section = null;
  const j = useSignal(journal), priees = useSignal(aiPrie);
  const st = useSignal(statistiques); useSignal(leJour);
  const sujetsSemaine = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return st.sujets?.[jourTexte(d)] || 0; }).reduce((a, b) => a + b, 0);
  const [ouvert, setOuvert] = useMemoire('categorie', null);       // catégorie dépliée
  const enPriere = j.filter((r) => !r.exaucee).length, exaucees = j.length - enPriere;
  return (
    <div class={'page' + (section ? '' : ' mq')}>
      {!section && <>
        <SemaineFlammes priees={priees} />
        <CartePriere />
        <MesPrieresEnCours />
        <section class="pj-bloc" aria-label="Choisis une prière">
          <TitreLien titre="Choisis une prière" />
          {VEILLES_OUVERTES && <Bloc lien="#/priere/section/veilles" icone="aube" titre="Les veilles" texte="Prier à l'aube, à midi, le soir" />}
          <Bloc lien="#/priere/couple" icone="groupe" couleur="rose" titre="Prier en couple" texte="Un jour, une prière, à deux" />
          <Bloc lien="#/priere/pour-quelqu-un" icone="prier-proche" couleur="prune" titre="Prier pour un proche" texte="Maladie, foyer, enfant, emploi" />
          <Bloc lien="#/priere/section/evangelisation" icone="monde" titre="Prier pour les perdus" texte="Avant d'évangéliser" />
          <Bloc lien="#/priere/nuit" icone="nuit" couleur="prune" titre="Nuit de prière" texte={nuitCommencee() ? 'Ta nuit est commencée : continue' : 'Veiller avec Dieu, étape par étape'} />
          <Bloc lien="#/priere/jeune" icone="jeune" titre="Jeûne" texte="Apprendre, choisir, commencer" />
          <Bloc lien="#/priere/retraite" icone="retraite" couleur="prune" titre="Retraite spirituelle" texte="Deux heures, une matinée ou une journée" />
          <Bloc lien="#/priere/jours" icone="priere" titre="Prier comme Paul" texte="Les prières des jours passés" />
          <Bloc lien="#/priere/section/journal" icone="journal" couleur="rose" titre="Mon journal de prière" texte={enPriere ? `${enPriere} sujet${enPriere > 1 ? 's' : ''} en prière` : 'Mes sujets, et les réponses de Dieu'} />
          <Bloc lien="#/priere/demander" icone="demander-priere" couleur="prune" titre="Demander la prière" texte="L'équipe prie pour toi" />
        </section>
      </>}
      {section === 'veilles' && <>
        <p class="ligne__desc" style="margin:14px 4px 10px">Choisis ton heure. Chaque veille suit le Notre Père, un sujet à la fois.</p>
        {VEILLES.map((v) => { const ici = v.id === veilleDuMoment().id, prie = (priees[v.id] || []).some(estAujourdhui); return (
          <Bloc lien={'#/priere/veille/' + v.id.slice(7)} icone="aube" titre={v.titre} texte={prie ? "Priée aujourd'hui" : `${v.heures}${ici ? " · conseillée maintenant" : ''}`} fait={prie} ici={ici && !prie} />); })}
        <Bloc lien="#/priere/nuit" icone="nuit" couleur="prune" titre="Nuit de prière" texte="Veiller avec Dieu, étape par étape" />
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
      <section class="mq-carte pj-chambre" style="margin:14px 0"><h2 class="mq-titre" style="margin:0 0 6px">Mes sujets</h2><MesSujets sujets={j.filter((r) => !r.exaucee)} /></section>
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

// Trois jours avant, aujourd'hui, trois jours après. Un jour prié : une flamme. Un jour sans prière : un rond neutre, sans reproche.
function SemaineFlammes({ priees }) {
  const pries = new Set(Object.values(priees).flat().map((x) => jourTexte(new Date(x))));
  const jours = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i - 3); return { d, ici: i === 3, passe: i < 3, prie: pries.has(jourTexte(d)) }; });
  return (
    <ol class="semaine-flammes" aria-label="Mes jours de prière">
      {jours.map(({ d, ici, passe, prie }) => {
        const nom = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
        return (
          <li class={(ici ? 'est-ici' : passe ? 'est-passe' : '') + (prie ? ' est-prie' : '')} aria-current={ici ? 'date' : undefined}>
            <span class="lu-seul">{nom}{prie ? ', prié' : ''}</span>
            <small aria-hidden="true">{nom[0].toUpperCase()}</small><i aria-hidden="true">{prie && !ici ? <Icone nom="flamme" taille={17} trait={2.2} /> : d.getDate()}{prie && ici && <em><Icone nom="flamme" taille={11} trait={2.6} /></em>}</i>
          </li>); })}
    </ol>);
}

// Un bloc : une icône dans un carré de couleur, un nom, et on y va. Toute la page Prière est faite de ces blocs.
const Bloc = ({ lien, icone, couleur = 'orange', titre, texte, fait, ici }) => (
  <a class={'mq-ligne mq-ligne--carre' + (ici ? ' mq-ligne--ici' : '')} href={lien}><i class={'carre carre--' + couleur}><Icone nom={icone} taille={22} /></i>
    <span><b>{titre}</b><small>{fait && <Icone nom="verifie" taille={15} />} {texte}</small></span><Icone nom="chevron" taille={22} /></a>);

// Ce que la personne a déjà commencé (un proche, son couple) : à continuer d'abord.
function MesPrieresEnCours() {
  const v = useSignal(pq); useSignal(mesHeures); useSignal(lien);
  const encours = commences(v).filter((id) => id !== 'couple-31').sort((a, b) => (b === v.etape) - (a === v.etape)).slice(0, 2);
  const couple = !!profilDe('couple-31', v), autre = lien.valeur?.relie && autreAujourdhui(), prie = maFinDuJour();
  if (!couple && !encours.length) return null;
  return (
    <section class="pj-bloc" aria-label="Mes prières commencées">
      <TitreLien titre="Continuer" />
      <div class="mq-carte pj-chambre">
        {couple && <a class="pj-rang" href="#/priere/couple"><img class="pq-vignette" src={`/assets/${OUVERTURES['couple-31'].image}.webp`} alt="" />
          <span><b>Prier en couple</b><small>{prie ? `Prié à ${direHeure(prie.fin)}. La suite à minuit` : autre ? `${prenomDe(AUTRE[lien.valeur.moi])} ${autre.fin ? 'a prié. À ton tour' : 'est dans la prière'}` : 'La prière d\'aujourd\'hui vous attend'}</small></span>
          <Icone nom="chevron" taille={20} /></a>}
        {encours.map((id) => <EnCours id={id} v={v} />)}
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

const TitreLien = ({ titre, lien, texte }) => <div class="mq-equipe__entete"><h2 class="mq-titre">{titre}</h2>{lien && <a href={lien}>{texte}</a>}</div>;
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

const nuitCommencee = () => { try { const e = JSON.parse(localStorage.getItem('yeshaya:nuit-en-cours')); return !!e && Date.now() - e.depuis < 20 * 3600e3; } catch { return false; } };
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
  const [lecon, setLecon] = useState(null), [lecture, setLecture] = useState(null);
  useEffect(() => {
    setLecon(null); setPriere(null); setLecture(null);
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
  const appel = leconL?.appel || (p.phases ? `Cette prière se fait en ${p.phases.length} temps, dans l'ordre du Notre Père (Matthieu 6:9-13). Un sujet s'affiche à la fois.` : 'Un sujet s\'affiche à la fois. Lis-le, prie avec tes propres mots, puis passe au suivant.');
  const pleinEcran = priere && <PrierPlein id={p.id} titre={nom} sujets={sujets} rythme={priere.rythme} avecVoix={priere.avecVoix} priereFinale={p.priere} appel={appel}
    fermer={() => setPriere(null)} retour={comprendre ? "Revenir à l'enseignement" : 'Revenir à la fiche'}
    suivant={suivant && { titre: suivant.nom_court || suivant.titre, lien: '#/priere/theme/' + suivant.id }}
    partage={{ titre: p.titre, chemin: 'priere/theme/' + p.id, texte: `Prions ensemble : ${p.titre}\n\n${sujets.slice(0, 8).map((x) => '• ' + (x.titre || x.texte)).join('\n')}` }} />;
  const lire = leconL && ouvrirLecon(id);
  return (
    <div class="page theme-page">
      <Couverture image={p.image} haut={comprendre ? 'Enseignement et prière' : 'Prière'} titre={p.titre} sous={`${aLecon ? 'Un enseignement, puis ' : ''}${sujets.length} sujets, un à la fois`}
        principal={lire ? { t: lire.r ? "Continuer l'enseignement" : 'Commencer', faire: () => setLecture(lire.depart) } : { t: 'Prier maintenant', faire: () => setPriere({}) }}
        second={lire && { t: 'Prier maintenant', icone: 'priere', faire: () => setPriere({}) }}>
        {p0.lieu_modifiable && <label class="couv__champ">Pour quelle ville ou quel quartier pries-tu ?
          <input id="lieu" class="champ" value={lieu} maxLength={60} placeholder="Le nom de ta ville" onInput={(e) => { const v = e.currentTarget.value; setLieu(v); try { localStorage.setItem('yeshaya:lieu-priere', v); } catch { /* stockage indisponible */ } }} /></label>}
        {!norme(p.titre).includes(norme(sansPrefixe(p.resume))) && <p class="couv__texte">{sansPrefixe(p.resume)}</p>}
        {aLecon && !leconL && <p class="couv__ou">Chargement de l'enseignement…</p>}
      </Couverture>
      {leconL && lecture && <LeconPriere id={id} l={leconL} titre={p.titre} lecture={lecture} setLecture={setLecture} lancer={() => setPriere({})} />}
      <details class="couv-plus"><summary>Voir les {sujets.length} sujets</summary>
        {p.enseignement && <p><TexteRefs texte={p.enseignement} /></p>}
        {p.versets?.map((r) => <PassageCite reference={r} />)}
        {p.chaine && <><h3>{p.chaine.titre}</h3><p>{p.chaine.texte}</p></>}
        {piste && <div class="bloc__audio"><BoutonLecture piste={piste} taille={44} />
          <a class="ligne__corps" href={'#/ecouter/' + piste.id}><span class="ligne__titre" style="display:block">Écouter l'enseignement</span><span class="ligne__desc">{piste.auteur}{piste.duree ? ' · ' + piste.duree : ''}</span></a>
          <BoutonTelecharger piste={piste} compact /></div>}
        <ul>{sujets.map((x) => <li>{x.titre || x.texte}</li>)}</ul>
        {p.enseignement_lie && <MessageLie id={p.enseignement_lie} />}
        {p.source && <p class="source-mention">Source : {p.auteur}</p>}
      </details>
      {suivant && <a class="mq-ligne couv-suite" href={'#/priere/theme/' + suivant.id}><span><b>Sujet suivant</b><small>{suivant.nom_court || suivant.titre}</small></span><Icone nom="chevron" taille={20} /></a>}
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
const ouvrirLecon = (id) => { const r = repriseLecture(id + '-lecon'); return { r, depart: r ? { partie: r.partie, etape: r.etape } : { depuisDebut: true } }; };
function LeconPriere({ id, l, titre, lancer, lecture, setLecture }) {
  const vid = id + '-lecon', va = useVoixActive(vid), { blocs, pos } = planLecon(l, titre), nb = l.sections.length;
  const clore = () => { effacerProgres('lecture:' + vid); setLecture(null); };
  return (
        <LecteurConcentre id={vid} titre={titre} blocs={blocs} depart={lecture} nbParties={nb} fermer={() => setLecture(null)} libelleFin="Terminer"
          priere={{ ouvrir: () => { clore(); lancer(); } }} finir={clore}>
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
  );
}


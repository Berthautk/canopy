import { jourTexte, leJour } from '../../outils/jour.js';
import { Banniere } from '../../composants/Banniere.jsx';
import { useState, useEffect } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { CarteCitation, usePassage, cheminLire } from '../../composants/Verset.jsx';
import { ecrireReference } from '../../bible/references.js';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { BoutonLecture, BoutonTelecharger } from '../../composants/Audio.jsx';
import { SerieDeVeilles, SemaineDePriere, MesDernieresNotes } from './Veille.jsx';
import { statistiques } from '../../donnees/priere.js';
import { useVoixActive } from '../../composants/Ecouter.jsx';
import { VEILLES, veilleDuMoment, PRIERES, AUDIOS, A_UNE_LECON, chargerLeconPriere } from '../../donnees/contenu.js';
import { PrierPlein } from './PrierPlein.jsx';
import { voixChoisie } from './PriereDuJour.jsx';
import { citer, sansPoint } from '../../outils/typographie.js';
import { quitterVers } from '../../outils/routeur.js';
import { LecteurConcentre, Couverture, repriseLecture, oublierLecture } from '../../composants/Lecteur.jsx';
import { aiPrie, journal, cleSujet, noterSujetPerso } from '../../donnees/priere.js';
import { useSignal } from '../../outils/signal.js';

// Les pages d'une rubrique : veilles (cachées tant que leur contenu n'est pas validé), ma vie de prière, prier pour les perdus.
export function Priere({ section }) {
  const j = useSignal(journal), priees = useSignal(aiPrie);
  const st = useSignal(statistiques); useSignal(leJour);
  const sujetsSemaine = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return st.sujets?.[jourTexte(d)] || 0; }).reduce((a, b) => a + b, 0);
  const enPriere = j.filter((r) => !r.exaucee).length, exaucees = j.length - enPriere;
  return (
    <div class="page">
      {section === 'veilles' && <>
        <p class="ligne__desc" style="margin:14px 4px 10px">Choisis ton heure. Chaque veille suit le Notre Père, un sujet à la fois.</p>
        {VEILLES.map((v) => { const ici = v.id === veilleDuMoment().id, prie = (priees[v.id] || []).some(estAujourdhui); return (
          <Bloc lien={'#/priere/veille/' + v.id.slice(7)} icone="aube" titre={v.titre} texte={prie ? "Priée aujourd'hui" : `${v.heures}${ici ? " · conseillée maintenant" : ''}`} fait={prie} ici={ici && !prie} />); })}
        <Bloc lien="#/priere/nuit" icone="nuit" couleur="prune" titre="Nuit de prière" texte="Veiller avec Dieu, étape par étape" />
      </>}
      {section === 'journal' && <>
      <Banniere image="/assets/photos/prier-femme-bible-matin.webp" titre="Ma vie de prière" sous="Mes sujets, mes notes et ma semaine." retour="priere" />
      <section class="mq-carte pj-chambre" style="margin:14px 0"><h2 class="mq-titre" style="margin:0 0 6px">Mes sujets</h2><MesSujets sujets={j.filter((r) => !r.exaucee)} /></section>
      <div class="liste" id="p-journal">
        <a class="carte theme" href="#/priere/journal">
          <img src="/assets/photos/grandir-notes-lampe.webp" alt="" loading="lazy" />
          <span class="ligne__corps"><span class="ligne__titre" style="display:block">Mon journal de prière</span>
            <span class="ligne__desc">{j.length ? `${enPriere} en prière · ${exaucees} exaucée${exaucees > 1 ? 's' : ''}` : 'Écris tes requêtes et note les réponses de Dieu.'}</span></span>
          <Icone nom="chevron" taille={20} />
        </a>
      </div>
      <MesDernieresNotes />
      <h2 class="titre-section">Mes jours de prière</h2>
      <SerieDeVeilles aiPrie={priees} />
      <section class="carte bloc semaine-carte">
        <h3 style="margin:0 0 8px;font-size:.95rem">Cette semaine</h3>
        <SemaineDePriere aiPrie={priees} />
        <p class="ligne__desc" style="margin:8px 0 0">{sujetsSemaine > 0 ? `${sujetsSemaine} sujet${sujetsSemaine > 1 ? 's' : ''} prié${sujetsSemaine > 1 ? 's' : ''} ces 7 derniers jours.` : "Aucun sujet prié ces 7 derniers jours : commence par la prière du jour."}</p>
      </section>
      <p class="ligne__desc" style="margin:6px 4px 0">Ces chiffres restent sur ton téléphone, pour t'aider à rester fidèle.</p>

      </>}
      {(section === 'evangelisation' || section === 'combat') && <>
      <p class="ligne__desc" id="p-evangelisation" style="margin:14px 4px 10px">Des sujets de prière à prier avant de partir évangéliser, et pour que les perdus soient sauvés.</p>
      <div class="liste">{PRIERES.map((p) => <CarteTheme p={p} lien={'#/priere/theme/' + p.id} />)}</div>
      {!PRIERES.length && <p class="ligne__desc" style="margin:8px 4px">Les sujets arrivent bientôt.</p>}
      </>}
    </div>
  );
}

// Un bloc : une icône dans un carré de couleur, un nom, et on y va. Toute la page Prière est faite de ces blocs.
const Bloc = ({ lien, icone, couleur = 'orange', titre, texte, fait, ici }) => (
  <a class={'mq-ligne mq-ligne--carre' + (ici ? ' mq-ligne--ici' : '')} href={lien}><i class={'carre carre--' + couleur}><Icone nom={icone} taille={22} /></i>
    <span><b>{titre}</b><small>{fait && <Icone nom="verifie" taille={15} />} {texte}</small></span><Icone nom="chevron" taille={22} /></a>);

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
      <p>{e.texte ? '« ' + citer(e.texte) + ' »' : e.erreur ? e.erreur : 'Chargement…'}</p>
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
  const pleinEcran = priere && <PrierPlein id={p.id} titre={nom} sujets={sujets} rythme={priere.rythme} avecVoix={priere.avecVoix} priereFinale={p.priere} appel={appel} versAccueil
    fermer={() => setPriere(null)} retour={comprendre ? "Revenir à l'enseignement" : 'Revenir à la fiche'}
    suivant={suivant && { titre: suivant.nom_court || suivant.titre, lien: '#/priere/theme/' + suivant.id }}
    partage={{ titre: p.titre, chemin: 'priere/theme/' + p.id, texte: `Prions ensemble : ${p.titre}\n\n${sujets.slice(0, 8).map((x) => '• ' + (x.titre || x.texte)).join('\n')}` }} />;
  const lire = leconL && ouvrirLecon(id);
  return (
    <div class="page theme-page">
      <Couverture image={p.image} haut={comprendre ? 'Enseignement et prière' : 'Prière'} titre={p.titre} sous={`${aLecon ? 'Un enseignement, puis ' : ''}${sujets.length} sujets, un à la fois`}
        principal={lire ? { t: lire.r ? "Continuer l'enseignement" : 'Commencer', faire: () => setLecture(lire.depart) } : { t: 'Prier maintenant', faire: () => setPriere({}) }}
        second={lire && { t: 'Prier maintenant', icone: 'priere', faire: () => setPriere({}) }}
        petit={lire?.r && { t: 'Recommencer au début', faire: () => { oublierLecture(id + '-lecon'); setLecture({ depuisDebut: true }); } }}>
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
  return (
        <LecteurConcentre id={vid} titre={titre} blocs={blocs} depart={lecture} continu={false} nbParties={nb} fermer={() => setLecture(null)} libelleFin="Terminer"
          priere={{ ouvrir: () => { setLecture(null); lancer(); } }} finir={() => quitterVers('priere')}>
          {l.objectifs?.length > 0 && (
            <section class="lecteur__objectifs" {...va(pos.objectifs)}><h3>Dans cet enseignement, tu vas apprendre</h3>
              <ul class="objectifs">{l.objectifs.map((o) => <li><Icone nom="verifie" taille={16} /><span><TexteRefs texte={o} /></span></li>)}</ul></section>
          )}
          {l.introduction && <div class="ens-intro" {...va(pos.intro)}>{l.introduction.split('\n\n').map((t) => <p class="section-ens__texte"><TexteRefs texte={t} /></p>)}</div>}
          {l.sections.map((s, i) => (
            <section class="section-ens lecon-priere__point" data-partie={i + 1}>
              <h2 class="phase__titre ens-point" {...va(pos[`s${i}`])}><span class="phase__num">{s.numero}</span>{sansPoint(s.titre)}</h2>
              {s.blocs.map((b, j) => {
                const attr = va(pos[`s${i}b${j}`]);
                return b.verset ? <div {...attr}><CarteCitation reference={b.verset} /></div>
                  : b.sous_titre ? <h3 class="section-ens__sous" {...attr}>{sansPoint(b.sous_titre)}</h3>
                  : <p class="section-ens__texte" {...attr}><TexteRefs texte={b.texte} /></p>;
              })}
            </section>
          ))}
        </LecteurConcentre>
  );
}


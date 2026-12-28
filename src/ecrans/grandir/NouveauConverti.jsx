import { Icone, Embleme } from '../../composants/Icone.jsx';
import { ChampHeure } from '../../composants/ChampHeure.jsx';
import { CarteCitation } from '../../composants/Verset.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { BoutonLecture } from '../../composants/Audio.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { PrierPlein } from '../priere/PrierPlein.jsx';
import { useVoixActive } from '../../composants/Ecouter.jsx';
import { LecteurConcentre, Couverture, repriseLecture } from '../../composants/Lecteur.jsx';
import { nomAuteur, NOUVEAU_CONVERTI, DECOUVRIR_JESUS, AUDIOS, JOURS_PARCOURS, placeDans, lienDe } from '../../donnees/contenu.js';
import { parcours, terminerJour, noterDecision } from '../../donnees/priere.js';
import { sansPoint } from '../../outils/typographie.js';
import { Questions, PlusLecon, LeconsVoisines, actionsLecon, ecouterLecon, EnteteEns, Decision, seriesSuivies, basculerSerie } from './EnseignementEcrit.jsx';
import { partager } from '../../outils/partage.js';
import { lireReference, ecrireReference } from '../../bible/references.js';
import { useSignal } from '../../outils/signal.js';
import { aller, retourVers, retour, remplacer, oublierOrdre, quitterVers } from '../../outils/routeur.js';
import { profil } from '../../donnees/profil.js';
import { rythme, chargerRythme, rappelParcours, aRappelParcours } from '../../donnees/rythme.js';
import { useEffect, useState } from 'preact/hooks';
import { compter } from '../../donnees/mesure.js';
import { AppelFinal, blocsAppel } from '../../composants/DonnerSaVie.jsx';

// Bouton « Me rappeler chaque jour » : pour ne pas perdre le fil d'un parcours.
export function RappelParcours({ id }) {
  const cfg = PARCOURS[id]; useSignal(rythme);
  const [heure, setHeure] = useState('19:00');
  useEffect(() => { if (rythme.valeur === null) chargerRythme(); }, []);
  if (aRappelParcours(id)) {
    const it = rythme.valeur.items.find((x) => x.id === 'parcours-' + id);
    return <p class="ligne__desc rappel-parcours rappel-parcours--ok"><Icone nom="verifie" taille={16} /> Rappel chaque jour à {it.heure.replace(':', ' h ')}. <a class="lien" href="#/equilibre">Modifier</a></p>;
  }
  const activer = async () => {
    await rappelParcours(id, cfg.titre + ' : ma ' + cfg.unite.toLowerCase() + ' du jour', heure);
    compter('rappel-parcours', id);
    notifier('Rappel enregistré. Ouvre le fichier téléchargé pour l\'ajouter à ton agenda : il sonnera même application fermée.');
  };
  return (
    <section class="carte bloc rappel-parcours">
      <h3 style="margin-top:0"><Icone nom="calendrier" taille={18} /> Ne perds pas le fil</h3>
      <p class="ligne__desc">Beaucoup commencent, peu continuent. Un petit rappel chaque jour t'aide à avancer jusqu'au bout.</p>
      <div class="rappel-parcours__ligne">
        <label class="etiquette-champ" for={'h-' + id} style="margin:0">À</label>
        <ChampHeure id={'h-' + id} valeur={heure} surChangement={setHeure} />
        <button class="bouton bouton--or" onClick={activer}>Me rappeler chaque jour</button>
      </div>
    </section>
  );
}

// Carte d'accueil : reprendre le parcours commencé (ou le commencer après une décision pour Jésus).
// Le parcours commencé (ou à commencer après une décision pour Jésus) : { lien, image, tag, titre, desc } ou null.
export function prochainParcours(p) {
  for (const id of ['nouveau-converti']) {   // les leçons « Découvrir Jésus » sont dans Fondations : la suite du niveau les propose
    const cfg = PARCOURS[id], faits = p[cfg.cle] || [], total = cfg.total();
    if (!faits.length || faits.length >= total) continue;
    const prochain = Array.from({ length: total }, (_, i) => i + 1).find((n) => !faits.includes(n));
    const j = cfg.liste().find((x) => x.jour === prochain);
    return { lien: `#/grandir/${id}/${prochain}`, image: cfg.image, tag: `${cfg.unite} ${prochain} sur ${total}`, titre: j ? j.titre : cfg.titre, desc: `${cfg.titre} · ta ${cfg.unite.toLowerCase()} t'attend` };
  }
  if (p.decision && !(p.dj || []).length && !(p.faits || []).length) return { lien: '#/grandir/niveau/fondations', image: PARCOURS['decouvrir-jesus'].image, tag: 'Pour toi qui as donné ta vie à Jésus', titre: 'Commence les Fondations', desc: 'Les enseignements de base, dans l\'ordre, pour bâtir ta foi sur le roc.' };
  return null;
}

export function CarteParcoursAccueil() {
  const x = prochainParcours(useSignal(parcours));
  if (!x) return null;
  return (
    <a class="carte ligne carte-parcours" href={x.lien}>
      <img src={x.image} alt="" loading="lazy" />
      <span class="ligne__corps"><span class="pastille pastille--or pastille--mini">{x.tag}</span>
        <span class="ligne__titre" style="display:block">{x.titre}</span>
        <span class="ligne__desc">{x.desc}</span></span>
      <Icone nom="chevron" taille={20} />
    </a>
  );
}

// Deux parcours pour le nouveau converti. Tout est ouvert : l'ordre est conseillé, pas imposé.
export const PARCOURS = {
  'decouvrir-jesus': { cle: 'dj', liste: () => DECOUVRIR_JESUS, total: () => DECOUVRIR_JESUS.length, unite: 'Leçon',
    titre: 'Découvrir Jésus', sousTitre: 'Qui est Dieu, qui est Jésus, et comment lui donner ta vie ? 10 leçons solides pour poser les fondations, à ton rythme.',
    image: '/assets/jesus/jesus-main-tendue.webp', suite: { lien: 'grandir/nouveau-converti', texte: 'Continuer avec « Mes 30 premiers jours avec Christ »' } },
  'nouveau-converti': { cle: 'faits', liste: () => NOUVEAU_CONVERTI, total: () => JOURS_PARCOURS, unite: 'Jour',
    titre: 'Mes 30 premiers jours avec Christ', sousTitre: 'Un thème par jour, environ 10 minutes : un enseignement, la Bible ouverte, un mini-quiz, une action pour la journée et une prière.',
    image: '/assets/nouveau-converti/joie-de-la-rencontre.webp' },
};

export function Parcours({ id, jour, ecouter, reprendre }) {
  const cfg = PARCOURS[id], p = useSignal(parcours), faits = p[cfg.cle] || [];
  // Plus de page de parcours à part : les jours et les leçons sont rangés dans le niveau « Fondations ».
  useEffect(() => { if (!jour) remplacer('grandir/niveau/fondations'); }, [jour]);
  if (!jour) return null;
  return <Etape cfg={cfg} id={id} n={+jour} faits={faits} decision={p.decision} ecouter={ecouter} reprendre={reprendre} />;
}

function Etape({ cfg, id, n, faits, decision, ecouter, reprendre }) {
  const j = cfg.liste().find((x) => x.jour === n);
  const vid = `${id}-${n}`, va = useVoixActive(vid);
  const [details, setDetails] = useState(false);
  const [lecture, setLecture] = useState(null);
  const [priereOuverte, setPriereOuverte] = useState(false);
  const [onglet, setOnglet] = useState('contenu'), [suivi, setSuivi] = useState(null);
  const cleN = 'yeshaya:note-ens:' + vid;
  const [note, setNote] = useState(() => { try { return localStorage.getItem(cleN) || ''; } catch { return ''; } });
  const garderNote = (t) => { setNote(t); try { localStorage.setItem(cleN, t); } catch { /* stockage indisponible */ } };
  useEffect(() => { setDetails(false); setLecture(null); setPriereOuverte(false); setOnglet('contenu'); try { setNote(localStorage.getItem(cleN) || ''); } catch { /* stockage indisponible */ } }, [vid]);
  // Lien « écouter » (depuis l'écran Enseignements) : la leçon s'ouvre avec la voix, là où elle s'était arrêtée.
  useEffect(() => {
    if ((!ecouter && !reprendre) || !j) return; const a = actionsLecon({ r: repriseLecture(vid), id: vid, ouvrir: setLecture });
    if (ecouter) { oublierOrdre('ecouter'); ecouterLecon({ r: repriseLecture(vid), ouvrir: setLecture }); } else { oublierOrdre('reprendre'); a.principal.faire(); }   // « Continuer » : la leçon s'ouvre là où elle s'était arrêtée
  }, [vid]);
  if (!j) return <div class="page"><p class="ligne__desc" style="margin-top:16px">Cette étape est en préparation.</p></div>;
  const piste = AUDIOS[j.id], fait = faits.includes(n), total = cfg.total();
  // Corps de la leçon : introduction, points numérotés (un ou plusieurs paragraphes), conclusion.
  const paras = (t) => (Array.isArray(t) ? t : [t]).filter(Boolean);
  const items = j.sections ? [
    ...paras(j.introduction).map((t) => ({ k: 'p', texte: t })),
    ...j.sections.flatMap((s, i) => [{ k: 'h', texte: (j.introduction ? `${i + 1}. ` : '') + s.titre, point: i + 1 }, ...paras(s.texte).map((t) => (t.startsWith('### ') ? { k: 's', texte: t.slice(4) } : t.startsWith('> ') ? { k: 'v', ref: t.slice(2) } : { k: 'p', texte: t }))]),
    ...(j.conclusion ? [{ k: 'h', texte: 'Pour conclure', fin: true }, ...paras(j.conclusion).map((t) => ({ k: 'p', texte: t }))] : []),
  ] : [{ k: 'p', texte: j.texte }];
  const corps = items.map((x) => (x.k === 'v' ? { reference: x.ref } : { texte: x.k === 'h' ? x.texte.replace(/^(\d+)\. /, 'Point $1. ') : x.texte }));
  const plus = [
    ...(j.retenir?.length ? [{ texte: 'À retenir.' }, ...j.retenir.map((t) => ({ texte: t }))] : []),
    ...(j.memoriser ? [{ texte: 'Verset à apprendre par cœur.' }, { reference: j.memoriser }] : []),
    ...(j.pratique ? [{ texte: (cfg.unite === 'Jour' ? 'À vivre aujourd\'hui\n' : 'À vivre cette semaine\n') + j.pratique }] : []),
  ];
  const blocs = [{ texte: `${cfg.unite} ${n}\n${j.titre}\n${nomAuteur(j.auteur)}` }, ...corps, ...plus, ...j.versets.map((r) => ({ reference: r })), { texte: 'Pour réfléchir\n' + j.question },
    ...(j.priere ? [{ texte: (j.decision ? 'Prière pour recevoir Jésus\n' : 'Prière\n') + j.priere }] : [])];
  // La fin de chaque leçon : recevoir Jésus, s'examiner, ne pas marcher seul.
  const iAppel = blocs.length; blocs.push(...blocsAppel(j));
  const iPlus = 1 + corps.length, iMem = iPlus + (j.retenir?.length ? j.retenir.length + 1 : 0), iPra = iMem + (j.memoriser ? 2 : 0), iV = iPlus + plus.length, iQ = iV + j.versets.length, iP = iQ + 1;
  const terminer = () => { terminerJour(n, cfg.cle); notifier(place ? 'Bravo, enseignement terminé !' : `Bravo, ${cfg.unite.toLowerCase()} ${n} terminé${cfg.unite === 'Leçon' ? 'e' : ''} !`); };
  // Une leçon rangée dans un niveau (Fondations) : la suite est celle du niveau, pas celle de l'ancien parcours.
  const place = placeDans(cfg.cle === 'dj' ? 'dj' : 'nc', n), apres = place?.suite[place.i + 1];
  const suivante = place ? null : cfg.liste().find((x) => x.jour === n + 1);
  const nbPoints = items.filter((x) => x.point).length;
  const lecteur = (
    <LecteurConcentre id={vid} titre={j.titre} blocs={blocs} depart={lecture || {}} nbParties={nbPoints} fermer={() => setLecture(null)}
      priere={j.sujets?.length ? { ouvrir: () => { setLecture(null); setPriereOuverte(true); } } : undefined}
      surFin={() => { if (!fait) terminer(); }} finir={() => quitterVers('grandir')}
      libelleFin="Terminer" suivante={apres ? { titre: apres.titre, lien: lienDe(apres) } : suivante ? { titre: suivante.titre, lien: `#/grandir/${id}/${n + 1}` } : null}>
      <p class="lecteur__resume lecteur__resume--auteur" {...va(0)}>{nomAuteur(j.auteur)}</p>
      {j.objectifs?.length > 0 && <section class="lecteur__objectifs"><h3>{cfg.unite === 'Jour' ? "Aujourd'hui, tu vas découvrir" : 'Dans cet enseignement'}</h3><ul class="objectifs">{j.objectifs.map((o) => <li><Icone nom="verifie" taille={16} /><span>{o}</span></li>)}</ul></section>}
      {items.map((x, k) => x.k === 'h' ? <h3 id={x.point ? 'point-' + x.point : undefined} data-partie={x.point || undefined} data-etape={x.fin ? 'Pour conclure' : undefined} class="ens-point lecon-point" {...va(1 + k)}>{sansPoint(x.texte)}</h3>
        : x.k === 's' ? <h4 class="section-ens__sous lecon-sous" {...va(1 + k)}>{sansPoint(x.texte)}</h4>
        : x.k === 'v' ? <div {...va(1 + k)}><CarteCitation reference={x.ref} /></div>
        : <p class="section-ens__texte" {...va(1 + k)}><TexteRefs texte={x.texte} /></p>)}
      {(j.retenir?.length > 0 || j.memoriser) && <div data-etape="À retenir">
      {j.retenir?.length > 0 && <section class="carte bloc a-retenir"><h3 {...va(iPlus)}><span class="ligne__icone"><Icone nom="ampoule" /></span> À retenir</h3><ul>{j.retenir.map((t, k) => <li {...va(iPlus + 1 + k)}><TexteRefs texte={t} /></li>)}</ul></section>}
      {j.memoriser && <><h2 class="titre-section" {...va(iMem)}>Verset à apprendre par cœur</h2><div {...va(iMem + 1)}><CarteCitation reference={j.memoriser} /></div></>}
      </div>}
      <div data-etape="À lire dans la Bible">
      {j.versets.length > 0 && <><h2 class="titre-section">À lire dans la Bible</h2><div class="liste">{j.versets.map((r, k) => <div {...va(iV + k)}><CarteCitation reference={r} /></div>)}</div></>}
      <section class="carte bloc" style="margin-top:12px" {...va(iQ)}><h3><span class="ligne__icone"><Icone nom="cible" /></span> Pour réfléchir</h3><p>{j.question}</p></section>
      </div>
      {j.priere && <div data-etape="Prier">
      
        <section class={'carte bloc priere-modele' + (j.decision ? ' priere-decision' : '')} {...va(iP)}>
          <h3><span class="ligne__icone"><Icone nom="priere" /></span> {j.decision ? 'Prière pour recevoir Jésus' : 'Prière'}</h3>
          {j.decision && <p class="ligne__desc">Si tu le désires de tout ton cœur, dis cette prière à Dieu, avec tes propres mots si tu préfères.</p>}
          <p><em>{j.priere}</em></p>
        </section>
      </div>}
      <AppelFinal data-etape="La paix avec Dieu" e={{ ...j, id: vid }} premier={iAppel} />
      {j.quiz?.length > 0 && <div data-etape="As-tu bien compris ?"><Questions e={{ id: j.id, questions: j.quiz }} /></div>}
      {(j.pratique || j.partage || j.decision) && <div data-etape="Ma décision">
        {j.pratique && <div {...va(iPra)}><Decision e={{ id: vid, decision: j.pratique }} /></div>}
        {j.partage && <section class="carte bloc" style="margin-top:12px"><h3><span class="ligne__icone"><Icone nom="coeur" /></span> Parles-en</h3><p>{j.partage}</p></section>}
        {j.decision && (decision
          ? <p class="hors-ligne-ok" style="justify-content:center;margin-top:12px"><Icone nom="verifie" taille={18} /> Tu as donné ta vie à Jésus le {new Date(decision).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}. Bienvenue dans la famille de Dieu !</p>
          : <button class="bouton bouton--plein" style="width:100%;margin-top:12px" onClick={() => { noterDecision('parcours'); notifier('Bienvenue dans la famille de Dieu !'); }}>
              <Icone nom="coeur" taille={18} /> J'ai donné ma vie à Jésus</button>)}
      </div>}
    </LecteurConcentre>
  );
  const r = repriseLecture(vid), actions = actionsLecon({ r, lu: fait, id: vid, ouvrir: setLecture });
  const pl = place ? { niv: place.niveau.id, nom: place.niveau.nom } : null;
  const estSuivie = pl && (suivi ?? seriesSuivies().includes(pl.niv));
  const points = items.filter((x) => x.k === 'h');
  const nomParcours = id === 'nouveau-converti' ? `Nouveau converti · jour ${n}` : `Découvrir Jésus · leçon ${n}`;
  const partagerEns = () => partager({ titre: j.titre, texte: `${j.titre}\n${j.objectifs?.[0] || ''}`, chemin: `grandir/${id}/${n}` });
  const menu = [
    ['Écouter la leçon', 'son', () => ecouterLecon({ r, ouvrir: setLecture })],
    ['Le plan de la leçon', 'liste', () => { setDetails(true); setOnglet('contenu'); }],
    ['Mes notes', 'note', () => { setDetails(true); setOnglet('notes'); }],
    ['Les versets cités', 'bible', () => { setDetails(true); setOnglet('versets'); }],
    pl && ['Toutes les leçons : ' + pl.nom, 'liste', () => { location.hash = '#/grandir/niveau/' + pl.niv; }],
    ['Écrire dans mon journal', 'note', () => { location.hash = '#/priere/journal?nouveau=1'; }],
  ].filter(Boolean);
  const versets = [...new Set([j.memoriser, ...(j.versets || [])].filter(Boolean))];
  return (
    <>
    <EnteteEns partage={partagerEns} menu={menu} />
    <div class="page enseignement-ecrit">
      <Couverture image={j.image} haut={place ? `${place.niveau.nom} · leçon ${place.suite[place.i].num} sur ${place.suite.length}` : nomParcours} titre={j.titre} sous={`${nomAuteur(j.auteur)} · ${nbPoints} points`} {...actions}>
        {j.objectifs?.[0] && <p class="couv__texte">{j.objectifs[0]}</p>}
        {r?.partie >= 1 && <p class="couv__ou">Tu t'es arrêté au point {r.partie} sur {nbPoints}.</p>}
        {fait && !r && <p class="couv__ou"><Icone nom="verifie" taille={18} /> Leçon terminée</p>}
      </Couverture>
      {place && <LeconsVoisines avant={place.suite[place.i - 1]} apres={apres} />}
      <PlusLecon ouvert={details} basculer={setDetails}>
      <div class="en-auteur">
        <span class="en-auteur__rond"><Embleme class="en-auteur__logo" /></span>
        <span class="ligne__corps"><b>{nomAuteur(j.auteur)}</b>
          <small>{place ? `Série : ${place.niveau.nom} (${place.suite[place.i].num}/${place.suite.length})` : nomParcours}</small></span>
        {pl && <button class={'en-suivi' + (estSuivie ? ' en-suivi--on' : '')} onClick={() => setSuivi(basculerSerie(pl.niv))} aria-pressed={!!estSuivie}
          aria-label={estSuivie ? 'Ne plus suivre la série ' + pl.nom : 'Suivre la série ' + pl.nom}>{estSuivie ? <><Icone nom="verifie" taille={18} /> Suivi</> : '+ Suivre'}</button>}
      </div>
      <div class="en-onglets" role="tablist">
        {[['contenu', 'Contenu', 'bible'], ['notes', 'Notes', 'note'], ['versets', 'Versets', 'bible'], ['ressources', 'Ressources', 'telecharger']].map(([k, t, ic]) => (
          <button role="tab" aria-selected={onglet === k} class={onglet === k ? 'on' : ''} onClick={() => setOnglet(k)}><Icone nom={ic} taille={20} /> {t}</button>))}
      </div>
      {onglet === 'contenu' && <div class="en-contenu">
        {j.objectifs?.length > 0 && <div class="en-resume-bloc"><div>
          <h2 class="en-titre">Résumé de l'enseignement</h2>
          <ul class="en-objectifs__liste">{j.objectifs.map((x) => <li><Icone nom="verifie" taille={18} /><span>{x}</span></li>)}</ul></div></div>}
        {j.memoriser && <CarteCitation reference={j.memoriser} />}
        {points.length > 0 && <><h2 class="en-titre">Points clés</h2>
          <ol class="en-points">{points.map((x, i) => <li><button onClick={() => { setLecture({ partie: x.point || i + 1, voix: false }); }}><span class="en-points__num">{i + 1}</span><span>{String(x.texte).replace(/^\d+\.\s*/, '')}</span><Icone nom="chevron" taille={18} /></button></li>)}</ol></>}
        {j.pratique && <Decision e={{ id: vid, decision: j.pratique }} />}
      </div>}
      {onglet === 'notes' && <div class="en-contenu">
        <label class="ps-note__label" for="en-note">Mes notes pour cette leçon</label>
        <textarea id="en-note" class="ps-note" rows="8" value={note} onInput={(ev) => garderNote(ev.currentTarget.value)} placeholder="Écris ici ce que Dieu te dit…" />
        <a class="ps-lien" href="#/priere/journal?nouveau=1"><Icone nom="note" taille={18} /> Écrire dans mon journal</a>
      </div>}
      {onglet === 'versets' && <div class="en-contenu">
        {versets.length ? versets.map((x) => <CarteCitation reference={x} />) : <p class="ps-vide">Aucun verset dans cet enseignement.</p>}
      </div>}
      {onglet === 'ressources' && <div class="en-contenu">
        {piste && <div class="bloc__audio"><BoutonLecture piste={piste} taille={44} /><span class="ligne__corps"><span class="ligne__titre">Écouter</span></span></div>}
        {pl && <a class="bouton bouton--contour" style="width:100%" href={'#/grandir/niveau/' + pl.niv}>Voir tous les enseignements de {pl.nom}</a>}
        {!piste && !pl && <p class="ps-vide">Pas de ressource pour cet enseignement.</p>}
      </div>}
      {j.exemple && <p style="margin:8px 4px 0"><span class="etiquette-exemple">EXEMPLE</span> Contenu de démonstration.</p>}
      {fait && suivante && <RappelParcours id={id} />}
      {pl && <a class="bouton bouton--contour" style="width:100%;margin-top:12px" href={'#/grandir/niveau/' + pl.niv}>Toutes les leçons : {pl.nom}</a>}
      {j.inspiration && <p class="source-mention">{j.inspiration}</p>}
      </PlusLecon>
      {priereOuverte && j.sujets?.length > 0 && <PrierPlein id={'parcours-' + vid} titre={'Prière : ' + j.titre} sujets={j.sujets} appel="La leçon est terminée. Maintenant, prie : un sujet à la fois, sur tout l'écran." fermer={() => setPriereOuverte(false)} apresFin={() => quitterVers('grandir')} retour="Revenir à la leçon" />}
      {lecture && lecteur}
    </div>
    </>
  );
}

// Compatibilité avec l'ancienne route
// Carte « Ta récompense » : le certificat de parcours, à imprimer une fois les 30 jours terminés.
function Recompense({ fini, total }) {
  const pr = useSignal(profil);
  const [voir, setVoir] = useState(false);
  return (
    <>
      <section class="nc-recompense">
        <span class="nc-recompense__cadeau"><Icone nom="cadeau" taille={40} /></span>
        <div class="ligne__corps"><b>Ta récompense</b>
          <span>{fini ? 'Bravo ! Tu as terminé les ' + total + ' jours. Ton certificat de croissance spirituelle est prêt.' : 'Termine les ' + total + ' jours et reçois un certificat de croissance spirituelle.'}</span>
          {fini && <button class="nc-recompense__btn" onClick={() => setVoir(!voir)}>{voir ? 'Masquer' : 'Voir mon certificat'}</button>}</div>
        <span class="nc-certif" aria-hidden="true"><small>Certificat</small><small>de parcours</small><i /></span>
      </section>
      {fini && voir && (
        <section class="certificat" id="certificat">
          <Embleme carte class="certificat__embleme" />
          <p class="certificat__haut">Yeshaya · L'Éternel est salut</p>
          <h2>Certificat de croissance spirituelle</h2>
          <p>Ce certificat est remis à</p>
          <p class="certificat__nom">{pr.prenom || '…………………………'}</p>
          <p>qui a suivi jusqu'au bout le parcours « Mes {total} premiers jours avec Christ ».</p>
          <p class="certificat__verset">« Celui qui a commencé en vous cette bonne œuvre la rendra parfaite pour le jour de Jésus-Christ. » Philippiens 1:6</p>
          <p class="certificat__date">Le {new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          <button class="bouton bouton--or" onClick={() => window.print()}>Imprimer ou enregistrer</button>
        </section>)}
    </>
  );
}

export const NouveauConverti = ({ jour }) => <Parcours id="nouveau-converti" jour={jour} />;

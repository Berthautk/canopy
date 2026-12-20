import { Icone } from '../../composants/Icone.jsx';
import { ChampHeure } from '../../composants/ChampHeure.jsx';
import { CarteCitation } from '../../composants/Verset.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { BoutonLecture } from '../../composants/Audio.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { PrierPlein } from '../priere/PrierPlein.jsx';
import { useVoixActive } from '../../composants/Ecouter.jsx';
import { PileCartes } from '../../composants/PileCartes.jsx';
import { LecteurConcentre, cartesAvantLecture, repriseLecture, voixLectureAvant } from '../../composants/Lecteur.jsx';
import { NOUVEAU_CONVERTI, DECOUVRIR_JESUS, AUDIOS, JOURS_PARCOURS, placeDans, lienDe } from '../../donnees/contenu.js';
import { parcours, terminerJour, noterDecision } from '../../donnees/priere.js';
import { Questions, AvantLecture } from './EnseignementEcrit.jsx';
import { lireReference, ecrireReference } from '../../bible/references.js';
import { useSignal } from '../../outils/signal.js';
import { aller, retourVers, retour, remplacer } from '../../outils/routeur.js';
import { profil } from '../../donnees/profil.js';
import { rythme, chargerRythme, rappelParcours, aRappelParcours } from '../../donnees/rythme.js';
import { useEffect, useState } from 'preact/hooks';
import { compter } from '../../donnees/mesure.js';
import { listeObjectifs } from '../../outils/typographie.js';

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

export function Parcours({ id, jour }) {
  const cfg = PARCOURS[id], p = useSignal(parcours), faits = p[cfg.cle] || [];
  // Plus de page de parcours à part : les jours et les leçons sont rangés dans le niveau « Fondations ».
  useEffect(() => { if (!jour) remplacer('grandir/niveau/fondations'); }, [jour]);
  if (!jour) return null;
  return <Etape cfg={cfg} id={id} n={+jour} faits={faits} decision={p.decision} />;
}

function Etape({ cfg, id, n, faits, decision }) {
  const j = cfg.liste().find((x) => x.jour === n);
  const vid = `${id}-${n}`, va = useVoixActive(vid);
  const [pile, setPile] = useState(false);
  const [lecture, setLecture] = useState(null);
  const [priereOuverte, setPriereOuverte] = useState(false);
  const [voixChoisie, setVoixChoisie] = useState(voixLectureAvant);
  useEffect(() => { setPile(false); setLecture(null); setPriereOuverte(false); }, [vid]);
  if (!j) return <div class="page"><p class="ligne__desc" style="margin-top:16px">Cette étape est en préparation.</p></div>;
  const piste = AUDIOS[j.id], fait = faits.includes(n), total = cfg.total();
  // Corps de la leçon : introduction, points numérotés (un ou plusieurs paragraphes), conclusion.
  const paras = (t) => (Array.isArray(t) ? t : [t]).filter(Boolean);
  const items = j.sections ? [
    ...paras(j.introduction).map((t) => ({ k: 'p', texte: t })),
    ...j.sections.flatMap((s, i) => [{ k: 'h', texte: (j.introduction ? `${i + 1}. ` : '') + s.titre, point: i + 1 }, ...paras(s.texte).map((t) => (t.startsWith('### ') ? { k: 's', texte: t.slice(4) } : t.startsWith('> ') ? { k: 'v', ref: t.slice(2) } : { k: 'p', texte: t }))]),
    ...(j.conclusion ? [{ k: 'h', texte: 'Pour conclure' }, ...paras(j.conclusion).map((t) => ({ k: 'p', texte: t }))] : []),
  ] : [{ k: 'p', texte: j.texte }];
  const corps = items.map((x) => (x.k === 'v' ? { reference: x.ref } : { texte: x.k === 'h' || x.k === 's' ? x.texte + '.' : x.texte }));
  const plus = [
    ...(j.retenir?.length ? [{ texte: 'À retenir.' }, ...j.retenir.map((t) => ({ texte: t }))] : []),
    ...(j.memoriser ? [{ texte: 'Verset à apprendre par cœur.' }, { reference: j.memoriser }] : []),
    ...(j.pratique ? [{ texte: (cfg.unite === 'Jour' ? 'À vivre aujourd\'hui. ' : 'À vivre cette semaine. ') + j.pratique }] : []),
  ];
  const blocs = [{ texte: `${cfg.unite} ${n}. ${j.titre}.` }, ...corps, ...plus, ...j.versets.map((r) => ({ reference: r })), { texte: 'Pour réfléchir. ' + j.question },
    ...(j.priere ? [{ texte: (j.decision ? 'Prière pour recevoir Jésus. ' : 'Prière. ') + j.priere }] : [])];
  const iPlus = 1 + corps.length, iV = iPlus + plus.length, iQ = iV + j.versets.length, iP = iQ + 1;
  const terminer = () => { terminerJour(n, cfg.cle); notifier(place ? 'Bravo, enseignement terminé !' : `Bravo, ${cfg.unite.toLowerCase()} ${n} terminé${cfg.unite === 'Leçon' ? 'e' : ''} !`); };
  // Une leçon rangée dans un niveau (Fondations) : la suite est celle du niveau, pas celle de l'ancien parcours.
  const place = placeDans(cfg.cle === 'dj' ? 'dj' : 'nc', n), apres = place?.suite[place.i + 1];
  const suivante = place ? null : cfg.liste().find((x) => x.jour === n + 1);
  const nbPoints = items.filter((x) => x.point).length;
  const lecteur = (
    <LecteurConcentre id={vid} titre={j.titre} blocs={blocs} depart={lecture || {}} nbParties={nbPoints} fermer={() => setLecture(null)}
      priere={j.sujets?.length ? { ouvrir: () => { if (!fait) terminer(); setLecture(null); setPriereOuverte(true); } } : undefined}
      finir={() => { if (!fait) terminer(); setLecture(null); setTimeout(() => document.getElementById('apres-lecture')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80); }}
      libelleFin={fait ? 'Fermer la lecture' : `J'ai terminé ${cfg.unite === 'Jour' && !place ? 'ce jour' : 'cet enseignement'}`}>
      <h1 class="lecteur__grand-titre" {...va(0)}>{j.titre}</h1>
      {j.objectifs?.length > 0 && <section class="lecteur__objectifs"><h3>{cfg.unite === 'Jour' ? "Aujourd'hui, tu vas découvrir" : 'Dans cet enseignement'}</h3><ul class="objectifs">{j.objectifs.map((o) => <li><Icone nom="verifie" taille={16} /><span>{o}</span></li>)}</ul></section>}
      {items.map((x, k) => x.k === 'h' ? <h3 id={x.point ? 'point-' + x.point : undefined} data-partie={x.point || undefined} class="ens-point lecon-point" {...va(1 + k)}>{x.texte}</h3>
        : x.k === 's' ? <h4 class="section-ens__sous lecon-sous" {...va(1 + k)}>{x.texte}</h4>
        : x.k === 'v' ? <div {...va(1 + k)}><CarteCitation reference={x.ref} /></div>
        : <p class="section-ens__texte" {...va(1 + k)}><TexteRefs texte={x.texte} /></p>)}
      {j.retenir?.length > 0 && <section class="carte bloc a-retenir" {...va(iPlus)}><h3><span class="ligne__icone"><Icone nom="ampoule" /></span> À retenir</h3><ul>{j.retenir.map((t) => <li><TexteRefs texte={t} /></li>)}</ul></section>}
      {j.memoriser && <><h2 class="titre-section">Verset à apprendre par cœur</h2><div {...va(iPlus + (j.retenir?.length ? j.retenir.length + 1 : 0))}><CarteCitation reference={j.memoriser} /></div></>}
      {j.versets.length > 0 && <><h2 class="titre-section">À lire dans la Bible</h2><div class="liste">{j.versets.map((r, k) => <div {...va(iV + k)}><CarteCitation reference={r} /></div>)}</div></>}
      <section class="carte bloc" style="margin-top:12px" {...va(iQ)}><h3><span class="ligne__icone"><Icone nom="cible" /></span> Pour réfléchir</h3><p>{j.question}</p></section>
      {j.priere && (
        <section class={'carte bloc priere-modele' + (j.decision ? ' priere-decision' : '')} {...va(iP)}>
          <h3><span class="ligne__icone"><Icone nom="priere" /></span> {j.decision ? 'Prière pour recevoir Jésus' : 'Prière'}</h3>
          {j.decision && <p class="ligne__desc">Si tu le désires de tout ton cœur, dis cette prière à Dieu, avec tes propres mots si tu préfères.</p>}
          <p><em>{j.priere}</em></p>
        </section>
      )}
    </LecteurConcentre>
  );
  const r = repriseLecture(vid);
  return (
    <div class="page enseignement-ecrit">
      <div class="en-hero"><img src={j.image} alt="" />
        <div class="en-hero__texte">
          <span class="en-chip">{place ? `${place.niveau.nom} · enseignement ${place.suite[place.i].num} sur ${place.suite.length}` : `${cfg.unite} ${n} sur ${total}`}</span>
          <h1>{j.titre}</h1>
          {j.objectifs?.length > 0 && <p>{j.objectifs[0]}</p>}
        </div>
        <div class="en-lecteur">
          <button class="en-play" onClick={() => setPile(true)} aria-label={r ? 'Continuer la lecture' : fait ? 'Relire' : 'Lire'}><Icone nom={r ? 'rejouer' : 'lecture'} taille={26} /></button>
          <div class="en-barre"><span style={{ width: (fait ? 100 : r?.partie ? Math.min(100, (r.partie / Math.max(1, nbPoints)) * 100) : 0) + '%' }} /></div>
          <span class="en-temps">{fait ? 'Terminé' : r?.partie >= 2 ? `Reprendre (${r.partie}/${nbPoints})` : r ? 'Reprendre la lecture' : 'Lire ou écouter'}</span>
        </div>
      </div>
      {!fait && j.objectifs?.length > 0 && <section class="carte bloc" style="margin-top:12px"><h3>{cfg.unite === 'Jour' && !place ? "Aujourd'hui, tu vas découvrir" : 'Dans cet enseignement'}</h3><ul class="objectifs">{j.objectifs.map((x) => <li><Icone nom="verifie" taille={16} /><span>{x}</span></li>)}</ul></section>}
      {j.exemple && <p style="margin:8px 4px 0"><span class="etiquette-exemple">EXEMPLE</span> Contenu de démonstration.</p>}
      {piste && <div class="bloc__audio"><BoutonLecture piste={piste} taille={44} /><span class="ligne__corps"><span class="ligne__titre">Écouter</span></span></div>}
      {!fait && <AvantLecture questions={j.quiz?.length} retour={place
        ? <button class="avant-lecture__retour" onClick={() => retourVers('grandir/niveau/' + place.niveau.id)}>Revenir à {place.niveau.nom}</button>
        : <button class="avant-lecture__retour" onClick={() => retourVers('grandir/' + id)}>Revenir à la liste des {cfg.unite === 'Leçon' ? 'leçons' : 'jours'}</button>} />}
      {fait && <div id="apres-lecture">
        {j.quiz?.length > 0 && <Questions e={{ id: j.id, questions: j.quiz }} />}
        {j.pratique && <section class="carte bloc" style="margin-top:12px"><h3><span class="ligne__icone"><Icone nom="cible" /></span> {cfg.unite === 'Jour' ? 'À vivre aujourd\'hui' : 'À vivre cette semaine'}</h3><p><TexteRefs texte={j.pratique} /></p></section>}
        {j.partage && <section class="carte bloc" style="margin-top:12px"><h3><span class="ligne__icone"><Icone nom="coeur" /></span> Parles-en</h3><p>{j.partage}</p></section>}
        {j.decision && (decision
          ? <p class="hors-ligne-ok" style="justify-content:center;margin-top:12px"><Icone nom="verifie" taille={18} /> Tu as donné ta vie à Jésus le {new Date(decision).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}. Bienvenue dans la famille de Dieu !</p>
          : <button class="bouton bouton--plein" style="width:100%;margin-top:12px" onClick={() => { noterDecision('parcours'); notifier('Bienvenue dans la famille de Dieu !'); }}>
              <Icone nom="coeur" taille={18} /> J'ai donné ma vie à Jésus</button>)}
        <section class="carte bloc suite-ens">
          {fait ? <p class="hors-ligne-ok" style="justify-content:center;margin:0 0 10px"><Icone nom="verifie" taille={18} /> {place || cfg.unite === 'Leçon' ? 'Enseignement terminé' : 'Jour terminé'}</p>
            : <button class="bouton bouton--or" style="width:100%;margin-bottom:8px" onClick={terminer}><Icone nom="verifie" taille={18} /> J'ai terminé {cfg.unite === 'Leçon' ? 'cet enseignement' : 'ce jour'}</button>}
          {suivante && (fait
            ? <div class="felicitation"><b>Bravo, tu avances !</b><span>{cfg.unite === 'Leçon' ? 'Prochaine leçon' : 'Prochain jour'} : {suivante.titre}</span>
                <button class="bouton bouton--or" style="width:100%" onClick={() => aller(`grandir/${id}/${n + 1}`)}>Continuer : {cfg.unite.toLowerCase()} {n + 1} <Icone nom="chevron" taille={18} /></button></div>
            : <button class="bouton bouton--contour" style="width:100%" onClick={() => { terminer(); aller(`grandir/${id}/${n + 1}`); }}>{cfg.unite} suivant{cfg.unite === 'Leçon' ? 'e' : ''} : {suivante.titre} <Icone nom="chevron" taille={18} /></button>)}
          {fait && suivante && <RappelParcours id={id} />}
          {apres && <a class={fait ? 'mq-bouton' : 'bouton bouton--contour'} style="width:100%;height:auto;min-height:56px;padding:12px 18px;line-height:1.25;white-space:normal;text-align:center" href={lienDe(apres)} onClick={() => { if (!fait) terminerJour(n, cfg.cle); }}>Enseignement suivant : {apres.titre} <Icone nom="chevron" taille={18} /></a>}
          {!place && !suivante && cfg.suite && fait && <a class="bouton bouton--or" style="width:100%" href={'#/' + cfg.suite.lien}>{cfg.suite.texte}</a>}
          {place
            ? <button class="bouton bouton--contour" style="width:100%;margin-top:10px" onClick={() => retourVers('grandir/niveau/' + place.niveau.id)}>Revenir à {place.niveau.nom}</button>
            : <button class="bouton bouton--contour" style="width:100%;margin-top:10px" onClick={() => retourVers('grandir/' + id)}>Revenir à la liste des {cfg.unite === 'Leçon' ? 'leçons' : 'jours'}</button>}
        </section>
      </div>}
      {j.inspiration && <p class="source-mention">{j.inspiration}</p>}
      {pile && <PileCartes etiquette={'Avant de lire : ' + j.titre} fermer={() => setPile(false)} libelleFin="Commencer la lecture"
        terminer={() => { setPile(false); setLecture({ partie: 0, voix: voixChoisie, depuisDebut: true }); }}
        cartes={cartesAvantLecture({ id: vid, titre: j.titre, icone: 'grandir', voixChoisie, choisirVoix: setVoixChoisie, ouvrir: (d) => { setPile(false); setLecture(d); },
          texte: j.objectifs?.length ? (cfg.unite === 'Jour' ? "Aujourd'hui : " : 'Tu vas apprendre : ') + listeObjectifs(j.objectifs) + '.' : `${cfg.unite} ${n}. Lis tranquillement, ou laisse la voix du téléphone te lire le texte.` })} />}
      {priereOuverte && j.sujets?.length > 0 && <PrierPlein id={'parcours-' + vid} titre={'Prière : ' + j.titre} sujets={j.sujets} appel="La leçon est terminée. Maintenant, prie : un sujet à la fois, sur tout l'écran." fermer={() => setPriereOuverte(false)} retour="Revenir à la leçon" />}
      {lecture && lecteur}
    </div>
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

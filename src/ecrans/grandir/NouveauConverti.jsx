import { Icone, Embleme } from '../../composants/Icone.jsx';
import { ChampHeure } from '../../composants/ChampHeure.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { BoutonLecture } from '../../composants/Audio.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { nomAuteur, NOUVEAU_CONVERTI, DECOUVRIR_JESUS, AUDIOS, JOURS_PARCOURS, placeDans } from '../../donnees/contenu.js';
import { parcours, terminerJour, noterDecision } from '../../donnees/priere.js';
import { Attente, premierePhrase } from './EnseignementEcrit.jsx';
import { FicheEns } from './FicheEns.jsx';
import { atelier, avecPoint } from './pagesEns.jsx';
import { partager } from '../../outils/partage.js';
import { useSignal } from '../../outils/signal.js';
import { remplacer } from '../../outils/routeur.js';
import { profil } from '../../donnees/profil.js';
import { rythme, chargerRythme, rappelParcours, aRappelParcours } from '../../donnees/rythme.js';
import { useEffect, useState } from 'preact/hooks';
import { compter } from '../../donnees/mesure.js';
import { chapitresAppel } from '../../composants/DonnerSaVie.jsx';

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
    await rappelParcours(id, cfg.titre + (cfg.unite === 'Jour' ? ' : mon jour' : ' : mon enseignement'), heure);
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
    return { lien: `#/grandir/${id}/${prochain}`, image: cfg.image, tag: `${cfg.unite} ${prochain} sur ${total}`, titre: j ? j.titre : cfg.titre, desc: `${cfg.titre} · ton ${cfg.unite.toLowerCase()} t'attend` };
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
  'decouvrir-jesus': { cle: 'dj', liste: () => DECOUVRIR_JESUS, total: () => DECOUVRIR_JESUS.length, unite: 'Enseignement',
    titre: 'Découvrir Jésus', sousTitre: 'Qui est Dieu, qui est Jésus, et comment lui donner ta vie ? 10 enseignements solides pour poser les fondations, à ton rythme.',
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

// Les pages d'un jour ou d'un enseignement de Découvrir Jésus : l'introduction, les points, à retenir, la Bible, la prière, l'invitation, les questions, la décision.
const paras = (t) => (Array.isArray(t) ? t : [t]).filter(Boolean);
const composer = (j, cfg, decision) => (va, { Decision, questions }) => {
  const a = atelier(va), nb = j.sections?.length || 0, jour = cfg.unite === 'Jour';
  a.chapitre({ etape: 'Pour commencer', titre: 'Pour commencer', dit: `${avecPoint(j.titre)}\n${nomAuteur(j.auteur)}.`, items: [a.libre(<p class="ens-page__auteur">{nomAuteur(j.auteur)}</p>, 4), ...paras(j.sections ? j.introduction : j.texte).map(a.texte)] });
  if (j.objectifs?.length) a.chapitre({ etape: 'Ce que tu vas découvrir', titre: jour ? "Aujourd'hui, tu vas découvrir" : 'Ce que tu vas découvrir', items: [{ mots: 60, v: () => <ul class="objectifs" {...a.lire({ texte: j.objectifs.join('\n') })}>{j.objectifs.map((o) => <li><Icone nom="verifie" taille={18} /><span>{o}</span></li>)}</ul> }] });
  (j.sections || []).forEach((s, i) => a.chapitre({ partie: i + 1, sur: `Point ${i + 1} sur ${nb}`, titre: s.titre, dit: `Point ${i + 1}. ${avecPoint(s.titre)}`,
    items: paras(s.texte).map((t) => (t.startsWith('### ') ? a.sous(t.slice(4)) : t.startsWith('> ') ? a.verset(t.slice(2)) : a.texte(t))) }));
  if (j.conclusion) a.chapitre({ etape: 'Pour conclure', titre: 'Pour conclure', items: paras(j.conclusion).map(a.texte) });
  if (j.retenir?.length) a.chapitre({ etape: 'À retenir', titre: 'À retenir', items: j.retenir.map((t) => ({ mots: t.split(' ').length + 3, v: () => <p class="ens-page__retenir" {...a.lire({ texte: t })}><Icone nom="verifie" taille={20} trait={2.6} /><span><TexteRefs texte={t} /></span></p> })) });
  if (j.memoriser) a.chapitre({ etape: 'À retenir', titre: 'Un verset à apprendre par cœur', items: [a.verset(j.memoriser)] });
  if (j.versets.length) a.chapitre({ etape: 'À lire dans la Bible', titre: 'À lire dans la Bible', items: j.versets.map(a.verset) });
  a.chapitre({ etape: 'Pour réfléchir', titre: 'Pour réfléchir', items: [a.texte(j.question)] });
  if (j.priere) a.chapitre({ etape: 'Prier', titre: j.decision ? 'Prière pour recevoir Jésus' : 'Prière', items: [j.decision && a.texte('Si tu le désires de tout ton cœur, dis cette prière à Dieu, avec tes propres mots si tu préfères.'), a.texte(j.priere)] });
  chapitresAppel(a, { ...j, id: j.vid });
  questions.forEach((q, i) => a.chapitre({ etape: 'As-tu bien compris ?', titre: 'As-tu bien compris ?', muet: true, items: [a.libre(<><p class="ens-page__sur">Question {i + 1} sur {questions.length}</p>{q}</>)] }));
  if (j.pratique) a.chapitre({ etape: 'Ma décision', titre: jour ? "À vivre aujourd'hui" : 'À vivre cette semaine', items: [a.texte(j.pratique), a.libre(<Decision />, 10)] });
  if (j.partage) a.chapitre({ etape: 'Parles-en', titre: 'Parles-en', items: [a.texte(j.partage)] });
  if (j.decision) a.chapitre({ etape: 'Ma vie à Jésus', titre: 'Ta vie à Jésus', muet: true, items: [a.libre(decision
    ? <p class="section-ens__texte">Tu as donné ta vie à Jésus le {new Date(decision).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}. Bienvenue dans la famille de Dieu !</p>
    : <button type="button" class="ens-page__prier" onClick={() => { noterDecision('parcours'); notifier('Bienvenue dans la famille de Dieu !'); }}><Icone nom="coeur" taille={22} /> J'ai donné ma vie à Jésus</button>)] });
  return a;
};

function Etape({ cfg, id, n, faits, decision, ecouter, reprendre }) {
  const j = cfg.liste().find((x) => x.jour === n), vid = `${id}-${n}`;
  if (!j) return <Attente>Cet enseignement est en préparation.</Attente>;
  const type = cfg.cle === 'dj' ? 'dj' : 'nc', fait = faits.includes(n), piste = AUDIOS[j.id], place = placeDans(type, n);
  const mots = JSON.stringify([j.introduction, j.sections, j.conclusion, j.retenir, j.priere, j.texte]).split(/\s+/).length;
  // Un jour qui n'est pas rangé dans un niveau : la suite est le jour d'après.
  const suivante = !place && cfg.liste().find((x) => x.jour === n + 1);
  const d = {
    id: vid, x: { type, n }, titre: j.titre, image: j.image, phrase: premierePhrase(j.resume || paras(j.introduction || j.texte)[0]), resume: '', minutes: Math.max(3, Math.round(mots / 136)), nb: j.sections?.length || 1,
    ou: `${cfg.titre}, ${cfg.unite === 'Jour' ? 'jour ' + n : n + ' sur ' + cfg.total()}`, mention: nomAuteur(j.auteur), auteur: nomAuteur(j.auteur), embleme: true, verset: j.memoriser || j.versets[0], versets: [j.memoriser, ...j.versets], objectifs: j.objectifs,
    points: (j.sections || []).map((s) => s.titre), decision: j.pratique, questions: j.quiz, sujets: j.sujets, lu: fait, noterFin: () => { if (!fait) terminerJour(n, cfg.cle); },
    partager: () => partager({ titre: j.titre, texte: `${j.titre}\n${j.objectifs?.[0] || ''}`, chemin: `grandir/${id}/${n}` }),
    suite: suivante ? { t: 'Enseignement suivant', lien: `#/grandir/${id}/${n + 1}`, titre: suivante.titre } : undefined,
    ressources: piste ? <div class="bloc__audio"><BoutonLecture piste={piste} taille={44} /><span class="ligne__corps"><span class="ligne__titre">Écouter</span></span></div> : null,
    sources: <>{fait && suivante && <RappelParcours id={id} />}{j.inspiration && <p class="source-mention">{j.inspiration}</p>}</>,
  };
  return <FicheEns key={vid} d={d} composer={composer({ ...j, vid }, cfg, decision)} ecouter={ecouter} reprendre={reprendre} />;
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

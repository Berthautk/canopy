import { jourTexte } from '../../outils/jour.js';
import { useState, useEffect } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { CarteCitation } from '../../composants/Verset.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { VEILLES, GUIDE_PHASES, CYCLE_VEILLES, ADORATION } from '../../donnees/contenu.js';
import { veilleDuJour, nombreDeSujets, semaineEnCours, TAILLES, jourDuCycle, serieEnCours, meilleureSerie, phraseDeSerie } from '../../donnees/veilles.js';
import { lireEnCours, ecrireEnCours, effacerEnCours } from '../../donnees/veilleEnCours.js';
import { noterPriere, aiPrie } from '../../donnees/priere.js';
import { useSignal, useMemoire } from '../../outils/signal.js';
import { coucherDuJour } from '../../donnees/coucher.js';
import { avancer, terminer } from '../../donnees/activites.js';
import { useGardeSortie } from '../../composants/SortieAvantFin.jsx';
import { Accordeon } from '../../composants/Accordeon.jsx';
import { PrierPlein } from './PrierPlein.jsx';
import { voixChoisie } from './PriereDuJour.jsx';
import { Couverture } from '../../composants/Lecteur.jsx';
import { lireProgres } from '../../composants/PileCartes.jsx';
import { BarreEcoute, useVoixActive } from '../../composants/Ecouter.jsx';
import { priantsDuJour, chargerPriants, phrasePriants } from '../../donnees/ensemble.js';
import { notesVeilles, noteDuJour, ecrireNote, dernieresNotes, supprimerNote } from '../../donnees/notesVeilles.js';

// Liste de sujets à cocher (« appuie sur chaque point après l'avoir prié »).
export function SujetsACocher({ sujets, cle, numerote, voixId, debut = 0, faits: faitsExt, setFaits: setFaitsExt }) {
  // Mode contrôlé : la veille garde elle-même les coches (pour cocher toute seule en avançant).
  const [faitsLocal, setFaitsLocal] = useMemoire('sujets-' + (cle || voixId || '') + '-' + debut + '-' + (sujets[0]?.texte || '').slice(0, 24), {});
  const faits = faitsExt ?? faitsLocal, setFaits = setFaitsExt ?? setFaitsLocal;
  const va = useVoixActive(voixId);
  const tous = sujets.length && sujets.every((_, i) => faits[i]);
  return (
    <>
      <ol class={'sujets' + (numerote ? ' sujets--numerotes' : '')}>
        {sujets.map((s, i) => (
          <li class={'carte sujet-priere' + (faits[i] ? ' sujet-priere--fait' : '')} {...(voixId ? va(debut + i) : {})}>
            <button class="sujet-priere__case" aria-pressed={!!faits[i]} aria-label={faits[i] ? 'Prié' : 'Marquer comme prié'}
              onClick={() => setFaits({ ...faits, [i]: !faits[i] })}>{faits[i] ? <Icone nom="verifie" taille={16} /> : numerote ? i + 1 : ''}</button>
            <div class="sujet-priere__corps">
              {s.titre && <h4>{s.titre}</h4>}
              <p><TexteRefs texte={s.texte} /></p>
            </div>
          </li>
        ))}
      </ol>
      {sujets.length > 1 && <button class="lien" style="display:block;margin:6px auto 0" onClick={() => setFaits(tous ? {} : Object.fromEntries(sujets.map((_, i) => [i, true])))}>
        {tous ? 'Tout décocher' : 'Tout marquer comme prié'}</button>}
    </>
  );
}

export function GuidePhase({ num }) {
  const g = GUIDE_PHASES?.phases?.['p' + num] || (num === 'proc' ? GUIDE_PHASES?.phases?.proc : null);
  if (!g) return null;
  return <p class="guide-phase"><Icone nom="ampoule" taille={18} /><span><b>{g.titre}</b> <TexteRefs texte={g.texte} /></span></p>;
}

// ============ Ce qui sert à PRIER : l'intérieur d'une veille ============
// Dès qu'on ouvre une veille, on veut prier : rien d'autre ne doit gêner (ni statistiques, ni panneaux).

const lireTaille = () => { try { return localStorage.getItem('yeshaya:veille-taille') || 'normal'; } catch { return 'normal'; } };
// Chaque veille a son humeur : on sent l'heure avant même de lire.
const HUMEURS = {
  'veille-aube': { mot: 'Recevoir le jour', icone: 'soleil' },
  'veille-midi': { mot: 'Tenir bon', icone: 'soleil' },
  'veille-soir': { mot: 'Déposer la journée', icone: 'lune' },
};

// À la fin de la veille : on note ce que Dieu a dit, tant que c'est frais.
const QUESTION = {
  'veille-aube': { titre: "Ce que Dieu m'a dit ce matin", aide: 'Un mot, une pensée, un verset, un rêve. Écris vite, comme ça vient.' },
  'veille-midi': { titre: 'Ce que Dieu me montre en ce moment', aide: "Ce qui me pèse, ce qu'il me dit, ce que je dois changer cet après-midi." },
  'veille-soir': { titre: "Ce que Dieu a fait aujourd'hui", aide: 'Une protection, une provision, une réponse. Même une petite chose.' },
};
function NoteDeFin({ id }) {
  const notes = useSignal(notesVeilles), q = QUESTION[id] || QUESTION['veille-aube'];
  return (
    <section class="carte bloc mes-notes">
      <h3><span class="ligne__icone"><Icone nom="note" /></span> {q.titre}</h3>
      <p class="ligne__desc">{q.aide} Facultatif.</p>
      <textarea class="champ champ--zone" rows={4} value={noteDuJour(id, notes)} maxLength={2000} placeholder="Écris ici…" aria-label={q.titre} onInput={(e) => ecrireNote(id, e.currentTarget.value)} />
    </section>
  );
}

// Moment de prière guidé (veille de l'Aube, de Midi ou du Soir), phase par phase selon le Notre Père.
// La page dit l'essentiel et propose un seul bouton. Les choix viennent ensuite, une carte à la fois,
// puis la prière seule, un sujet à la fois, sur tout l'écran.
export function Veille({ id, guide }) {
  const v0 = VEILLES.find((x) => x.id === 'veille-' + id) || VEILLES[0];
  const [taille, setTaille] = useState(lireTaille);
  const choisir = (x) => { setTaille(x); try { localStorage.setItem('yeshaya:veille-taille', x); } catch { /* stockage indisponible */ } };
  const v = veilleDuJour(v0, CYCLE_VEILLES, new Date(), taille, ADORATION);
  const etapes = [...v.phases, { num: 'proc', titre: 'Proclamations', texte: 'Termine en déclarant à voix haute ces paroles de foi.', sujets: v.proclamations }];
  // La progression se range par veille, par taille et par jour : un nouveau jour repart du début.
  const jour = jourTexte();
  const cleJour = `${v.id}-${taille}-${jour}`;
  const [ouvert, setOuvert] = useState(guide ? { avecVoix: true } : null);
  const [enCours, setEnCours] = useState(-1);
  const [faite, setFaite] = useMemoire('faite-' + cleJour, false);
  const cleActivite = 'veille-' + cleJour;

  // Toutes les étapes à la suite : chaque sujet garde le nom de son étape et l'aide de l'étape.
  const aideDe = (e) => [e.texte, GUIDE_PHASES?.phases?.[e.num === 'proc' ? 'proc' : 'p' + e.num]?.texte].filter(Boolean).join('\n\n');
  const sujets = etapes.flatMap((e, k) => e.sujets.map((x) => ({
    ...x, etape: k,
    phase: e.num === 'proc' ? 'Proclamations' : `Étape ${e.num} · ${e.titre}`,
    phaseTexte: e.theme ? "Aujourd'hui : " + e.theme : e.sous_titre || null,
    aide: aideDe(e) || null,
  })));
  const etapeDe = (i) => (sujets[Math.min(i, sujets.length - 1)]?.etape ?? 0);

  useGardeSortie(() => (ouvert && enCours >= 0 && !faite ? { cle: cleActivite, type: 'veille', titre: v0.titre, libelle: `étape ${etapeDe(enCours) + 1} sur ${etapes.length}`, lien: '#/priere/veille/' + id } : null));
  const progres = (i) => {
    setEnCours(i);
    const k = etapeDe(i);
    avancer({ cle: cleActivite, type: 'veille', titre: v0.titre, lien: '#/priere/veille/' + id, fraction: (i + 1) / sujets.length, libelle: `étape ${k + 1} sur ${etapes.length}` });
    // On garde la trace d'une veille commencée, pour inviter à la reprendre depuis la rubrique Prière.
    ecrireEnCours({ id: v0.id, titre: v0.titre, taille, etape: k + 1, total: etapes.length, lien: '#/priere/veille/' + id });
  };
  const fin = () => {
    noterPriere(v.id); effacerEnCours(); terminer(cleActivite); setFaite(true);
    const s = serieEnCours(aiPrie.valeur);
    notifier(s.serie > 1 ? `Amen ! ${s.serie} jours de suite : continue.` : 'Amen ! Que Dieu exauce ta prière.');
  };
  const j = CYCLE_VEILLES.find((x) => x.numero === jourDuCycle());
  // Le temps annoncé est le temps réel : il se partage entre les sujets.
  const rythme = Math.max(20, Math.round((TAILLES.find((x) => x.id === taille).minutes * 60) / sujets.length));
  const p0 = lireProgres('priere:' + cleJour), reprise = p0 && p0.i > 0 && p0.i < sujets.length ? p0 : null;
  const lancer = (depart) => setOuvert({ depart, avecVoix: voixChoisie() });

  return (
    <div class={'page veille veille--' + id}>
      <Couverture image={v.image} haut={`${v.heures} · ${HUMEURS[v.id]?.mot}`} titre={v.titre} sous={v.jourCycle ? 'Aujourd\'hui : ' + v.jourCycle.priere : v.theme}
        principal={{ t: reprise ? 'Continuer' : faite ? 'Prier encore' : 'Commencer', faire: () => lancer(reprise?.i || 0) }}
        petit={reprise && { t: 'Recommencer au début', faire: () => lancer(0) }}>
        <div class="couv__choix" role="radiogroup" aria-label="Combien de temps as-tu ?">
          {TAILLES.map((x) => <button type="button" role="radio" aria-checked={taille === x.id} onClick={() => choisir(x.id)}><b>{x.minutes} min</b><small>{x.nom}</small></button>)}
        </div>
        {reprise && <p class="couv__ou">Tu t'es arrêté au sujet {reprise.i + 1} sur {sujets.length}.</p>}
        {faite && !reprise && <p class="couv__ou"><Icone nom="verifie" taille={18} /> Tu as prié cette veille aujourd'hui</p>}
      </Couverture>
      <details class="couv-plus"><summary>Avant de prier</summary>
        <p><TexteRefs texte={v.introduction} /></p>
        {v.verset && <CarteCitation reference={v.verset} />}
        {id === 'soir' && <><h3>Avant de dormir : {coucherDuJour().titre}</h3><p><TexteRefs texte={`Lis lentement ${coucherDuJour().psaume.replace('Ps ', 'Psaume ')}.`} /></p>{coucherDuJour().sujets.map((x) => <p><i>{x}</i></p>)}</>}
      </details>

      {ouvert && <PrierPlein id={v.id} cle={cleJour} titre={v0.titre} sujets={sujets} rythme={rythme} avecVoix={ouvert.avecVoix} depart={ouvert.depart || 0}
        appel={`${v.theme}. ${etapes.length} étapes, dans l'ordre du Notre Père. Un seul sujet s'affiche à la fois : lis-le, puis prie avec tes mots.`}
        surProgres={progres} surFin={fin} retour="Revenir à la veille" fermer={() => setOuvert(null)}
        finExtra={<div class="prier-plein__note"><NoteDeFin id={v.id} /></div>}
        partage={j ? { titre: v0.titre, chemin: 'priere/veille/' + id, texte: `J'ai prié ${v0.titre} sur Yeshaya.` } : null} />}
    </div>
  );
}

// ============ Ce qui sert à SUIVRE sa vie de prière : réservé à la rubrique Prière (en bas) ============

// La série de jours de suite : la raison de revenir demain.
export function SerieDeVeilles({ aiPrie: priees, id }) {
  const s = serieEnCours(priees), total = Object.values(priees).flat().length;
  const cetteVeille = id ? (priees[id] || []).length : 0, meilleure = meilleureSerie(priees);
  return (
    <section class={'serie-veilles' + (s.enDanger ? ' serie-veilles--danger' : '') + (s.serie >= 2 ? ' serie-veilles--vive' : '')} aria-label="Ma régularité">
      <span class="serie-veilles__flamme" aria-hidden="true"><Icone nom="flamme" taille={26} /><b>{s.serie}</b></span>
      <span class="serie-veilles__corps">
        <b>{s.serie > 0 ? `${s.serie} jour${s.serie > 1 ? 's' : ''} de suite` : 'Pas encore de série'}</b>
        <span>{phraseDeSerie(s, total)}</span>
        {total > 0 && <small>{id ? `Cette prière : ${cetteVeille} fois · ` : ''}Toutes les prières : {total} fois · Meilleure série : {meilleure} jour{meilleure > 1 ? 's' : ''}</small>}
      </span>
    </section>
  );
}

const JOURS_COURTS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
// Les sept jours de la semaine, avec ceux où l'on a prié.
export function SemaineDePriere({ aiPrie: priees }) {
  const semaine = semaineEnCours(priees);
  return (
    <ol class="semaine-priere" aria-label="La semaine">
      {semaine.map((s, i) => (
        <li class={(s.aujourdhui ? 'est-aujourdhui ' : '') + (s.prie ? 'est-prie ' : '') + (s.futur ? 'est-futur' : '')} aria-current={s.aujourdhui ? 'date' : undefined}>
          <span>{JOURS_COURTS[i]}</span><i aria-hidden="true">{s.prie ? <Icone nom="verifie" taille={12} /> : ''}</i>
        </li>))}
    </ol>
  );
}

// « Tu n'es pas seul » : combien de personnes ont prié chaque veille aujourd'hui (rien ne s'affiche hors ligne).
export function PrierEnsemble({ id }) {
  const d = useSignal(priantsDuJour);
  useEffect(() => { chargerPriants(); }, []);
  const phrase = phrasePriants(d, id.replace('veille-', ''));
  if (!phrase) return null;
  return <p class="prier-ensemble"><Icone nom="groupe" taille={18} /><span>{phrase}<small>Total des personnes qui partagent des statistiques anonymes : le vrai nombre est plus élevé.</small></span></p>;
}

const nomVeille = { 'veille-aube': "l'Aube", 'veille-midi': 'Midi', 'veille-soir': 'le Soir' };
// Les dernières notes écrites à la fin des veilles.
export function MesDernieresNotes() {
  const notes = useSignal(notesVeilles), l = dernieresNotes(notes);
  if (!l.length) return null;
  const ajd = new Date(), cleAjd = `${ajd.getFullYear()}-${String(ajd.getMonth() + 1).padStart(2, '0')}-${String(ajd.getDate()).padStart(2, '0')}`;
  return (
    <section class="carte bloc mes-notes">
      <h3><span class="ligne__icone"><Icone nom="note" /></span> Ce que Dieu m'a dit</h3>
      <ul class="mes-notes__liste">
        {l.map((x) => (
          <li>
            <span class="mes-notes__date">{x.date === cleAjd ? "Aujourd'hui" : new Date(x.date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} · {nomVeille[x.veille] || ''}</span>
            <p>{x.texte}</p>
            <button class="lien" onClick={() => { if (confirm('Supprimer cette note ?')) supprimerNote(x.date + '|' + x.veille); }}>Supprimer</button>
          </li>))}
      </ul>
    </section>
  );
}

// Chaque sujet est lu, puis la voix se tait un moment pour laisser prier (35 secondes par défaut).
export const TEMPS_SUJET = 35;
export const blocsSujets = (sujets, numerote) => sujets.map((s, i) => ({ texte: `${numerote ? (i + 1) + '. ' : ''}${s.titre ? s.titre + '\n' : ''}${s.texte}`, pause: TEMPS_SUJET }));

import { useState, useEffect } from 'preact/hooks';
import { Icone, Vignette } from '../../composants/Icone.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { PriereGuidee } from '../../composants/PriereGuidee.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { POUR_QUELQUUN, chargerProgramme } from '../../donnees/contenu.js';
import { pq, configurer, retirer, profilDe, commences, joursAvant, adapter, faitsDe, jourCourantPQ, etatJourPQ, terminerJourPQ, debutCycleBloque } from '../../donnees/pourQuelquun.js';
import { OUVERTURES, QUESTIONS, SITUATIONS, lienPQ } from '../../donnees/ouverturesPriere.js';
import { noterPriere } from '../../donnees/priere.js';
import { compter } from '../../donnees/mesure.js';
import { useSignal } from '../../outils/signal.js';

const I = POUR_QUELQUUN;
// « PARLER À DIEU : s'approcher » -> « Parler à Dieu : s'approcher »
const casse = (t) => t.replace(/\b[A-ZÀ-ÜÉÈÊÎÔÛ'][A-ZÀ-ÜÉÈÊÎÔÛ']+\b/g, (m) => (/^(DIEU|JÉSUS|CHRIST|ESPRIT)$/.test(m) ? m.charAt(0) + m.slice(1).toLowerCase() : m.toLowerCase())).replace(/ À /g, ' à ').replace(/^./, (x) => x.toUpperCase());
const etapeDe = (id) => I.etapes.find((e) => e.id === id);
const estCouple = (e) => e.id === 'couple-31';
const Hero = ({ o, titre, phrase, sur }) => (
  <div class="theme-hero pq-hero"><img src={`/assets/${o.image}.webp`} alt="" />
    <div class="theme-hero__texte">{sur && <span class="pastille pastille--or">{sur}</span>}<h2>{titre || o.titre}</h2><p class="pq-hero__phrase">{phrase || o.phrase}</p></div></div>);
const Alerte = ({ texte }) => texte ? <p class="pq-alerte"><Icone nom="info" taille={20} /><span>{texte}</span></p> : null;
// « Paul et Marie » pour un couple, sinon le prénom.
const qui = (e, c) => (e.couple && c.conjoint ? `${c.nom} et ${c.conjoint}` : c.nom);
const sujet = (c) => [c.lien, c.cause, c.detail].filter((x) => x && x !== 'Non').join(' · ');
const typeJour = (e, n) => (!['couple-31', 'vie-nouvelle'].includes(e.id) || n > 28 ? '' : n % 7 === 6 ? 'nuit' : n % 7 === 0 ? 'louange' : '');

function Bloc({ b, c }) {
  const x = adapter(b.x, c);
  if (b.t === 'h') return <h3 class="pq-sous">{x}</h3>;
  if (b.t === 'li') return <p class="pq-li">{x}</p>;
  if (b.t === 'cit') return <blockquote class="pq-cit"><TexteRefs texte={x} /></blockquote>;
  return <p class="pq-p"><TexteRefs texte={x} /></p>;
}

// La liste : ce qui est en cours, puis les situations. Chaque carte ouvre sa propre fiche.
const etatCourt = (e, c) => {
  const n = jourCourantPQ(e.id, e.duree, c), faits = faitsDe(e.id, c);
  if (!e.perpetuel && faits.length >= e.duree) return `${e.duree} jours terminés`;
  return debutCycleBloque(e.id, c) || etatJourPQ(e.id, n, c) === 'demain' ? `Prié aujourd'hui · jour ${n} demain` : `Jour ${n} sur ${e.duree}`;
};
const Carte = ({ id }) => { const e = etapeDe(id), o = OUVERTURES[id]; return <a class="pq-choix pq-carte-image" href={lienPQ(id)}><img src={`/assets/${o.image}.webp`} alt="" loading="lazy" /><b>{o.nom}</b><small>{e.duree} jours</small></a>; };
function Liste({ v }) {
  const enCours = commences(v).map(etapeDe).filter(Boolean);
  return (
    <div class="page">
      <Hero o={{ image: 'priere/priere-en-famille' }} titre="Prier pour un proche." phrase="Un jour à la fois, avec un texte et des mots pour prier." />
      {enCours.length > 0 && <><h2 class="titre-section">En cours</h2>
        <div class="liste">{enCours.map((e) => <a class="mq-ligne pj-programme" href={lienPQ(e.id)}><img class="pq-vignette" src={`/assets/${OUVERTURES[e.id].image}.webp`} alt="" /><span><b>{estCouple(e) ? 'Prier en couple' : qui(e, profilDe(e.id, v))}</b><small>{OUVERTURES[e.id].nom} · {etatCourt(e, v)}</small></span><Icone nom="chevron" taille={20} /></a>)}</div></>}
      <h2 class="titre-section">Que traverse cette personne ?</h2>
      <nav class="pq-cartes" aria-label="Les situations">{SITUATIONS.map((id) => <Carte id={id} />)}</nav>
      <h2 class="titre-section">Prier chaque jour, sans s'arrêter</h2>
      <div class="liste">{['couple-31', 'veille'].map((id) => <a class="mq-ligne" href={lienPQ(id)}><img class="pq-vignette" src={`/assets/${OUVERTURES[id].image}.webp`} alt="" loading="lazy" /><span><b>{OUVERTURES[id].nom}</b><small>{id === 'veille' ? 'Pour une personne : un jour, une prière' : 'Mari et femme : un jour, une prière'}</small></span><Icone nom="chevron" taille={20} /></a>)}</div>
      <p class="source-mention">{I.source}</p>
    </div>
  );
}

const Puces = ({ titre, options, valeur, choisir }) => <><p class="pq-question">{titre}</p><div class="chips" role="group" aria-label={titre}>{options.map((o) => <button type="button" class={'chip' + (valeur === o ? ' chip--actif' : '')} aria-pressed={valeur === o} onClick={() => choisir(valeur === o ? '' : o)}>{o}</button>)}</div></>;

// L'ouverture d'une fiche : sa photo, sa promesse, son avertissement et ses propres questions.
function Ouverture({ e, c, fini }) {
  const o = OUVERTURES[e.id], q = QUESTIONS[e.id];
  const [f, setF] = useState({ nom: '', sexe: q.sexe || q.choix ? '' : 'h', detail: '', conjoint: '', enfants: '', sansEnfant: false, lien: '', cause: '', date: '', ...c });
  const [autre, setAutre] = useState(false);
  const maj = (x) => setF({ ...f, ...x });
  const choix = q.choix?.[1].find(([t]) => t === f.lien);
  // « Un autre proche » ne dit pas s'il s'agit d'un homme ou d'une femme : on le demande alors, et seulement alors.
  const demandeSexe = q.sexe || (q.choix && !q.conjoint && choix && !choix[1] ? ['Un homme', 'Une femme'] : null);
  const pret = f.nom.trim() && f.sexe && (!estCouple(e) || f.conjoint.trim());
  const Nom = <><label class="pq-question" for="pq-nom">{q.nom}</label><input id="pq-nom" class="champ" value={f.nom} maxLength={40} placeholder={q.ex || 'Ex. : Paul'} onInput={(ev) => maj({ nom: ev.currentTarget.value })} /></>;
  const envoyer = (neuf) => {
    const net = Object.fromEntries(Object.entries(f).map(([k, x]) => [k, typeof x === 'string' ? x.trim() : x]));
    configurer(e.id, { ...net, situation: estCouple(e) ? '' : e.id === 'veille' ? (f.cause.startsWith('Oui') || (c && !f.cause && c.situation === 'maladie') ? 'maladie' : 'epreuve') : q.situation || 'epreuve' }, neuf);
    if (!c) compter('pour-quelqu-un', e.id);
    fini?.(); scrollTo(0, 0);
  };
  return (
    <div class="page">
      <Hero o={o} sur={e.perpetuel ? 'Chaque jour' : `${e.duree} jours`} />
      {!c && <ul class="pq-promesse">{o.promesse.map((x) => <li><Icone nom="verifie" taille={18} /><span>{x}</span></li>)}</ul>}
      <Alerte texte={o.alerte} />
      <section class="carte bloc pq-reglages">
        {q.choix && <Puces titre={q.choix[0]} options={q.choix[1].map(([t]) => t)} valeur={f.lien} choisir={(t) => maj({ lien: t, sexe: q.conjoint ? 'h' : q.choix[1].find(([x]) => x === t)?.[1] || '' })} />}
        {e.id !== 'veille' && q.causes && !q.choix && <Puces titre={q.causes[0]} options={q.causes[1]} valeur={f.cause} choisir={(t) => maj({ cause: t })} />}
        {q.date && <><label class="pq-question" for="pq-libre">{q.libre[0]}</label><input id="pq-libre" class="champ" value={f.detail} maxLength={80} placeholder={q.libre[1]} onInput={(ev) => maj({ detail: ev.currentTarget.value })} />
          <label class="pq-question" for="pq-date">{q.date}</label><input id="pq-date" type="date" class="champ" value={f.date} onInput={(ev) => maj({ date: ev.currentTarget.value })} /></>}
        {Nom}
        {demandeSexe && <div class="segments" style="margin-top:8px" role="group" aria-label="Homme ou femme">{demandeSexe.map((t, k) => <button type="button" aria-pressed={f.sexe === 'hf'[k]} onClick={() => maj({ sexe: 'hf'[k] })}>{t}</button>)}</div>}
        {q.conjoint && <><label class="pq-question" for="pq-conj">{q.conjoint}</label><input id="pq-conj" class="champ" value={f.conjoint} maxLength={40} placeholder="Ex. : Marie" onInput={(ev) => maj({ conjoint: ev.currentTarget.value })} /></>}
        {q.enfants && <><p class="pq-question">Avez-vous des enfants ?</p>
          <div class="segments" role="group" aria-label="Avez-vous des enfants ?"><button type="button" aria-pressed={!f.sansEnfant} onClick={() => maj({ sansEnfant: false })}>Oui</button><button type="button" aria-pressed={f.sansEnfant} onClick={() => maj({ sansEnfant: true })}>Pas pour l'instant</button></div>
          {!f.sansEnfant && <input id="pq-enfants" class="champ" style="margin-top:8px" aria-label="Prénoms de vos enfants" value={f.enfants} maxLength={120} placeholder="Leurs prénoms : Esther, David…" onInput={(ev) => maj({ enfants: ev.currentTarget.value })} />}</>}
        {(e.id === 'veille' || q.choix) && q.causes && <Puces titre={q.causes[0]} options={q.causes[1]} valeur={f.cause} choisir={(t) => maj({ cause: t })} />}
        {q.libre && !q.date && <><label class="pq-question" for="pq-libre">{q.libre[0]}</label><input id="pq-libre" class="champ" value={f.detail} maxLength={80} placeholder={q.libre[1]} onInput={(ev) => maj({ detail: ev.currentTarget.value })} /></>}
        <button class="bouton bouton--or" style="width:100%;margin-top:16px" disabled={!pret} onClick={() => envoyer(!c)}>{c ? 'Enregistrer' : q.bouton ? q.bouton() : `Commencer à prier${f.nom.trim() ? ' pour ' + f.nom.trim() : ''}`}</button>
        {c && !estCouple(e) && (autre
          ? <div class="pq-attente" style="margin-top:12px;display:grid"><span>Écris le nouveau prénom plus haut. Les jours déjà cochés pour {c.nom} seront effacés dans cette fiche.</span><button class="bouton bouton--contour" disabled={!pret} onClick={() => envoyer(true)}>Recommencer au jour 1</button></div>
          : <button class="lien" style="margin-top:12px" onClick={() => setAutre(true)}>C'est pour une autre personne</button>)}
        {c && <button class="lien" style="margin-top:12px" onClick={fini}>Annuler</button>}
        <p class="ligne__desc" style="margin-top:10px">Tout reste sur ce téléphone.</p>
      </section>
      {!c && ['jeune-21', 'epreuve-21'].includes(e.id) && <a class="mq-ligne pq-ligne-couple" href="#/priere/jeune"><Vignette image="f-jeune" /><span><b>Jeûner pendant ces jours ?</b><small>Ta santé d'abord, et comment jeûner</small></span><Icone nom="chevron" taille={20} /></a>}
      {!c && <details class="carte bloc pq-comment"><summary><Icone nom="info" taille={18} /> Comment ça marche ?</summary>{e.intro.map((b) => <Bloc b={{ ...b, x: b.x.replace(/\{[a-z_]+\}/g, 'cette personne') }} />)}</details>}
      {!c && !estCouple(e) && <a class="bouton bouton--contour" href="#/priere/pour-quelqu-un" style="width:100%;margin-top:10px">Voir les autres situations</a>}
    </div>
  );
}

// « Dans 5 jours », « demain », « c'est aujourd'hui » : seulement pour un examen daté.
function Echeance({ c, faits, duree }) {
  const r = joursAvant(c.date); if (r === null) return null;
  return <p class="pq-echeance"><Icone nom="calendrier" taille={18} /> {r < 0 ? 'L\'examen est passé. Remerciez Dieu, et continuez à lui confier le résultat.' : r === 0 ? 'C\'est aujourd\'hui. Que la paix de Dieu garde ton cœur.' : `${r === 1 ? 'C\'est demain' : `Dans ${r} jours`}.${r > 7 && !faits.length ? ` Le mieux est de commencer 7 jours avant.` : r < duree - faits.length ? ' Les jours s\'ouvrent plus vite, pour tout prier à temps.' : ''}`}</p>;
}

export function PourQuelquun({ id, jour }) {
  const v = useSignal(pq), [modif, setModif] = useState(false);
  useEffect(() => { setModif(false); }, [id]);
  const e = etapeDe(id === 'jour' ? v?.etape : id);
  if (!e) return <Liste v={v} />;
  const c = profilDe(e.id, v);
  if (!c || modif) return <Ouverture key={e.id + modif} e={e} c={c} fini={() => setModif(false)} />;
  if (jour) return <JourPQ n={+jour} c={c} e={e} v={v} />;
  return <Tableau e={e} c={c} v={v} modifier={() => { setModif(true); scrollTo(0, 0); }} />;
}

function Tableau({ e, c, v, modifier }) {
  const o = OUVERTURES[e.id], couple = estCouple(e), faits = faitsDe(e.id, v), n = jourCourantPQ(e.id, e.duree, v);
  const bloque = debutCycleBloque(e.id, v), et = bloque ? 'demain' : etatJourPQ(e.id, n, v), termine = !e.perpetuel && faits.length >= e.duree;
  const [arret, setArret] = useState(false), cycle = v.cycles?.[e.id] || 1, type = typeJour(e, n);
  // Les suites possibles, avec les mêmes prénoms. Une fiche déjà commencée pour quelqu'un d'autre n'est jamais écrasée.
  const suites = faits.length >= e.duree - 1 ? (e.id === 'jeune-21' ? ['vie-nouvelle', 'veille'] : e.suite ? [e.suite] : []).map(etapeDe) : [];
  const suivre = (x) => { if (!profilDe(x.id, v)) { configurer(x.id, { ...c, lien: '', cause: '' }); compter('pour-quelqu-un', x.id); } location.hash = lienPQ(x.id); };
  return (
    <div class="page">
      <Hero o={o} sur={couple ? 'Prier en couple' : o.nom} titre={couple || e.id === 'foyer-14' ? qui(e, c) : `Prier pour ${c.nom}`} phrase={couple ? 'Un jour, une prière, à deux.' : sujet(c) || o.phrase} />
      <section class="carte bloc pq-jour">
        <p class="ligne__desc" style="margin:0">{e.titre}{e.perpetuel && cycle > 1 ? ` · ${cycle}e mois` : ''}</p>
        <p class="pq-jour__n">Jour {n} <span>sur {e.duree}</span></p>
        <div class="progression"><span style={{ width: (faits.length / e.duree) * 100 + '%' }} /></div>
        <Echeance c={c} faits={faits} duree={e.duree} />
        {type && et === 'ouvert' && !termine && <p class="pq-echeance"><Icone nom={type === 'nuit' ? 'lune' : 'musique'} taille={18} /> {type === 'nuit' ? 'Aujourd\'hui : une nuit de prière à deux. La première heure suffit si vous travaillez demain.' : 'Aujourd\'hui : une soirée de louange, sans rien demander.'}</p>}
        {termine ? <p class="pq-attente" style="margin-top:10px"><Icone nom="verifie" taille={18} /> Les {e.duree} jours sont terminés. Chaque jour reste ouvert ci-dessous.</p>
          : et === 'demain'
          ? <p class="pq-attente" style="margin-top:10px"><Icone nom="cadenas" taille={18} /> {couple ? 'Vous avez prié' : 'Tu as prié'} aujourd'hui. Le jour {n} s'ouvrira demain, après minuit.</p>
          : <a class="bouton bouton--or" style="width:100%;margin-top:10px" href={lienPQ(e.id, n)}><Icone nom="lecture" taille={20} /> Prier le jour {n}</a>}
        {couple && et === 'ouvert' && <p class="ligne__desc" style="margin:10px 0 0">{n % 2 ? c.nom : c.conjoint} lit et conduit. {n % 2 ? c.conjoint : c.nom} bénit à la fin.</p>}
      </section>
      <Alerte texte={o.alerte} />
      <h2 class="titre-section">Tous les jours</h2>
      <div class="pq-grille">
        {Array.from({ length: e.duree }, (_, k) => k + 1).map((j) => {
          const s = bloque && !faits.includes(j) ? 'ferme' : etatJourPQ(e.id, j, v), t = typeJour(e, j);
          const cl = 'pq-case pq-case--structure' + (faits.includes(j) ? ' pq-case--fait' : '') + (j === n && s === 'ouvert' ? ' pq-case--courant' : '') + (s !== 'ouvert' ? ' pq-case--fermee' : '');
          const x = <>{j}{t && <Icone nom={t === 'nuit' ? 'lune' : 'musique'} taille={13} />}</>, nom = `Jour ${j}${t ? (t === 'nuit' ? ', nuit de prière' : ', louange') : ''}`;
          return s === 'ouvert' ? <a class={cl} aria-label={nom} href={lienPQ(e.id, j)}>{x}</a> : <span class={cl} aria-label={nom + ', pas encore ouvert'}>{x}</span>;
        })}
      </div>
      <p class="ligne__desc" style="margin:6px 4px">Un jour s'ouvre chaque jour, après minuit. Les jours déjà priés restent ouverts.{typeJour(e, 6) ? ' La lune annonce une nuit de prière, la note une soirée de louange.' : ''}</p>
      {suites.map((x) => <button class="carte guide-phase" style="width:100%;text-align:left" onClick={() => suivre(x)}><Icone nom="chevron" taille={18} /><span>{x.id === 'vie-nouvelle' ? <><b>Dieu a répondu ?</b> Marchez avec lui à deux : {x.duree} jours pour grandir en couple.</> : <><b>Continuer à veiller.</b> Un jour, une prière, même si Dieu a déjà répondu.</>}</span></button>)}
      <details class="carte bloc pq-comment"><summary><Icone nom="info" taille={18} /> Comment ça marche ?</summary><p class="pq-p">{adapter(e.description, c)}</p>{e.intro.map((b) => <Bloc b={b} c={c} />)}</details>
      <button class="bouton bouton--contour" style="width:100%;margin-top:10px" onClick={modifier}>{couple ? 'Changer nos prénoms' : 'Modifier cette fiche'}</button>
      <a class="bouton bouton--contour" href="#/priere/pour-quelqu-un" style="width:100%;margin-top:8px">{couple ? 'Prier pour un proche' : 'Prier pour une autre personne'}</a>
      {arret ? <div class="pq-attente" style="display:grid;margin-top:10px"><span>Les jours cochés dans cette fiche seront effacés. Tes autres fiches ne changent pas.</span><button class="bouton bouton--contour" onClick={() => { const but = '#/priere/pour-quelqu-un'; retirer(e.id); location.hash = but; }}>Oui, arrêter</button><button class="lien" onClick={() => setArret(false)}>Non, continuer</button></div>
        : <button class="lien" style="display:block;margin:12px auto 0" onClick={() => setArret(true)}>Arrêter ce programme</button>}
    </div>
  );
}

function useProgramme(id) {
  const [d, setD] = useState(null);
  useEffect(() => { let ok = true; setD(null); chargerProgramme(id).then((x) => ok && setD(x)).catch(() => ok && setD({ erreur: true })); return () => { ok = false; }; }, [id]);
  return d;
}

const BENEDICTION = "Que l’Éternel fasse luire sa face sur toi, et qu’il t’accorde sa grâce ! Que l’Éternel tourne sa face vers toi, et qu’il te donne la paix !";

// Une journée : tout le déroulé, avec « Écouter et prier » en haut.
function JourPQ({ n, c, e, v }) {
  const o = OUVERTURES[e.id], couple = estCouple(e), d = useProgramme(e.textes || e.id);
  const a = (t, cit) => adapter(t, c, cit);
  if (!d) return <div class="page"><p class="verset__attente" style="margin-top:16px">Chargement…</p></div>;
  if (d.erreur) return <div class="page"><p class="verset__erreur" style="margin-top:16px">Ce programme n'est pas encore sur ton téléphone. Connecte-toi une fois pour l'ouvrir.</p></div>;
  const et = debutCycleBloque(e.id, v) && !faitsDe(e.id, v).includes(n) ? 'demain' : etatJourPQ(e.id, n, v);
  if (et !== 'ouvert') return <div class="page"><section class="carte bloc" style="margin-top:16px;text-align:center"><Icone nom="cadenas" taille={28} /><p>{et === 'demain' ? `Le jour ${n} s'ouvrira demain, après minuit.` : `Le jour ${n} s'ouvrira quand tu auras prié le jour ${n - 1}.`}</p><a class="bouton bouton--or" href={lienPQ(e.id)} style="width:100%">Retour</a></section></div>;
  const j = (d.jours || []).find((x) => x.n === n);
  if (!j) return <div class="page"><p class="ligne__desc">Jour introuvable.</p></div>;
  const sem = (d.semaines || []).filter((s) => s.apres < n).pop();
  const S = (t) => ({ texte: a(t) });
  let guide, contenu;

  const geste = o.gestes?.[(n - 1) % o.gestes.length];
  const nuit = e.id === 'epreuve-21' ? ['L\'Éternel est pour moi, je ne crains rien : Que peuvent me faire des hommes ?', 'Psaume 118:6'] : ['{nom} vivra et ne mourra pas, et {il} racontera les œuvres de l\'Éternel.', 'Psaume 118:17'];

  if (e.textes || e.id === 'jeune-21') {
    guide = { introduction: `${a(j.courage)} Texte du jour, ${j.ref} : ${a(j.citation, true)} ${a(j.meditation)}`,
      etapes: [{ titre: 'Les sept proclamations du matin', sujets: d.matin.map(S) }, { titre: 'Le cri du jour', texte: 'Pendant la journée de jeûne, reviens souvent à ce cri.', sujets: [S(j.cri)] }, { titre: 'Le soir : les sept proclamations', sujets: d.soir.map(S) }, { titre: 'Avant de dormir', sujets: [S(`${nuit[0]} (${nuit[1]})`)] }] };
    contenu = <>
      <p class="guide-phase"><Icone nom="coeur" taille={18} /><span><b>Courage pour aujourd'hui.</b> {a(j.courage)}</span></p>
      <h3 class="pq-moment">1 · Le matin, avant 6 h</h3>
      <p class="ligne__titre">Le texte du jour : <TexteRefs texte={j.ref} /></p>
      <blockquote class="pq-cit">« {a(j.citation, true)} »</blockquote>
      <p class="pq-p"><b>Méditation (5 à 10 minutes).</b> {a(j.meditation)}</p>
      <p class="ligne__titre">Les sept proclamations du matin, à voix haute</p>
      <ol class="pq-liste">{d.matin.map((x) => <li><TexteRefs texte={a(x)} /></li>)}</ol>
      <p class="pq-p">À 6 h, confie ta journée à Dieu et commence le jeûne jusqu'à 18 h. Si ta santé ne te permet pas de jeûner, garde seulement ces moments de prière.</p>
      <h3 class="pq-moment">2 · Dans la journée, de 6 h à 18 h</h3>
      <p class="pq-p">Prie pour {c.nom} chaque fois que tu le peux. Bois de l'eau. Quand la faim se fait sentir, transforme-la en prière.</p>
      <p class="pq-cri"><b>Cri du jour :</b> {a(j.cri)}</p>
      <p class="pq-p">À 18 h, romps le jeûne doucement : de l'eau, un fruit, puis un repas léger.</p>
      <h3 class="pq-moment">3 · Le soir</h3>
      <p class="pq-p"><b>Question de partage :</b> {a(j.question)}</p>
      <p class="ligne__titre">Les sept proclamations du soir</p>
      <ol class="pq-liste">{d.soir.map((x) => <li><TexteRefs texte={a(x)} /></li>)}</ol>
      <p class="pq-p">Priez ensemble selon le cri du jour, puis rendez grâce d'avance. Avant de dormir : « {a(nuit[0])} » ({nuit[1]})</p>
    </>;
  } else if ((e.format || e.id) === 'veille') {
    guide = { introduction: `Texte du jour, ${j.refs} : ${a(j.citation, true)} ${a(j.partage)} Ce que je contemple de Dieu : ${a(j.contemple)}`,
      etapes: [{ titre: 'Prière, supplication et action de grâce', sujets: j.prieres.map(S) }, { titre: 'Pour la gloire de Dieu', sujets: [S(j.axe)] }, ...(geste ? [{ titre: 'Aujourd\'hui', sujets: [{ texte: geste }] }] : [])] };
    contenu = <>
      <ol class="pq-agenda">
        {o.deroule.map((x) => <li>{x}</li>)}
      </ol>
      <h3 class="pq-moment">Le texte du jour : <TexteRefs texte={j.refs} /></h3>
      <blockquote class="pq-cit">« {a(j.citation, true)} »</blockquote>
      <h3 class="pq-moment">Pour comprendre</h3>
      <p class="pq-p">{a(j.partage)}</p>
      <p class="pq-cri"><b>Ce que je contemple de Dieu :</b> {a(j.contemple)}</p>
      <h3 class="pq-moment">{e.id === 'foyer-14' ? 'Prier pour ce foyer' : `Prier pour ${c.nom}`}</h3>
      <ul class="pq-liste">{j.prieres.map((x) => <li>{a(x)}</li>)}</ul>
      <p class="pq-cri"><b>Pour la gloire de Dieu :</b> {a(j.axe)}</p>
      {geste && <><h3 class="pq-moment">{e.id === 'examens-7' ? 'Le conseil du jour' : e.id === 'emploi-14' ? 'La démarche du jour' : 'Le geste du jour'}</h3><p class="pq-cri">{geste}</p></>}
      <p class="pq-p" style="margin-top:14px">Termine en bénissant {e.id === 'foyer-14' ? qui(e, c) : c.nom} à voix haute, au nom de Jésus.</p>
    </>;
  } else if (j.type === 'nuit') {
    guide = { introduction: `${a(j.intro)} ${a(j.comment)}`, etapes: j.creneaux.map((k) => ({ titre: `${k.heure.replace('–', ' à ')} : ${k.titre}`, sujets: k.puces.map(S) })) };
    contenu = <>
      <p class="pq-p">{a(j.intro)}</p>
      <p class="guide-phase"><Icone nom="info" taille={18} /><span><b>Comment mener cette nuit.</b> {a(j.comment)}</span></p>
      {couple && <p class="pq-attente" style="margin:0 0 12px"><Icone nom="info" taille={18} /><span><b>Vous travaillez demain, ou les enfants sont petits ?</b> Faites les deux premiers moments à l'heure qui vous convient, puis couchez-vous en paix. Dieu regarde le cœur, pas l'horloge.</span></p>}
      <p class="pq-p"><b>Lecture du jour :</b> {j.lecture}</p>
      {j.creneaux.map((k) => <section class="pq-creneau"><h3 class="pq-moment">{k.heure} · {k.titre}</h3>{k.refs && <p class="ligne__desc"><TexteRefs texte={k.refs.replace(/(\d)\.(\d)/g, '$1:$2')} /></p>}<ul class="pq-liste">{k.puces.map((x) => <li>{a(x)}</li>)}</ul></section>)}
    </>;
  } else if (j.type === 'louange') {
    guide = { introduction: j.blocs.filter((b) => b.t === 'p').map((b) => a(b.x)).join(' '), etapes: [{ titre: j.titre, sujets: j.blocs.filter((b) => b.t === 'cit' || b.t === 'li').map((b) => S(b.x)) }] };
    contenu = j.blocs.map((b) => <Bloc b={b} c={c} />);
  } else if (couple) {
    const lit = n % 2 ? c.nom : c.conjoint, benit = n % 2 ? c.conjoint : c.nom;
    guide = { introduction: `${a(j.ouverture)} Texte du jour, ${j.ref} : ${j.citation} ${a(j.partage)}`, etapes: [{ titre: 'À vous dire', texte: 'Prenez quelques minutes pour vous répondre.', sujets: [S(j.question)] }, ...j.volets.map((x) => ({ titre: casse(x.titre), sujets: x.puces.map(S) })), { titre: 'La bénédiction', sujets: [{ texte: `Que l'Éternel te bénisse, et qu'il te garde ! ${BENEDICTION}` }] }] };
    contenu = <>
      <p class="guide-phase"><Icone nom="groupe" taille={18} /><span><b>Aujourd'hui, {lit} lit et conduit.</b> {benit} donne la bénédiction à la fin. Demain, vous échangez.</span></p>
      <h3 class="pq-moment">Se retrouver</h3><p class="pq-p">Posez ce qui vous occupe et tenez-vous par la main. Dites chacun un merci à Dieu, puis chantez un cantique que vous aimez.</p>
      <h3 class="pq-moment">Prière d'ouverture</h3><p class="pq-p">{a(j.ouverture)}</p>
      <h3 class="pq-moment">Le texte du jour : <TexteRefs texte={j.ref} /></h3><blockquote class="pq-cit">« {j.citation} »</blockquote>
      <p class="pq-p">{a(j.partage)}</p><p class="pq-cri"><b>Ce que nous contemplons de Dieu :</b> {a(j.contemple)}</p>
      <h3 class="pq-moment">À vous dire</h3><p class="pq-cri pq-dire">{a(j.question)}</p><p class="ligne__desc" style="margin:0 4px 6px">Répondez l'un après l'autre. Celui qui écoute ne se défend pas.</p>
      {j.volets.map((x) => <section class="pq-creneau"><h3 class="pq-moment">{{ A: 'Prier pour notre couple', B: 'Prier pour nos enfants et nos proches', C: 'Combattre ensemble' }[x.lettre]}</h3><p class="ligne__desc" style="margin:0 4px"><i><TexteRefs texte={x.verset} /></i></p><ul class="pq-liste">{x.puces.map((y) => <li>{a(y)}</li>)}</ul></section>)}
      <h3 class="pq-moment">La bénédiction</h3><p class="pq-p">{benit} pose la main sur {lit} et dit :</p><blockquote class="pq-cit">« Que l'Éternel te bénisse, et qu'il te garde ! {BENEDICTION} » (<TexteRefs texte="Nombres 6:24-26" />)</blockquote>
      <p class="pq-p"><b>Avant demain, lisez ensemble :</b> <TexteRefs texte={j.lecture} />.</p>
    </>;
  } else {
    guide = { introduction: `${a(j.ouverture)} Texte du jour, ${j.ref} : ${a(j.citation, true)} ${a(j.partage)}`, etapes: j.volets.map((v) => ({ titre: casse(v.titre), sujets: v.puces.map(S) })) };
    contenu = <>
      <h3 class="pq-moment">1 · Prière d'ouverture et repentance</h3><p class="pq-p">{a(j.ouverture)}</p>
      <h3 class="pq-moment">2 · Les nouvelles et le suivi</h3><p class="pq-p">As-tu lu le passage d'hier ? Qu'en as-tu retenu ? As-tu prié seul dans la journée ? As-tu écouté un enseignement ?</p>
      <h3 class="pq-moment">3 · Louange et adoration</h3><p class="pq-p">Quelques cantiques. On loue avant de demander.</p>
      <h3 class="pq-moment">4 · Le texte du jour : <TexteRefs texte={j.ref} /></h3><blockquote class="pq-cit">« {a(j.citation, true)} »</blockquote>
      <h3 class="pq-moment">5 · Partage</h3><p class="pq-p">{a(j.partage)}</p><p class="pq-cri"><b>Ce que je contemple de Dieu :</b> {a(j.contemple)}</p>
      <h3 class="pq-moment">6 · Prière, supplication et action de grâce</h3>
      {j.volets.map((v) => <section class="pq-creneau"><p class="ligne__titre">{v.lettre} · {casse(v.titre)}</p><p class="ligne__desc"><i>{v.verset}</i></p><ul class="pq-liste">{v.puces.map((x) => <li>{a(x)}</li>)}</ul></section>)}
      <h3 class="pq-moment">7 · Prière de clôture</h3><p class="pq-p">{a(j.cloture)}</p>
    </>;
  }

  const fait = faitsDe(e.id, v).includes(n);
  return (
    <div class="page pq-texte">
      <p class="pq-jour__phase">{couple ? 'Un jour, une prière, à deux' : e.titre}{sem ? ' · ' + casse(sem.titre) : ''}</p>
      <h2 class="pq-jour__titre">Jour {n} · {a(j.titre)}</h2>
      <p class="ligne__desc" style="margin:0 0 4px">{couple ? qui(e, c) : `Pour ${qui(e, c)}`}</p>
      <PriereGuidee id={`pq-${e.id}-${n}`} titre={`Jour ${n} · ${a(j.titre)}`} introduction={guide.introduction} etapes={guide.etapes} />
      {contenu}
      {fait ? <p class="carte bloc" style="text-align:center;margin-top:14px"><Icone nom="verifie" /> Jour {n} prié. Le jour suivant s'ouvre après minuit.</p>
        : <button class="bouton bouton--or" style="width:100%;margin-top:14px" onClick={() => { terminerJourPQ(e.id, n, e.duree, e.perpetuel); noterPriere(`pq-${e.id}`); compter('pour-quelqu-un-jour', e.id); notifier('Amen ! Le jour suivant s\'ouvrira demain.'); location.hash = lienPQ(e.id); }}>
          <Icone nom="verifie" taille={20} /> {couple ? 'Nous avons prié' : 'J\'ai prié'} le jour {n}</button>}
      <a class="bouton bouton--contour" href={lienPQ(e.id)} style="width:100%;margin-top:10px">Retour</a>
    </div>
  );
}

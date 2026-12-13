import { suggerer } from '../../donnees/suggestions.js';
import { useEffect, useRef, useState } from 'preact/hooks';
import { faitsJour, cocherPas, pasDuJour } from '../../donnees/journee.js';
import { Icone } from '../../composants/Icone.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { voix, lireAVoixHaute, arreterVoix } from '../../audio/voix.js';
import { useSignal } from '../../outils/signal.js';
import { noterPriere, noterSujetPrie } from '../../donnees/priere.js';
import { partager } from '../../outils/partage.js';
import { PileCartes, useConcentre, lireProgres, garderProgres, effacerProgres } from '../../composants/PileCartes.jsx';

// Le rythme se choisit AVANT de prier : temps laissé pour chaque sujet, et voix ou non.
export const RYTHMES = [{ s: 0, t: 'À mon rythme', d: 'Je touche « Suivant » quand j\'ai fini' }, { s: 30, t: '30 secondes', d: 'Pour prier vite' }, { s: 60, t: '1 minute', d: 'Le plus courant' }, { s: 120, t: '2 minutes', d: 'Pour prendre son temps' }, { s: 300, t: '5 minutes', d: 'Pour prier longuement' }];
const lire = (cle, defaut) => { try { const v = localStorage.getItem(cle); return v === null ? defaut : JSON.parse(v); } catch { return defaut; } };
const garder = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch {} };

// Bas de l'enseignement : une phrase, un seul bouton. Les choix viennent ensuite, une carte à la fois.
export function DemarrerPriere({ appel, sujets, ouvrir }) {
  const n = sujets.length;
  return (
    <section class="carte demarrer-priere">
      <h3><Icone nom="priere" taille={22} /> Prions maintenant</h3>
      {appel && <p class="demarrer-priere__appel"><TexteRefs texte={appel} /></p>}
      <button class="bouton bouton--or demarrer-priere__go" onClick={() => ouvrir({})}>
        <Icone nom="lecture" taille={20} /><span class="demarrer-priere__go-txt">Commencer la prière<small>{n} sujet{n > 1 ? 's' : ''}, un à la fois</small></span>
      </button>
    </section>
  );
}

// Plein écran en deux temps :
// 1. une pile de cartes (reprendre ?, comment prier, durée, qui lit) ;
// 2. la prière seule, un sujet à la fois, avec un grand bouton Écouter.
// sujets = [{ titre?, texte, phase?, phaseTexte?, aide? }]
// rythme et avecVoix donnés d'avance (mode guidé) : on passe directement à la prière.
export function PrierPlein({ id, titre, sujets, rythme: rythme0, avecVoix: voix0, fermer, suivant, partage, priereFinale, retour = "Revenir à l'enseignement",
  cle, appel, cartes = [], surFin, surProgres, finExtra }) {
  const cleP = 'priere:' + (cle || id);
  const total = sujets.length;
  const direct = rythme0 !== undefined;
  // Lu une seule fois à l'ouverture : changer de durée dans les cartes ne doit pas déplacer la pile.
  const [reprise] = useState(() => { const x = lireProgres(cleP); return !direct && x && x.i > 0 && x.i < total && x.total === total ? x : null; });
  const [phase, setPhase] = useState(direct ? 'prier' : 'cartes');
  const [rythme, setRythme] = useState(() => { if (direct) return rythme0; const n = lire('yeshaya:pause-priere', 60); return RYTHMES.some((r) => r.s === n) ? n : 60; });
  const [avecVoix, setAvecVoix] = useState(() => (direct ? !!voix0 : !!lire('yeshaya:voix-priere', false)));
  const [depart, setDepart] = useState(0);
  // La durée et la voix déjà choisies sont gardées : on n'ose plus reposer la question, sauf si la personne veut changer.
  const [changer, setChanger] = useState(false);
  const dejaChoisi = (() => { try { return localStorage.getItem('yeshaya:pause-priere') !== null && !direct; } catch { return false; } })();
  const court = dejaChoisi && !changer;
  useConcentre();
  useEffect(() => () => arreterVoix(), []);

  if (phase === 'cartes') {
    const duree = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}`);
    const minutes = (r) => (r ? ` · environ ${duree(Math.max(1, Math.round((total * (r + 15)) / 60)))} en tout` : '');
    const choisirR = (n) => { setRythme(n); garder('yeshaya:pause-priere', n); };
    const choisirV = (oui) => { setAvecVoix(oui); garder('yeshaya:voix-priere', oui); };
    const lancer = (i) => { setDepart(i); setPhase('prier'); };
    return (
      <PileCartes etiquette={'Préparer la prière : ' + titre} fermer={fermer} terminer={() => lancer(0)} libelleFin="Commencer la prière" cartes={[
        reprise && { cle: 'reprise', icone: 'rejouer', titre: 'Tu avais commencé cette prière',
          texte: `Tu t'étais arrêté au sujet ${reprise.i + 1} sur ${total}. Veux-tu continuer là où tu t'es arrêté, ou recommencer depuis le début ?`,
          actions: [
            { t: 'Recommencer', faire: () => { effacerProgres(cleP); lancer(0); } },
            { t: 'Continuer', principal: true, faire: () => { if (reprise.rythme !== undefined) setRythme(reprise.rythme); if (reprise.avecVoix !== undefined) setAvecVoix(reprise.avecVoix); lancer(reprise.i); } },
          ] },
        { cle: 'comment', icone: 'priere', titre: titre,
          texte: (appel || `${total} sujet${total > 1 ? 's' : ''}. Un seul s'affiche à la fois, sur tout l'écran. Lis-le, puis prie avec tes propres mots.`) + (court ? ` Durée : ${(RYTHMES.find((x) => x.s === rythme) || RYTHMES[2]).t.toLowerCase()} par sujet.` : ''),
          ...(court ? { actions: [{ t: 'Changer la durée', faire: () => setChanger(true) }, { t: 'Prier', principal: true, faire: () => lancer(0) }] } : {}) },
        ...cartes,
        ...(court ? [] : [{ cle: 'rythme', icone: 'calendrier', titre: 'Combien de temps pour chaque sujet ?', texte: 'Le sujet suivant vient tout seul quand le temps est passé. Tu peux toujours mettre en pause.',
          choix: RYTHMES.map((r) => ({ v: r.s, t: r.t, d: r.d + minutes(r.s) })), valeur: rythme, choisir: choisirR },
        { cle: 'voix', icone: 'son', titre: 'Qui lit les sujets ?', texte: 'Si ton téléphone n\'a pas de voix, le texte défile quand même, à ton rythme.',
          choix: [{ v: false, t: 'Je lis moi-même', d: 'Silencieux, idéal en public', icone: 'bible' }, { v: true, t: 'La voix me les lit', d: 'La voix du téléphone lit chaque sujet', icone: 'son' }],
          valeur: avecVoix, choisir: choisirV }]),
      ]} />
    );
  }
  return <PrierSujets {...{ id, titre, sujets, rythme, avecVoix, fermer, suivant, partage, priereFinale, retour, cleP, depart, surFin, surProgres, finExtra }} />;
}

function PrierSujets({ id, titre, sujets, rythme, avecVoix, fermer, suivant, partage, priereFinale, retour, cleP, depart, surFin, surProgres, finExtra }) {
  const [i, setI] = useState(depart);
  const [reste, setReste] = useState(rythme);
  const [enPause, setEnPause] = useState(false);
  const [ecoute, setEcoute] = useState(avecVoix);
  const [aide, setAide] = useState(false);
  const note = useRef(false);
  const v = useSignal(voix);
  const total = sujets.length, fini = i >= total, s = sujets[i];
  const vid = id + '-plein';
  const lireSujet = () => lireAVoixHaute(vid, [{ texte: `${s.titre ? s.titre + '. ' : ''}${s.texte}` }]);

  // Nouveau sujet : la voix le lit (si choisie), puis le temps de prière commence. Le progrès est gardé.
  useEffect(() => {
    setAide(false);
    if (fini) {
      arreterVoix();
      effacerProgres(cleP);
      if (!note.current) { note.current = true; cocherPas('priere'); surFin ? surFin() : noterPriere(id); }
      return;
    }
    if (i > 0) garderProgres(cleP, { i, total, rythme, avecVoix });
    surProgres?.(i, total);
    if (avecVoix) lireSujet();
  }, [i]);
  useEffect(() => { if (ecoute && v.id === vid && v.termine) setEcoute(false); }, [v.termine, v.id]);
  // Si le téléphone n'a pas de voix, ou si elle ne répond pas, le temps de prière commence quand même.
  useEffect(() => {
    if (!ecoute || fini) return;
    if (v.muet) { setEcoute(false); return; }
    const t = setTimeout(() => setEcoute(false), Math.min(45000, 5000 + (s.texte.length + (s.titre || '').length) * 80));
    return () => clearTimeout(t);
  }, [ecoute, i]);
  // Le compte à rebours ne tourne que pendant le temps de prière.
  useEffect(() => {
    if (fini || !rythme || enPause || ecoute) return;
    if (reste <= 0) { avancer(); return; }
    const t = setTimeout(() => setReste(reste - 1), 1000);
    return () => clearTimeout(t);
  }, [reste, enPause, ecoute, i]);

  // Changer de sujet remet tout de suite le temps à zéro, pour que le compte à rebours ne saute pas un sujet.
  const aller = (n) => { arreterVoix(); setReste(rythme); setEnPause(false); setEcoute(avecVoix && n < total); setI(n); };
  const avancer = () => { if (!fini) { noterSujetPrie(); aller(i + 1); } };
  const reculer = () => { if (i > 0) aller(i - 1); };
  const ecouter = () => { if (ecoute && v.id === vid && v.lecture) { arreterVoix(); setEcoute(false); } else { setReste(rythme); setEcoute(true); lireSujet(); } };
  const phaseChange = s?.phase && (i === 0 || sujets[i - 1].phase !== s.phase);
  const voixEnCours = ecoute && v.id === vid && !v.muet;

  return (
    <div class="prier-plein" role="dialog" aria-modal="true" aria-label={'Prier : ' + titre}>
      <div class="prier-plein__tete">
        <span class="prier-plein__titre">{titre}</span>
        <button class="prier-plein__quitter" onClick={fermer} aria-label="Fermer"><Icone nom="fermer" taille={20} /></button>
      </div>
      <div class="prier-plein__progres" aria-hidden="true"><span style={{ width: `${(Math.min(i, total) / total) * 100}%` }} /></div>

      {!fini ? (
        <div class="prier-plein__corps" key={i}>
          <p class="prier-plein__etape">Sujet {i + 1} sur {total}{s.phase ? ' · ' + s.phase : ''}</p>
          {phaseChange && s.phaseTexte && <p class="prier-plein__phase"><TexteRefs texte={s.phaseTexte} /></p>}
          {s.titre && <h2>{s.titre}</h2>}
          <p class="prier-plein__texte"><TexteRefs texte={s.texte} /></p>
          {s.aide && (aide
            ? <p class="prier-plein__aide"><TexteRefs texte={s.aide} /></p>
            : <button class="lien prier-plein__aide-lien" onClick={() => setAide(true)}><Icone nom="ampoule" taille={16} /> Comment prier ce temps ?</button>)}
          <div class="prier-plein__consigne">
            {v.muet && v.id === vid && <span class="prier-plein__muet">Ton téléphone n'a pas de voix installée : lis le sujet à l'écran.</span>}
            {voixEnCours ? <span><Icone nom="son" taille={18} /> La voix lit le sujet…</span>
              : rythme ? <>
                  <span class="prier-plein__minuteur"><i style={{ width: `${(reste / rythme) * 100}%` }} /></span>
                  <span>Prie maintenant, avec tes mots. {enPause ? 'En pause.' : i === total - 1 ? `Fin dans ${reste} s.` : `Sujet suivant dans ${reste} s.`}</span>
                  <button class="lien" onClick={() => setEnPause(!enPause)}>{enPause ? 'Reprendre' : 'Pause'}</button>
                </>
              : <span><Icone nom="priere" taille={18} /> Prie maintenant, avec tes mots. Puis touche « Suivant ».</span>}
          </div>
        </div>
      ) : (
        <div class="prier-plein__corps prier-plein__fin">
          <span class="prier-plein__amen"><Icone nom="verifie" taille={40} /></span>
          <h2>Amen !</h2>
          <p class="prier-plein__texte">Tu as prié les {total} sujets. C'est noté dans ta vie de prière.</p>
          {priereFinale && <p class="prier-plein__priere"><em>{priereFinale}</em></p>}
          {finExtra}
          <button class="bouton bouton--or prier-plein__large" onClick={fermer}>Amen, terminer</button>
          <SuiteJournee fermer={fermer} />
          {suivant && <a class="lien" href={suivant.lien} onClick={fermer}>Sujet suivant : {suivant.titre}</a>}
          <PlusLoin titre={titre} id={id} fermer={fermer} />
          <div class="prier-plein__petits">
            <a class="bouton bouton--contour bouton--petit" href="#/priere/demander" onClick={fermer}><Icone nom="coeur" taille={18} /> Demander la prière</a>
            <a class="bouton bouton--contour bouton--petit" href="#/priere/journal?nouveau=1" onClick={fermer}><Icone nom="note" taille={18} /> Écrire dans mon journal</a>
            {partage && <button class="bouton bouton--contour bouton--petit" onClick={() => partager(partage)}><Icone nom="partager" taille={18} /> Partager</button>}
          </div>
          <button class="lien prier-plein__retour" onClick={fermer}>{retour}</button>
        </div>
      )}

      {!fini && (
        <div class="prier-plein__commandes prier-plein__commandes--trois">
          <button class="bouton bouton--contour" onClick={reculer} disabled={i === 0} aria-label="Sujet précédent"><Icone nom="retour" taille={20} /></button>
          <button class={'bouton prier-plein__ecouter' + (voixEnCours ? ' prier-plein__ecouter--actif' : '')} onClick={ecouter}>
            <Icone nom={voixEnCours ? 'pause' : 'son'} taille={22} /> {voixEnCours ? 'Arrêter' : 'Écouter'}</button>
          <button class="bouton bouton--or" onClick={avancer}>{i === total - 1 ? 'Terminer' : 'Suivant'} <Icone nom={i === total - 1 ? 'verifie' : 'chevron'} taille={18} /></button>
        </div>
      )}
    </div>
  );
}

// Fin de prière : ne pas laisser la personne devant un écran vide. Un enseignement, une autre prière, la Bible.
// Après la prière : la suite de « Ma journée avec Dieu », s'il reste un pas à faire.
function SuiteJournee({ fermer }) {
  useSignal(faitsJour);
  const suite = pasDuJour().pas.find(([id]) => !faitsJour.valeur.includes(id));
  if (!suite) return null;
  return <a class="carte ligne" href={suite[1]} onClick={() => { cocherPas(suite[0]); fermer(); }}>
    <span class="ligne__icone"><Icone nom={suite[2]} /></span>
    <span class="ligne__corps"><span class="ligne__desc" style="display:block">Suite de ma journée</span><span class="ligne__titre">{suite[3]} : {suite[4]}</span></span>
    <Icone nom="chevron" taille={20} />
  </a>;
}

function PlusLoin({ titre, id, fermer }) {
  const { enseignements, prieres } = suggerer(String(titre || '').replace(/^Prière\s*:\s*/, ''), { exclure: [id], max: 1 });
  const e = enseignements[0], p = prieres[0];
  return (
    <nav class="prier-plein__loin" aria-label="Pour aller plus loin">
      <p class="prier-plein__loin-titre">Pour aller plus loin</p>
      {e && <a href={'#/grandir/enseignement/' + e.id} onClick={fermer}><Icone nom="grandir" taille={20} /><span><b>{e.titre}</b><small>Un enseignement</small></span><Icone nom="chevron" taille={18} /></a>}
      {p && <a href={p.lien} onClick={fermer}><Icone nom="priere" taille={20} /><span><b>{p.titre}</b><small>Une autre prière</small></span><Icone nom="chevron" taille={18} /></a>}
      <a href="#/bible/sujets" onClick={fermer}><Icone nom="bible" taille={20} /><span><b>Lire la Bible</b><small>Les versets par sujet</small></span><Icone nom="chevron" taille={18} /></a>
    </nav>
  );
}

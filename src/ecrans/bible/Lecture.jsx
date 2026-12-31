import { flammeVive } from '../../outils/flamme.js';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { FlammeJour, Icone } from '../../composants/Icone.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { LecteurBible } from '../../composants/Structure.jsx';
import { useConcentre, useRetourFerme } from '../../composants/PileCartes.jsx';
import { Livre } from '../../bible/livre.js';
import { etatsVersions, reprendreTelechargement, verifierVersion } from '../../bible/bible.js';
import { ChoixVersion } from './Versions.jsx';
import { ChoixReference } from './ChoixReference.jsx';
import { PresentationLivre } from './Presentation.jsx';
import { telechargerIci } from './horsLigne.js';
import { versionActive, PAR_ID } from '../../bible/versions.js';
import { PAR_CODE, LIVRES, cleVerset, ecrireReference, lireReference } from '../../bible/references.js';
import { annotations, COULEURS, surligner, basculerFavori, ecrireNote, memoriserPosition, positionLecture } from '../../donnees/annotations.js';
import { useSignal } from '../../outils/signal.js';
import { copier } from '../../outils/partage.js';
import { partagerVerset } from '../../composants/PartagerVerset.jsx';
import { oublierOrdre, aller, remplacer, retourVers, quitterVers, route } from '../../outils/routeur.js';
import { lireAVoixHaute, voix, arreterVoix, nommerVoix } from '../../audio/voix.js';
import { plan, basculerLu, etapesPortee, clesDuChapitre } from '../../bible/plans.js';
import { reglages, modifierReglages } from '../../donnees/reglages.js';
import { pasDuJour } from '../../donnees/journee.js';
import { ficheDuJour } from '../../donnees/priereDuJour.js';
import { arretFinChapitre } from '../../audio/sommeil.js';

// Le passage quitté quand on en choisit un autre : « Revenir à… » le propose en haut du choix.
const CLE_PILE = 'yeshaya:pile-lecture', CLE_AIDE = 'yeshaya:bible-aide-vue';
const lirePile = () => { try { return JSON.parse(sessionStorage.getItem(CLE_PILE) || '[]'); } catch { return []; } };
const ecrirePile = (p) => { try { sessionStorage.setItem(CLE_PILE, JSON.stringify(p.slice(-10))); } catch { /* sans importance */ } };

const idVoix = (code, c) => `bible-${code}-${c}`;
const deLaVoix = (id) => { const m = /^bible-([A-Z0-9]{3})-(\d+)$/.exec(id || ''); return m && PAR_CODE[m[1]] ? { code: m[1], c: +m[2] } : null; };
const suivant = (code, c) => { const l = PAR_CODE[code], n = LIVRES[LIVRES.indexOf(l) + 1]; return c < l.chapitres.length ? [code, c + 1] : n ? [n.code, 1] : null; };
const abrege = (code) => { const a = PAR_CODE[code].abr[0]; return a.replace(/[a-zà-ü]/, (x) => x.toUpperCase()); };

// La couverture vient de s'ouvrir (onglet Bible) : la page arrive en grandissant doucement.
let ouverture = false;
export const annoncerOuverture = () => { ouverture = true; };

function Panneau({ titre, fermer, haut, children }) {
  useRetourFerme(fermer);
  return (
    <div class={'lb-voile' + (haut ? ' lb-voile--haut' : '')} onClick={(e) => { if (e.target === e.currentTarget) fermer(); }}>
      <div class="lb-panneau" role="dialog" aria-modal="true" aria-label={titre}>
        <div class="lb-panneau__tete"><h2>{titre}</h2><button class="cr__rond" onClick={fermer} aria-label="Fermer"><Icone nom="fermer" taille={20} /></button></div>
        {children}
      </div>
    </div>
  );
}

// Le seul écran où l'on lit la Bible : une Bible ouverte, en plein écran, dont on tourne les pages. Toute l'application y mène.
export function Lecture({ code, c, vise, ecouter, depuisPlan, portee = '' }) {
  const rg = useSignal(reglages), version = versionActive(), langue = PAR_ID[version]?.langue || 'fr';
  const taille = rg.tailleBible || (rg.taille && rg.taille !== 'normal' ? 'grand' : 'moyen');
  const themeNuit = document.documentElement.dataset.theme === 'sombre', nuit = rg.lumiereBible ? rg.lumiereBible === 'nuit' : themeNuit;
  const racine = useRef(null), boite = useRef(null), livre = useRef(null), demande = useRef(''), suivi = useRef(false), versionVue = useRef(version);
  const [page, setPage] = useState(null), [attente, setAttente] = useState(null);   // attente : le passage choisi, tant qu'il n'est pas affiché ; « echec » quand le réseau n'a pas répondu
  const [sels, setSels] = useState([]), [ouvert, setOuvert] = useState(''), [note, setNote] = useState(null), [aide, setAide] = useState(false);
  const notes = useSignal(annotations), vx = useSignal(voix), pl = useSignal(plan), etat = useSignal(etatsVersions)[version] || {};
  useSignal(ficheDuJour); useSignal(route);
  useConcentre();
  const params = { depuisPlan, portee }, P = useRef(params); P.current = params;

  /* ---------- la page ouverte ---------- */
  // L'adresse suit la page : partager, recharger ou revenir ramène au bon chapitre, sans ajouter d'étape au bouton retour.
  const adresse = useRef(0);
  const noterAdresse = (x) => {
    clearTimeout(adresse.current);
    const poser = () => {
      const s = route.valeur.segments; if (s[0] !== 'bible' || s[1] !== 'lire' || (s[2] === x.code && +s[3] === x.c)) return;
      if (history.state?.plein) { adresse.current = setTimeout(poser, 120); return; }
      const q = P.current.depuisPlan ? '?plan=1' + (P.current.portee ? '&portee=' + P.current.portee : '') : '';
      demande.current = `${x.code}/${x.c}/`; remplacer(`bible/lire/${x.code}/${x.c}${q}`);
    };
    adresse.current = setTimeout(poser, 30);
  };
  const surPage = (x, raison) => {
    if (raison !== 'recouper') setAttente(null);
    versionVue.current = livre.current.version; setPage(x); setSels([...livre.current.choisis].sort((a, b) => a - b));
    if (raison === 'tourner' || raison === 'suivant') setOuvert('');
    // La voix et la page avancent ensemble : après « Suivant », ou si on tourne la page pendant la lecture, elle lit la page affichée. Si la page est redécoupée (taille du texte), elle reprend le verset en cours.
    const v = voix.valeur;
    if (raison === 'suivant') { suivi.current = false; lirePage(); }
    else if (deLaVoix(v.id) && !suivi.current) { if (v.lecture && raison === 'recouper') lirePage(v.index); else if (v.lecture && raison === 'tourner') lirePage(); else if (raison !== 'recouper') arreterVoix(); }
    clearTimeout(surPage.t); surPage.t = setTimeout(() => memoriserPosition(x.code, x.c, x.de > 1 ? x.de : null), 500);
    noterAdresse(x);
  };
  const rappels = useRef({}); rappels.current = {
    surPage,
    surToucher: (v) => {
      const l = livre.current; if (v === null) l.choisis.clear(); else if (l.choisis.has(v)) l.choisis.delete(v); else l.choisis.add(v);
      setSels([...l.choisis].sort((a, b) => a - b)); setOuvert(''); l.redecorer();
    },
    // La page d'après n'est pas encore arrivée sur le téléphone : on l'attend, elle s'ouvre toute seule.
    surBord: (s, manque, raison) => {
      if (!manque) return notifier(s > 0 ? "C'est la dernière page de la Bible." : "C'est la première page de la Bible.");
      if (deLaVoix(voix.valeur.id)) arreterVoix();
      ouvrir(manque.code, manque.c, s > 0 ? 1 : PAR_CODE[manque.code].chapitres[manque.c - 1], raison === 'suivant' ? { raison } : {});
    },
    surGeste: () => setAide(false),
  };
  useLayoutEffect(() => {
    const l = new Livre(boite.current, Object.fromEntries(['surPage', 'surToucher', 'surBord', 'surGeste'].map((k) => [k, (...a) => rappels.current[k](...a)])));
    livre.current = l; l.version = version; l.langue = langue; l.taille = taille; l.poserTaille(boite.current);
    const o = new ResizeObserver(() => l.recouper()); o.observe(boite.current);
    const touches = (e) => { if (/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName) || document.querySelector('.cr, .lb-voile, .versions')) return; if (e.key === 'ArrowRight') l.tourner(1); if (e.key === 'ArrowLeft') l.tourner(-1); };
    addEventListener('keydown', touches); verifierVersion(version).then(reprendreTelechargement);
    if (ouverture && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      racine.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
      boite.current.animate([{ transform: 'scale(.86)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.7,.2,1)' });
    }
    ouverture = false;
    let vue = true; try { vue = !!localStorage.getItem(CLE_AIDE); if (!vue) localStorage.setItem(CLE_AIDE, '1'); } catch { /* sans importance */ }
    const t1 = !vue && setTimeout(() => setAide(true), 700), t2 = !vue && setTimeout(() => setAide(false), 5200);
    return () => { o.disconnect(); removeEventListener('keydown', touches); clearTimeout(t1); clearTimeout(t2); clearTimeout(adresse.current); l.detruire(); livre.current = null; };
  }, []);
  useEffect(() => { const l = livre.current; if (l && (l.version !== version || l.taille !== taille)) l.regler({ version, langue, taille }).catch(() => { const x = l.pos || { code, c }; setAttente({ code: x.code, c: x.c, v: 1, o: {}, echec: true }); }); }, [version, taille]);

  // Ouvrir un passage. Son nom s'affiche tout de suite en haut ; s'il faut l'attendre, l'ancienne page disparaît et on le dit.
  const ouvrir = (cd, ch, v = 1, o = {}, discret = false) => {
    const x = { code: cd, c: ch, v, o };
    if (!discret) { setAttente(x); if (deLaVoix(voix.valeur.id) && !suivi.current) arreterVoix(); }
    return livre.current.aller(cd, ch, v, o).catch(() => setAttente((y) => (y && y.code === cd && y.c === ch && !y.echec ? { ...x, echec: true } : y)));
  };
  const reessayer = () => { if (attente && livre.current) ouvrir(attente.code, attente.c, attente.v, attente.o, true); };
  // Le réseau n'a pas répondu : on réessaie tout seul, au retour du réseau, toutes les 12 secondes, et dès que le livre attendu est téléchargé.
  useEffect(() => {
    if (!attente?.echec) return;
    const t = setInterval(() => { if (document.visibilityState === 'visible' && navigator.onLine !== false) reessayer(); }, 12000);
    addEventListener('online', reessayer); if (etat.statut === 'en-cours' && etat.fait) reessayer();
    return () => { clearInterval(t); removeEventListener('online', reessayer); };
  }, [attente, etat.fait > 0]);
  // Un passage est demandé (lien, plan, recherche) : on ouvre la bonne page, et le verset s'éclaire un instant.
  useEffect(() => {
    const cle = `${code}/${c}/${vise || ''}`; if (!PAR_CODE[code] || demande.current === cle) return;
    demande.current = cle;
    const p = positionLecture.valeur, reprise = !!p && p.code === code && p.c === c && p.v === vise;
    ouvrir(code, Math.min(Math.max(1, c || 1), PAR_CODE[code].chapitres.length), vise || 1, { eclat: !!vise && !reprise });
  }, [code, c, vise]);
  const ouvrirPassage = (cd, ch, v) => {
    if (page && (cd !== page.code || ch !== page.c)) ecrirePile([...lirePile(), { code: page.code, c: page.c, v: page.de }]);
    setOuvert(''); ouvrir(cd, ch, v, { eclat: v > 1 });
  };
  // Ne plus attendre : la page d'avant est toujours là.
  const renoncer = () => { livre.current.appel++; setAttente(null); noterAdresse(page); if (versionVue.current !== version) modifierReglages({ versionBible: versionVue.current }); };
  const avant = lirePile().filter((x) => !page || x.code !== page.code || x.c !== page.c).pop();

  // Ce que la personne a posé sur les versets, et le verset du jour de « Ma journée avec Dieu ».
  const vj = lireReference(pasDuJour().pas.find((x) => x[0] === 'verset')?.[4] || ''), cleVj = vj ? cleVerset(vj.code, vj.c, vj.v) : '';
  useEffect(() => { const l = livre.current; l.notes = notes; l.jour = vj; l.redecorer(); }, [notes, cleVj, page]);

  /* ---------- la voix ---------- */
  const lu = deLaVoix(vx.id);
  // La voix lit la page ouverte, puis elle s'arrête. « Suivant » tourne la page et relance la voix ; avec « Lecture continue », la page tourne toute seule.
  const [ecoute, setEcoute] = useState(false), ecouteOn = useRef(false); ecouteOn.current = ecoute;
  const fil = useRef(null);   // le chapitre écouté sans rien sauter : noté comme lu à la dernière page
  const nomDit = (cd, ch) => (cd === 'PSA' ? ecrireReference({ code: cd, c: ch }) : ecrireReference({ code: cd, c: ch }).replace(/ (\d+)$/, ', chapitre $1')) + '.';
  const lirePage = async (depuis) => {
    const l = livre.current; let q = l?.pageLue(); if (!q) return;
    if (depuis > 0 && !q.versets.some((x) => x.v === depuis)) { suivi.current = true; await l.aller(q.code, q.c, depuis, { raison: 'voix' }); suivi.current = false; q = l.pageLue(); }
    const b = [], debut = q.p === 0, k = q.code + q.c, e = P.current.etape;
    if (debut) b[0] = { texte: nomDit(q.code, q.c) };
    q.versets.forEach((x) => { b[x.v] = { texte: x.texte }; });
    const suite = fil.current?.k === k && q.a <= fil.current.b;
    fil.current = { k, b: q.a, ok: suite ? fil.current.ok : !(depuis > 1) && (debut || (!!e?.v && q.versets[0].v <= e.v)) };
    const page = q.versets.map((x) => x.v); if (debut) page.unshift(0);
    lireAVoixHaute(idVoix(q.code, q.c), Array.from(b, (x) => x || {}), depuis, 0, page);
    nommerVoix(ecrireReference({ code: q.code, c: q.c }));
  };
  // La barre d'écoute s'ouvre d'abord (la page raccourcit un peu), puis la voix commence.
  const lire = (depuis) => { if (ecouteOn.current) { lirePage(depuis); return; } setEcoute(true); setTimeout(() => lirePage(depuis), 160); };
  const peutEcouter = langue === 'fr' && version === 'LSG';
  useEffect(() => {        // ouvert avec « Écouter » : la voix commence seule
    if (!page || !ecouter || page.code !== code || page.c !== c) return;
    oublierOrdre('ecouter');
    lire(vise > 1 ? vise : undefined);
  }, [ecouter, page?.code, page?.c]);
  // Le verset lu est coloré, mot après mot.
  useEffect(() => {
    const l = livre.current; if (!l) return;
    l.voix = lu && vx.index > 0 && vx.lecture ? { ...lu, v: vx.index } : null; l.redecorer();
  }, [vx.id, vx.index, vx.lecture]);
  useEffect(() => () => { if (deLaVoix(voix.valeur.id)) arreterVoix(); }, []);   // quitter la Bible arrête toujours la voix
  const barreVoix = ecoute && {
    active: !!lu, finie: !!lu && vx.termine,
    refVoix: (i) => (lu ? abrege(lu.code) + ' ' + lu.c + (i > 0 ? '.' + i : '') : ''),
    montrerVerset: (i) => livre.current.eclairer(i || 1),
    ecouter: () => lirePage(), suivant: () => pageSuivante(), fermer: () => { arreterVoix(); setEcoute(false); },
  };

  /* ---------- le plan de lecture ---------- */
  // Le plan avance quand la personne dit « J'ai lu », ou quand elle a écouté le chapitre en entier. Jamais parce qu'on feuillette.
  const ici = attente ? { code: attente.code, c: attente.c, de: 1, fin: 0 } : page || { code, c, de: 1, fin: 0 }, cles = (x) => clesDuChapitre(plan.valeur, x.code, x.c, depuisPlan ? portee : null);
  const clesPlan = clesDuChapitre(pl, ici.code, ici.c, depuisPlan ? portee : null), dejaLu = clesPlan.length > 0 && clesPlan.every((k) => pl.lus.includes(k));
  const etapes = pl && depuisPlan ? etapesPortee(pl, portee) : [], iEtape = etapes.findIndex((x) => x.code === ici.code && x.c === ici.c), etape = etapes[iEtape];
  const apres = (i) => etapes.slice(i + 1).find((x) => !x.lu) || etapes[i + 1], etapeSuivante = iEtape >= 0 ? apres(iEtape) : null;
  const finPassage = !attente && etape && page && (etape.v ? page.fin >= (etape.fin || etape.v) : page.derniere);
  const noterLu = (x) => { const k = cles(x), p = plan.valeur; if (p && k.length && !k.every((y) => p.lus.includes(y))) basculerLu(p, k, true); };
  const lienEtape = (x, ecoute) => `bible/lire/${x.code}/${x.c}${x.v ? '/' + x.v : ''}?plan=1${portee ? '&portee=' + portee : ''}${ecoute ? '&ecouter=1' : ''}`;
  const finDuPlan = () => { flammeVive(); notifier(portee === 'retard' ? 'Retard rattrapé. Tu es à jour !' : portee ? 'Lecture terminée. Bravo !' : 'Lecture du jour terminée. Bravo !'); retourVers('bible/plan'); };
  const jaiLu = () => { noterLu(ici); if (etapeSuivante) { remplacer(lienEtape(etapeSuivante)); } else finDuPlan(); };

  P.current.etape = etape;
  // « Suivant », quand la page est écoutée : la page d'après, ou la lecture suivante du plan. La voix reprend toute seule, puisque la personne écoutait.
  const pageSuivante = () => {
    if (etape && finPassage) { if (etapeSuivante) { arreterVoix(); remplacer(lienEtape(etapeSuivante, true)); } else { arreterVoix(); finDuPlan(); } return; }
    suivi.current = true; if (!livre.current.tourner(1, 'suivant')) suivi.current = false;
  };
  // La page est écoutée : elle reste ouverte. À la fin du passage, il est noté comme lu dans le plan.
  useEffect(() => {
    if (!lu || !vx.termine) return;
    const q = livre.current?.pageLue(); if (q && fil.current) fil.current.b = q.b;
    if (page && (page.derniere || finPassage) && fil.current?.ok) noterLu(lu);
    if (page?.derniere && arretFinChapitre()) { notifier("Minuterie : la lecture s'arrête ici. Bonne nuit !"); return; }
    if (reglages.valeur.boucleBible) { const t = setTimeout(() => lirePage(), 1200); return () => clearTimeout(t); }
    if (reglages.valeur.lectureContinue) { const t = setTimeout(() => pageSuivante(), 650); return () => clearTimeout(t); }   // Lecture continue : la page tourne avec la voix
  }, [vx.termine, vx.id, rg.lectureContinue, rg.boucleBible]);

  /* ---------- les versets touchés ---------- */
  const annuler = () => { livre.current.choisis.clear(); setSels([]); setOuvert(''); setNote(null); livre.current.redecorer(); };
  const clesSel = sels.map((v) => cleVerset(ici.code, ici.c, v)), favoris = clesSel.length > 0 && clesSel.every((k) => notes[k]?.favori);
  const plages = []; sels.forEach((v) => { const p = plages[plages.length - 1]; if (p && v === p[1] + 1) p[1] = v; else plages.push([v, v]); });
  const nums = plages.map(([d, f]) => (d === f ? d : `${d}-${f}`)).join(', '), chapitre = ecrireReference({ code: ici.code, c: ici.c }), refSel = sels.length ? `${chapitre}.${nums}` : '';
  const court = chapitre.length + nums.length > 9 ? `${abrege(ici.code)} ${ici.c}.${nums}` : `${chapitre}.${nums}`;
  const versets = livre.current?.texte(ici.code)?.[ici.c - 1] || [];
  const texteSel = sels.map((v) => (sels.length > 1 ? v + ' ' : '') + (versets[v - 1] || '').replace(/\n/g, ' ')).join(' ');
  const plus = (f) => () => { setOuvert(''); f(); };
  // La loupe : la recherche s'ouvre, et sa flèche ramène à cette page.
  const chercher = () => { memoriserPosition(ici.code, ici.c, page?.de || null); aller('bible/recherche'); };
  const nb = sels.length;
  if (!PAR_CODE[code]) return <div class="page"><p>Livre inconnu.</p></div>;
  const bas = ecoute ? 'voix' : etape ? 'plan' : '';

  return (
    <div class={'lb' + (nuit ? ' lb--nuit' : '') + (bas ? ' lb--bas' : '')} ref={racine} data-sans-defilement>
      {!nb ? (
        <div class="lb-tete">
          <button class="lb-tete__b" onClick={() => quitterVers('bible')} aria-label="Fermer la Bible"><Icone nom="retour" taille={24} trait={2.2} /></button>
          <button class="lb-ref" onClick={() => setOuvert('choix')} aria-label={`${chapitre}. Choisir un autre passage`}><span class={chapitre.length > 16 ? 'lb-ref__long' : ''}>{chapitre}</span><Icone nom="bas" taille={20} trait={2.4} /></button>
          <button class="lb-tete__b" onClick={chercher} aria-label="Rechercher dans la Bible"><Icone nom="recherche" taille={24} trait={2.2} /></button>
          <button class="lb-tete__b" onClick={() => setOuvert('aa')} aria-label="Taille du texte, lumière, écoute"><Icone nom="texte" taille={26} trait={2.2} /></button>
        </div>
      ) : (
        <div class="lb-tete lb-tete--sel" role="toolbar" aria-label={'Actions pour ' + refSel}>
          <button class="lb-tete__b" onClick={annuler} aria-label="Annuler"><Icone nom="fermer" taille={23} trait={2.2} /></button>
          <b class={'lb-tete__ref' + (court.length > 8 ? ' lb-tete__ref--long' : '')} aria-label={refSel}>{court}</b>
          <button class="lb-tete__b lb-tete__loupe" onClick={chercher} aria-label="Rechercher dans la Bible"><Icone nom="recherche" taille={22} trait={2.2} /></button>
          <button class="lb-tete__b" onClick={() => setOuvert(ouvert === 'couleurs' ? '' : 'couleurs')} aria-expanded={ouvert === 'couleurs'} aria-label="Surligner"><Icone nom="surligner" taille={22} trait={2.2} /></button>
          <button class="lb-tete__b" onClick={() => { setOuvert('note'); setNote(notes[clesSel[0]]?.note || ''); }} aria-label="Noter"><Icone nom="note" taille={22} trait={2.2} /></button>
          <button class="lb-tete__b" onClick={async () => { notifier((await copier(`« ${texteSel} » — ${refSel} (${version})`)) ? (nb > 1 ? 'Versets copiés' : 'Verset copié') : 'Copie impossible'); annuler(); }} aria-label="Copier"><Icone nom="copier" taille={21} trait={2.2} /></button>
          <button class="lb-tete__b" onClick={() => partagerVerset({ r: { code: ici.code, c: ici.c, v: sels[0] }, texte: texteSel, reference: refSel, version })} aria-label="Partager"><Icone nom="partager" taille={21} trait={2.2} /></button>
          {peutEcouter && <button class="lb-tete__b" onClick={() => { const v = sels[0]; annuler(); lire(v); }} aria-label="Écouter à partir de ce verset"><Icone nom="son" taille={22} trait={2.2} /></button>}
          <button class="lb-tete__b lb-tete__points" onClick={() => setOuvert(ouvert === 'plus' ? '' : 'plus')} aria-expanded={ouvert === 'plus'} aria-label="Autres actions"><Icone nom="points" taille={22} trait={2.6} /></button>
        </div>
      )}
      {nb > 0 && ouvert === 'couleurs' && (
        <div class="lb-couleurs" role="group" aria-label="Couleur du surlignage">
          {Object.entries(COULEURS).map(([nom, coul]) => <button style={{ background: coul }} aria-label={'Surligner en ' + nom} aria-pressed={clesSel.every((k) => notes[k]?.couleur === nom)} onClick={() => { surligner(clesSel, nom); annuler(); }} />)}
          <button class="lb-couleurs__gomme" aria-label="Effacer le surlignage" onClick={() => { surligner(clesSel, null); annuler(); }}><Icone nom="gomme" taille={21} /></button>
        </div>)}
      {nb > 0 && ouvert === 'plus' && (
        <div class="lb-plus" role="menu" aria-label="Autres actions">
          <button role="menuitem" onClick={plus(() => { basculerFavori(clesSel, !favoris); notifier(favoris ? 'Retiré des favoris' : nb > 1 ? nb + ' versets ajoutés aux favoris' : 'Ajouté aux favoris'); annuler(); })}><Icone nom="coeur" taille={21} /> {favoris ? 'Retirer des favoris' : 'Mettre en favori'}</button>
          <button role="menuitem" onClick={plus(() => partagerVerset({ r: { code: ici.code, c: ici.c, v: sels[0] }, texte: texteSel, reference: refSel, version }))}><Icone nom="appareil" taille={21} /> Partager en image</button>
          <button role="menuitem" onClick={plus(() => { const [d, f] = plages[0]; annuler(); aller(`montrer/${ici.code}/${ici.c}/${d}${plages.length === 1 && f > d ? '-' + f : ''}`); })}><Icone nom="agrandir" taille={21} /> Montrer en grand</button>
          <button class="lb-plus__loupe" role="menuitem" onClick={plus(chercher)}><Icone nom="recherche" taille={21} /> Rechercher dans la Bible</button>
        </div>)}

      <div class="lb-livre" ref={boite} role="document" aria-label={'Bible ouverte, ' + chapitre} />
      <button class="lb-cache" onClick={() => livre.current.tourner(-1)}>Page précédente</button>
      <button class="lb-cache" onClick={() => livre.current.tourner(1)}>Page suivante</button>
      <p class="lb-cache" role="status">{page ? `${chapitre}, versets ${page.de} à ${page.fin}` : ''}</p>
      <p class={'lb-aide' + (aide ? ' lb-aide--vue' : '')} aria-hidden={!aide}><span>Glisse le doigt pour tourner la page</span></p>
      {attente && <div class={'lb-attente' + (attente.echec ? ' lb-attente--echec' : '')} key={attente.code + attente.c + !!attente.echec} role="status">
        <FlammeJour taille={92} />
        <h2>{attente.echec ? `${chapitre} n'est pas encore sur ton téléphone` : `${chapitre} arrive…`}</h2>
        {attente.echec ? <>
          <p>Le réseau ne répond pas. Yeshaya réessaie tout seul.</p>
          <button class="mq-bouton" onClick={() => ouvrir(attente.code, attente.c, attente.v, attente.o)}><Icone nom="rejouer" taille={21} /> Réessayer</button>
          {etat.statut !== 'complet' && etat.statut !== 'indisponible' && <button class="lb-attente__second" disabled={etat.statut === 'en-cours'} onClick={() => telechargerIci(version, attente.code)}>{etat.statut === 'en-cours' ? `Téléchargement… ${etat.fait} / ${etat.total}` : 'Télécharger toute la Bible'}</button>}
        </> : <p class="lb-attente__lent">Le réseau est lent, un instant.</p>}
        {page && <button class="lb-attente__lien" onClick={renoncer}>Revenir à {ecrireReference({ code: page.code, c: page.c })}</button>}
      </div>}

      {bas === 'voix' && <div class="lb-pied"><LecteurBible lecture={barreVoix} /></div>}
      {bas === 'plan' && <div class="lb-pied">
        {finPassage
          ? <button class="mq-bouton lb-lu" onClick={jaiLu}><Icone nom="verifie" taille={20} trait={2.4} /><span>J'ai lu<small>{etapeSuivante ? 'Suivant : ' + etapeSuivante.libelle : 'Terminer'}</small></span></button>
          : <p class="lb-plan"><b>{portee === 'retard' ? 'Je rattrape mon retard' : portee.startsWith('avance:') ? 'Je lis plus loin' : portee ? 'Plan de lecture, jour ' + portee.slice(5) : 'Lecture du jour'}</b><span>{(portee !== 'retard' && etape.theme) || `${etapes.filter((x) => x.lu).length} sur ${etapes.length}`}</span><i aria-hidden="true"><u style={{ width: (etapes.filter((x) => x.lu).length / etapes.length) * 100 + '%' }} /></i></p>}
      </div>}

      {ouvert === 'choix' && <ChoixReference ici={page} avant={avant} fermer={() => setOuvert('')} choisir={ouvrirPassage} />}
      {ouvert === 'versions' && <ChoixVersion fermer={() => setOuvert('')} />}
      {ouvert === 'presentation' && <Panneau titre="Présentation du livre" fermer={() => setOuvert('')}><PresentationLivre code={ici.code} /></Panneau>}
      {ouvert === 'note' && nb > 0 && note !== null && (
        <Panneau titre={'Ma note sur ' + chapitre + '.' + sels[0]} haut fermer={() => { setOuvert(''); setNote(null); }}>
          <textarea class="champ" rows="4" maxLength={500} value={note} onInput={(e) => setNote(e.currentTarget.value)} aria-label={'Ma note sur ' + chapitre + '.' + sels[0]} ref={(el) => { if (el && !el.dataset.vu) { el.dataset.vu = 1; el.focus(); } }} />
          <div class="note-edition__pied">
            <span class="ligne__desc">{note.length} / 500</span>
            {notes[clesSel[0]]?.note && <button class="bouton bouton--contour bouton--petit" onClick={() => { ecrireNote(clesSel[0], ''); annuler(); notifier('Note supprimée'); }}>Supprimer</button>}
            <button class="bouton bouton--plein bouton--petit" onClick={() => { ecrireNote(clesSel[0], note); annuler(); notifier('Note enregistrée'); }}>Enregistrer</button>
          </div>
        </Panneau>)}
      {ouvert === 'aa' && (
        <Panneau titre="Taille du texte" fermer={() => setOuvert('')}>
          <div class="lb-seg" role="group" aria-label="Taille du texte">
            {[['petit', 'Petit', 15], ['moyen', 'Moyen', 18], ['grand', 'Grand', 22]].map(([k, t, px]) => <button aria-pressed={taille === k} style={{ fontSize: px + 'px' }} onClick={() => modifierReglages({ tailleBible: k })}>{t}</button>)}
          </div>
          <h3>Lumière</h3>
          <div class="lb-seg" role="group" aria-label="Lumière">
            {[['jour', 'Jour'], ['nuit', 'Nuit']].map(([k, t]) => <button aria-pressed={nuit === (k === 'nuit')} onClick={() => modifierReglages({ lumiereBible: (k === 'nuit') === themeNuit ? '' : k })}>{t}</button>)}
          </div>
          <div class="lb-lignes">
            {peutEcouter && <button onClick={() => { setOuvert(''); lire(); }}><Icone nom="son" taille={22} /> Écouter</button>}
            <button onClick={() => setOuvert('presentation')}><Icone nom="info" taille={22} /> Présentation du livre</button>
            <button onClick={() => setOuvert('versions')}><Icone nom="livres" taille={22} /> Version <small>{version}</small></button>
            {clesPlan.length > 0 && <button aria-pressed={dejaLu} onClick={() => { basculerLu(pl, clesPlan, !dejaLu); notifier(dejaLu ? 'Ce chapitre est remis à lire dans ton plan' : `${chapitre} noté comme lu dans ton plan`); }}><Icone nom="verifie" taille={22} /> {dejaLu ? 'Lu dans mon plan (annuler)' : "J'ai lu ce chapitre (mon plan)"}</button>}
            {etat.statut && etat.statut !== 'complet' && etat.statut !== 'indisponible' && <button disabled={etat.statut === 'en-cours'} onClick={() => telechargerIci(version)}><Icone nom="telecharger" taille={22} /> {etat.statut === 'en-cours' ? `Téléchargement… ${etat.fait} / ${etat.total}` : 'Télécharger pour lire sans internet'}</button>}
          </div>
        </Panneau>)}
    </div>
  );
}

// « bible/lire » sans passage : la dernière page lue, sinon l'Évangile de Jean.
export function allerLecture(pos) { remplacer(pos && PAR_CODE[pos.code] ? `bible/lire/${pos.code}/${pos.c}${pos.v ? '/' + pos.v : ''}` : 'bible/lire/JHN/1'); }

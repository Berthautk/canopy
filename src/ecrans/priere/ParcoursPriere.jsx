// Les écrans du parcours de prière (lot 1, 28 décembre 2026) : le thème, le temps, puis « Autres prières ».
// Un écran, une seule action. Les séances et les programmes restent dans leurs propres fichiers.
import { useEffect, useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { useConcentre, lireProgres } from '../../composants/PileCartes.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { useSignal } from '../../outils/signal.js';
import { leJour } from '../../outils/jour.js';
import { quitterVers, retour, aller } from '../../outils/routeur.js';
import { numeroDuJour, theme, dejaPriee, joursEcoules, chargerJour, sujetsDe, sujetsCourts, ficheDuJour, ficheAujourdhui } from '../../donnees/priereDuJour.js';
import { aiPrie, journal } from '../../donnees/priere.js';
import { compter } from '../../donnees/mesure.js';
import { pq, profilDe, commences, faitsDe, jourCourantPQ, etatJourPQ } from '../../donnees/pourQuelquun.js';
import { POUR_QUELQUUN } from '../../donnees/contenu.js';
import { lien, mesHeures, maFinDuJour, autreAujourdhui, prenomDe, AUTRE } from '../../donnees/couple.js';
import { jeune, rappelJeune } from '../../donnees/jeune.js';
import { retraite, rappelRetraite } from '../../donnees/retraite.js';
import { SeancePaul, cleDe } from './PriereDuJour.jsx';
import { ChoixTemps, Reprendre } from './Temps.jsx';
import { Sante } from './Jeune.jsx';

// Une prière du jour commencée et pas terminée : on repart du même sujet.
const repriseDe = (n) => ['complete', 'courte'].map((mode) => ({ mode, p: lireProgres('priere:' + cleDe(n, mode)) })).filter(({ p }) => p && p.i > 0 && p.i < p.total).sort((a, b) => (b.p.date || 0) - (a.p.date || 0))[0];
const enSeance = (r) => ({ mode: r.mode, depart: r.p.i, rythme: r.p.rythme, avecVoix: r.p.avecVoix });
const PAS_LA = "La prière du jour n'est pas encore sur ton téléphone. Vérifie ta connexion.";

// 1. Le thème du jour : la référence, le titre, « Prier maintenant », et le petit lien « Autres prières ».
export function EcranPriere() {
  useSignal(leJour); useSignal(ficheDuJour);
  const n = numeroDuJour() || 1, t = theme(n), priee = dejaPriee(useSignal(aiPrie), n);
  const [seance, setSeance] = useState(null), reprise = repriseDe(n);
  const reprendre = async () => {
    let j = ficheAujourdhui();
    try { j ||= await chargerJour(n); } catch { /* pas de réseau */ }
    if (!j) return notifier(PAS_LA);
    compter('priere-du-jour', 'paul-' + n);
    setSeance({ j, ...enSeance(reprise) });
  };
  if (seance) return <SeancePaul {...seance} fermer={() => setSeance(null)} />;
  return (
    <div class="ecran-prune prt">
      <h1>Prière</h1>
      <img class="prt__photo" src="/assets/accueil/bible-ouverte-prune.webp" alt="" width="772" height="372" />
      <div class="prt__bas">
        {t && <><p class="prt__quand">Aujourd'hui, {t.passage}</p><h2>{t.titre}</h2></>}
        {priee && !reprise && <p class="prt__fait"><Icone nom="verifie" taille={18} trait={3} /> Déjà priée aujourd'hui</p>}
        {reprise ? <button type="button" class="mq-bouton" onClick={reprendre}><Icone nom="priere" taille={22} trait={2.3} /> Reprendre ma prière</button>
          : <a class="mq-bouton" href="#/priere/temps"><Icone nom="priere" taille={22} trait={2.3} /> {priee ? 'Prier encore' : 'Prier maintenant'}</a>}
        <a class="prt__lien" href="#/priere/autres">Autres prières <Icone nom="chevron" taille={17} trait={2.6} /></a>
      </div>
    </div>
  );
}

// 2. Le temps : toucher une durée ouvre directement la prière. « n » : un jour passé ; sans numéro, la prière d'aujourd'hui.
export function TempsPriere({ n }) {
  useSignal(leJour); useSignal(ficheDuJour);
  const num = Number(n) || numeroDuJour() || 1, ouvert = !!theme(num) && num <= Math.max(1, joursEcoules());
  const [j, setJ] = useState(() => (num === numeroDuJour() ? ficheAujourdhui() : null) || null), [absent, setAbsent] = useState(false), [seance, setSeance] = useState(null), [neuf, setNeuf] = useState(false);
  useConcentre();
  useEffect(() => { let actif = true; setSeance(null); setAbsent(false); if (ouvert) chargerJour(num).then((x) => actif && setJ(x)).catch(() => actif && setAbsent(true)); return () => { actif = false; }; }, [num]);
  const lancer = (x) => { compter('priere-du-jour', 'paul-' + num); setSeance(x); };
  if (seance && j) return <SeancePaul j={j} {...seance} fermer={() => setSeance(null)} quitter={() => quitterVers('priere')} />;
  const reprise = j && !neuf && repriseDe(num), duree = (l) => `${l.length} min`;
  if (reprise) return <Reprendre ou={`Tu t'es arrêté au sujet ${reprise.p.i + 1} sur ${reprise.p.total}`} retour={() => retour('priere')} continuer={() => lancer(enSeance(reprise))} recommencer={() => setNeuf(true)} />;
  return <ChoixTemps titre="Combien de temps as-tu ?" retour={() => retour('priere')}
    options={!j ? [] : [
      { t: duree(sujetsCourts(j)), d: `L'essentiel, ${sujetsCourts(j).length} sujets`, faire: () => lancer({ mode: 'courte' }) },
      { t: duree(sujetsDe(j)), d: `Complète, ${sujetsDe(j).length} sujets`, faire: () => lancer({ mode: 'complete' }) },
    ]}>
    {!ouvert ? <p>Cette prière n'est pas encore ouverte.</p> : !j && <p>{absent ? PAS_LA : 'Un instant…'}</p>}
  </ChoixTemps>;
}

const Rang = ({ lien: l, icone, couleur, titre, texte }) => (
  <a class="mq-ligne mq-ligne--carre" href={l}><i class={'carre carre--' + couleur}><Icone nom={icone} taille={22} /></i>
    <span><b>{titre}</b><small>{texte}</small></span><Icone nom="chevron" taille={22} /></a>);
const nuitCommencee = () => { try { const e = JSON.parse(localStorage.getItem('yeshaya:nuit-en-cours')); return !!e && Date.now() - e.depuis < 20 * 3600e3; } catch { return false; } };

// 6. Autres prières : six lignes. Ce qui est déjà commencé se lit sous le nom.
export function AutresPrieres() {
  const v = useSignal(pq), sujets = useSignal(journal).filter((r) => !r.exaucee).length; useSignal(mesHeures); useSignal(lien);
  const id = commences(v).filter((x) => x !== 'couple-31').sort((a, b) => (b === v.etape) - (a === v.etape))[0], e = id && POUR_QUELQUUN.etapes.find((x) => x.id === id);
  const fini = e && !e.perpetuel && faitsDe(id, v).length >= e.duree, prenom = e && profilDe(id, v)?.nom;
  const n = e && jourCourantPQ(id, e.duree, v), suite = e && (etatJourPQ(id, n, v) === 'demain' ? `${prenom}, prié aujourd'hui, la suite demain` : `${prenom}, jour ${n}${e.perpetuel ? '' : ' sur ' + e.duree}`);
  const autre = lien.valeur?.relie && autreAujourdhui(), prie = maFinDuJour();
  const couple = !profilDe('couple-31', v) ? 'Une prière par jour, à deux' : prie ? "Prié aujourd'hui, la suite demain" : autre ? `${prenomDe(AUTRE[lien.valeur.moi])} ${autre.fin ? 'a prié, à ton tour' : 'est dans la prière'}` : "La prière d'aujourd'hui vous attend";
  const part = useSignal(retraite).enCours ? 'Ta retraite est commencée' : rappelJeune(useSignal(jeune))?.quoi === 'enCours' ? 'Ton jeûne est commencé' : 'Mettre du temps à part';
  return (
    <div class="page mq autres">
      <Rang lien="#/priere/pour-quelqu-un" icone="priere" couleur="orange" titre="Prier pour quelqu'un" texte={prenom && !fini ? suite : 'Un malade, un proche, les perdus'} />
      <Rang lien="#/priere/couple" icone="coeur" couleur="rose" titre="Prier en couple" texte={couple} />
      <Rang lien="#/priere/nuit" icone="lune" couleur="prune" titre="Nuit de prière" texte={nuitCommencee() ? 'Ta nuit est commencée : continue' : '3 h, 5 h ou 6 h 30'} />
      <Rang lien="#/priere/jeune-retraite" icone="jeune" couleur="vert" titre="Jeûne et retraite" texte={part} />
      <Rang lien="#/priere/journal" icone="journal" couleur="bleu" titre="Mon journal de prière" texte={sujets ? `${sujets} sujet${sujets > 1 ? 's' : ''} en prière` : 'Sujets et réponses de Dieu'} />
      <Rang lien="#/priere/demander" icone="demander-priere" couleur="corail" titre="Demander la prière" texte="Nous prions pour toi" />
      <a class="lien-doux" href="#/priere/jours">Revoir un jour passé</a>
    </div>
  );
}

// Jeûne et retraite : deux façons de mettre du temps à part. La santé reste toujours visible.
export function JeuneRetraite() {
  const j = rappelJeune(useSignal(jeune))?.quoi, r = rappelRetraite(useSignal(retraite));
  return (
    <div class="page mq autres jn">
      <Rang lien={j === 'enCours' ? '#/priere/jeune/aujourdhui' : '#/priere/jeune'} icone="jeune" couleur="vert" titre="Jeûner" texte={{ enCours: 'Ton jeûne est commencé : continue', aujourdhui: "Tu as choisi de jeûner aujourd'hui", demain: 'Tu as choisi de jeûner demain' }[j] || 'Un jour pour chercher Dieu'} />
      <Rang lien={r === 'enCours' ? '#/priere/retraite/maintenant' : '#/priere/retraite'} icone="retraite" couleur="prune" titre="Faire une retraite" texte={{ enCours: 'Ta retraite est commencée : continue', aujourdhui: "C'est aujourd'hui", demain: "C'est demain" }[r] || 'Deux heures, une matinée ou une journée'} />
      <Sante />
    </div>
  );
}

export const ouvrirTemps = (n) => aller('priere/temps' + (n && n !== numeroDuJour() ? '/' + n : ''));

import { useEffect, useState } from 'preact/hooks';
import { Icone } from './Icone.jsx';
import { ChampHeure } from './ChampHeure.jsx';
import { notifier } from './Notification.jsx';
import { useSignal } from '../outils/signal.js';
import { lienGoogleAgenda, telechargerAgenda } from '../outils/agenda.js';
import { rythme, chargerRythme, sauverRythme } from '../donnees/rythme.js';
import { journeeFinie } from '../donnees/journee.js';
import { compter } from '../donnees/mesure.js';

// Proposé une fois la première journée terminée : « À quelle heure veux-tu revenir demain ? ».
// Deux gestes : choisir l'heure, puis la mettre dans l'agenda. « Pas maintenant » : on repropose après 3 jours, puis plus jamais.
const CLE = 'yeshaya:rappel-jour', ID = 'temps-avec-dieu', PAUSE = 3 * 864e5;
const HEURES = [['05:30', 'Tôt le matin'], ['07:00', 'Le matin'], ['12:30', 'À midi'], ['21:00', 'Le soir']];
const lire = () => { try { return JSON.parse(localStorage.getItem(CLE) || '{}'); } catch { return {}; } };

export function RappelJour() {
  const r = useSignal(rythme); useSignal(journeeFinie);
  const finie = journeeFinie.valeur;   // lu directement : l'accueil peut l'avoir changé juste avant notre abonnement
  const [etat, setEtat] = useState(lire), [heure, setHeure] = useState('05:30'), [autre, setAutre] = useState(false), [pret, setPret] = useState(false);
  useEffect(() => { chargerRythme().then(() => setPret(true)); }, []);
  const garder = (n) => { try { localStorage.setItem(CLE, JSON.stringify(n)); } catch { /* stockage indisponible */ } setEtat(n); };
  if (!finie || !pret || etat.fini) return null;

  const item = r?.items?.find((x) => x.id === ID);
  if (item && etat.agenda) return (
    <section class="carte bloc rappel-jour" aria-label="Mettre le rappel dans mon agenda">
      <h2><Icone nom="calendrier" taille={22} /> Dernier geste : ton agenda</h2>
      <p>Rendez-vous chaque jour à <b>{item.heure.replace(':', ' h ')}</b>. C'est l'agenda de ton téléphone qui te préviendra, même quand Yeshaya est fermée.</p>
      <a class="bouton bouton--or" href={lienGoogleAgenda(item)} target="_blank" rel="noopener noreferrer" onClick={() => compter('rappel-jour', 'google')}>Mettre dans Google Agenda</a>
      <button class="bouton bouton--contour" onClick={() => { telechargerAgenda([item]); compter('rappel-jour', 'fichier'); notifier('Ouvre le fichier pour ajouter le rappel à ton agenda.'); }}>Autre agenda (iPhone, Samsung…)</button>
      <p class="ligne__desc">Dans l'agenda, vérifie la ligne « Notification », puis touche « Enregistrer ».</p>
      <button class="lien rappel-jour__fin" onClick={() => garder({ fini: true })}>C'est fait</button>
    </section>
  );

  if (r?.items?.length) return null;   // la personne a déjà réglé ses propres rappels
  if (etat.refus >= 2 || (etat.le && Date.now() - etat.le < PAUSE)) return null;
  const valider = async () => {
    await sauverRythme({ ...(rythme.valeur || {}), items: [{ id: ID, libelle: 'Mon temps avec Dieu', activite: 'priere', heure, minutes: 10, lien: '#/accueil', jours: [0, 1, 2, 3, 4, 5, 6] }], cree: new Date().toISOString() });
    garder({ agenda: true }); compter('rappel-jour', 'heure');
  };
  return (
    <section class="carte bloc rappel-jour" aria-label="Choisir l'heure de mon rappel">
      <h2><Icone nom="cloche" taille={22} /> À quelle heure veux-tu revenir demain ?</h2>
      <p>Choisis ton moment avec Dieu. Un petit rappel t'aidera à ne pas l'oublier.</p>
      <div class="puces">
        {HEURES.map(([h, l]) => <button aria-pressed={!autre && heure === h} onClick={() => { setAutre(false); setHeure(h); }}>{l} · {h.replace(':', ' h ')}</button>)}
        <button aria-pressed={autre} onClick={() => setAutre(true)}>Une autre heure</button>
      </div>
      {autre && <ChampHeure valeur={heure} surChangement={setHeure} />}
      <button class="bouton bouton--or" onClick={valider}>Me rappeler chaque jour à {heure.replace(':', ' h ')}</button>
      <button class="lien rappel-jour__fin" onClick={() => garder({ refus: (etat.refus || 0) + 1, le: Date.now() })}>Pas maintenant</button>
    </section>
  );
}

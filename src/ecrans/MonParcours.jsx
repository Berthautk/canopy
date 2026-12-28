// L'accueil du nouveau converti : « Mon parcours ». Il suit le thème où il en est avec son berger (ou à son rythme) : lire, apprendre, répondre, prier.
// La prière est la même pour tous ; la lecture, la leçon et le carnet dépendent de son parcours.
import { useEffect, useState } from 'preact/hooks';
import { Icone, FlammeJour } from '../composants/Icone.jsx';
import { useSignal } from '../outils/signal.js';
import { leJour } from '../outils/jour.js';
import { aller } from '../outils/routeur.js';
import { ecrireReference, lireReference } from '../bible/references.js';
import { lienDisciple, accueilAChange, accueilConnu } from '../donnees/suivi.js';
import { lireCarnet, compteReponses } from '../donnees/carnet.js';
import { activitesDuJour, cocherActivite } from '../donnees/programme.js';
import { faitsJour, noterJourneeFinie } from '../donnees/journee.js';
import { lectures } from '../donnees/lectures.js';
import { parcours } from '../donnees/priere.js';
import { rendezVousAVenir, dateDe } from '../donnees/rendezVous.js';
import { jeune } from '../donnees/jeune.js';
import { retraite } from '../donnees/retraite.js';
import { ligneJeune } from './priere/Jeune.jsx';
import { ligneRetraite } from './priere/Retraite.jsx';
import { pasDe, pasSuivant, useFiche } from './accompagner/Accompagner.jsx';

const maj = (t) => t.charAt(0).toUpperCase() + t.slice(1);
// « Jeudi 17 h », « Demain 9 h 30 », « Aujourd'hui 17 h » ; plus loin qu'une semaine : « Jeudi 14 janvier, 17 h ».
export function quandCourt(rdv, maintenant = new Date()) {
  const d = dateDe(rdv); if (!d) return '';
  const jour = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), e = Math.round((jour(d) - jour(maintenant)) / 864e5);
  const h = `${d.getHours()} h${d.getMinutes() ? ' ' + String(d.getMinutes()).padStart(2, '0') : ''}`;
  return e <= 0 ? `Aujourd'hui ${h}` : e === 1 ? `Demain ${h}` : e < 7 ? `${maj(d.toLocaleDateString('fr-FR', { weekday: 'long' }))} ${h}` : `${maj(d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }))}, ${h}`;
}

export const LigneAccueil = ({ sur, titre, icone, lettre, couleur = 'orange', lien, faire }) => {
  const T = lien ? 'a' : 'button';
  return (
    <T class="mq-ligne mq-ligne--carre une-ligne" {...(lien ? { href: lien } : { type: 'button', onClick: faire })}>
      <i class={'carre carre--' + couleur} aria-hidden="true">{lettre || <Icone nom={icone} taille={23} />}</i><span>{sur && <small>{sur}</small>}<b>{titre}</b></span><Icone nom="chevron" taille={22} /></T>);
};
// Un rendez-vous, sur l'accueil : pour le berger « Préparer la rencontre », pour le converti « Rencontre avec ton berger ».
export function ligneRencontre(r) {
  if (!r) return null;
  if (r.role === 'berger') return { sur: `${quandCourt(r.rdv)}, avec ${r.avec}`, titre: 'Préparer la rencontre', lettre: (r.avec[0] || '?').toUpperCase(), couleur: 'rose', lien: `#/accompagner/encadreur/${r.id}/avant` };
  const q = quandCourt(r.rdv), auj = q.startsWith("Aujourd'hui");
  return { sur: auj ? q.slice(12) + (r.lieu ? ', ' + r.lieu : '') : q, titre: auj ? "Aujourd'hui, rencontre avec ton berger" : 'Rencontre avec ton berger', icone: 'main-coeur', couleur: 'prune', lien: '#/accompagner/disciple', auj };
}

const CLE_FINI = 'yeshaya:parcours-fini';
// Le parcours est terminé et la personne a choisi « Ma journée avec Dieu ». Si son berger lui remet un autre thème, son parcours revient.
export const parcoursQuitte = (l) => { try { return !!l && localStorage.getItem(CLE_FINI) === l.pas; } catch { return false; } };

function LigneConverti({ l }) {
  const j = ligneJeune(useSignal(jeune)), r = ligneRetraite(useSignal(retraite));
  const rdv = ligneRencontre(rendezVousAVenir(new Date(), l).find((x) => x.role === 'disciple'));
  const x = (rdv?.auj && rdv) || j || r || rdv
    || (l.mode === 'attente' ? { sur: `Donne ce numéro à ton berger : ${l.numero}`, titre: 'Ton berger doit donner son accord', icone: 'main-coeur', couleur: 'prune', lien: '#/accompagner/disciple' }
      : l.mode === 'relie' ? { sur: 'Ta rencontre s\'affichera ici', titre: 'Mon berger et mon carnet', icone: 'main-coeur', couleur: 'prune', lien: '#/accompagner/disciple' }
        : { sur: "Pour ne pas marcher seul", titre: 'Trouver un berger', icone: 'main-coeur', couleur: 'prune', lien: '#/accompagner/trouver' });
  return <LigneAccueil {...x} />;
}

// Sous la carte du chemin : le parcours qui l'attend juste après.
export function LigneThemeParcours({ l }) {
  const p = pasDe(l.pas) || pasDe('pas-01-le-salut');
  return <LigneAccueil sur={`Ensuite, mon parcours, thème ${p.numero}`} titre={p.titre} icone="debut" lien="#/accompagner/disciple" />;
}

export function CarteParcours({ finir, avant }) {
  const l = useSignal(lienDisciple);
  useSignal(leJour); useSignal(faitsJour); useSignal(lectures); useSignal(parcours);
  const p = pasDe(l.pas) || pasDe('pas-01-le-salut'), f = useFiche(p.id).f;
  const [, refaire] = useState(0), [mot, setMot] = useState(accueilAChange);
  useEffect(() => { if (mot) accueilConnu(); }, []);
  const rep = f ? compteReponses(f, lireCarnet(p.id)) : null, rempli = !!rep && rep.total > 0 && rep.fait >= rep.total;
  const { pas, lecture, reco } = activitesDuJour({ ...l, pas: p.id }, f, rempli);
  const nb = pas.filter((x) => x[4]).length, suite = pas.find((x) => !x[4]);
  useEffect(() => { if (pas.length && !suite) noterJourneeFinie(); }, [!suite]);
  const termine = l.mode === 'relie' ? l.semaine?.termine && l.semaine.pas === l.pas : l.mode === 'seul' && rempli && !pasSuivant(p.id, l.reste);
  // On retient le lien avant de cocher : sinon le bouton passe au pas suivant pendant le toucher.
  const ouvrir = ([id, , , lien]) => (e) => { e.preventDefault(); if (id === 'parole' || id === 'enseignement' || (id === 'carnet' && rempli)) cocherActivite({ ...l, pas: p.id }, id); refaire((n) => n + 1); aller(lien.replace(/^#\//, '')); };
  const r = lecture && lireReference(lecture), lu = r ? ecrireReference(r) : lecture;
  const ligne = [lu, reco ? "et l'enseignement choisi par ton berger" : rempli ? 'et ton carnet à relire' : 'et ta question du jour'].filter(Boolean).join(', ');
  return (
    <>
      <section class="mq-journee" aria-label="Mon parcours">
        <span class="mq-journee__flamme" role="img" aria-label={`${nb} étape${nb > 1 ? 's' : ''} sur ${pas.length}`}><FlammeJour part={pas.length ? nb / pas.length : 0} taille={92} /></span>
        <h2>Mon parcours, {p.volume > 1 || p.volume === 0 ? `volume ${p.volume}, ` : ''}thème {p.numero}</h2>
        <p class="mq-journee__titre">{p.titre}</p>
        {termine ? <p class="mq-journee__ref">Tu as fini ton parcours. Gloire à Dieu !</p> : f && <p class="mq-journee__ref mq-journee__auj">Aujourd'hui : {ligne}</p>}
        {termine ? <div class="mq-journee__fin">
          <button type="button" class="mq-bouton" onClick={() => { try { localStorage.setItem(CLE_FINI, l.pas); } catch { /* sans importance */ } finir(); }}>Ma journée avec Dieu<Icone nom="chevron" taille={21} trait={2.8} /></button>
          <a href="#/accompagner/disciple">Revoir mon parcours</a></div> : <>
          <ol class="mq-trois mq-trois--4" style={{ '--n': pas.length }}>
            {pas.map((x) => { const [id, verbe, icone, lien, fait] = x; return (
              <li class={fait ? 'mq-trois--fait' : suite === x ? 'mq-trois--suivant' : ''}>
                <a href={lien} onClick={ouvrir(x)} aria-label={verbe + (fait ? ' (fait)' : '')}><i class="mq-rond" aria-hidden="true"><Icone nom={fait ? 'verifie' : icone} taille={fait ? 22 : 23} trait={fait ? 3 : 2} /></i><b>{verbe}</b></a>
              </li>); })}
          </ol>
          {suite ? <a class="mq-bouton" href={suite[3]} onClick={ouvrir(suite)}>{nb === 0 ? 'Commencer' : 'Continuer : ' + suite[1].toLowerCase()}<Icone nom="chevron" taille={21} trait={2.8} /></a>
            : <p class="mq-termine"><Icone nom="verifie" taille={22} trait={3} /> Journée terminée</p>}</>}
      </section>
      {mot && <div class="mot-accueil" role="status"><p>Ton accueil a changé. Ton parcours et tes réponses sont toujours là.</p><button type="button" onClick={() => setMot(false)}>D'accord</button></div>}
      {avant}
      <LigneConverti l={l} />
    </>
  );
}

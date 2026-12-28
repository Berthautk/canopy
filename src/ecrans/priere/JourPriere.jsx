import { useState, useEffect } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { lireReference, ecrireReference, PAR_CODE } from '../../bible/references.js';
import { SeancePaul } from './PriereDuJour.jsx';
import { PassageCite } from './Priere.jsx';
import { Couverture } from '../../composants/Lecteur.jsx';
import { aller } from '../../outils/routeur.js';
import { THEMES, numeroDuJour, rangFiche, dejaPriee, ficheDeRang, joursEcoules, avantLeDebut, dateDuJour, dateLongue, jourDuMois, theme, chargerJour, aLecon, passageMedite } from '../../donnees/priereDuJour.js';
import { useSignal } from '../../outils/signal.js';
import { aiPrie } from '../../donnees/priere.js';

const IMAGE = '/assets/priere/mains-levees.webp';
// « Passage : Galates 2.16-21 ; 3.11 (Habacuc 2.4) » : on ne montre sous forme de carte que les passages qui se lisent seuls.
const passagesLisibles = (p) => p.split(';').map((x) => x.replace(/\(.*?\)/g, '').trim()).filter((x) => x && lireReference(x));

// « Lire le chapitre » : les chapitres du passage, chacun une seule fois.
// « Galates 2.16-21 et 3.11 (Habacuc 2.4) » → Galates 2, Galates 3 ; « Actes 13.1-4 ; 14.21-23 » → Actes 13, Actes 14.
// Les textes cités entre parenthèses ne sont pas repris.
function chapitresDuPassage(p) {
  const res = []; let livre = '';
  for (const brut of p.replace(/\(.*?\)/g, '').split(/;| et /)) {
    let x = brut.trim(); if (!x) continue;
    if (/^\d{1,3}[.:]/.test(x)) x = livre + ' ' + x;                         // « 3.11 » : même livre que la partie d'avant
    const r = lireReference(x) || lireReference(x.replace(/[-–]\s*\d{1,3}\s*$/, ''));   // « Philémon 4-21 »
    if (!r) continue;
    livre = PAR_CODE[r.code].nom;
    if (!res.some((y) => y.code === r.code && y.c === r.c)) res.push(r);
  }
  return res;
}

// La fiche d'un jour de « Prier comme Paul » : côté Enseignement (thème, passage, introduction) et côté Prière (points, déclaration, verset).
export function JourPriere({ n, guide, courte }) {
  const num = n === 'aujourdhui' || !n ? numeroDuJour() || 1 : Number(n);
  const t = theme(num);
  const [j, setJ] = useState(null);
  const [priere, setPriere] = useState(null);
  useEffect(() => { setJ(null); setPriere(null); let actif = true; chargerJour(num).then((x) => actif && setJ(x)).catch(() => {}); return () => { actif = false; }; }, [num]);
  useEffect(() => { if (guide && j) setPriere({ mode: courte ? 'courte' : 'complete', avecVoix: true }); }, [j]);
  if (!t) return <div class="page"><p class="ligne__desc">Cette fiche n'existe pas.</p><a class="bouton bouton--contour" href="#/priere/jours">Voir les jours</a></div>;
  if (num > Math.max(1, joursEcoules())) return (
    <div class="page"><p class="ligne__desc">Cette fiche sera disponible le {dateDuJour(num)}, à minuit (heure de Douala).</p><a class="bouton bouton--contour" href="#/priere/jours">Voir les jours</a></div>);
  if (!j) return <div class="page"><p class="verset__attente">Chargement de la prière du jour…</p></div>;
  const lisibles = passagesLisibles(j.passage);
  const avecLecon = aLecon(j);
  const chapitres = chapitresDuPassage(j.passage);
  const suivant = ficheDeRang(rangFiche(num) + 1), suivantOk = suivant !== num && rangFiche(num) + 1 <= joursEcoules(), auj = num === numeroDuJour();
  return (
    <div class="page theme-page">
      <Couverture image={IMAGE} haut={'Prier comme Paul · ' + dateLongue(j.jour)} titre={j.titre} sous={j.passage}
        principal={{ t: 'Prier maintenant', faire: () => aller('priere/temps' + (auj ? '' : '/' + num)) }}
        second={avecLecon ? { t: auj ? "Lire d'abord la méditation" : "Lire d'abord l'enseignement", icone: 'bible', faire: () => aller(auj ? 'bible/meditation' : 'priere/lecon/' + num) } : null} />
      <details class="couv-plus" open={!avecLecon}><summary>Le passage et la déclaration du jour</summary>
        {!avecLecon && <p>{j.introduction}</p>}
        {(avecLecon ? passageMedite(j) : lisibles).map((r) => <PassageCite reference={r} />)}
        {chapitres.map((r) => <a class="bouton bouton--contour jp-lire__bouton" href={`#/bible/lire/${r.code}/${r.c}${r.v ? '/' + r.v : ''}`}><Icone nom="bible" taille={18} /> Lire le chapitre : {ecrireReference({ code: r.code, c: r.c })}</a>)}
        <h3>Déclaration à redire dans la journée</h3><p>{j.declaration}</p>
        <h3>Verset à garder en tête</h3><p>« {j.verset.texte} » ({j.verset.reference})</p>
      </details>
      {suivantOk && <a class="mq-ligne couv-suite" href={'#/priere/jour/' + suivant}><span><b>Le jour suivant</b><small>{theme(suivant).titre}</small></span><Icone nom="chevron" taille={20} /></a>}
      <a class="lien theme-page__retour" href="#/priere/jours">Voir tous les jours</a>
      {priere && <SeancePaul j={j} {...priere} fermer={() => setPriere(null)} retour="Revenir à la fiche du jour" />}
    </div>
  );
}

// Les jours du parcours : ceux déjà ouverts se relisent, les autres s'ouvrent à leur date.
export function JoursPriere() {
  const ecoule = joursEcoules(), auj = numeroDuJour();
  const faits = useSignal(aiPrie);
  return (
    <div class="page">
      <h2 class="titre-section">Prier comme Paul</h2>
      <a class="mq-ligne mq-ligne--carre" style="margin-bottom:12px" href="#/grandir/lecons-du-jour"><i class="carre carre--prune"><Icone nom="enseignements" taille={22} /></i><span><b>Tous les enseignements du jour</b><small>Relire l'enseignement d'un jour passé</small></span><Icone nom="chevron" taille={22} /></a>
      <p class="ligne__desc" style="margin:-4px 4px 10px">{avantLeDebut() ? `Le parcours commence le ${dateDuJour(1)}.` : `Du ${dateDuJour(THEMES[0].jour).replace(/^\S+ /, '')} au ${dateDuJour(THEMES[THEMES.length - 1].jour).replace(/^\S+ /, '')}. À minuit, la fiche suivante remplace celle de la veille.`}</p>
      <div class="liste">{THEMES.map((x) => {
        const ouvert = x.jour <= Math.max(1, ecoule) && !(avantLeDebut() && x.jour > 1), fait = dejaPriee(faits, x.jour);
        return (
          <a class={'carte ligne' + (x.jour === auj ? ' theme--maintenant' : '')} href={ouvert ? '#/priere/jour/' + x.jour : undefined} style={ouvert ? '' : 'opacity:.55'} aria-disabled={!ouvert}>
            <span class="ligne__icone" style="font-weight:700">{jourDuMois(x.jour)}</span>
            <span class="ligne__corps"><span class="ligne__titre" style="display:block">{x.titre}{x.jour === auj && <span class="pastille pastille--or pastille--mini">Aujourd'hui</span>}</span>
              <span class="ligne__desc">{ouvert ? dateLongue(x.jour) : 'Dès le ' + dateDuJour(x.jour)} · {x.passage}{fait ? ' · Déjà priée' : ''}</span></span>
            {ouvert && <Icone nom="chevron" taille={20} />}
          </a>); })}</div>
    </div>
  );
}

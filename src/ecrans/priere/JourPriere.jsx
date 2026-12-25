import { useState, useEffect } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { lireReference, ecrireReference, PAR_CODE } from '../../bible/references.js';
import { SeancePaul, ChoixDuree } from './PriereDuJour.jsx';
import { PlanTheme, PassageCite, useHauteurEntete } from './Priere.jsx';
import { THEMES, numeroDuJour, rangFiche, dejaPriee, ficheDeRang, joursEcoules, avantLeDebut, dateDuJour, dateLongue, jourDuMois, theme, chargerJour, aLecon, passageMedite } from '../../donnees/priereDuJour.js';
import { useSignal } from '../../outils/signal.js';
import { TexteLecon } from './LeconPaul.jsx';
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
  const [mode, setMode] = useState('courte');
  useHauteurEntete();
  useEffect(() => { setJ(null); setPriere(null); let actif = true; chargerJour(num).then((x) => actif && setJ(x)).catch(() => {}); return () => { actif = false; }; }, [num]);
  useEffect(() => { if (guide && j) setPriere({ mode: courte ? 'courte' : 'complete', avecVoix: true }); }, [j]);
  if (!t) return <div class="page"><p class="ligne__desc">Cette fiche n'existe pas.</p><a class="bouton bouton--contour" href="#/priere/jours">Voir les jours</a></div>;
  if (num > Math.max(1, joursEcoules())) return (
    <div class="page"><p class="ligne__desc">Cette fiche sera disponible le {dateDuJour(num)}, à minuit (heure de Douala).</p><a class="bouton bouton--contour" href="#/priere/jours">Voir les jours</a></div>);
  if (!j) return <div class="page"><p class="verset__attente">Chargement de la prière du jour…</p></div>;
  const lisibles = passagesLisibles(j.passage);
  const avecLecon = aLecon(j);
  const decision = avecLecon ? j.lecon.paragraphes.find((x) => /^Ma décision\s*:/.test(x)) : null;
  const chapitres = chapitresDuPassage(j.passage);
  const suivant = ficheDeRang(rangFiche(num) + 1), suivantOk = suivant !== num && rangFiche(num) + 1 <= joursEcoules();
  const allerA = (a) => document.getElementById(a)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <div class="page theme-page">
      <div class="theme-hero">
        <img src={IMAGE} alt="" />
        <p class="jp-titre-fixe">Prier comme Paul</p>
        <div class="theme-hero__texte"><span class="pastille pastille--or">{dateLongue(j.jour)}</span><h2>{j.titre}</h2></div>
      </div>
      <button class="bouton bouton--or pj-haut" onClick={() => allerA('t-prier')}><Icone nom="priere" taille={20} /> Prier maintenant</button>
      <PlanTheme etapes={[['t-comprendre', 'La leçon'], ['t-prier', 'Prière']]} />
      {avecLecon ? (
      // Le jour a sa leçon : on arrive ici après la méditation. On relit le passage et sa décision, puis on prie.
      <section id="t-comprendre" class="theme-etape">
        <h2 class="theme-etape__titre"><span class="theme-etape__num">1</span> La leçon du jour</h2>
        <div class="carte bloc theme-etape__corps">
          <p class="theme-etape__intertitre">Le passage du jour</p>
          {passageMedite(j).map((r) => <PassageCite reference={r} />)}
          <details class="jp-lecon"><summary>Relire la leçon : {j.lecon.titre}</summary>
            <div class="meditation__texte"><TexteLecon f={j} va={() => ({})} /></div></details>
          {decision && <><p class="theme-etape__intertitre">Ma décision du jour</p><p>{decision.replace(/^Ma décision\s*:\s*/, '')}</p></>}
          <p class="ligne__desc">Pour aller plus loin, ta prière suit tout le passage : <TexteRefs texte={j.passage} />.</p>
          <a class="bouton bouton--contour jp-lire__bouton" href={num === (numeroDuJour() || 1) ? '#/bible/meditation' : '#/priere/lecon/' + num}>
            <Icone nom="ampoule" taille={18} /> Revoir la méditation</a>
        </div>
      </section>
      ) : (
      <section id="t-comprendre" class="theme-etape">
        <h2 class="theme-etape__titre"><span class="theme-etape__num">1</span> La leçon du jour</h2>
        <div class="carte bloc theme-etape__corps">
          <p class="theme-etape__intertitre">Passage du jour : <TexteRefs texte={j.passage} /></p>
          <p>{j.introduction}</p>
          {lisibles.map((r) => <PassageCite reference={r} />)}
          {chapitres.length > 0 && <div class="jp-lire">
            {chapitres.map((r) => <a class="bouton bouton--contour jp-lire__bouton" href={`#/bible/lire/${r.code}/${r.c}${r.v ? '/' + r.v : ''}`}>
              <Icone nom="bible" taille={18} /> Lire le chapitre : {ecrireReference({ code: r.code, c: r.c })}</a>)}
          </div>}
        </div>
      </section>
      )}
      <section id="t-prier" class="theme-etape">
        <section class="carte demarrer-priere">
          <h3><Icone nom="priere" taille={22} /> Combien de temps as-tu ?</h3>
          <ChoixDuree j={j} mode={mode} choisir={setMode} />
          <button class="bouton bouton--or demarrer-priere__go" onClick={() => setPriere({ mode })}><Icone nom="lecture" taille={20} /><span class="demarrer-priere__go-txt">Prier maintenant<small>Un point à la fois, à voix haute si tu peux</small></span></button>
          <button class="lien pj-reglages" onClick={() => setPriere({ mode, cartes: true })}>Choisir le temps par point et la voix</button>
        </section>
        <section class="carte bloc jp-fin" style="margin-top:12px"><h3>Déclaration à redire dans la journée</h3><p>{j.declaration}</p></section>
        <blockquote class="passage-cite" style="margin-top:12px"><p class="theme-etape__intertitre" style="margin-top:0">Verset à garder en tête</p><p>« {j.verset.texte} »</p><span class="passage-cite__ref"><Icone nom="bible" taille={16} /> {j.verset.reference}</span></blockquote>
      </section>
      {suivantOk && <a class="carte ligne theme-suivant" href={'#/priere/jour/' + suivant}>
        <span class="ligne__icone"><Icone nom="priere" /></span>
        <span class="ligne__corps"><span class="pastille pastille--mini">Demain · {dateLongue(suivant)}</span><span class="ligne__titre" style="display:block">{theme(suivant).titre}</span></span>
        <Icone nom="chevron" taille={20} />
      </a>}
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

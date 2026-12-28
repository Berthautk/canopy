import { useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { useRetourFerme } from '../../composants/PileCartes.jsx';
import { LIVRES, PAR_CODE, ecrireReference } from '../../bible/references.js';

// Les livres, par famille. La couleur aide à retrouver sa place d'un coup d'œil.
const G = (titre, a, b, teinte) => ({ titre, livres: LIVRES.slice(a - 1, b), teinte });
const FAMILLES = {
  at: [G('La Loi', 1, 5, 1), G('Histoire', 6, 17, 2), G('Poésie et sagesse', 18, 22, 3), G('Grands prophètes', 23, 27, 4), G('Petits prophètes', 28, 39, 5)],
  nt: [G('Évangiles et Actes', 40, 44, 1), G('Lettres de Paul', 45, 57, 2), G('Autres lettres', 58, 65, 3), G('Prophétie', 66, 66, 4)],
};
const nomLivre = (code, c) => (c ? ecrireReference({ code, c }) : PAR_CODE[code].nom);
const testament = (code) => (LIVRES.indexOf(PAR_CODE[code]) >= 39 ? 'nt' : 'at');

// Choisir le livre, puis le chapitre, puis le verset. La flèche, ou la touche retour du téléphone, revient à l'étape précédente.
// « ici » : la page ouverte ; « depart » : 'AT', 'NT' ou le code d'un livre (anciens liens) ; « avant » : le passage quitté, pour y revenir.
export function ChoixReference({ ici, depart = '', avant, choisir, fermer }) {
  const premier = PAR_CODE[depart] ? depart : null;
  const [onglet, setOnglet] = useState(depart === 'AT' ? 'at' : depart === 'NT' ? 'nt' : testament(premier || ici?.code || 'JHN'));
  const [code, setCode] = useState(premier), [c, setC] = useState(premier && PAR_CODE[premier].chapitres.length === 1 ? 1 : 0);
  const haut = () => document.querySelector('.cr__corps')?.scrollTo(0, 0);
  const seul = code && PAR_CODE[code].chapitres.length === 1;
  const retour = () => { haut(); if (c && !seul) setC(0); else if (code) { setOnglet(testament(code)); setCode(null); setC(0); } else fermer(); };
  useRetourFerme(retour);
  const livre = (x) => { haut(); setCode(x); setC(PAR_CODE[x].chapitres.length === 1 ? 1 : 0); };   // un seul chapitre (Jude) : directement au verset
  const nb = code && (c ? PAR_CODE[code].chapitres[c - 1] : PAR_CODE[code].chapitres.length);
  return (
    <div class="cr" role="dialog" aria-modal="true" aria-label="Choisir un passage">
      <div class="cr__tete">
        <button class="cr__rond" onClick={retour} aria-label="Retour"><Icone nom="retour" taille={22} trait={2.2} /></button>
        <h2>{code ? nomLivre(code, c) : 'Choisis un livre'}</h2>
      </div>
      <div class="cr__corps">
        {!code && <>
          <div class="cr__onglets" role="group" aria-label="Testament">
            {[['at', 'Ancien Testament'], ['nt', 'Nouveau Testament']].map(([k, t]) => <button aria-pressed={onglet === k} onClick={() => { haut(); setOnglet(k); }}>{t}</button>)}
          </div>
          {avant && <button class="cr__avant" onClick={() => choisir(avant.code, avant.c, avant.v || 1)}><Icone nom="retour" taille={18} trait={2.2} /> Revenir à {ecrireReference({ code: avant.code, c: avant.c })}</button>}
          {FAMILLES[onglet].map((f) => <section key={f.titre}><h3>{f.titre}</h3>
            <div class={'cr__livres cr__livres--' + f.teinte}>{f.livres.map((l) => <button aria-current={ici?.code === l.code ? 'true' : undefined} onClick={() => livre(l.code)}>{l.nom}</button>)}</div></section>)}
        </>}
        {code && <>
          <h3>{c ? 'Choisis un verset' : 'Choisis un chapitre'}</h3>
          <div class="cr__nombres" key={c}>{Array.from({ length: nb }, (_, i) => i + 1).map((n) => (
            <button aria-label={(c ? 'Verset ' : 'Chapitre ') + n} aria-current={!c && ici?.code === code && ici.c === n ? 'true' : undefined} onClick={() => { if (c) choisir(code, c, n); else { haut(); setC(n); } }}>{n}</button>))}</div>
        </>}
      </div>
    </div>
  );
}

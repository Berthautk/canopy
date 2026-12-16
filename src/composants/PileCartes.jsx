import { useEffect, useState } from 'preact/hooks';
import { Icone } from './Icone.jsx';
import { TexteRefs } from './TexteRefs.jsx';
import { concentre } from './Navigation.jsx';

// Pendant un écran plein (prière, lecture), la navigation du bas disparaît : rien ne distrait.
export function useConcentre(actif = true) {
  useEffect(() => {
    if (!actif) return;
    concentre.valeur = concentre.valeur + 1;
    document.body.classList.add('sans-defilement');
    return () => {
      concentre.valeur = Math.max(0, concentre.valeur - 1);
      if (!concentre.valeur) document.body.classList.remove('sans-defilement');
    };
  }, [actif]);
}

// Progrès d'une prière ou d'une lecture, pour proposer « Continuer » ou « Recommencer » au retour.
const CLE = 'yeshaya:progres:';
export function lireProgres(cle) { try { return JSON.parse(localStorage.getItem(CLE + cle)) || null; } catch { return null; } }
export function garderProgres(cle, p) { try { localStorage.setItem(CLE + cle, JSON.stringify({ ...p, date: Date.now() })); } catch {} }
export function effacerProgres(cle) { try { localStorage.removeItem(CLE + cle); } catch {} }

// Une pile de cartes, une à la fois : chaque carte explique une chose ou pose un seul choix.
// carte = { cle, icone, titre, texte, choix?: [{ v, t, d?, icone? }], valeur?, choisir?(v), actions?: [{ t, faire, principal? }] }
// « actions » remplace Précédent / Suivant (ex. Continuer / Recommencer).
export function PileCartes({ cartes, fermer, terminer, libelleFin = 'Commencer', etiquette }) {
  const liste = cartes.filter(Boolean);
  const [k, setK] = useState(0);
  const c = liste[Math.min(k, liste.length - 1)];
  const derniere = k >= liste.length - 1;
  useEffect(() => {
    const touche = (e) => { if (e.key === 'Escape') fermer(); };
    addEventListener('keydown', touche);
    return () => removeEventListener('keydown', touche);
  }, []);
  if (!c) return null;
  const suite = () => (derniere ? terminer() : setK(k + 1));
  return (
    <div class="pile" role="dialog" aria-modal="true" aria-label={etiquette || c.titre}>
      <div class="pile__fond" onClick={fermer} />
      <div class="pile__carte" key={c.cle || k}>
        <button class="pile__fermer" onClick={fermer} aria-label="Fermer"><Icone nom="fermer" taille={22} /></button>
        <span class="pile__illus" aria-hidden="true"><Icone nom={c.icone || 'priere'} taille={44} /></span>
        <h2 class="pile__titre">{c.titre}</h2>
        {c.texte && (Array.isArray(c.texte) ? c.texte : [c.texte]).map((t) => <p class="pile__texte"><TexteRefs texte={t} /></p>)}
        {c.choix && (
          <div class="pile__choix" role="radiogroup" aria-label={c.titre}>
            {c.choix.map((x) => (
              <button role="radio" aria-checked={c.valeur === x.v} class={'pile__option' + (c.valeur === x.v ? ' pile__option--actif' : '')} onClick={() => c.choisir(x.v)}>
                {x.icone && <Icone nom={x.icone} taille={20} />}
                <span><b>{x.t}</b>{x.d && <small>{x.d}</small>}</span>
                {c.valeur === x.v && <Icone nom="verifie" taille={18} />}
              </button>
            ))}
          </div>
        )}
        {liste.length > 1 && !c.actions && (
          <div class="pile__points" aria-hidden="true">{liste.map((_, j) => <i class={j === k ? 'actif' : ''} />)}</div>
        )}
        <div class="pile__boutons">
          {c.actions
            ? c.actions.map((a) => <button class={'bouton ' + (a.principal ? 'bouton--or' : 'bouton--contour')} onClick={a.faire}>{a.t}</button>)
            : <>
                <button class="bouton bouton--contour" onClick={() => (k ? setK(k - 1) : fermer())}>{k ? 'Précédent' : 'Annuler'}</button>
                <button class="bouton bouton--or" onClick={suite}>{derniere ? libelleFin : 'Suivant'}</button>
              </>}
        </div>
      </div>
    </div>
  );
}

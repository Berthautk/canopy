// « Ma leçon » du jour : la narration du passage de « Prier comme Paul ». Même passage que « Ma prière » et que la méditation du jour.
import { useEffect, useState } from 'preact/hooks';
import { Banniere } from '../../composants/Banniere.jsx';
import { Icone } from '../../composants/Icone.jsx';
import { CarteCitation } from '../../composants/Verset.jsx';
import { BarreEcoute, useVoixActive } from '../../composants/Ecouter.jsx';
import { PassageCite } from './Priere.jsx';
import { numeroDuJour, joursEcoules, dateLongue, chargerJour, aLecon, passagesLisibles } from '../../donnees/priereDuJour.js';

export function LeconPaul({ n }) {
  const num = n === 'aujourdhui' || !n ? numeroDuJour() || 1 : Number(n);
  const [f, setF] = useState(undefined);
  useEffect(() => { setF(undefined); let actif = true; chargerJour(num).then((x) => actif && setF(x || null)).catch(() => actif && setF(null)); return () => { actif = false; }; }, [num]);
  const idVoix = 'lecon-paul-' + num;
  const va = useVoixActive(idVoix);
  if (num > Math.max(1, joursEcoules())) return <div class="page"><p class="ligne__desc">Cette leçon n'est pas encore disponible.</p></div>;
  if (f === undefined) return <div class="page"><p class="verset__attente">Chargement de la leçon du jour…</p></div>;
  if (!aLecon(f)) return (
    <div class="page"><p class="ligne__desc">La leçon de ce jour n'est pas encore écrite.</p>
      <a class="bouton bouton--contour" href="#/grandir">Voir les enseignements</a></div>);
  const passages = passagesLisibles(f.passage);
  const blocs = [{ texte: f.lecon.titre + '.' }, ...f.lecon.paragraphes.map((t) => ({ texte: t })), ...(f.defi ? [{ texte: 'Le défi du jour. ' + f.defi }] : [])];
  return (
    <div class="page meditation">
      <Banniere image="/assets/photos/prier-colline-soleil.webp" titre={f.lecon.titre} sous={'Ma leçon · ' + dateLongue(f.jour)} retour="accueil" />
      <BarreEcoute id={idVoix} titre="Écouter la leçon" blocs={blocs} />
      <section class="carte meditation__bloc">
        <h3>Passage du jour : {f.passage}</h3>
        {passages.map((r) => <PassageCite reference={r} />)}
      </section>
      <section class="carte meditation__bloc meditation__texte">
        <h3 {...va(0)}>{f.lecon.titre}</h3>
        {f.lecon.paragraphes.map((t, i) => <p {...va(i + 1)}>{t}</p>)}
      </section>
      {f.defi && <section class="carte meditation__bloc meditation__defi" {...va(f.lecon.paragraphes.length + 1)}>
        <h3><span class="ligne__icone"><Icone nom="verifie" /></span> Le défi du jour</h3>
        <p>{f.defi}</p>
      </section>}
      {f.verset_du_jour && <section class="meditation__bloc">
        <h3 style="margin:14px 4px 8px">Le verset du jour</h3>
        <CarteCitation reference={f.verset_du_jour} />
      </section>}
      <div class="verset__actions" style="justify-content:center;margin-top:14px;flex-wrap:wrap;gap:10px">
        <a class="bouton bouton--or" href="#/priere/jour/aujourdhui"><Icone nom="priere" taille={18} /> Ma prière du jour</a>
        <a class="bouton bouton--contour" href="#/bible/meditation"><Icone nom="ampoule" taille={18} /> Méditer ce passage</a>
      </div>
    </div>
  );
}

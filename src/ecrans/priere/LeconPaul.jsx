// « Ma leçon » du jour : la narration du passage de « Prier comme Paul ». Même passage que « Ma prière » et que la méditation du jour.
import { useEffect, useState } from 'preact/hooks';
import { Banniere } from '../../composants/Banniere.jsx';
import { Icone } from '../../composants/Icone.jsx';
import { BarreEcoute, useVoixActive } from '../../composants/Ecouter.jsx';
import { PassageCite } from './Priere.jsx';
import { numeroDuJour, joursEcoules, dateLongue, chargerJour, aLecon, passageMedite, estSousTitre, texteLecon, THEMES, rangFiche } from '../../donnees/priereDuJour.js';

// Le texte de la leçon : sous-titres et paragraphes, suivis par la voix (le premier paragraphe porte le numéro `de`).
export function TexteLecon({ f, va, de = 1 }) {
  return f.lecon.paragraphes.map((t, i) => (estSousTitre(t)
    ? <h4 class="meditation__sous" {...va(i + de)}>{texteLecon(t)}</h4>
    : <p {...va(i + de)}>{t}</p>));
}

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
  const passages = passageMedite(f);
  const aujourdhui = f.jour === (numeroDuJour() || 1);
  const blocs = [{ texte: f.lecon.titre }, ...f.lecon.paragraphes.map((t) => ({ texte: texteLecon(t) })), ...(f.defi ? [{ texte: 'Le défi du jour\n' + f.defi }] : [])];
  return (
    <div class="page meditation">
      <Banniere image="/assets/photos/prier-colline-soleil.webp" titre={f.lecon.titre} sous={'Ma leçon · ' + dateLongue(f.jour)} retour="accueil" />
      <BarreEcoute id={idVoix} titre="Écouter la leçon" blocs={blocs} />
      <section class="carte meditation__bloc">
        <h3>Le passage du jour</h3>
        {passages.map((r) => <PassageCite reference={r} />)}
      </section>
      <section class="carte meditation__bloc meditation__texte">
        <TexteLecon f={f} va={va} />
      </section>
      {f.defi && <section class="carte meditation__bloc meditation__defi" {...va(f.lecon.paragraphes.length + 1)}>
        <h3><span class="ligne__icone"><Icone nom="verifie" /></span> Le défi du jour</h3>
        <p>{f.defi}</p>
      </section>}
      <div class="verset__actions" style="justify-content:center;margin-top:14px;flex-wrap:wrap;gap:10px">
        {aujourdhui
          ? <><a class="bouton bouton--or" href="#/priere/jour/aujourdhui"><Icone nom="priere" taille={18} /> Ma prière du jour</a>
            <a class="bouton bouton--contour" href="#/bible/meditation"><Icone nom="ampoule" taille={18} /> Méditer ce passage</a></>
          : <><a class="bouton bouton--or" href={'#/priere/jour/' + f.jour}><Icone nom="priere" taille={18} /> La prière de ce jour</a>
            <a class="bouton bouton--contour" href="#/grandir/lecons-du-jour">Toutes les leçons du jour</a></>}
      </div>
    </div>
  );
}

// Onglet Enseignements : les leçons du jour déjà parues (jusqu'à aujourd'hui, jamais les jours à venir), la plus récente en haut.
export function LeconsDuJour() {
  const fin = Math.max(1, joursEcoules());
  const [jours, setJours] = useState(null);
  useEffect(() => {
    let actif = true;
    Promise.all(THEMES.map((x) => x.jour).filter((n) => rangFiche(n) <= fin).sort((a, b) => rangFiche(b) - rangFiche(a)).map((n) => chargerJour(n).catch(() => null)))
      .then((xs) => actif && setJours(xs.filter(aLecon)));
    return () => { actif = false; };
  }, [fin]);
  return (
    <div class="page">
      <Banniere image="/assets/photos/prier-colline-soleil.webp" titre="Leçons du jour" sous="Les leçons de Prier comme Paul, à relire ou à réécouter." retour="grandir" />
      {!jours ? <p class="verset__attente">Chargement des leçons…</p>
        : !jours.length ? <p class="ligne__desc" style="margin:12px 4px">Aucune leçon du jour pour le moment.</p>
        : <div class="liste" style="margin-top:12px">{jours.map((f) => (
          <a class="carte ligne" href={'#/priere/lecon/' + f.jour}>
            <span class="ligne__icone"><Icone nom="ampoule" /></span>
            <span class="ligne__corps"><span class="pastille pastille--mini">{dateLongue(f.jour)} · {passageMedite(f).join(' ; ')}</span>
              <span class="ligne__titre" style="display:block">{f.lecon.titre}</span></span>
            <Icone nom="chevron" taille={20} />
          </a>))}</div>}
    </div>
  );
}

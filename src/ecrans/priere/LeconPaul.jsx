// « Ma leçon » du jour : la narration du passage de « Prier comme Paul ». Même passage que « Ma prière » et que la méditation du jour.
import { useEffect, useState } from 'preact/hooks';
import { Banniere } from '../../composants/Banniere.jsx';
import { Icone } from '../../composants/Icone.jsx';
import { LeconEnEtapes } from '../../composants/Lecteur.jsx';
import { PassageCite } from './Priere.jsx';
import { aller } from '../../outils/routeur.js';
import { chemin, MEDITATIONS_OUVERTES } from '../../donnees/paix.js';
import { numeroDuJour, joursEcoules, dateLongue, chargerJour, aLecon, passageMedite, estSousTitre, texteLecon, THEMES, rangFiche } from '../../donnees/priereDuJour.js';

// La leçon du jour en écrans : un sous-titre commence une nouvelle étape, puis vient le défi.
export function etapesLecon(f) {
  const l = [{ nom: "L'enseignement", blocs: [] }];
  f.lecon.paragraphes.forEach((t) => {
    if (estSousTitre(t)) { const nom = texteLecon(t), e = { nom, blocs: [{ titre: true, lire: { texte: nom }, rendu: () => null }] }; if (l[0].blocs.length || l.length > 1) l.push(e); else l[0] = { ...e, nom: "L'enseignement", titre: nom }; }
    else l[l.length - 1].blocs.push({ lire: { texte: texteLecon(t) }, rendu: (x) => <p class="section-ens__texte" {...x}>{t}</p> });
  });
  return [...l, ...(f.defi ? [{ nom: 'Le défi du jour', blocs: [{ titre: true, lire: { texte: 'Le défi du jour' }, rendu: () => null }, { lire: { texte: f.defi }, rendu: (x) => <p class="section-ens__texte" {...x}>{f.defi}</p> }] }] : [])];
}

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
  // Dans le chemin « Revenir à Jésus », trois méditations de consolation s'ouvrent avant leur date.
  const avance = num > Math.max(1, joursEcoules());
  if (avance && !(chemin.valeur.peine && MEDITATIONS_OUVERTES.includes(num))) return <div class="page"><p class="ligne__desc">Cet enseignement n'est pas encore disponible.</p></div>;
  if (f === undefined) return <div class="page"><p class="verset__attente">Chargement de l'enseignement du jour…</p></div>;
  if (!aLecon(f)) return (
    <div class="page"><p class="ligne__desc">L'enseignement de ce jour n'est pas encore écrit.</p>
      <a class="bouton bouton--contour" href="#/grandir">Voir les enseignements</a></div>);
  const passages = passageMedite(f);
  const aujourdhui = f.jour === (numeroDuJour() || 1);
  return <LeconEnEtapes key={num} id={'lecon-paul-' + num} image="/assets/photos/prier-colline-soleil.webp" haut={avance ? 'Dieu console' : 'Enseignement du jour · ' + dateLongue(f.jour)} titre={f.lecon.titre}
    priere={avance ? undefined : () => aller('priere/jour/' + (aujourdhui ? 'aujourdhui' : f.jour))}
    etapes={[{ nom: 'Le passage du jour', blocs: passages.map((r) => ({ lire: { reference: r }, rendu: (x) => <div {...x}><div class="passage-du-jour"><PassageCite reference={r} /></div></div> })) }, ...etapesLecon(f)]} />;
}

// Onglet Enseignements : les leçons du jour déjà parues (jusqu'à aujourd'hui, jamais les jours à venir), la plus récente en haut.
export function LeconsDuJour() {
  return <div class="page"><Banniere image="/assets/photos/prier-colline-soleil.webp" titre="Enseignements du jour" sous="Les enseignements de Prier comme Paul, à relire ou à réécouter." retour="grandir" /><ListeLeconsDuJour /></div>;
}
// La liste seule : aussi un filtre de « Chercher une leçon ».
export function ListeLeconsDuJour() {
  const fin = Math.max(1, joursEcoules());
  const [jours, setJours] = useState(null);
  useEffect(() => {
    let actif = true;
    Promise.all(THEMES.map((x) => x.jour).filter((n) => rangFiche(n) <= fin).sort((a, b) => rangFiche(b) - rangFiche(a)).map((n) => chargerJour(n).catch(() => null)))
      .then((xs) => actif && setJours(xs.filter(aLecon)));
    return () => { actif = false; };
  }, [fin]);
  return (
    <>
      {!jours ? <p class="verset__attente">Chargement des enseignements…</p>
        : !jours.length ? <p class="ligne__desc" style="margin:12px 4px">Aucun enseignement du jour pour le moment.</p>
        : <div class="liste" style="margin-top:12px">{jours.map((f) => (
          <a class="carte ligne" href={'#/priere/lecon/' + f.jour}>
            <span class="ligne__icone"><Icone nom="ampoule" /></span>
            <span class="ligne__corps"><small class="ligne__date">{dateLongue(f.jour)} · <span class="insecable">{passageMedite(f).join(" ; ")}</span></small>
              <span class="ligne__titre" style="display:block">{f.lecon.titre}</span></span>
            <Icone nom="chevron" taille={20} />
          </a>))}</div>}
    </>
  );
}

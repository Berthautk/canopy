import { useEffect, useMemo, useState } from 'preact/hooks';
import { Banniere } from '../../composants/Banniere.jsx';
import { Icone } from '../../composants/Icone.jsx';
import { BarreEcoute, useVoixActive } from '../../composants/Ecouter.jsx';
import { aller } from '../../outils/routeur.js';
import { indexCoran, sourate, hadiths, RECUEILS, MENTION_CORAN, simplifier, lireVise, finir } from './donnees.js';

// Accueil de la rubrique : deux grandes cartes.
export function IslamAccueil() {
  return (
    <div class="page">
      <Banniere image="/assets/evangelisation/dialogue-avec-un-ancien.webp" titre="Comprendre l'islam" sous="Lire les textes eux-mêmes : le Coran et les hadiths, en français." retour="" />
      <div class="liste">
        <a class="carte theme islam-carte" href="#/islam/coran">
          <img src="/assets/objets-quotidien/pile-de-livres.webp" alt="" loading="lazy" />
          <span class="ligne__corps"><span class="ligne__titre" style="display:block">Le Coran en français</span>
            <span class="ligne__desc">Les 114 sourates, à lire et à écouter. Traduction de Muhammad Hamidullah.</span></span>
          <Icone nom="chevron" taille={20} />
        </a>
        <a class="carte theme islam-carte" href="#/islam/hadiths">
          <img src="/assets/objets-quotidien/carnet-et-stylo.webp" alt="" loading="lazy" />
          <span class="ligne__corps"><span class="ligne__titre" style="display:block">Les hadiths</span>
            <span class="ligne__desc">Les paroles et les gestes du Prophète rapportés par les recueils, avec la source à vérifier.</span></span>
          <Icone nom="chevron" taille={20} />
        </a>
      </div>
      <p class="source-mention">Ces textes servent à comprendre ce que croient les musulmans, pour les respecter et leur parler avec douceur.</p>
    </div>
  );
}

function Recherche({ valeur, surChangement, texte }) {
  return (
    <form class="barre-recherche" role="search" onSubmit={(e) => e.preventDefault()}>
      <Icone nom="recherche" taille={20} />
      <input class="barre-recherche__champ" type="search" value={valeur} onInput={(e) => surChangement(e.currentTarget.value)}
        placeholder={texte} aria-label={texte} enterkeyhint="search" />
    </form>
  );
}

const Attente = ({ erreur, texte }) => erreur
  ? <p class="verset__erreur" style="margin-top:16px">{texte || "Ce texte n'est pas encore sur ton téléphone. Connecte-toi une fois à internet pour l'ouvrir : il restera ensuite disponible hors ligne."}</p>
  : <p class="verset__attente" style="margin-top:16px">Chargement…</p>;

// Liste des 114 sourates, avec recherche par nom ou par numéro.
export function CoranListe() {
  const [liste, setListe] = useState(null), [erreur, setErreur] = useState(false), [q, setQ] = useState('');
  useEffect(() => { indexCoran().then(setListe).catch(() => setErreur(true)); }, []);
  const trouvees = useMemo(() => {
    if (!liste) return [];
    const t = q.trim(), s = simplifier(t);
    if (!t) return liste;
    return liste.filter((x) => (/^\d+$/.test(t) ? String(x.n) === t || String(x.n).startsWith(t) : simplifier(x.nom).includes(s)));
  }, [liste, q]);
  return (
    <div class="page">
      <p class="ligne__desc" style="margin:12px 4px 10px">Le Coran en français, sourate par sourate. Touche une sourate pour la lire ou l'écouter.</p>
      <Recherche valeur={q} surChangement={setQ} texte="Nom ou numéro de sourate" />
      {!liste && <Attente erreur={erreur} />}
      <div class="liste" style="margin-top:12px">
        {trouvees.map((x) => (
          <a class="carte ligne sourate-ligne" href={`#/islam/coran/${x.n}`}>
            <span class="sourate-ligne__n">{x.n}</span>
            <span class="ligne__corps"><span class="ligne__titre" style="display:block">{x.nom}</span>
              <span class="ligne__desc">{x.versets} verset{x.versets > 1 ? 's' : ''}{x.lieu ? ' · ' + x.lieu : ''}</span></span>
            <Icone nom="chevron" taille={20} />
          </a>
        ))}
        {liste && !trouvees.length && <p class="ligne__desc" style="margin:8px 4px">Aucune sourate ne correspond à « {q} ».</p>}
      </div>
      <p class="source-mention">{MENTION_CORAN}</p>
    </div>
  );
}

// Lecture d'une sourate : versets numérotés, verset visé en évidence, écoute à voix haute avec surlignage.
export function CoranLecture({ n, vise }) {
  const num = +n, cible = lireVise(vise);
  const [s, setS] = useState(null), [infos, setInfos] = useState(null), [erreur, setErreur] = useState(false);
  const id = 'coran-' + num;
  const va = useVoixActive(id);
  useEffect(() => {
    let actif = true; setS(null); setErreur(false);
    sourate(num).then((x) => actif && setS(x)).catch(() => actif && setErreur(true));
    indexCoran().then((l) => actif && setInfos(l)).catch(() => {});
    return () => { actif = false; };
  }, [num]);
  // Aller au verset visé (au centre de l'écran) et le faire clignoter une fois.
  useEffect(() => {
    if (!s || !cible) return;
    const el = document.getElementById('v' + cible.debut);
    if (el) { el.scrollIntoView({ block: 'center' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
  }, [s, vise]);
  if (!(num >= 1 && num <= 114)) return <div class="page"><p class="ligne__desc" style="margin-top:16px">Cette sourate n'existe pas : le Coran en compte 114.</p><a class="lien" href="#/islam/coran">Voir la liste des sourates</a></div>;
  const info = infos?.find((x) => x.n === num);
  const nom = s?.nom || info?.nom || '';
  const blocs = s ? [{ texte: `Sourate ${num}${nom ? ', ' + nom : ''}.` }, ...s.versets.map((t) => ({ texte: finir(t) }))] : [];
  const dansLaVise = (v) => cible && v >= cible.debut && v <= cible.fin;
  return (
    <div class="page lecture-islam">
      <h2 class="lecture__titre" style="margin-top:14px">Sourate {num}{nom ? ' · ' + nom : ''}</h2>
      <p class="ligne__desc" style="margin:0 4px 4px">{s ? `${s.versets.length} versets` : ''}{info?.lieu ? ' · ' + info.lieu : ''}</p>
      {s && <BarreEcoute id={id} blocs={blocs} titre={'Écouter la sourate ' + num} />}
      {!s && <Attente erreur={erreur} />}
      <article class="lecture__texte coran-texte" lang="fr">
        {s && s.versets.map((t, i) => {
          const v = i + 1;
          return (
            <p id={'v' + v} {...va(v)} class={'v v--coran' + (dansLaVise(v) ? ' v--vise' : '')}>
              <sup class="v__n">{v}</sup>{t}
            </p>
          );
        })}
      </article>
      {s && (
        <div class="islam-voisines">
          <button class="bouton bouton--contour" disabled={num <= 1} onClick={() => aller(`islam/coran/${num - 1}`)}><Icone nom="precedent" taille={18} /> Sourate {num - 1}</button>
          <button class="bouton bouton--contour" disabled={num >= 114} onClick={() => aller(`islam/coran/${num + 1}`)}>Sourate {num + 1} <Icone nom="chevron" taille={18} /></button>
        </div>
      )}
      <a class="lien" style="display:block;text-align:center;margin-top:10px" href="#/islam/coran">Toutes les sourates</a>
      <p class="source-mention">{MENTION_CORAN}</p>
    </div>
  );
}

// Début d'un texte, coupé proprement.
const debut = (t, n = 90) => (t.length > n ? t.slice(0, t.lastIndexOf(' ', n)).replace(/[,;:\s]+$/, '') + '…' : t);

// Liste des hadiths groupés par thème.
export function HadithsListe() {
  const [liste, setListe] = useState(null), [erreur, setErreur] = useState(false), [q, setQ] = useState('');
  useEffect(() => { hadiths().then(setListe).catch(() => setErreur(true)); }, []);
  const groupes = useMemo(() => {
    if (!liste) return [];
    const s = simplifier(q), brut = q.trim().toLowerCase();
    const bons = liste.filter((h) => !brut || (/^\d+$/.test(brut) ? String(h.numero).startsWith(brut) : simplifier(`${h.theme} ${RECUEILS[h.recueil]} ${h.recueil_nom} ${h.texte}`).includes(s)));
    const par = new Map();
    for (const h of bons) { if (!par.has(h.theme)) par.set(h.theme, []); par.get(h.theme).push(h); }
    return [...par.entries()];
  }, [liste, q]);
  return (
    <div class="page">
      <p class="ligne__desc" style="margin:12px 4px 10px">Les hadiths sont des récits sur les paroles et les gestes du Prophète. Chaque texte est écrit en français simple, avec son recueil et son numéro pour pouvoir vérifier.</p>
      <Recherche valeur={q} surChangement={setQ} texte="Thème, recueil ou numéro" />
      {!liste && <Attente erreur={erreur} />}
      {groupes.map(([theme, hs]) => (
        <section>
          <h2 class="titre-section">{theme}</h2>
          <div class="liste">
            {hs.map((h) => (
              <a class="carte ligne hadith-ligne" href={`#/islam/hadith/${h.recueil}/${h.numero}`}>
                <span class="ligne__corps"><span class="ligne__titre" style="display:block">{RECUEILS[h.recueil] || h.recueil} · numéro {h.numero}</span>
                  <span class="ligne__desc">{h.texte ? debut(h.texte) : 'Sera ajouté prochainement.'}</span></span>
                <Icone nom="chevron" taille={20} />
              </a>
            ))}
          </div>
        </section>
      ))}
      {liste && !groupes.length && <p class="ligne__desc" style="margin:12px 4px">Aucun hadith ne correspond à « {q} ».</p>}
    </div>
  );
}

// Page d'un hadith : texte, ce qu'il faut comprendre, authenticité, écoute, et comment vérifier.
export function HadithPage({ recueil, numero }) {
  const [liste, setListe] = useState(null), [erreur, setErreur] = useState(false);
  useEffect(() => { hadiths().then(setListe).catch(() => setErreur(true)); }, []);
  const id = `hadith-${recueil}-${numero}`, va = useVoixActive(id);
  const nom = RECUEILS[recueil];
  if (!nom || !/^\d{1,5}$/.test(numero || '')) return <div class="page"><p class="ligne__desc" style="margin-top:16px">Ce hadith n'existe pas.</p><a class="lien" href="#/islam/hadiths">Voir la liste des hadiths</a></div>;
  if (!liste) return <div class="page"><Attente erreur={erreur} /></div>;
  const h = liste.find((x) => x.recueil === recueil && x.numero === +numero);
  const titre = `${nom}, numéro ${numero}`;
  if (!h || !h.texte) return (
    <div class="page">
      <h2 class="lecture__titre" style="margin-top:14px">{titre}</h2>
      <section class="carte bloc"><p style="margin:0">Ce hadith sera ajouté prochainement.</p>
        <p class="ligne__desc">En attendant, tu peux le chercher toi-même : {h?.recueil_nom || 'le recueil'}, numéro {numero}.</p></section>
      <a class="lien" style="display:block;margin-top:12px" href="#/islam/hadiths">Voir les hadiths déjà écrits</a>
    </div>
  );
  const pts = h.explication || [];
  const blocs = [{ texte: `Hadith. ${titre}.` }, { texte: finir(h.texte) }, ...(pts.length ? [{ texte: 'Ce qu\'il faut comprendre.' }, ...pts.map((p) => ({ texte: finir(p) }))] : [])];
  return (
    <div class="page">
      <p class="pastille pastille--or" style="margin-top:14px">{h.theme}</p>
      <h2 class="lecture__titre" style="margin-top:8px" {...va(0)}>{h.recueil_nom} · numéro {h.numero}</h2>
      <BarreEcoute id={id} blocs={blocs} titre="Écouter ce hadith" />
      <section class="carte bloc hadith-texte" {...va(1)}><p lang="fr">{h.texte}</p></section>
      {pts.length > 0 && (
        <section class="carte bloc">
          <h3 {...va(2)}><span class="ligne__icone"><Icone nom="info" /></span> Ce qu'il faut comprendre</h3>
          <ul class="objectifs">{pts.map((p, i) => <li {...va(3 + i)}><Icone nom="verifie" taille={16} /><span>{p}</span></li>)}</ul>
        </section>
      )}
      {h.authenticite && <p class="source-mention"><b>Authenticité :</b> {h.authenticite}</p>}
      <section class="carte bloc hadith-verifier">
        <h3><span class="ligne__icone"><Icone nom="recherche" /></span> Tu peux vérifier</h3>
        <p style="margin:0">Cherche le numéro {h.numero} dans le recueil {h.recueil_nom}. C'est le numéro que les musulmans utilisent, par exemple sur le site sunnah.com.</p>
      </section>
      <p class="source-mention">Texte écrit par Yeshaya en français simple, fidèle au sens, à partir des traductions du recueil. Ce n'est pas une traduction mot à mot.</p>
    </div>
  );
}

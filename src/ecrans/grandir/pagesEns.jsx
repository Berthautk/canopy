// Un enseignement se lit un point par page, en entier : la carte défile. Le verset vient en premier, le texte en dessous.
import { CarteCitation, cheminLire } from '../../composants/Verset.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { pageLecon } from '../../composants/Lecteur.jsx';
import { FriseFin, ditFrise } from '../../composants/FriseFin.jsx';
import { sansPoint } from '../../outils/typographie.js';
import { lireReference, ecrireReference } from '../../bible/references.js';

export const avecPoint = (t) => (/[.!?…](\s*»)?$/.test(t.trim()) ? t : t.trim() + '.');

// Le premier verset de la page monte en tête. Là où il était, une phrase comme « Voici ce que dit Jésus : », ou un sous-titre seul,
// garde la référence, comme un verset marqué « rappel » dans la leçon : on sait toujours de quel verset le texte parle.
export function versetDabord(items) {
  const l = items.filter(Boolean), i = l.findIndex((x) => x.ref);
  if (i < 1) return l;
  const v = l[i], avant = l[i - 1], apres = l[i + 1];
  const rappel = v.garde || avant.annonce || (avant.sous && (!apres || apres.sous));
  return [v, ...l.slice(0, i), ...(rappel ? [{ rappel: v.ref }] : []), ...l.slice(i + 1)];
}

// « va » donne à un passage son numéro pour la voix. On remplit « blocs » (ce que la voix lit) en même temps que les pages : l'écran et la voix disent toujours la même chose, dans le même ordre.
export function atelier(va) {
  const blocs = [], pages = [];
  const lire = (b) => va(blocs.push(b) - 1);
  const texte = (t) => ({ annonce: /:$/.test(t.trim()), v: () => <p class="section-ens__texte" {...lire({ texte: t })}><TexteRefs texte={t} /></p> });
  const verset = (ref, garde) => ({ ref, garde: garde === true, v: () => <div {...lire({ reference: ref })}><CarteCitation reference={ref} dabord /></div> });
  const sous = (t) => ({ sous: t, v: () => <h3 class="ens-page__sous" {...lire({ texte: avecPoint(t) })}>{sansPoint(t)}</h3> });
  // Le tableau de la fin des temps : la voix dit les étapes, l'écran les dessine.
  const frise = (ici) => ({ v: () => <FriseFin ici={ici} {...lire({ texte: ditFrise(ici) })} /> });
  const bloc = (b) => (b.frise ? frise(b.ici) : b.verset ? verset(b.verset, b.rappel) : b.sous_titre ? sous(b.sous_titre) : texte(b.texte));
  const libre = (v) => ({ v: () => v });
  const rappel = (ref) => { const r = lireReference(ref), t = r ? ecrireReference(r) : ref; return <p class="ens-page__rappel" {...lire({ texte: t + '.' })}><a href={r ? '#/' + cheminLire(r) : undefined}>{t}</a></p>; };

  // attend : la page pose une question ; on n'avance qu'en choisissant une réponse.
  // Un chapitre est une page : { etape } ou { partie }, son titre, et ses passages. muet : une page à toucher (questions), que la voix ne lit pas.
  const chapitre = ({ etape, partie, titre, dit, muet, avant, image, attend, items }) => {
    const voixTitre = muet ? {} : lire({ texte: dit || avecPoint(titre) });
    pages.push(pageLecon({
      attrs: partie ? { 'data-partie': partie } : { 'data-etape': etape, 'data-attend': attend || undefined }, classe: 'ens-page', titre, dit: voixTitre,
      corps: <>
        {versetDabord([avant && libre(<p class="ens-page__avant"><TexteRefs texte={avant} /></p>), ...items]).map((x) => (x.rappel ? rappel(x.rappel) : x.v()))}
        {image && <img class="ens-page__image" src={image} alt="" loading="lazy" />}
      </>,
    }));
  };
  return { blocs, pages, texte, verset, sous, bloc, libre, chapitre, lire };
}

// Un enseignement se lit une idée par page. Ce fichier range les paragraphes et les versets d'un enseignement dans de petites pages.
import { CarteCitation } from '../../composants/Verset.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { sansPoint } from '../../outils/typographie.js';
import { lireReference } from '../../bible/references.js';

const PLEINE = 90;   // le nombre de mots qui tient sur une page, sans défiler, sur la plupart des téléphones
const mots = (t) => (t || '').trim().split(/\s+/).length;
const motsVerset = (ref) => { const r = lireReference(ref); return 12 + 24 * (r?.v ? (r.fin || r.v) - r.v + 1 : 1); };
export const avecPoint = (t) => (/[.!?…](\s*»)?$/.test(t.trim()) ? t : t.trim() + '.');

// « va » donne à un passage son numéro pour la voix. On remplit « blocs » (ce que la voix lit) en même temps que les pages : l'écran et la voix disent toujours la même chose.
export function atelier(va) {
  const blocs = [], pages = [];
  const lire = (b) => va(blocs.push(b) - 1);
  const texte = (t) => ({ mots: mots(t), suite: /:$/.test(t.trim()), v: () => <p class="section-ens__texte" {...lire({ texte: t })}><TexteRefs texte={t} /></p> });
  const verset = (ref) => ({ mots: motsVerset(ref), v: () => <div {...lire({ reference: ref })}><CarteCitation reference={ref} /></div> });
  const sous = (t) => ({ sous: t });
  const bloc = (b) => (b.verset ? verset(b.verset) : b.sous_titre ? sous(b.sous_titre) : texte(b.texte));
  const libre = (v, n = 20) => ({ mots: n, v: () => v });

  // muet : une page à toucher (questions), que la voix ne lit pas.
  // Un chapitre : { etape } ou { partie, sur }, son titre, et ses passages. Le titre reste en haut de chaque page du chapitre ; un sous-titre ouvre une page.
  const chapitre = ({ etape, partie, sur, titre, dit, muet, avant, image, items }) => {
    const l = [{ tete: null, l: [], m: 8 + (image ? 26 : 0) + (avant ? 14 : 0) }];
    items.filter(Boolean).forEach((x) => {
      let c = l[l.length - 1];
      if (x.sous) { if (c.l.length || l.length === 1 && image) l.push(c = { tete: x, l: [], m: 8 }); else c.tete = x; return; }
      const dernier = c.l[c.l.length - 1];
      if (dernier && c.m + x.mots > PLEINE && !(dernier.suite && c.m + x.mots <= PLEINE * 1.6)) {
        const emporte = dernier.suite && c.l.length > 1 ? [c.l.pop()] : [];   // « Voici ce qu'il dit : » reste avec le verset
        l.push(c = { tete: c.tete, encore: true, l: emporte, m: 8 + emporte.reduce((n, y) => n + y.mots, 0) });
      }
      c.l.push(x); c.m += x.mots;
    });
    // Une page qui ne garde que quelques mots rejoint celle d'avant.
    for (let k = l.length - 1; k > 0; k--) if (l[k].encore && l[k].m < 22 && l[k - 1].m + l[k].m < PLEINE * 1.5) { l[k - 1].l.push(...l[k].l); l.splice(k, 1); }
    l.forEach((c, k) => {
      const attrs = partie ? { 'data-partie': partie } : { 'data-etape': etape };
      pages.push(
        <section class={'section-ens pas-lecon ens-page' + (k ? ' ens-page--suite' : '')} {...attrs}>
          {!k && image && <img class="ens-page__image" src={image} alt="" loading="lazy" />}
          <div {...(!k && !muet ? lire({ texte: dit || avecPoint(titre) }) : {})}>
            {sur && <p class="ens-page__sur">{sur}</p>}
            {!k && avant && <p class="ens-page__avant"><TexteRefs texte={avant} /></p>}
            <h2 class="phase__titre">{sansPoint(titre)}</h2>
          </div>
          {c.tete && <h3 class="ens-page__sous" {...(c.encore ? {} : lire({ texte: avecPoint(c.tete.sous) }))}>{sansPoint(c.tete.sous)}</h3>}
          {c.l.map((x) => x.v())}
        </section>);
    });
  };
  return { blocs, pages, texte, verset, sous, bloc, libre, chapitre, lire };
}

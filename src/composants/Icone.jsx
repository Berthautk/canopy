import { useId } from 'preact/hooks';
// Toutes les icônes de Yeshaya : la famille Lucide, au trait (24×24). Elles prennent la couleur du texte autour d'elles.
import { LUCIDE } from './iconesLucide.js';
import { FLAMME, MAINS, CROIX } from './logoTrace.js';
// Les deux seules qui portent un chiffre, et « Lecture continue » (la page tourne toute seule).
const P = {
  enchainer: <><path d="M3 5h11" /><path d="M3 10h11" /><path d="M3 15h7" /><path d="M19 5v11a3 3 0 0 1-3 3h-3" /><path d="m16 16-3 3 3 3" /></>,
  reculer15: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /><text x="12" y="15.5" font-size="7.5" font-weight="700" text-anchor="middle" fill="currentColor" stroke="none" font-family="sans-serif">15</text></>,
  avancer15: <><path d="M21 12a9 9 0 1 1-3-6.7L21 8" /><path d="M21 3v5h-5" /><text x="12" y="15.5" font-size="7.5" font-weight="700" text-anchor="middle" fill="currentColor" stroke="none" font-family="sans-serif">15</text></>,
};

// « f-… » est l'ancien nom des icônes des menus : le même dessin, un peu plus léger.
export function Icone({ nom, taille = 24, trait = 2, ...rest }) {
  if (nom?.startsWith('f-')) nom = nom.slice(2);
  if (nom === 'meditation') nom = 'mediter';
  return (
    <svg viewBox="0 0 24 24" width={taille} height={taille} fill="none" stroke="currentColor" stroke-width={trait}
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" {...rest} {...(LUCIDE[nom] ? { dangerouslySetInnerHTML: { __html: LUCIDE[nom] } } : {})}>
      {P[nom]}
    </svg>
  );
}

// Le début d'une ligne de menu : une icône fine (« f-… ») ou la photo du contenu.
export const Vignette = ({ image }) => image?.startsWith('f-')
  ? <i class="vig" aria-hidden="true"><Icone nom={image} taille={23} /></i>
  : <img src={image} alt="" loading="lazy" />;

// Le logo officiel de Yeshaya (deux mains, une flamme, une croix) : toujours les fichiers fournis, jamais redessinés.
// Fichiers d'origine : design/identite/logo-officiel. « carte » : sur une carte, blanche le jour et prune la nuit ; sinon le fond est prune.
export function Embleme({ carte, ...props }) {
  const c = props.class || '';
  return carte
    ? <><img src="/icons/yeshaya-symbole-prune-sur-clair.svg" alt="" {...props} class={c + ' logo-jour'} /><img src="/icons/yeshaya-symbole-sur-prune.svg" alt="" {...props} class={c + ' logo-nuit'} /></>
    : <img src="/icons/yeshaya-symbole-sur-prune.svg" alt="" {...props} />;
}
// Le logo complet, avec le nom.
export function LogoComplet({ carte, ...props }) {
  const c = props.class || '';
  return carte
    ? <><img src="/icons/yeshaya-logo-sur-clair.svg" alt="Yeshaya" {...props} class={c + ' logo-jour'} /><img src="/icons/yeshaya-logo-sur-prune.svg" alt="Yeshaya" {...props} class={c + ' logo-nuit'} /></>
    : <img src="/icons/yeshaya-logo-sur-prune.svg" alt="Yeshaya" {...props} />;
}

// Le logo qui se remplit : « part » va de 0 (flamme vide) à 1 (flamme pleine). Les mains et la croix restent entières.
export function FlammeJour({ part = 1, taille = 98, ...rest }) {
  const u = useId();
  const y = 309 - 276 * part;
  return (
    <svg viewBox="122 26 388 378" width={taille} height={Math.round(taille * 378 / 388)} aria-hidden="true" focusable="false" data-flamme {...rest}>
      <defs>
        <linearGradient id={u + 'd'} gradientUnits="userSpaceOnUse" x1="0" y1="33" x2="0" y2="309"><stop offset="0" stop-color="var(--flamme-1)" /><stop offset=".5" stop-color="var(--flamme-2)" /><stop offset="1" stop-color="var(--flamme-3)" /></linearGradient>
        <clipPath id={u + 'n'}><rect x="60" y={part >= 1 ? -120 : y} width="520" height="620" /></clipPath>
      </defs>
      {part < 1 && <path d={FLAMME} fill="rgba(var(--blanc-rgb), .22)" />}
      {part > 0 && <g clip-path={`url(#${u}n)`}><path data-feu d={FLAMME} fill={`url(#${u}d)`} /></g>}
      <path d={MAINS} fill="var(--flamme-mains)" /><path d={CROIX} fill="var(--blanc)" />
    </svg>
  );
}

// Icônes SVG au trait (24×24), dessinées pour Yeshaya et inspirées du style de Lucide (licence ISC).
// Elles prennent la couleur du texte (currentColor) : elles s'adaptent donc au mode sombre.
import { FINES } from './iconesFines.js';
const P = {
  points: <><circle cx="12" cy="5" r="1.7" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none" /><circle cx="12" cy="19" r="1.7" fill="currentColor" stroke="none" /></>,
  couches: <><path d="M12 3 2 8l10 5 10-5z" /><path d="m2 12.5 10 5 10-5" /><path d="m2 17 10 5 10-5" /></>,
  horloge: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  cadeau: <><rect x="3" y="8" width="18" height="4" rx="1" /><path d="M12 8v13M5 12v9h14v-9M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5" /></>,
  menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
  reglages: <><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" /></>,
  retour: <><path d="M19 12H5M12 19l-7-7 7-7" /></>,
  chevron: <><path d="m9 6 6 6-6 6" /></>,
  accueil: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" /></>,
  priere: <><path d="M12 3c-1.3 0-2.1 1-2.3 2.3L8.8 11c-.2 1.3-.9 2.3-1.8 3.2L4.6 16.6" /><path d="M12 3c1.3 0 2.1 1 2.3 2.3l.9 5.7c.2 1.3.9 2.3 1.8 3.2l2.4 2.4" /><path d="M12 3v13" /><path d="M9.3 8.8c1.2.4 2 1.4 2.7 2.7M14.7 8.8c-1.2.4-2 1.4-2.7 2.7" /><path d="M3.2 18 6.2 21M20.8 18l-3 3" /><path d="M4.6 16.6 8 20l2.6-2.4c.9-.8 1.4-1.6 1.4-1.6s.5.8 1.4 1.6L16 20l3.4-3.4" /></>,
  grandir: <><path d="M12 21v-9" /><path d="M12 12C12 7.5 8.8 5 4 5c0 4.6 3.2 7 8 7z" /><path d="M12 14c0-4 2.8-6.5 7.5-6.5 0 4-2.8 6.5-7.5 6.5z" /><path d="M7 21h10" /></>,
  evangeliser: <><path d="M3 10v4a1 1 0 0 0 1 1h2l9 5V4L6 9H4a1 1 0 0 0-1 1z" /><path d="M6 15l1.5 5.5h2.5L9 16" /><path d="M18.5 9a4 4 0 0 1 0 6" /></>,
  // « Méditer » : une Bible ouverte avec un cœur. Jamais de posture de yoga.
  mediter: <><path d="M12 11.6v9.6" /><path d="M3.8 9H8a4 4 0 0 1 4 2.6A4 4 0 0 1 16 9h4.2a.8.8 0 0 1 .8.8v9.2a.8.8 0 0 1-.8.8H15a3.2 3.2 0 0 0-3 1.4 3.2 3.2 0 0 0-3-1.4H3.8a.8.8 0 0 1-.8-.8V9.8a.8.8 0 0 1 .8-.8z" /><path d="M12 7.7 9.1 4.8a1.8 1.8 0 0 1 2.9-2.1 1.8 1.8 0 0 1 2.9 2.1z" fill="currentColor" stroke="none" /></>,
  bible: <><path d="M2 4.5h6a4 4 0 0 1 4 4V21a3 3 0 0 0-3-3H2z" /><path d="M22 4.5h-6a4 4 0 0 0-4 4V21a3 3 0 0 1 3-3h7z" /></>,
  lecture: <><path d="M7 4.5v15l12.5-7.5z" fill="currentColor" stroke="none" /></>,
  pause: <><path d="M7 4h3.5v16H7zM13.5 4H17v16h-3.5z" fill="currentColor" stroke="none" /></>,
  calendrier: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4M16 3v4M3 10h18" /></>,
  telecharger: <><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></>,
  info: <><circle cx="12" cy="12" r="9.5" /><path d="M12 16.5v-5M12 7.8v.2" /></>,
  soleil: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  oeil: <><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="3" /><path d="M4 4l16 16" /></>,
  lune: <><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /></>,
  texte: <><path d="M3 19 8.5 5h1L15 19M5.2 14h7.6" /><path d="M16 19l3-7.5h.6L22.5 19M17 16.5h4.4" /></>,
  bouclier: <><path d="M12 3 20 6v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="m9 12 2 2 4-4" /></>,
  horsligne: <><path d="M2 2l20 20M8.5 16.4a5 5 0 0 1 7 0M5 12.9a10 10 0 0 1 4-2.5M19 12.9a10 10 0 0 0-2.6-1.9M2 9.3a15 15 0 0 1 4.2-2.7M22 9.3A15 15 0 0 0 11 5.1M12 20h.01" /></>,
  coeur: <><path d="M19.5 13.6 12 21l-7.5-7.4A5 5 0 0 1 12 6.6a5 5 0 0 1 7.5 7z" /></>,
  groupe: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3c2.1.7 3.5 2.8 3.5 5.7" /></>,
  cible: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>,
  trophee: <><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4" /></>,
  musique: <><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></>,
  radio: <><circle cx="12" cy="12" r="2" /><path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8" /></>,
  sauvegarder: <><path d="M12 15V3M7 8l5-5 5 5" /><path d="M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5" /></>,
  restaurer: <><path d="M12 3v12M7 10l5 5 5-5" /><path d="M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5" /></>,
  donnees: <><ellipse cx="12" cy="5.5" rx="8" ry="3" /><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></>,
  appareil: <><path d="M4 8h3l1.5-2.5h7L17 8h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" /><circle cx="12" cy="13.5" r="3.5" /></>,
  partager: <><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" /></>,
  copier: <><rect x="8" y="8" width="13" height="13" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></>,
  surligner: <><path d="m9 11-6 6v3h9l3-3" /><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4" /></>,
  note: <><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></>,
  agrandir: <><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" /></>,
  recherche: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  sautprec: <><path d="M6 5v14" /><path d="M19 5 9 12l10 7z" fill="currentColor" /></>,
  sautsuiv: <><path d="M18 5v14" /><path d="M5 5l10 7-10 7z" fill="currentColor" /></>,
  precedent: <><path d="m15 6-6 6 6 6" /></>,
  flamme: <><path d="M12 3c.5 3-2 4.5-3.5 6.5C7 11.5 6.5 13 6.5 14.5a5.5 5.5 0 0 0 11 0c0-2-1-3.5-2-4.7-.4 1-1 1.6-1.8 2 .6-3-.2-6.8-1.7-8.8z" /></>,
  video: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M10 9.2v5.6l4.8-2.8z" /></>,
  photo: <><rect x="3" y="5" width="18" height="14" rx="3" /><circle cx="9" cy="10" r="1.8" /><path d="M21 16l-5-5-8 8" /></>,
  annonce: <><path d="M4 10v4a1 1 0 0 0 1 1h2l5 4V5L7 9H5a1 1 0 0 0-1 1z" /><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" /></>,
  cloche: <><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z" /><path d="M10 20a2 2 0 0 0 4 0" /></>,
  plus: <><rect x="3.5" y="3.5" width="7" height="7" rx="2" /><rect x="13.5" y="3.5" width="7" height="7" rx="2" /><rect x="3.5" y="13.5" width="7" height="7" rx="2" /><rect x="13.5" y="13.5" width="7" height="7" rx="2" /></>,
  ajouter: <><path d="M12 5v14M5 12h14" /></>,
  liste: <><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" /></>,
  ampoule: <><path d="M9 18h6M10 22h4" /><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z" /></>,
  etoile: <><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z" /></>,
  croix: <><path d="M10 2h4v6h6v4h-6v10h-4V12H4V8h6z" /></>,
  reculer15: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /><text x="12" y="15.5" font-size="7.5" font-weight="700" text-anchor="middle" fill="currentColor" stroke="none" font-family="sans-serif">15</text></>,
  avancer15: <><path d="M21 12a9 9 0 1 1-3-6.7L21 8" /><path d="M21 3v5h-5" /><text x="12" y="15.5" font-size="7.5" font-weight="700" text-anchor="middle" fill="currentColor" stroke="none" font-family="sans-serif">15</text></>,
  corbeille: <><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" /></>,
  cadenas: <><rect x="4" y="10.5" width="16" height="11" rx="2" /><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" /></>,
  rejouer: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></>,
  trier: <><path d="M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4" /></>,
  fermer: <><path d="M6 6l12 12M18 6 6 18" /></>,
  verifie: <><path d="m5 12.5 4.5 4.5L19 7.5" /></>,
  son: <><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /></>,
  muet: <><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="m16 9.5 5 5m0-5-5 5" /></>,
  jeu: <><path d="M6 11h4M8 9v4" /><path d="M15 12h.01M18 10h.01" /><path d="M17.32 5H6.68a4 4 0 0 0-3.98 3.59C2.6 9.42 2 14.46 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.41-1.41A2 2 0 0 1 9.83 16h4.34a2 2 0 0 1 1.42.59L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.55-.6-6.58-.69-7.26A4 4 0 0 0 17.32 5z" /></>,
  casque: <><path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3" /></>,
  balance: <><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1z" /><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1z" /><path d="M7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" /></>,
  drapeau: <><path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.33 2q2 0 3.07-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.53" /></>,
};

export function Icone({ nom, taille = 24, ...rest }) {
  if (nom === 'f-meditation') nom = 'mediter';
  if (nom?.startsWith('f-') && !FINES[nom.slice(2)]) nom = nom.slice(2);   // pas d'icône fine : l'icône simple du même nom
  const fine = nom?.startsWith('f-') && FINES[nom.slice(2)];
  if (fine) return (
    <svg class="ic-fine" viewBox="0 0 256 256" width={taille} height={taille} fill="currentColor" aria-hidden="true" focusable="false" {...rest}>
      <path class="ic-fine__fond" d={fine[0]} /><path d={fine[1]} /></svg>);
  return (
    <svg viewBox="0 0 24 24" width={taille} height={taille} fill="none" stroke="currentColor" stroke-width="2"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" {...rest}>
      {P[nom]}
    </svg>
  );
}

// Le début d'une ligne de menu : une icône fine (« f-… ») ou la photo du contenu.
export const Vignette = ({ image }) => image?.startsWith('f-')
  ? <i class="vig" aria-hidden="true"><Icone nom={image} taille={27} /></i>
  : <img src={image} alt="" loading="lazy" />;

// Le logo officiel de Yeshaya (deux mains, une flamme, une croix) : toujours les fichiers fournis, jamais redessinés.
// Fichiers d'origine : design/identite/logo-officiel. « carte » : sur une carte, blanche le jour et bleue la nuit ; sinon le fond est bleu.
export function Embleme({ carte, ...props }) {
  const c = props.class || '';
  return carte
    ? <><img src="/icons/yeshaya-symbole-sur-clair.svg" alt="" {...props} class={c + ' logo-jour'} /><img src="/icons/yeshaya-symbole-sur-bleu.svg" alt="" {...props} class={c + ' logo-nuit'} /></>
    : <img src="/icons/yeshaya-symbole-sur-bleu.svg" alt="" {...props} />;
}
// Le logo complet, avec le nom.
export function LogoComplet({ carte, ...props }) {
  const c = props.class || '';
  return carte
    ? <><img src="/icons/yeshaya-logo-clair.svg" alt="Yeshaya" {...props} class={c + ' logo-jour'} /><img src="/icons/yeshaya-logo-bleu.svg" alt="Yeshaya" {...props} class={c + ' logo-nuit'} /></>
    : <img src="/icons/yeshaya-logo-bleu.svg" alt="Yeshaya" {...props} />;
}

import { signal } from '../outils/signal.js';
// La barre de lecture de la Bible (« LSG ▾ · Jean 3 ▾ · ‹ › ») vit tout en haut, dans l'en-tête, comme dans les applications bibliques.
// L'écran de lecture la remplit ; l'en-tête l'affiche.
export const barreLecture = signal(null);   // { version, livre, c, prec, suiv, ouvrirVersions, ouvrirPassage, allerPrec, allerSuiv }

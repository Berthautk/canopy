// Routeur par ancre (#/...) : fonctionne hors ligne et sur n'importe quel hébergement statique.
// La route est un chemin complet, ex. « bible/lire/JHN/3/16 », avec paramètres éventuels « ?q=paix ».
import { signal } from './signal.js';

function lire() {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  const [chemin, requete = ''] = h.split('?');
  const segments = (chemin || 'accueil').split('/').filter(Boolean);
  return { chemin: segments.join('/'), segments, params: Object.fromEntries(new URLSearchParams(requete)), hash: location.hash || '#/accueil' };
}

export const route = signal(lire());

// Mémoire du chemin : position de défilement de chaque page, et page d'où l'on est parti pour lire la Bible.
const positions = {};
let restaurerAuProchain = false;
addEventListener('scroll', () => { positions[route.valeur.hash] = scrollY; }, { passive: true });
const estBible = (seg) => seg[0] === 'bible' || seg[0] === 'montrer';
const lireProvenance = () => { try { return JSON.parse(sessionStorage.getItem('yeshaya:provenance')) || null; } catch { return null; } };
export const provenance = signal(lireProvenance());
const fixerProvenance = (v) => { provenance.valeur = v; try { v ? sessionStorage.setItem('yeshaya:provenance', JSON.stringify(v)) : sessionStorage.removeItem('yeshaya:provenance'); } catch {} };
const titrePage = () => {
  const t = document.querySelector('.page h2, .entete h1');
  if (!t) return '';
  // Un retour à la ligne compte comme une espace (« Ma journée<br>avec Dieu ») ; la durée affichée à côté n'est pas le titre.
  const c = t.cloneNode(true);
  c.querySelectorAll('br').forEach((b) => b.replaceWith(' '));
  c.querySelectorAll('.mq-duree').forEach((x) => x.remove());
  return (c.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
};
// Remet la page à la position où on l'avait laissée (le contenu peut arriver un peu après).
const restaurer = (y) => {
  let n = 0;
  const essai = () => { scrollTo(0, y); if (Math.abs(scrollY - y) > 4 && n++ < 25) setTimeout(essai, 80); };
  requestAnimationFrame(essai);
};

// Pile des pages visitées : un retour (bouton de l'app OU touche retour du téléphone) ramène à l'endroit exact de la page.
let pile = []; try { pile = JSON.parse(sessionStorage.getItem('yeshaya:pile-pages') || '[]'); } catch {}
const garderPile = () => { try { sessionStorage.setItem('yeshaya:pile-pages', JSON.stringify(pile.slice(-40))); } catch {} };
if (!pile.length || pile[pile.length - 1] !== (location.hash || '#/accueil')) { pile.push(location.hash || '#/accueil'); garderPile(); }

// Un onglet de la barre du bas ou du menu : c'est un nouveau départ, pas un détour vers la Bible.
let parOnglet = false;
export const viaOnglet = () => { parOnglet = true; fixerProvenance(null); };

addEventListener('hashchange', () => {
  const avant = route.valeur, titre = titrePage();
  const onglet = parOnglet; parOnglet = false;
  route.valeur = lire();
  const apres = route.valeur;
  const estRetour = pile.length > 1 && pile[pile.length - 2] === apres.hash;
  if (estRetour) pile.pop(); else pile.push(apres.hash);
  garderPile();
  if (estRetour) restaurerAuProchain = true;
  if (onglet) fixerProvenance(null);
  else if (estBible(apres.segments) && !estBible(avant.segments)) fixerProvenance({ hash: avant.hash, y: positions[avant.hash] || 0, titre });
  else if (!estBible(apres.segments) && provenance.valeur && apres.hash !== provenance.valeur.hash) fixerProvenance(null);
  if (restaurerAuProchain || (provenance.valeur && apres.hash === provenance.valeur.hash)) {
    const y = provenance.valeur && apres.hash === provenance.valeur.hash ? provenance.valeur.y : positions[apres.hash] || 0;
    restaurerAuProchain = false;
    if (provenance.valeur && apres.hash === provenance.valeur.hash) fixerProvenance(null);
    restaurer(y);
  } else scrollTo(0, 0);
});

// Revenir à la page d'où l'on est parti pour ouvrir la Bible, à l'endroit exact où on lisait.
export const revenir = () => {
  const p = provenance.valeur; if (!p) return false;
  location.hash = p.hash;
  return true;
};

// Passer d'un chapitre ou d'un jour à son voisin (même écran, même profondeur) remplace l'entrée
// de l'historique : « Retour » ramène alors à la page d'avant, pas au chapitre précédent.
export const aller = (chemin) => {
  const a = route.valeur.segments, b = chemin.split('?')[0].split('/').filter(Boolean);
  if (a.length >= 3 && a.length === b.length && a[0] === b[0] && a[1] === b[1]) { history.replaceState(null, '', '#/' + chemin); route.valeur = lire(); pile[pile.length - 1] = route.valeur.hash; garderPile(); scrollTo(0, 0); return; }
  location.hash = '#/' + chemin;
};
// Un ordre donné dans l'adresse (« ?ecouter=1 ») ne sert qu'une fois : sinon, revenir sur la page relancerait tout depuis le début.
export const oublierOrdre = (nom) => {
  const [c, q = ''] = location.hash.split('?'), p = new URLSearchParams(q); if (!p.has(nom)) return;
  p.delete(nom); const h = c + (p.toString() ? '?' + p : '');
  history.replaceState(history.state, '', h); route.valeur = lire(); pile[pile.length - 1] = route.valeur.hash; garderPile();
};
export const remplacer = (chemin) => { history.replaceState(history.state, '', '#/' + chemin); route.valeur = lire(); pile[pile.length - 1] = route.valeur.hash; garderPile(); scrollTo(0, 0); };
// Un écran plein (leçon, prière) posé sur une page : la touche retour du téléphone le ferme et laisse la page, au lieu de tout quitter.
const pleins = []; let marche = false;
const enArriere = () => (history.state?.plein ? history.go(-2) : history.back());
export function ouvrirPlein(fermer) {
  const x = { fermer }; pleins.push(x);
  if (!history.state?.plein) history.pushState({ plein: 1 }, '', location.href);
  marche = true;
  return () => {
    pleins.splice(pleins.indexOf(x), 1);
    setTimeout(() => { if (!pleins.length && marche && history.state?.plein) { marche = false; history.back(); } }, 60);
  };
}
addEventListener('popstate', () => {
  if (!marche || history.state?.plein) return;
  marche = false;
  const p = pleins[pleins.length - 1]; if (!p || route.valeur.hash !== (location.hash || '#/accueil')) return;
  p.fermer();
  setTimeout(() => { if (pleins.length) { history.pushState({ plein: 1 }, '', location.href); marche = true; } }, 80);
});
// Partir depuis un écran plein vers une autre page : elle prend sa place dans l'historique. Le retour ramène à la page qui était dessous.
export const remplacerPlein = (chemin) => {
  if (!history.state?.plein) { location.hash = '#/' + chemin; return; }
  positions[route.valeur.hash] = scrollY; marche = false;
  history.replaceState(null, '', '#/' + chemin); route.valeur = lire(); pile.push(route.valeur.hash); garderPile(); scrollTo(0, 0);
};
// Fin d'une étape : revenir à la page d'avant si c'est la bonne, sinon la remplacer (jamais deux fois la même page dans l'historique).
export const revenirOuRemplacer = (chemin) => {
  const h = '#/' + chemin;
  if (pile.length > 1 && pile[pile.length - 2] === h) { restaurerAuProchain = true; enArriere(); } else remplacer(chemin);
};
// Revenir à une page précise : par l'historique si elle est juste avant (on retrouve sa place), sinon en y allant.
export const retourVers = (chemin) => {
  const h = '#/' + chemin;
  if (pile.length > 1 && pile[pile.length - 2] === h) { restaurerAuProchain = true; enArriere(); } else location.hash = h;
};
// Quitter une prière par la croix : la page d'avant, sans rien perdre. Ouverte directement par un lien : la page « defaut ».
export const quitterVers = (defaut) => { if (pile.length > 1) { restaurerAuProchain = true; enArriere(); } else location.hash = '#/' + defaut; };
// Revenir à une page déjà ouverte plus tôt, en sautant celles d'entre deux (fin d'une prière : l'accueil).
// Si le téléphone n'a plus cette page dans son historique, on y va simplement.
export const revenirA = (chemin) => {
  const h = '#/' + chemin, k = pile.lastIndexOf(h), pas = pile.length - 1 - k;
  if (route.valeur.hash === h) return;
  if (k < 0) { location.hash = h; return; }
  pile.length = k + 2;
  history.go(-(pas + (history.state?.plein ? 1 : 0)));
  setTimeout(() => { if (route.valeur.hash !== h) location.hash = h; }, 400);
};
export const retour = (defaut = 'accueil') => {
  if (estBible(route.valeur.segments) && revenir()) return;
  restaurerAuProchain = true;
  if (history.length > 1) enArriere(); else { restaurerAuProchain = false; aller(defaut); }
};

// Onglet principal auquel appartient chaque écran (premier segment de la route).
export const ONGLET_DE = {
  accueil: 'accueil', menu: 'plus', plus: 'plus', nouveautes: 'plus', chercher: 'plus', messages: 'plus', 'ma-paix': 'plus', partager: 'plus', ecrire: 'plus', temoignages: 'plus', annonces: 'plus', parametres: 'plus', 'a-propos': 'plus', telechargements: 'plus', confidentialite: 'plus', admin: 'plus', fidelite: 'plus', sauvegarde: 'plus', ecouter: 'plus',
  priere: 'priere', equilibre: 'plus',
  bible: 'bible', montrer: 'bible',
  grandir: 'grandir', orizon: 'grandir', disciple: 'grandir',
  evangeliser: 'plus', islam: 'plus', accompagner: 'plus', jouer: 'plus',
};

export const ongletDe = (segments) => ONGLET_DE[segments[0]] ?? 'accueil';

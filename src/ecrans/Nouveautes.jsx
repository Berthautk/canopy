import { useEffect, useState } from 'preact/hooks';
import { Icone } from '../composants/Icone.jsx';
import { signal, useSignal } from '../outils/signal.js';
import { publications, chargerPublications, GENRES } from '../donnees/publications.js';
import { PublicationCarte } from './Publications.jsx';
import { estOuvert } from '../donnees/contenu.js';
import { nonLus, conversations } from '../donnees/messages.js';
import NOUVEAUTES from '../../content/nouveautes.json';

const CLE = 'yeshaya:nouveautes-vu';
// Une nouveauté avec « visible_des » attend son heure, comme l'enseignement qu'elle annonce.
export const ELEMENTS = NOUVEAUTES.elements.filter((x) => estOuvert(x));
const lire = () => { try { return localStorage.getItem(CLE) || ''; } catch { return ''; } };
export const dernierVu = signal(lire());
// Y a-t-il du nouveau depuis la dernière visite de la page ?
// Annonces et témoignages : on retient la date de la dernière visite de chacun.
const CLE_PUBS = 'yeshaya:pubs-vu';
const liresPubs = () => { try { return JSON.parse(localStorage.getItem(CLE_PUBS) || '{}') || {}; } catch { return {}; } };
export const pubsVues = signal(liresPubs());
const plusRecent = (genre) => publications.valeur.filter((x) => x.genre === genre).reduce((a, x) => (String(x.date || '') > a ? String(x.date || '') : a), '');
export const nouveauPubs = (genre) => { const m = plusRecent(genre); return !!m && m > (pubsVues.valeur[genre] || ''); };
const marquerPubs = (genre) => { const m = plusRecent(genre); if (!m) return; pubsVues.valeur = { ...pubsVues.valeur, [genre]: m }; try { localStorage.setItem(CLE_PUBS, JSON.stringify(pubsVues.valeur)); } catch { /* stockage indisponible */ } };
export const aDuNouveau = () => nonLus.valeur > 0 || ELEMENTS.some((x) => x.id > dernierVu.valeur) || nouveauPubs('annonce') || nouveauPubs('temoignage');
// Combien de choses nouvelles : pour le chiffre rouge sur la cloche.
const nbPubs = (genre) => publications.valeur.filter((x) => x.genre === genre && String(x.date || '') > (pubsVues.valeur[genre] || '')).length;
export const nombreNouveau = () => ELEMENTS.filter((x) => x.id > dernierVu.valeur).length + nbPubs('annonce') + nbPubs('temoignage');
export const toutVu = () => {
  const m = ELEMENTS.reduce((a, x) => (x.id > a ? x.id : a), '');
  dernierVu.valeur = m; try { localStorage.setItem(CLE, m); } catch { /* stockage indisponible */ }
};

// La cloche : trois parties, Annonces, Témoignages et Nouveautés (ce qui a été ajouté dans l'application), avec un point quand il y a du neuf.
export function Nouveautes() {
  const avant = dernierVu.valeur;
  useSignal(publications); useSignal(pubsVues); useSignal(dernierVu);
  const nouvAnn = nouveauPubs('annonce'), nouvTem = nouveauPubs('temoignage'), nouvApp = ELEMENTS.some((x) => x.id > avant);
  const [onglet, setOnglet] = useState(nouvAnn ? 'annonce' : nouvTem ? 'temoignage' : nouvApp ? 'nouveautes' : 'annonce');
  useEffect(() => { chargerPublications(true); }, []);
  // Après un instant sur la partie ouverte, elle est marquée comme vue : le point s'éteint, la liste garde les « Nouveau ».
  useEffect(() => {
    const t = setTimeout(() => { if (onglet === 'nouveautes') toutVu(); else marquerPubs(onglet); }, 1500);
    return () => clearTimeout(t);
  }, [onglet, publications.valeur.length]);
  const reponses = useSignal(nonLus), echanges = useSignal(conversations).length;
  const parties = [['annonce', 'Annonces', nouvAnn], ['temoignage', 'Témoignages', nouvTem], ['nouveautes', 'Nouveautés', nouvApp]];
  const miens = publications.valeur.filter((x) => x.genre === onglet);
  return (
    <div class="page">
      {echanges > 0 && <a class="msg-carte" href="#/messages"><i class="carre carre--rose"><Icone nom="nous-ecrire" taille={26} /></i><span><b>Mes messages</b><small>{reponses ? 'Une réponse t\'attend' : "Mes échanges avec l'équipe"}</small></span>{reponses ? <em>Réponse</em> : <Icone nom="chevron" taille={22} />}</a>}
      <div class="segments" role="group" aria-label="Cloche" style="margin-top:12px">
        {parties.map(([id, nom, neuf]) => <button aria-pressed={onglet === id} onClick={() => setOnglet(id)}>{nom}{neuf && <i class="entete__pastille" style="position:static;display:inline-block;margin-left:6px" aria-label="nouveau" />}</button>)}
      </div>
      {onglet === 'nouveautes' ? (
        <>
          <p class="ligne__desc" style="margin:12px 4px">Ce qui vient d'être ajouté dans Yeshaya.</p>
          <div class="liste">
            {ELEMENTS.map((x) => (
              <a class="carte theme" href={x.lien}>
                <img src={x.image} alt="" loading="lazy" />
                <span class="ligne__corps">
                  <span class="ligne__titre" style="display:block">{x.titre} {x.id > avant && <span class="pastille pastille--or pastille--mini">Nouveau</span>}</span>
                  <span class="ligne__desc">{x.texte}</span>
                  <span class="ligne__desc" style="font-size:.74rem">{new Date(x.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</span>
                </span>
                <Icone nom="chevron" taille={20} />
              </a>
            ))}
          </div>
        </>
      ) : (
        <div class="pubs">
          <p class="ligne__desc pubs__intro">{onglet === 'temoignage' ? 'Des vies changées par Jésus : en vidéo, en audio ou par écrit.' : 'Les nouvelles et les rendez-vous de l\'équipe de Yeshaya.'}</p>
          {!miens.length && <p class="ligne__desc pubs__vide">{onglet === 'temoignage' ? 'Les premiers témoignages arrivent bientôt.' : 'Aucune annonce pour le moment.'}</p>}
          {miens.map((p) => <PublicationCarte p={p} />)}
        </div>
      )}
    </div>
  );
}

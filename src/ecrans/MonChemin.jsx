// Le chemin vers la prière : sa carte sur l'accueil, la page de ses étapes et, pour celui qui revient, la page de la consolation.
import { Icone, FlammeJour } from '../composants/Icone.jsx';
import { useSignal } from '../outils/signal.js';
import { sansPoint } from '../outils/typographie.js';
import { chemin, monChemin, consolation } from '../donnees/paix.js';

const Fleche = () => <Icone nom="chevron" taille={21} trait={2.8} />;

// Une seule carte, un seul bouton. Après « J'ai prié », elle montre d'abord ce qui reste du chemin.
export function CarteChemin() {
  const m = monChemin(useSignal(chemin)); if (!m) return null;
  const x = m.suivante, titre = m.prie ? 'La suite de ton chemin' : m.titre;
  return (
    <section class="mq-journee mq-journee--chemin" aria-label={titre}>
      <span class="mq-journee__flamme" role="img" aria-label={`${m.faits} enseignement${m.faits > 1 ? 's' : ''} sur ${m.total}`}><FlammeJour part={m.faits / m.total} taille={92} /></span>
      <h2>{titre}</h2>
      <p class="mq-journee__titre">{x ? sansPoint(x.titre) : 'La prière pour donner ta vie à Jésus'}</p>
      <p class="mq-journee__ref">{x ? `Enseignement ${m.rang} sur ${m.total}` : 'Quand tu es prêt'}</p>
      <div class="mq-journee__cale" />
      <a class="mq-bouton" href={x ? x.lien : '#/recevoir-jesus'}>{!x ? 'Prier maintenant' : m.faits ? 'Continuer' : 'Commencer'}<Fleche /></a>
      <a class="mq-journee__voir" href="#/mon-chemin">Voir tout mon chemin</a>
    </section>);
}

const Rang = ({ x, i, ici }) => (
  <li class={x.fait ? 'nv-fini' : ici ? 'nv-ici' : ''}><a href={x.lien}><i>{x.fait ? <Icone nom="verifie" taille={22} trait={2.8} /> : i + 1}</i><b>{sansPoint(x.titre)}{x.fait && <span class="sr-only"> (terminé)</span>}</b><Icone nom="chevron" taille={20} /></a></li>);

export const titreChemin = () => monChemin()?.titre || 'Mon chemin';
export function MonChemin() {
  const m = monChemin(useSignal(chemin));
  if (!m) return <div class="page mq nv"><p class="nv-compte">Réponds aux deux questions, et ton chemin s'ouvrira ici.</p><a class="mq-bouton" href="#/ma-paix">Répondre<Fleche /></a></div>;
  const x = m.suivante;
  return (
    <div class="page mq nv nv--etape">
      <p class="nv-compte">{m.nom === 'eloigne' && !m.faits && !m.prie ? 'Dieu ne t\'a pas oublié. Avance à ton pas.' : `${m.faits} terminé${m.faits > 1 ? 's' : ''} sur ${m.total}`}</p>
      <ol class="nv-liste">{m.etapes.map((y, i) => <Rang x={y} i={i} ici={y === x} />)}</ol>
      {m.nom === 'eloigne' && <a class="mc-peine" href="#/mon-chemin/consolation"><Icone nom="main-coeur" taille={21} /><span>Tu traverses un deuil ou une grande peine ?</span><Icone nom="chevron" taille={19} /></a>}
      {(x || !m.prie) && <div class="nv-bas"><a class="mq-bouton" href={x ? x.lien : '#/recevoir-jesus'}>{!x ? 'Prier maintenant' : m.faits ? 'Continuer' : 'Commencer'}<Fleche /></a></div>}
    </div>);
}

// Dieu est près de ceux qui ont le cœur brisé : tout est ouvert, dans l'ordre que l'on veut.
export function Consolation() {
  const dessin = { ens: 'enseignements', nc: 'debut', med: 'mediter' };
  return (
    <div class="page mq nv">
      <p class="nv-compte">Prends celui qui te parle. Tu peux t'arrêter quand tu veux.</p>
      <ul class="nv-liste">{consolation().map((x) => <li><a href={x.lien}><i><Icone nom={dessin[x.type]} taille={21} /></i><b>{sansPoint(x.titre)}</b><Icone nom="chevron" taille={20} /></a></li>)}</ul>
    </div>);
}

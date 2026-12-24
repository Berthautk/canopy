import { Icone } from './Icone.jsx';
import { assiduite, CATS, LIGNES, quandDernier, derniereMaj, ilYA, MOT_ENCOURAGEMENT, resumeSemaine } from '../donnees/assiduite.js';
import { partager } from '../outils/partage.js';
import { notifier } from './Notification.jsx';

// Tableau de bord du berger : la régularité de son disciple, pour en parler à la rencontre.
export function Assiduite({ prenom, carnets, horsLigne, moi = false }) {
  if (horsLigne) return <section class="asd"><h3 class="asd__titre">Son assiduité</h3><p class="asd__vide">Pas de réseau : l'assiduité s'affichera quand tu seras connecté.</p></section>;
  const a = assiduite(carnets);
  if (a.sansDonnee) return (
    <section class="asd">
      <h3 class="asd__titre">{moi ? 'Mon évolution' : 'Son assiduité'}</h3>
      <p class="asd__vide">{moi ? "Tu n'as pas encore coché de geste. Dès que tu le feras, tu verras ici ta régularité, jour après jour." : `${prenom} n'a encore rien fait dans son carnet ni dans son programme. Dès le premier jour, tu verras ici sa régularité.`}</p>
    </section>);
  const mieux = a.actifs > a.actifsPrec, moins = a.actifs < a.actifsPrec;
  // Sujets à aborder à la rencontre : les gestes presque jamais faits, et la régularité.
  const faibles = CATS.filter(([c]) => a.parCat[c] <= 1).map(([, l]) => l.toLowerCase());
  const notes = [];
  if (a.actifs >= 6) notes.push(`${prenom} est très régulier : ${a.actifs} jours sur 7. Encourage-le.`);
  else if (a.actifs >= 4) notes.push(`${prenom} est assez régulier (${a.actifs} jours sur 7). Demande-lui ce qui l'aide les bons jours.`);
  else if (a.actifs >= 1) notes.push(`${prenom} n'a été actif que ${a.actifs} jour${a.actifs > 1 ? 's' : ''} sur 7. Cherchez ensemble un moment fixe dans sa journée.`);
  else notes.push(`${prenom} n'a rien fait dans l'application cette semaine. Prends de ses nouvelles avec douceur avant la rencontre.`);
  if (faibles.length && a.total > 0) notes.push(`Gestes presque jamais faits : ${faibles.join(', ')}.`);
  return (
    <section class="asd">
      <h3 class="asd__titre">{moi ? 'Mon évolution' : 'Son assiduité'}</h3>
      <div class="asd__chiffres">
        <div><b>{a.actifs}<small>/7</small></b><span>jours actifs</span></div>
        <div><b>{a.serie}</b><span>{a.serie > 1 ? 'jours de suite' : 'jour de suite'}</span></div>
        {a.total > 0 ? <div><b>{a.taux}<small>%</small></b><span>des gestes faits</span></div>
          : <div><b>{a.parCat.carnet}<small>/7</small></b><span>jours de carnet</span></div>}
      </div>
      {!moi && a.inactif >= 3 && <div class="asd__alerte"><b>{prenom} n'a rien fait depuis {a.inactif} jours.</b><span>Un petit mot suffit souvent à le remettre en route.</span>
        <button type="button" class="bouton bouton--or bouton--petit" onClick={() => partager({ titre: 'Un mot pour ' + prenom, texte: MOT_ENCOURAGEMENT(prenom) })}>Envoyer un mot d'encouragement</button></div>}
      <p class="asd__quand"><Icone nom={a.derniere?.auj ? 'verifie' : 'info'} taille={15} /> {quandDernier(a)}
        {(mieux || moins) && <em class={mieux ? 'asd__plus' : 'asd__moins'}>{mieux ? '↑ mieux que la semaine passée' : '↓ moins que la semaine passée'}</em>}</p>
      <div class="asd__grille" role="img" aria-label={`Gestes faits par ${prenom} sur 14 jours`}>
        <div class="asd__lignes">{LIGNES.map(([, l]) => <span>{l}</span>)}</div>
        <div class="asd__colonnes">{a.jours.map((j) => (
          <div class={'asd__col' + (j.auj ? ' asd__col--auj' : '')}>
            {LIGNES.map(([c]) => <i class={j.cats.has(c) ? 'asd__pt asd__pt--fait' : 'asd__pt'} />)}
            <small>{j.lettre}</small>
          </div>))}</div>
      </div>
      <p class="asd__legende">14 derniers jours · une colonne par jour, un point plein est un geste fait ou un jour de travail dans le carnet. Le dimanche est un jour de repos.{!moi && derniereMaj(carnets) ? ' Mis à jour ' + ilYA(derniereMaj(carnets)) + '.' : ''}</p>
      {moi
        ? <div class="asd__notes"><b>Ton berger voit ces mêmes chiffres</b><p>{a.actifs >= 4 ? 'Continue : la régularité est ce qui fait grandir.' : 'Choisis un moment fixe dans ta journée pour tes gestes. Un petit pas chaque jour vaut mieux qu\'un grand effort une fois.'}</p></div>
        : <div class="asd__notes"><b>À aborder à la rencontre</b>{notes.map((n) => <p>{n}</p>)}
          <button type="button" class="bouton bouton--contour bouton--petit" onClick={async () => { const bil = Object.values(Object.values(carnets || {}).flatMap((c) => Object.values(c?.bilan_sem || {}))).slice(-2); partager({ titre: 'Résumé de la semaine : ' + prenom, texte: resumeSemaine(prenom, a, bil) }); }}>Envoyer ou copier le résumé de la semaine</button></div>}
    </section>
  );
}

// Sept pastilles pour la liste : un coup d'œil sur la semaine.
export function Pastilles({ carnets }) {
  const a = assiduite(carnets, 7);
  const alerte = a.inactif >= 3;
  return <span class="asd__mini" aria-label={`${a.actifs} jours actifs sur 7`}>{a.jours.map((j) => <span class={'asd__p' + (j.nb ? ' on' : '')} />)}<em class={alerte ? 'asd__rouge' : ''}>{a.sansDonnee ? 'Rien fait pour le moment' : alerte ? 'À contacter · ' + quandDernier(a).toLowerCase() : quandDernier(a)}</em></span>;
}

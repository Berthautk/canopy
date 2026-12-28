import { Banniere } from '../../composants/Banniere.jsx';
import { useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { CarteCitation } from '../../composants/Verset.jsx';
import { SUJETS } from '../../donnees/contenu.js';
import { simplifier, ecrireReference, lireReference } from '../../bible/references.js';
import { versetDeLaSemaine } from '../../donnees/disciple.js';

// Écrans 20 et 21 : versets par sujet.
export function Sujets({ id }) {
  const [q, setQ] = useState('');
  const sujet = id && SUJETS.find((s) => s.id === id);

  if (sujet) {
    return (
      <div class="page">
        <Banniere image={sujet.image} titre={sujet.titre} sous={sujet.description} retour="bible/sujets" />
        <p class="sujet__compte"><Icone nom="bible" taille={18} /> {sujet.versets.length} versets</p>
        <div class="liste">{sujet.versets.map((r) => <CarteCitation reference={r} />)}</div>
      </div>
    );
  }

  const f = simplifier(q);
  const visibles = SUJETS.filter((s) => !f || simplifier(s.titre + ' ' + s.description).includes(f));
  return (
    <div class="page">
      <Banniere image="/assets/photos/plus-lecture-banc.webp" titre="Un verset pour moi" sous="Des promesses de la Bible pour chaque situation de la vie." retour="bible" />
      {!q && <a class="mq-ligne mq-ligne--carre sujets__semaine" href="#/disciple/verset"><i class="carre carre--rose"><Icone nom="coeur" taille={22} /></i>
        <span><b>Le verset de la semaine</b><small>{ecrireReference(lireReference(versetDeLaSemaine()))}, à apprendre par cœur</small></span><Icone nom="chevron" taille={22} /></a>}
      <div class="barre-recherche">
        <Icone nom="recherche" taille={20} />
        <input class="barre-recherche__champ" type="search" value={q} onInput={(e) => setQ(e.currentTarget.value)}
          placeholder="Rechercher un sujet (paix, peur, famille…)" aria-label="Rechercher un sujet" />
      </div>
      <div class="grille-sujets">
        {visibles.map((s) => (
          <a class="sujet" href={'#/bible/sujets/' + s.id}>
            <img src={s.image} alt="" loading="lazy" />
            <span class="sujet__corps"><span class="sujet__titre">{s.titre}</span><span class="sujet__nb">{s.versets.length} versets</span></span>
          </a>
        ))}
      </div>
      {!visibles.length && <p class="ligne__desc" style="margin-top:12px">Aucun sujet ne correspond. Essaie la recherche dans la Bible.</p>}
    </div>
  );
}

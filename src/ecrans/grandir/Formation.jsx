import { useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { FORMATION, ENSEIGNEMENTS, ACCOMPAGNEMENT } from '../../donnees/contenu.js';
import { stats } from '../../jeux/stats.js';

// « Former le disciple » : 38 leçons en 3 volumes ; chaque leçon rédigée ouvre un enseignement complet.
export function Formation() {
  const ecrites = FORMATION.volumes.flatMap((v) => v.lecons).filter((l) => l.enseignement && ENSEIGNEMENTS.some((e) => e.id === l.enseignement)).length;
  const total = FORMATION.volumes.flatMap((v) => v.lecons).length;
  // Un seul volume ouvert à la fois (le premier par défaut), les autres se déplient au toucher.
  const [ouvert, setOuvert] = useState(0);
  let n = 0;
  return (
    <div class="page">
      <div class="chemin-hero"><h2>{FORMATION.titre}</h2><p>{FORMATION.resume}</p></div>
      <a class="carte ligne" href="#/accompagner" style="margin:0 0 10px;border:2px solid var(--or)">
        <span class="ligne__icone"><Icone nom="groupe" /></span>
        <span class="ligne__corps"><span class="ligne__titre" style="display:block">À faire avec un berger ?</span>
          <span class="ligne__desc">« Accompagner » reprend ces enseignements pas à pas : carnet, questions, rencontre chaque semaine.</span></span>
        <Icone nom="chevron" taille={20} />
      </a>
      {ecrites < total && <p class="ligne__desc" style="margin:0 4px 8px">{ecrites} enseignement{ecrites > 1 ? 's' : ''} disponible{ecrites > 1 ? 's' : ''} sur {total} · les suivantes arrivent au fil des mises à jour.</p>}
      {FORMATION.volumes.map((v, vi) => {
        const debut = n; n += v.lecons.length;
        const est = ouvert === vi;
        return (
        <section class={'carte niveau-etape' + (est ? ' niveau-etape--ouverte' : '')}>
          <button class="niveau-etape__titre" aria-expanded={est} onClick={() => setOuvert(est ? -1 : vi)}>
            <span class="niveau-etape__num">{vi + 1}</span>
            <span class="ligne__corps"><b>{v.titre.replace(/^Volume \d+ · /, '')}</b><small>{v.sous_titre} · enseignements {debut + 1} à {n}</small></span>
            <span class="accordeon__rond"><Icone nom="chevron" taille={20} /></span>
          </button>
          {est && <div class="niveau-etape__corps"><ol class="formation">
            {v.lecons.map((l, li) => {
              const num = debut + li + 1;
              const e = l.enseignement && ENSEIGNEMENTS.find((x) => x.id === l.enseignement);
              return <li class={'formation__lecon' + (e ? '' : ' formation__lecon--a-venir')}>
                {e ? <a href={'#/grandir/enseignement/' + e.id}><span class="formation__num">{num}</span><span class="ligne__corps"><span class="ligne__titre">{l.titre}</span><span class="ligne__desc" style="display:block">{e.lecture_minutes} min · questions · travail de la semaine</span></span><Icone nom="chevron" taille={18} /></a>
                  : <span><span class="formation__num">{num}</span><span class="ligne__corps"><span class="ligne__titre">{l.titre}</span><span class="ligne__desc" style="display:block">En préparation</span></span></span>}
              </li>;
            })}
          </ol></div>}
        </section>
        );
      })}
      <p class="source-mention">{FORMATION.source}</p>
    </div>
  );
}

import { Banniere } from '../../composants/Banniere.jsx';
import { useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { PLANS } from '../../donnees/contenu.js';
import { plan, commencerPlan, arreterPlan, bilan, basculerLu, rattraper, grouper, programme, JOURS, etapesDuJour, etapesDeCles, etapesPortee, aLireEnAvance, joursManques, etatDuJour, lienLecture } from '../../bible/plans.js';
import { useSignal } from '../../outils/signal.js';

function Choix() {
  return (
    <div class="page">
      <Banniere image="/assets/photos/bible-vieil-homme.webp" titre="Lire la Bible en un an" sous="Quelques chapitres par jour, à ton rythme." retour="bible" />
      <h2 class="titre-section">Choisir un plan</h2>
      <div class="liste">
        {PLANS.map((p) => (
          <div class="carte plan-choix">
            <div class="ligne__corps">
              <span class="ligne__titre">{p.titre}</span>
              <span class="ligne__desc" style="display:block">{p.description}</span>
              {!p.disponible && <span class="ligne__desc" style="display:block;margin-top:4px">{p.note}</span>}
            </div>
            {p.disponible ? <button class="bouton bouton--plein bouton--petit" onClick={() => commencerPlan(p.id)}>Commencer</button>
              : <span class="pastille pastille--ref">Bientôt</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

const NOMS_JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const dateDuJour = (p, n) => { const [a, m, j] = p.debut.split('-').map(Number); return new Date(a, m - 1, j + n - 1); };

// Les passages d'un jour : chacun s'ouvre en un toucher, et se coche à la main si on l'a lu ailleurs.
function PassagesDuJour({ p, cles, portee }) {
  const lus = new Set(p.lus);
  return (
    <ul class="plan2__passages">
      {grouper(cles).map((g) => {
        const fait = g.cles.every((k) => lus.has(k));
        const x = { code: g.code, c: g.debut, v: g.verset };
        return (
          <li class={fait ? 'plan2__passage plan2__passage--fait' : 'plan2__passage'}>
            <button class="plan2__case" aria-pressed={fait} aria-label={fait ? 'Lu : décocher' : 'Marquer comme lu'} onClick={() => basculerLu(p, g.cles, !fait)}>{fait ? <Icone nom="verifie" taille={18} /> : ''}</button>
            <a class="plan2__texte" href={lienLecture(x, { portee })}><b>{g.libelle}</b>{g.theme && <small>{g.theme}</small>}</a>
            <a class="plan2__lire" href={lienLecture(x, { portee })}>{fait ? 'Relire' : 'Lire'}</a>
          </li>
        );
      })}
    </ul>
  );
}

// Un jour précis du plan (depuis « Ma semaine » ou « À rattraper »).
function JourDuPlan({ p, n }) {
  const prog = programme(p)[n - 1] || [], b = bilan(p), etat = etatDuJour(p, n);
  const etapes = etapesPortee(p, 'jour:' + n), prochaine = etapes.find((x) => !x.lu);
  const d = dateDuJour(p, n);
  return (
    <div class="page plan2">
      <a class="plan2__retour" href="#/bible/plan"><Icone nom="precedent" taille={16} /> Mon plan</a>
      <section class="carte plan2__detail">
        <span class={'pastille pastille--mini plan2__etat plan2__etat--' + etat}>{etat === 'lu' ? 'Lu' : etat === 'manque' ? 'À rattraper' : etat === 'aujourdhui' ? "Aujourd'hui" : 'À venir'}</span>
        <h2>Jour {n} <small>{NOMS_JOURS[d.getDay()]} {d.getDate()}/{d.getMonth() + 1}</small></h2>
        {prog.length ? <PassagesDuJour p={p} cles={prog} portee={'jour:' + n} /> : <p class="ligne__desc">Rien de prévu ce jour-là.</p>}
        {prochaine && <a class="bouton bouton--or plan2__grand" href={lienLecture(prochaine, { portee: 'jour:' + n })}><Icone nom="bible" taille={20} /> {etapes.some((x) => x.lu) ? 'Continuer' : 'Lire ce jour'} : {prochaine.libelle}</a>}
        {!prochaine && etapes.length > 0 && <p class="plan-fait"><Icone nom="verifie" taille={18} /> Tout est lu pour ce jour.</p>}
      </section>
      <p class="ligne__desc" style="text-align:center">Jour {b.jour} aujourd'hui · chaque chapitre lu jusqu'en bas se coche tout seul.</p>
    </div>
  );
}

// Écran 18 : la Bible en un an, simple : ce que je lis aujourd'hui, ce que j'ai manqué, ma semaine d'un coup d'œil.
export function Plan({ jourVu = '' }) {
  const p = useSignal(plan);
  const [apercu, setApercu] = useState(false), [toutRetard, setToutRetard] = useState(false);
  if (!p) return <Choix />;
  if (jourVu) return <JourDuPlan p={p} n={Math.max(1, Math.min(JOURS, +jourVu || 1))} />;
  const b = bilan(p), manques = joursManques(p);
  const nomPlan = PLANS.find((x) => x.id === p.id)?.titre ?? p.id;
  const fin = new Date(); fin.setDate(fin.getDate() + b.joursRestants - 1);
  const etapes = etapesDuJour(p), prochaine = etapes.find((x) => !x.lu);
  const lus = etapes.filter((x) => x.lu).length;
  const premiersManques = manques.slice(0, 4), restantsManques = manques.slice(4);
  const debutSemaine = Math.max(1, Math.min(b.jour - 3, JOURS - 6));
  const semaine = Array.from({ length: 7 }, (_, i) => debutSemaine + i);
  const unite = p.id === 'thematique' ? 'passage' : 'chapitre';

  return (
    <div class="page plan2">
      <Banniere image="/assets/photos/bible-vieil-homme.webp" titre="Ma Bible en un an" sous={nomPlan} retour="bible" />
      <section class="carte plan2__tete">
        <div class="plan2__tete-haut"><span class="ligne__icone"><Icone nom="calendrier" /></span>
          <div><b>Ma Bible en un an</b><small>{nomPlan}</small></div></div>
        <div class="progression progression--fine"><span style={{ width: Math.max(b.lus ? 1 : 0, (b.lus / b.total) * 100) + '%' }} /></div>
        <p class="plan2__chiffres"><b>Jour {b.jour}</b> sur {JOURS} · {b.lus} {unite}{b.lus > 1 ? 's' : ''} lu{b.lus > 1 ? 's' : ''} sur {b.total}</p>
      </section>

      <section class="carte plan2__aujourdhui">
        <span class="pastille pastille--or pastille--mini">Aujourd'hui · jour {b.jour}</span>
        {etapes.length === 0 && <p class="ligne__desc">Rien de prévu aujourd'hui : profite-en pour relire un passage.</p>}
        {etapes.length > 0 && <PassagesDuJour p={p} cles={b.aujourdhui} portee="" />}
        {prochaine
          ? <>
              <a class="bouton bouton--or plan2__grand" href={lienLecture(prochaine)}><Icone nom="bible" taille={20} /> {lus ? 'Continuer' : 'Lire maintenant'} : {prochaine.libelle}</a>
              <a class="plan2__ecoute" href={lienLecture(prochaine, { ecoute: true })}><Icone nom="musique" taille={16} /> Écouter plutôt que lire</a>
            </>
          : etapes.length > 0 && <p class="plan-fait"><Icone nom="verifie" taille={18} /> Lecture du jour terminée. Bravo !</p>}
      </section>


      {(() => {
        const avance = aLireEnAvance(p);
        if (!avance.length) return null;
        const debut = etapesDeCles(p, avance.slice(0, 1))[0];
        const lien = (n) => lienLecture(debut, { portee: 'avance:' + avance[0] + ':' + n });
        return (
          <section class="carte plan2__avance">
            <h3>Lire plus loin</h3>
            <p class="ligne__desc">Tu as du temps ? Lis plus loin : le plan se souvient de ce que tu as lu.</p>
            <p class="ligne__desc"><b>Prochain passage : {grouper(avance.slice(0, 1))[0].libelle}</b></p>
            <div class="plan2__avance-boutons">
              {[3, 5, 10].filter((n) => n <= avance.length).map((n) => <a class="bouton bouton--contour" href={lien(n)}>{n} {unite}s</a>)}
              {avance.length < 3 && <a class="bouton bouton--contour" href={lien(avance.length)}>{avance.length} {unite}{avance.length > 1 ? 's' : ''}</a>}
            </div>
          </section>);
      })()}

      {manques.length > 0 && (
        <section class="carte plan2__retard">
          <h3>À rattraper : {manques.length} jour{manques.length > 1 ? 's' : ''}</h3>
          <p class="ligne__desc">Voici ce que tu n'as pas encore lu. Ce n'est pas grave : touche un jour pour le lire.</p>
          <ul class="plan2__jours-manques">
            {(toutRetard ? manques : premiersManques).map((m) => (
              <li><a href={'#/bible/plan?jour=' + m.jour}><span class="plan2__num">J{m.jour}</span><span class="plan2__lib">{m.libelle}</span><Icone nom="chevron" taille={16} /></a></li>))}
          </ul>
          {restantsManques.length > 0 && !toutRetard && <button class="lien" onClick={() => setToutRetard(true)}>Voir les {restantsManques.length} autres jours</button>}
          <a class="bouton bouton--contour plan2__grand" href={lienLecture(etapesPortee(p, 'retard')[0] || { code: 'GEN', c: 1 }, { portee: 'retard' })}><Icone nom="bible" taille={20} /> Tout rattraper dans l'ordre</a>
          <button class="lien" onClick={() => { if (confirm('Étaler le retard ? Les chapitres manqués seront ajoutés petit à petit à tes lectures des jours qui restent. Tu ne verras plus la liste « À rattraper ».')) { rattraper(p); notifier('Retard étalé sur les prochains jours'); } }}>Plutôt étaler ce retard sur les jours qui restent</button>
        </section>
      )}

      <section class="carte plan2__semaine">
        <h3>Ma semaine</h3>
        <div class="plan2__bande">
          {semaine.map((n) => { const e = etatDuJour(p, n); return (
            <a class={'plan2__jour plan2__jour--' + e + (n === b.jour ? ' plan2__jour--ici' : '')} href={'#/bible/plan?jour=' + n} aria-label={`Jour ${n} : ${e === 'lu' ? 'lu' : e === 'manque' ? 'à rattraper' : e === 'aujourdhui' ? "aujourd'hui" : 'à venir'}`}>
              <small>{NOMS_JOURS[dateDuJour(p, n).getDay()]}</small><b>{e === 'lu' ? '✓' : e === 'manque' ? '!' : n}</b><small>J{n}</small></a>); })}
        </div>
        <p class="ligne__desc plan2__legende"><span class="plan2__pt plan2__pt--lu" /> lu <span class="plan2__pt plan2__pt--manque" /> à rattraper <span class="plan2__pt plan2__pt--avenir" /> à venir</p>
      </section>

      <p class="plan2__fin">Fin prévue : <b>{fin.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</b></p>

      <button class="bouton bouton--contour" style="width:100%" onClick={() => setApercu(!apercu)}>
        <Icone nom="liste" taille={18} /> {apercu ? 'Masquer' : 'Voir'} les prochains jours</button>
      {apercu && (
        <ul class="carte apercu-plan">
          {Array.from({ length: 7 }, (_, i) => b.jour + 1 + i).filter((n) => n <= JOURS).map((n) => <li><a href={'#/bible/plan?jour=' + n}><b>Jour {n}</b> {grouper(programme(p)[n - 1] || []).map((g) => g.libelle).join(', ') || '—'}</a></li>)}
        </ul>
      )}
      <button class="lien" style="margin:10px auto;display:block" onClick={() => { if (confirm('Changer de plan ? Ta progression actuelle sera effacée.')) arreterPlan(); }}>Changer de plan</button>
    </div>
  );
}

// Carte « Ma lecture de la Bible » (accueil et page Bible) : la lecture du jour en un toucher.
export function CartePlanJour({ style }) {
  const p = useSignal(plan);
  if (!p) return null;
  const b = bilan(p), etapes = etapesDuJour(p), prochaine = etapes.find((x) => !x.lu);
  const libelle = grouper(b.aujourdhui).map((g) => g.libelle).join(', '), retard = joursManques(p).length;
  return (
    <a class="carte ligne carte-plan-jour" style={style} href={prochaine ? `#/bible/lire/${prochaine.code}/${prochaine.c}${prochaine.v ? '/' + prochaine.v : ''}?plan=1` : '#/bible/plan'}>
      <span class="ligne__icone"><Icone nom={prochaine ? 'bible' : 'verifie'} /></span>
      <span class="ligne__corps"><span class="pastille pastille--or pastille--mini">Ma Bible en un an · jour {b.jour}</span>
        <span class="ligne__titre" style="display:block">{prochaine ? (etapes.some((x) => x.lu) ? 'Continuer : ' : 'Lire : ') + prochaine.libelle : 'Lecture du jour terminée'}</span>
        {(() => {
          // La ligne du dessous ne répète pas le passage déjà écrit au-dessus.
          const tout = prochaine && libelle === prochaine.libelle ? '' : (libelle || 'Rien de prévu aujourd\'hui');
          const r = retard > 0 ? `${retard} jour${retard > 1 ? 's' : ''} à rattraper` : '';
          const txt = [tout, r].filter(Boolean).join(' · ');
          return txt && <span class="ligne__desc">{txt}</span>;
        })()}</span>
      <Icone nom="chevron" taille={20} />
    </a>
  );
}

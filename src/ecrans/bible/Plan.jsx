import { Banniere } from '../../composants/Banniere.jsx';
import { useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { PLANS } from '../../donnees/contenu.js';
import { plan, commencerPlan, changerPlan, recommencerPlan, retrouverPlan, apercuChangement, jourActuel, suiviRetard, iso, bilan, basculerLu, rattraper, grouper, programme, JOURS, etapesDuJour, etapesDeCles, etapesPortee, aLireEnAvance, joursManques, etatDuJour, lienLecture } from '../../bible/plans.js';
import { useSignal } from '../../outils/signal.js';

// « Genèse 1 », « Éphésiens 2.1-10 » : le chiffre ne se sépare jamais du livre.
const ins = (t) => t.replace(/ (?=[\d.,-]+$)/, '\u00a0').replace(/(\d)-(?=\d)/g, '$1\u2060-\u2060');
const nombre = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 0 });
// Choisir un plan, ou en changer (« p » est alors le plan en cours) : rien de ce qui est lu n'est perdu.
function Choix({ p, fermer }) {
  const [id, setId] = useState('');
  const choisi = p && id && PLANS.find((x) => x.id === id), a = choisi && apercuChangement(p, id);
  return (
    <div class="page">
      <Banniere image="/assets/photos/bible-vieil-homme.webp" titre="La Bible en un an" sous={p ? 'Change de plan sans rien perdre.' : 'Toute la Bible, du premier au dernier chapitre.'} retour="bible" />
      {choisi ? (
        <section class="carte plan2__detail plan2__change">
          <h2>{choisi.titre}</h2>
          <p>Tout ce que tu as déjà lu reste noté.</p>
          <p>{a.garde
            ? <>Tu continues au <b>jour {a.jour}</b>, avec la même date de fin. Tu liras environ {Math.max(1, Math.round(a.parJour))} chapitres par jour.</>
            : <>Pour que ce ne soit pas trop lourd, l'année repart d'<b>aujourd'hui</b>. Les chapitres déjà lus ne reviennent pas. Tu liras environ {Math.max(1, Math.round(a.parJour))} chapitres par jour.</>}</p>
          <button class="bouton bouton--or plan2__grand" onClick={async () => { await changerPlan(p, id); fermer(); scrollTo(0, 0); notifier('Ton plan a changé. Tes lectures sont gardées.'); }}>Prendre ce plan</button>
          <button class="lien plan2__lien" onClick={() => setId('')}>Voir les autres plans</button>
        </section>
      ) : (
        <div class="liste">
          {PLANS.filter((x) => x.disponible).map((x) => (
            <div class="carte plan-choix">
              <span class="pastille pastille--mini plan2__etat--lu">100 % de la Bible</span>
              <h2 class="ligne__titre">{x.titre}</h2>
              <p class="ligne__desc">{x.description}</p>
              {p?.id === x.id ? <p class="plan-fait"><Icone nom="verifie" taille={18} /> C'est ton plan actuel</p>
                : <button class={x.id === 'yeshaya' ? 'bouton bouton--or' : 'bouton bouton--contour'} onClick={() => (p ? (setId(x.id), scrollTo(0, 0)) : commencerPlan(x.id))}>{p ? 'Choisir' : 'Commencer'}</button>}
            </div>
          ))}
          <p class="ligne__desc plan2__note">1 189 chapitres en 365 jours : 3 ou 4 chapitres par jour, environ un quart d'heure à voix haute.</p>
          {p && <button class="lien plan2__lien" onClick={fermer}>Garder mon plan actuel</button>}
        </div>
      )}
    </div>
  );
}

// Repartir du jour 1 : en gardant ce qui est lu, ou en relisant tout.
function Recommencer({ p, fermer }) {
  const lus = p.lus.length, fait = async (garder) => { await recommencerPlan(p, garder); fermer(); scrollTo(0, 0); notifier("C'est reparti : jour 1."); };
  return (
    <div class="page">
      <Banniere image="/assets/photos/bible-vieil-homme.webp" titre="La Bible en un an" sous="Recommencer au jour 1." retour="bible" />
      <section class="carte plan2__detail plan2__change">
        <h2>Tu repars d'aujourd'hui</h2>
        <p>Aujourd'hui devient le jour 1. Tu gardes le même plan, et tu n'as plus de retard.</p>
        <div class="plan2__aide">
          <button class="mq-ligne" onClick={() => fait(false)}><span><b>Tout relire depuis le début</b><small>Le plan repart à zéro, comme la première fois.</small></span><Icone nom="chevron" taille={20} /></button>
          {lus > 0 && <button class="mq-ligne" onClick={() => fait(true)}><span><b>Garder ce que j'ai lu</b><small>Tes lectures restent notées. Tu lis seulement ce qui te manque.</small></span><Icone nom="chevron" taille={20} /></button>}
        </div>
        <p class="ligne__desc">Si tu changes d'avis, tu pourras retrouver ta progression d'avant dans « Mon plan en détail ».</p>
        <button class="lien plan2__lien" onClick={fermer}>Annuler</button>
      </section>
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
            <a class="plan2__texte" href={lienLecture(x, { portee })}><b>{ins(g.libelle)}</b>{g.theme && <small>{g.theme}</small>}</a>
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
        {prog.length ? <PassagesDuJour p={p} cles={prog} portee={'jour:' + n} /> : <p class="ligne__desc">{n < b.jour ? 'Ce jour est derrière toi. Ce qui restait à lire est réparti sur les jours suivants.' : 'Rien de prévu ce jour-là.'}</p>}
        {prochaine && <a class="bouton bouton--or plan2__grand" href={lienLecture(prochaine, { portee: 'jour:' + n })}><Icone nom="bible" taille={20} /> {etapes.some((x) => x.lu) ? 'Continuer' : 'Lire ce jour'} : {ins(prochaine.libelle)}</a>}
        {!prochaine && etapes.length > 0 && <p class="plan-fait"><Icone nom="verifie" taille={18} /> Tout est lu pour ce jour.</p>}
      </section>
      <p class="ligne__desc" style="text-align:center">Jour {b.jour} aujourd'hui · à la fin de chaque lecture, touche « J'ai lu ».</p>
    </div>
  );
}

// Écran 18 : la Bible en un an, simple : ce que je lis aujourd'hui, ce que j'ai manqué, ma semaine d'un coup d'œil.
export function Plan({ jourVu = '' }) {
  const p = useSignal(plan);
  const [suite, setSuite] = useState(false), [toutRetard, setToutRetard] = useState(false), [change, setChange] = useState(false), [zero, setZero] = useState(false);
  if (!p) return <Choix />;
  if (change) return <Choix p={p} fermer={() => { setChange(false); setSuite(false); }} />;
  if (zero) return <Recommencer p={p} fermer={() => { setZero(false); setSuite(false); }} />;
  if (jourVu) return <JourDuPlan p={p} n={Math.max(1, Math.min(JOURS, +jourVu || 1))} />;
  const b = bilan(p), manques = joursManques(p);
  const nomPlan = PLANS.find((x) => x.id === p.id)?.titre ?? p.id;
  const fin = new Date(); fin.setDate(fin.getDate() + b.joursRestants - 1);
  const etapes = etapesDuJour(p), prochaine = etapes.find((x) => !x.lu);
  const lus = etapes.filter((x) => x.lu).length;
  const unite = p.id === 'thematique' ? 'passage' : 'chapitre';
  const courts = p.id === 'yeshaya' ? p.lus.filter((k) => k.startsWith('T.')).length : 0;
  const sr = suiviRetard(p), retard = etapesPortee(p, 'retard').find((x) => !x.lu), chapitres = (n) => `${n} ${unite}${n > 1 ? 's' : ''}`;
  const parJour = Math.ceil(b.restants.length / b.joursRestants);
  const debutSemaine = Math.max(1, Math.min(b.jour - 3, JOURS - 6));
  const semaine = Array.from({ length: 7 }, (_, i) => debutSemaine + i);

  return (
    <div class="page plan2">
      <Banniere image="/assets/photos/bible-vieil-homme.webp" titre="La Bible en un an" sous={nomPlan} retour="bible" />
      {sr.reste > 0 && (
        <section class="carte plan2__retard" aria-label="Mon retard">
          <h3>{sr.faits ? `Encore ${chapitres(sr.reste)} à rattraper` : `${chapitres(sr.reste)} à rattraper`}</h3>
          {sr.faits > 0 && <><div class="progression progression--fine"><span style={{ width: (sr.faits / sr.total) * 100 + '%' }} /></div>
            <p class="plan2__chiffres"><b>{sr.faits} sur {sr.total}</b> déjà rattrapé{sr.faits > 1 ? 's' : ''}</p></>}
          <p class="ligne__desc">{sr.faits ? 'Tu avances bien.' : `Tu as manqué ${manques.length} jour${manques.length > 1 ? 's' : ''}. Ce n'est pas grave.`} Lis à ton rythme : tu peux t'arrêter quand tu veux, Yeshaya retient où tu es.</p>
          {retard && <a class="bouton bouton--or plan2__grand" href={lienLecture(retard, { portee: 'retard' })}><Icone nom="bible" taille={20} /> {sr.faits ? 'Continuer' : 'Rattraper'} : {ins(retard.libelle)}</a>}
          {retard && <a class="plan2__ecoute" href={lienLecture(retard, { portee: 'retard', ecoute: true })}><Icone nom="musique" taille={16} /> Écouter plutôt que lire</a>}
          <button class="lien plan2__lien" aria-expanded={toutRetard} onClick={() => setToutRetard(!toutRetard)}>{toutRetard ? 'Fermer' : "C'est trop pour toi ?"}</button>
          {toutRetard && <div class="plan2__aide">
            <button class="mq-ligne" onClick={async () => { await rattraper(p); setToutRetard(false); scrollTo(0, 0); notifier('Ton retard est étalé. Tu es à jour.'); }}><span><b>Étaler mon retard</b><small>Tu es à jour tout de suite. Tu liras environ {chapitres(parJour)} par jour, et tu finiras à la même date.</small></span><Icone nom="chevron" taille={20} /></button>
            <button class="mq-ligne" onClick={() => { if (confirm(`Noter ${chapitres(sr.reste)} comme lu${sr.reste > 1 ? 's' : ''} ?`)) { basculerLu(p, b.retard, true); setToutRetard(false); scrollTo(0, 0); } }}><span><b>Je les ai déjà lus</b><small>Dans ma Bible papier, par exemple. Yeshaya les note comme lus.</small></span><Icone nom="chevron" taille={20} /></button>
            <h4>Ou choisis un jour</h4>
            <ul class="plan2__jours-manques">
              {manques.map((m) => <li><a href={'#/bible/plan?jour=' + m.jour}><span class="plan2__num">J{m.jour}</span><span class="plan2__lib">{m.libelle}</span><Icone nom="chevron" taille={16} /></a></li>)}
            </ul>
          </div>}
        </section>
      )}
      {!sr.reste && p.retardFini === iso(new Date()) && <p class="carte plan2__ajour" role="status"><Icone nom="verifie" taille={22} /> <span><b>Tu as tout rattrapé.</b> Tu es à jour : continue au jour{'\u00a0'}{b.jour}.</span></p>}
      <section class={'carte plan2__aujourdhui' + (sr.reste ? ' plan2__aujourdhui--apres' : '')}>
        {sr.reste > 0 && <h3>Ma lecture d'aujourd'hui</h3>}
        <p class="plan2__chiffres"><b>Jour {b.jour}</b> sur {JOURS} · {nombre(b.lus)} {unite}{b.lus > 1 ? 's' : ''} lu{b.lus > 1 ? 's' : ''} sur {nombre(b.total)}{courts > 0 && ` · ${courts} passage${courts > 1 ? 's' : ''} court${courts > 1 ? 's' : ''} lu${courts > 1 ? 's' : ''}`}</p>
        <div class="progression progression--fine"><span style={{ width: Math.max(b.lus ? 1 : 0, (b.lus / b.total) * 100) + '%' }} /></div>
        {etapes.length === 0 && <p class="ligne__desc">Rien de prévu aujourd'hui : profite-en pour relire un passage.</p>}
        {etapes.length > 0 && <PassagesDuJour p={p} cles={b.aujourdhui} portee="" />}
        {prochaine
          ? <>
              <a class={(sr.reste ? 'bouton bouton--contour' : 'bouton bouton--or') + ' plan2__grand'} href={lienLecture(prochaine)}><Icone nom="bible" taille={20} /> {lus ? 'Continuer' : 'Lire maintenant'} : {ins(prochaine.libelle)}</a>
              <a class="plan2__ecoute" href={lienLecture(prochaine, { ecoute: true })}><Icone nom="musique" taille={16} /> Écouter plutôt que lire</a>
            </>
          : etapes.length > 0 && <p class="plan-fait"><Icone nom="verifie" taille={18} /> Lecture du jour terminée. Bravo !</p>}
      </section>

      {p.id === 'thematique' && (
        <section class="carte plan2__detail plan2__change">
          <h3>Tu veux lire toute la Bible ?</h3>
          <p>Ton plan actuel donne un passage court par jour. Il ne fait pas lire toute la Bible. Avec « Toute la Bible avec Yeshaya », tu gardes tes {b.lus > 1 ? b.lus + ' passages lus' : 'lectures'} et tu lis aussi les chapitres entiers.</p>
          <button class="bouton bouton--contour plan2__grand" onClick={() => { setChange(true); scrollTo(0, 0); }}>Voir les plans complets</button>
        </section>
      )}

      <button class="mq-ligne plan2__suite" aria-expanded={suite} onClick={() => setSuite(!suite)}><span><b>Mon plan en détail</b><small>Ma semaine, lire plus loin, recommencer, changer de plan</small></span><Icone nom="chevron" taille={20} /></button>
      {suite && <>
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

      <ul class="carte apercu-plan">
        {Array.from({ length: 7 }, (_, i) => b.jour + 1 + i).filter((n) => n <= JOURS).map((n) => <li><a href={'#/bible/plan?jour=' + n}><b>Jour {n}</b> {grouper(programme(p)[n - 1] || []).map((g) => g.libelle).join(', ') || '—'}</a></li>)}
      </ul>
      <button class="mq-ligne plan2__suite" onClick={() => { setZero(true); scrollTo(0, 0); }}><span><b>Recommencer au jour 1</b><small>Aujourd'hui devient ton premier jour</small></span><Icone nom="chevron" taille={20} /></button>
      <button class="mq-ligne plan2__suite" onClick={() => { setChange(true); scrollTo(0, 0); }}><span><b>Changer de plan</b><small>Tes lectures sont gardées</small></span><Icone nom="chevron" taille={20} /></button>
      {p.avant && <button class="mq-ligne plan2__suite" onClick={async () => { if (!confirm("Retrouver ta progression d'avant ? Elle remplacera celle d'aujourd'hui.")) return; await retrouverPlan(p); setSuite(false); scrollTo(0, 0); notifier("Ta progression d'avant est revenue."); }}><span><b>Retrouver ma progression d'avant</b><small>Jour {jourActuel(p.avant)}, avant de recommencer</small></span><Icone nom="chevron" taille={20} /></button>}
      </>}
    </div>
  );
}

// Carte « Ma lecture de la Bible » (accueil et page Bible) : la lecture du jour en un toucher.
export function CartePlanJour({ style }) {
  const p = useSignal(plan);
  if (!p) return null;
  const b = bilan(p), etapes = etapesDuJour(p), prochaine = etapes.find((x) => !x.lu);
  const libelle = grouper(b.aujourdhui).map((g) => g.libelle).join(', '), retard = bilan(p).retard.length, un = p.id === 'thematique' ? 'passage' : 'chapitre';
  return (
    <a class="carte ligne carte-plan-jour" style={style} href={prochaine && !retard ? `#/bible/lire/${prochaine.code}/${prochaine.c}${prochaine.v ? '/' + prochaine.v : ''}?plan=1` : '#/bible/plan'}>
      <span class="ligne__icone"><Icone nom={prochaine ? 'bible' : 'verifie'} /></span>
      <span class="ligne__corps"><span class="pastille pastille--or pastille--mini">La Bible en un an · jour {b.jour}</span>
        <span class="ligne__titre" style="display:block">{prochaine ? (etapes.some((x) => x.lu) ? 'Continuer : ' : 'Lire : ') + prochaine.libelle : 'Lecture du jour terminée'}</span>
        {(() => {
          // La ligne du dessous ne répète pas le passage déjà écrit au-dessus.
          const tout = prochaine && libelle === prochaine.libelle ? '' : (libelle || 'Rien de prévu aujourd\'hui');
          const r = retard > 0 ? `${retard} ${un}${retard > 1 ? 's' : ''} à rattraper` : '';
          const txt = [tout, r].filter(Boolean).join(' · ');
          return txt && <span class="ligne__desc">{txt}</span>;
        })()}</span>
      <Icone nom="chevron" taille={20} />
    </a>
  );
}

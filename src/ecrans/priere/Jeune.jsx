import { useEffect, useState } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { CarteCitation } from '../../composants/Verset.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { useSignal } from '../../outils/signal.js';
import { jeune, modifierJeune, prochainJeune, palierDe, semaineDeConges, jourTexte, joursSuivants, jourChoisi, choisirJour, jeuneDuJour, demarrerJeune, cocherMoment, finirJeune, rappelJeune } from '../../donnees/jeune.js';
import { JEUNE_PRIERE as C, ENSEIGNEMENTS } from '../../donnees/contenu.js';

// Jeûne (validé le 24 déc. 2026) : mon prochain jeûne, la santé, pour quoi jeûner, bien jeûner, les programmes.
// « Pour quoi jeûner ? » : les six enseignements de la série, du groupe « La prière et le jeûne » (Maturité 1).
const BUTS = [['jeune-1-repentance', 'Demander pardon'], ['jeune-2-consecration', 'Une grande décision'], ['jeune-3-puissance', 'La force pour servir'],
  ['jeune-4-riposte', 'Une attaque'], ['jeune-5-intercession', 'Porter les autres'], ['jeune-0-troisieme-force', 'Comprendre le jeûne']];
const GROUPE_JEUNE = 1;
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export const long = (t) => { const [a, m, j] = t.split('-').map(Number); const d = new Date(a, m - 1, j); return `${JOURS[d.getDay()]} ${j === 1 ? '1er' : j} ${MOIS[m - 1]}`; };
export const maj = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const P = (n) => `/assets/photos/${n}.webp`;
export const TITRES_JEUNE = { aujourdhui: 'Mon jour de jeûne', sante: 'Ta santé d\'abord', pourquoi: 'Pourquoi jeûner ?', choisir: 'Quel jeûne choisir ?', etapes: 'Un jour de jeûne, pas à pas', converti: 'Je viens de me convertir', rythme: 'Mon rythme de jeûne', conges: 'Pendant mes congés' };

const Ligne = ({ lien, image, titre, texte }) => <a class="mq-ligne" href={'#/' + lien}><img src={image} alt="" loading="lazy" /><span><b>{titre}</b><small>{texte}</small></span><Icone nom="chevron" taille={20} /></a>;
const Sante = () => (
  <a class="jn-sante" href="#/priere/jeune/sante"><Icone nom="coeur" taille={28} />
    <span><b>Ta santé d'abord</b><small>Malade, sous traitement, enceinte ou tu allaites : ne jeûne pas de nourriture. D'autres jeûnes existent.</small></span><Icone nom="chevron" taille={20} /></a>);

// Les jours qui viennent, à toucher (utilisé aussi par la retraite spirituelle).
export const ChoixJour = ({ choisi, choisir, nombre = 14 }) => (
  <div class="jn-jours" role="group" aria-label="Choisir mon jour">{joursSuivants(nombre + 1).slice(1).map((j) => { const [n, d, m] = long(j).split(' '); return (
    <button type="button" aria-pressed={j === choisi} aria-label={long(j)} onClick={() => choisir(j)}><small>{n.slice(0, 3)}.</small>{d} {MOIS_COURTS[MOIS.indexOf(m)]}</button>); })}</div>);

function MonProchain() {
  const etat = useSignal(jeune), [choix, setChoix] = useState(false), auj = jourTexte(new Date());
  const e = jeuneDuJour(etat, auj), fait = (etat.jeunes || []).includes(auj), choisi = jourChoisi(etat, auj);
  const palier = palierDe(C.paliers, etat.debut || auj, auj), date = choisi || prochainJeune({ ...etat, debut: etat.debut || auj }, C.paliers, auj).date;
  if (e && !e.fini) return (
    <section class="jn-carte" aria-label="Mon jeûne">
      <small>Aujourd'hui, je jeûne</small><h2>{e.pour || 'Pour être avec Dieu'}</h2>
      <div class="jn-boutons"><a class="jn-or" href="#/priere/jeune/aujourdhui">Continuer ma journée</a></div>
    </section>);
  return (
    <section class="jn-carte" aria-label="Mon prochain jeûne">
      <small>{choisi ? 'Mon prochain jeûne' : etat.jeunes?.length ? 'Prochain jeûne proposé' : 'Premier jeûne proposé'}</small>
      <h2>{date === auj ? 'Aujourd\'hui' : maj(long(date))}</h2>
      {fait && <p>Tu as jeûné aujourd'hui. Que Dieu te rencontre.</p>}
      <a class="jn-rythme" href="#/priere/jeune/rythme">{palier.titre.split(' : ')[1] ? maj(palier.titre.split(' : ')[1]) : palier.titre} ›</a>
      <div class="jn-boutons">
        {!fait && <a class="jn-or" href="#/priere/jeune/aujourdhui">Je jeûne aujourd'hui</a>}
        <button type="button" aria-expanded={choix} onClick={() => setChoix(!choix)}>{choisi ? 'Changer de jour' : 'Choisir mon jour'}</button>
      </div>
      {choix && <ChoixJour choisi={choisi} choisir={(j) => { choisirJour(j); setChoix(false); notifier('C\'est noté : ' + long(j)); }} />}
    </section>);
}

export function Jeune() {
  return (
    <div class="page mq jn">
      <section class="mq-prierehero ba-hero jn-hero"><img src={P('prier-eglise-genoux')} alt="" /><div><h1>Jeûne</h1><p>Se détacher du monde pour s'attacher à Dieu.</p></div></section>
      <MonProchain />
      <Sante />
      <section class="pj-bloc">
        <h2 class="mq-titre">Pour quoi jeûner ?</h2>
        <nav class="jn-buts" aria-label="Les enseignements sur le jeûne">
          {BUTS.map(([id, t]) => [ENSEIGNEMENTS.find((x) => x.id === id), t]).filter(([e]) => e).map(([e, t]) => <a href={'#/grandir/enseignement/' + e.id} aria-label={`${t}. ${e.titre}, ${e.lecture_minutes} minutes de lecture`}><img src={e.image} alt="" loading="lazy" /><b>{t}</b></a>)}
        </nav>
        <a class="jn-suite" href={'#/grandir/serie/maturite-1/' + GROUPE_JEUNE}>Voir aussi : intercéder, veiller ›</a>
      </section>
      <section class="pj-bloc">
        <h2 class="mq-titre">Bien jeûner</h2>
        <Ligne lien="priere/jeune/pourquoi" image={P('prier-colline-soleil')} titre="Pourquoi jeûner ?" texte="Le jeûne ne force pas Dieu : il me change" />
        <Ligne lien="priere/jeune/choisir" image={P('prier-famille-repas')} titre="Quel jeûne choisir ?" texte={`${C.types.length} façons de jeûner, selon ma santé`} />
        <Ligne lien="priere/jeune/etapes" image={P('prier-femme-bible-matin')} titre="Un jour de jeûne, pas à pas" texte="La veille, le matin, à midi, le soir" />
        <Ligne lien="priere/jeune/converti" image={P('grandir-accompagnement')} titre="Je viens de me convertir" texte="Commencer doucement" />
      </section>
      <section class="pj-bloc">
        <h2 class="mq-titre">Programmes</h2>
        <Ligne lien="priere/pour-quelqu-un" image={P('prier-pour-un-ami')} titre="21 jours pour un proche" texte="Chaque jour, quoi lire et pour quoi prier" />
        <Ligne lien="priere/jeune/conges" image={P('plus-lecture-banc')} titre="Une semaine pendant mes congés" texte="Je dis quand, Yeshaya me le rappelle" />
        <Ligne lien="priere/retraite" image="/assets/paysages/chemin-oliviers.webp" titre="Une retraite spirituelle" texte="Deux heures, une matinée ou une journée" />
      </section>
    </div>
  );
}

// ---------- Mon jour de jeûne ----------
const IDEES = ['Chercher Dieu', 'Lâcher une habitude', 'Porter quelqu\'un dans la prière'];   // d'après « La veille au soir »
const MOMENTS = [['Le matin', '#/priere/jour/aujourdhui', 'La prière du jour'], ['Au milieu du jour', '#/priere/jour/aujourdhui?guide=1&courte=1', 'Prier 7 minutes'], ['Le soir', '#/priere/journal', 'Écrire dans mon journal']];

export function JourDeJeune() {
  const etat = useSignal(jeune), e = jeuneDuJour(etat);
  const [pour, setPour] = useState(''), [type, setType] = useState(0);
  useEffect(() => scrollTo(0, 0), [!!e, e?.fini]);
  if (!e) return (
    <div class="page mq jn">
      <section class="pj-bloc" style="margin-top:14px">
        <h2 class="mq-titre">Aujourd'hui, je jeûne pour…</h2>
        <input class="jn-champ" type="text" maxLength={90} value={pour} onInput={(x) => setPour(x.currentTarget.value)} placeholder="Une phrase, si tu veux" aria-label="Je jeûne pour" />
        <div class="jn-boutons" style="margin-top:0">{IDEES.map((i) => <button type="button" onClick={() => setPour(i)}>{i}</button>)}</div>
      </section>
      <section class="pj-bloc">
        <h2 class="mq-titre">Mon jeûne</h2>
        <div class="jn-choix" role="group" aria-label="Mon jeûne">{C.types.map((t, i) => <button type="button" aria-pressed={type === i} onClick={() => setType(i)}><b>{t.titre}</b><small>{t.pour}</small></button>)}</div>
      </section>
      <Sante />
      <div class="jn-boutons"><button type="button" class="jn-or" onClick={() => { demarrerJeune(pour, type); notifier('Tiens bon, Dieu voit en secret.'); }}>Commencer mon jeûne</button></div>
      <p class="ligne__desc" style="text-align:center">Tout reste sur ton téléphone.</p>
    </div>);
  const t = C.types[e.type] || C.types[0];
  if (e.fini) return (
    <div class="page mq jn">
      <section class="jn-carte" style="margin-top:14px"><small>{e.fini === 'termine' ? 'Ton jeûne est terminé' : 'Tu t\'es arrêté là'}</small>
        <h2>{e.fini === 'termine' ? 'Rends grâce à Dieu' : 'Ce n\'est pas un échec'}</h2><p>{e.pour ? 'Tu as jeûné pour : ' + e.pour : 'Remercie Dieu pour ce qu\'Il t\'a montré.'}</p></section>
      {e.type !== 3 && <section class="jn-sante"><Icone nom="coeur" taille={28} /><span><b>Mange doucement</b><small>{C.precautions[5]}</small></span></section>}
      <section class="pj-bloc"><h2 class="mq-titre">Et maintenant</h2>
        <Ligne lien="priere/journal" image="/assets/plus/journal-v3.webp" titre="Écrire dans mon journal" texte="Ce que j'ai laissé, ce que j'ai reçu" />
        <Ligne lien="priere/jour/aujourdhui" image="/assets/plus/demander-priere-v3.webp" titre="Prier encore" texte="La prière du jour" /></section>
      <div class="jn-boutons"><a class="jn-or" href="#/priere/jeune">Retour au jeûne</a></div>
    </div>);
  return (
    <div class="page mq jn">
      <section class="jn-carte" style="margin-top:14px"><small>Aujourd'hui, je jeûne pour</small><h2>{e.pour || 'Être avec Dieu'}</h2><p>{t.titre}{e.type !== 3 && ' · je bois de l\'eau'}</p></section>
      <section class="pj-bloc">
        <h2 class="mq-titre">Ma journée</h2>
        {MOMENTS.map(([m, lien, action], i) => { const x = C.jour.find((y) => y.moment === m), ok = (e.faits || []).includes(i); return (
          <article class="jn-moment"><button type="button" aria-pressed={ok} aria-label={m + ' : fait'} onClick={() => cocherMoment(i)}><i>{ok && <Icone nom="verifie" taille={20} />}</i></button>
            <div><b>{m}</b><p><TexteRefs texte={x?.texte || ''} /></p><a href={lien}>{action} ›</a></div></article>); })}
      </section>
      <a class="jn-sante" href="#/priere/jeune/sante"><Icone nom="coeur" taille={28} /><span><b>Vertiges, tremblements, grande faiblesse ?</b><small>Arrête-toi et mange un peu. Ce n'est pas un échec.</small></span><Icone nom="chevron" taille={20} /></a>
      <div class="jn-boutons"><button type="button" class="jn-or" onClick={() => finirJeune('termine')}>J'ai terminé mon jeûne</button><button type="button" onClick={() => finirJeune('arrete')}>Je m'arrête là</button></div>
    </div>);
}

// ---------- Les fiches ----------
function Rythme() {
  const etat = useSignal(jeune), auj = jourTexte(new Date()), ici = etat.debut && palierDe(C.paliers, etat.debut, auj), n = (etat.jeunes || []).length;
  return (<>
    <p>Le jeûne se prend pas à pas : une fois par mois au début, puis plus souvent. Il n'y a ni note ni classement. Il y a toi et Dieu.</p>
    {C.paliers.map((p) => <section class={'carte' + (p === ici ? ' jn-ici' : '')}><h3>{p.titre}<small>{p === ici ? 'Tu en es là' : p.mois ? `Après ${p.mois} mois` : 'Pour commencer'}</small></h3><p>{p.rythme}</p><p class="ligne__desc" style="margin-top:6px">{p.conseil}</p></section>)}
    {etat.debut && <p class="ligne__desc" style="margin-top:12px">{n} jour{n > 1 ? 's' : ''} de jeûne noté{n > 1 ? 's' : ''} depuis le début. <button class="lien" onClick={() => { if (confirm('Recommencer le parcours de zéro ?')) modifierJeune({ debut: null, jeunes: [], choisi: null, enCours: null }); }}>Recommencer</button></p>}
  </>);
}
function Conges() {
  const etat = useSignal(jeune), semaine = semaineDeConges(etat.conges, jourTexte(new Date()));
  const { du, au } = etat.conges || {}, champ = (k) => (e) => modifierJeune({ conges: { ...etat.conges, [k]: e.target.value } });
  return (<section class="carte"><h3>{C.conges.titre}</h3><p>{C.conges.texte}</p>
    <div class="jn-dates"><label>Du <input class="jn-champ" type="date" value={du || ''} onInput={champ('du')} /></label><label>Au <input class="jn-champ" type="date" value={au || ''} onInput={champ('au')} /></label></div>
    {semaine ? <p style="margin-top:12px"><b>Du {long(du)} au {long(au)} : semaine de jeûne et de prière.</b> Yeshaya te le rappellera sur l'accueil. Prie plus longtemps et jeûne un ou plusieurs jours, selon ta santé.</p>
      : du && au && <p style="margin-top:12px">Choisis au moins 3 jours, avec une fin qui n'est pas encore passée.</p>}</section>);
}
export const FICHES_JEUNE = {
  sante: () => <section class="carte"><ul>{C.precautions.map((x) => <li>{x}</li>)}</ul></section>,
  pourquoi: () => <><CarteCitation reference={C.verset} />{C.pourquoi.map((x) => <p><TexteRefs texte={x} /></p>)}</>,
  choisir: () => <>{C.types.map((x) => <section class="carte"><h3>{x.titre}<small>{x.pour}</small></h3><p><TexteRefs texte={x.texte} /></p></section>)}<div style="margin-top:12px"><Sante /></div></>,
  etapes: () => C.jour.map((x) => <section class="carte"><h3>{x.moment}</h3><p><TexteRefs texte={x.texte} /></p></section>),
  converti: () => <section class="carte"><ol>{C.convertis.map((x) => <li>{x}</li>)}</ol></section>,
  rythme: Rythme, conges: Conges,
};
export function FicheJeune({ id }) {
  const F = FICHES_JEUNE[id];
  return <div class="page mq jn"><div class="jn-fiche" style="margin-top:14px"><F /></div></div>;
}

// Sur l'accueil : seulement ce que la personne a choisi elle-même (son jour, ses congés, son jeûne en cours).
export function RappelJeune() {
  const r = rappelJeune(useSignal(jeune));
  if (!r) return null;
  const [t, d, l] = { enCours: ['Mon jour de jeûne', r.e?.pour || 'Continuer ma journée avec Dieu', '/aujourdhui'], aujourdhui: ['Aujourd\'hui, tu as choisi de jeûner', 'Commencer mon jour de jeûne', '/aujourdhui'],
    demain: ['Demain, tu as choisi de jeûner', 'Se préparer la veille au soir', '/etapes'], conges: ['Ta semaine de jeûne et de prière', r.s ? `Du ${long(r.s.du)} au ${long(r.s.au)}` : '', ''] }[r.quoi];
  return <Ligne lien={'priere/jeune' + l} image="/assets/plus/jeune-v3.webp" titre={t} texte={d} />;
}

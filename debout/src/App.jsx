import { useEffect, useRef, useState } from 'preact/hooks';
import { enRelecture, relire, quitterRelecture, DOCS, PHASES, CONTACT, COMBATS, VOIES, combats, voies, purete, prealables, titrePrealable, doc, redige, pratique, charger, chargerPurete, chargerVoie, nomJour, useParcours, estLu, pretes, prochainTexte, docOuvert, jourCourant, phaseDe, typeJour, etatJour, marquerLu, vivreJour, noter, noterChute, dateChute, arreterCombat, garderAmi, toutEffacer, telecharger, reprendre, reglages, appliquer } from './donnees.js';
import { Icone, pt, Texte, Fenetre, useTexte, Attente, Ecoute, useMarque, Soleil } from './outils.jsx';
import { Bible } from './Bible.jsx';
import { Depart, Soignant, Compteurs, Argent, Vague, Noter, Envies, Plans, Bilan, PetitBilan, PETITS, Fiche, jourBilan } from './Aide.jsx';

const lire = () => location.hash.replace(/^#\/?/, '').split('/');
const ONGLETS = [['', 'jour', "Aujourd'hui"], ['parcours', 'parcours', 'Parcours'], ['secours', 'secours', 'Secours'], ['bible', 'bible', 'Bible'], ['plus', 'plus', 'Plus']];
const ONGLET_DE = { jour: 'parcours', lire: 'parcours', purete: 'parcours', bilan: 'parcours', tenue: 'secours', releve: 'secours', prieres: 'secours', vague: 'secours', noter: 'secours', envies: 'secours', plans: 'secours', argent: 'secours', fiche: 'secours', carnet: 'plus', depart: 'plus' };
// Ce qui s'ouvre même avant l'inscription : on ne fait jamais attendre quelqu'un qui est en danger.
const LIBRES = ['relecture', 'secours', 'tenue', 'vague', 'bible', 'prieres', 'depart'];
const positions = {};

export function App() {
  const [r, setR] = useState(lire), o = useParcours();
  useEffect(() => {
    let avant = location.hash, onglet = (e) => { positions[avant] = scrollY; };
    const f = () => { avant = location.hash; setR(lire()); };
    addEventListener('scroll', onglet, { passive: true }); addEventListener('hashchange', f);
    return () => { removeEventListener('scroll', onglet); removeEventListener('hashchange', f); };
  }, []);
  const [a, b] = r, cle = r.join('/');
  useEffect(() => { scrollTo(0, ['', 'parcours', 'secours', 'plus'].includes(cle) ? positions[location.hash] || 0 : 0); }, [cle]);
  if (!o.debut && !LIBRES.includes(a) && cle !== 'lire/urgence') return <>{enRelecture() && <Bandeau o={o} />}<Bienvenue /></>;
  const ecrans = {
    parcours: () => <Parcours o={o} />, jour: () => <Jour o={o} n={Math.min(90, Math.max(1, +b || 1))} key={b} />, purete: () => <LeconPurete o={o} n={+b} key={b} />, lire: () => <Lire o={o} id={b} key={b} />, bilan: () => <Bilan o={o} j={+b} key={b} />,
    secours: () => <Secours o={o} />, tenue: () => <Tenir o={o} />, releve: () => <SeRelever o={o} deja={b === 'note'} />, prieres: () => <Prieres o={o} />, vague: () => <Vague o={o} />, noter: () => <Noter o={o} />, envies: () => <Envies o={o} />, plans: () => <Plans o={o} />, argent: () => <Argent o={o} />, fiche: () => <Fiche o={o} />,
    bible: () => <Bible r={r} />, carnet: () => <Carnet o={o} />, plus: () => <Plus o={o} />, relecture: () => <Relecture />, depart: () => <Depart o={o} />,
  };
  const ecran = (ecrans[a] || (() => <Accueil o={o} />))();
  const actif = cle === 'lire/urgence' ? 'secours' : ONGLET_DE[a] ?? a, racine = !b && !ONGLET_DE[a];
  return <>
    {!racine && <header class="haut"><button aria-label="Retour" onClick={() => (history.length > 1 ? history.back() : (location.hash = '#/' + (ONGLET_DE[a] || '')))}><Icone n="retour" /></button><b>Debout</b></header>}
    {enRelecture() && a !== 'relecture' && <Bandeau o={o} jour={a === 'jour' ? Math.min(90, Math.max(1, +b || 1)) : 0} />}{ecran}
    {o.debut && <nav class="barre" aria-label="Menu">{ONGLETS.map(([l, i, t]) => <a href={'#/' + l} class={actif === l ? 'on' : ''} aria-current={actif === l ? 'page' : undefined}><Icone n={i} t={24} /><span>{t}</span></a>)}</nav>}
    <Fenetre />
  </>;
}

// Pour la personne qui a conçu l'application : tout ouvrir, dépendance par dépendance.
function Bandeau({ o, jour }) {
  return <div class="relit"><b>Relecture{o.combats.length ? ` : ${voies(o).map((v) => VOIES[v]).join(' et ')}` : ''}.</b>{jour > 1 && <a class="puce" href={'#/jour/' + (jour - 1)}>Jour {jour - 1}</a>}{jour > 0 && jour < 90 && <a class="puce" href={'#/jour/' + (jour + 1)}>Jour {jour + 1}</a>}<a class="puce" href="#/relecture">Changer</a></div>;
}
function Relecture() {
  const [l, f] = useState([]), v = [...new Set(l.map((c) => COMBATS[c].voie))], lancer = (x) => { relire(x); location.hash = x ? '#/parcours' : '#/'; };
  return <main class="page"><h1>Relecture.</h1><p>Ici, tout est ouvert : les lectures, les 90 jours, les bilans et les outils. Ce que tu essaies n'est pas enregistré, et ton vrai parcours ne change pas. Seuls les versets que tu marques dans la Bible sont gardés.</p>
    <h2>Un seul combat.</h2><div class="liste">{Object.entries(COMBATS).map(([k, x]) => <button class="ligne" onClick={() => lancer([k])}><span><b>{x.nom}.</b></span><Icone n="chevron" /></button>)}</div>
    <h2>Deux combats ensemble.</h2><p>Touche d'abord le principal, puis le second.</p><div class="puces">{Object.entries(COMBATS).map(([k, x]) => <button class="puce" aria-pressed={l.includes(k)} disabled={!l.includes(k) && v.length > 1} onClick={() => f(l.includes(k) ? l.filter((y) => y !== k) : [...l, k])}>{x.nom}</button>)}</div><button class="bouton" disabled={v.length < 2} onClick={() => lancer(l)}>Ouvrir ce parcours</button>
    <h2>Comme une nouvelle personne.</h2><p>Tu vois l'accueil, le choix du combat et les questions de santé. Les jours s'ouvrent alors un par un.</p><button class="bouton contour" onClick={() => lancer(null)}>Voir le départ</button>
    {enRelecture() && <button class="lien" onClick={async () => { await quitterRelecture(); location.hash = '#/'; }}>Quitter la relecture</button>}</main>;
}

function Bienvenue() {
  return <main class="page bienvenue">
    <div class="tete"><Soleil faits={12} /><div><h1>Debout.</h1><p>90 jours pour te relever, un jour à la fois, avec Jésus.</p></div></div>
    <blockquote class="or">« Car sept fois le juste tombe, et il se relève. »<cite>Proverbes 24:16</cite></blockquote>
    <p>Pornographie, masturbation, tabac, alcool, drogue : quelle que soit ta chaîne, tu peux te relever. Chaque jour, tu lis un court enseignement, tu poses un acte et tu pries.</p>
    <ul class="faits"><li><b>Un jour à la fois.</b> Le jour suivant s'ouvre après minuit.</li><li><b>Tu peux tomber sans tout recommencer.</b> Tu te relèves et tu continues.</li><li><b>Personne ne voit tes réponses.</b> Elles restent sur ton téléphone. Il n'y a pas de compte.</li></ul>
    <a class="bouton" href="#/depart">Je commence</a>
    <Reprise texte="J'ai déjà commencé : reprendre mes réponses" />
    <a class="lien" href="#/tenue">Je suis tenté(e) maintenant</a>
    <a class="lien" href="#/lire/urgence">Quelqu'un est en danger</a>
    <p class="doux petit">Ce parcours est spirituel. Il ne remplace pas un médecin ni un psychologue.</p>
  </main>;
}
function Reprise({ texte }) {
  const [m, f] = useState('');
  return <><label class="bouton contour">{texte}<input type="file" accept=".json,application/json" hidden onChange={async (e) => {
    const x = e.currentTarget.files[0]; e.currentTarget.value = ''; if (!x) return;
    try { const n = await reprendre(x); f(n ? `C'est repris : ${n} jour${n > 1 ? 's' : ''} vécu${n > 1 ? 's' : ''}.` : "C'est repris."); location.hash = '#/'; } catch (err) { f(err.message); }
  }} /></label>{m && <p role="status" class="doux">{m}</p>}</>;
}

const lienPrealable = (id) => (id === 'bilan' ? '#/bilan/0' : '#/lire/' + id);
function Accueil({ o }) {
  const prep = prochainTexte(o), n = jourCourant(o), e = etatJour(n, o), r = redige(n, o), fini = o.faits.length === 90, pre = prealables(o), k = pre.indexOf(prep) + 1, bilan = !prep && jourBilan(o);
  return <main class="page">
    <div class="tete"><Soleil faits={o.faits.length} /><div><h1>{prep ? 'Avant de commencer.' : fini ? 'Tu es debout.' : e === 'demain' ? `Jour ${n - 1} vécu.` : `Jour ${n}.`}</h1><p>{o.faits.length ? `${o.faits.length} jour${o.faits.length > 1 ? 's' : ''} sur 90` : 'Un jour à la fois'}</p></div></div>
    <Soignant o={o} />
    <section class="carte">
      {prep ? <><small>Étape {k} sur {pre.length}</small><h2>{pt(titrePrealable(prep))}</h2><p>{prep === 'bilan' ? "Quelques questions pour savoir d'où tu pars. Ensuite, le jour 1 s'ouvre." : "Ces lectures préparent ton chemin. Ensuite, le jour 1 s'ouvre."}</p><a class="bouton" href={lienPrealable(prep)}>{prep === 'bilan' ? 'Faire mon bilan' : 'Lire'}</a></>
        : fini ? <><h2>Gloire à Dieu pour ces 90 jours.</h2><p>La marche continue. Lis comment garder la victoire et comment aider quelqu'un d'autre.</p><a class="bouton" href="#/lire/garder">Garder la liberté</a><a class="bouton contour" href="#/lire/accompagner">Aider quelqu'un</a></>
          : e === 'demain' ? <><h2>À demain.</h2><p>Le jour {n} s'ouvre après minuit. Repose-toi : ce que tu as vécu aujourd'hui suffit.</p><a class="bouton contour" href={'#/jour/' + (n - 1)}>Relire le jour {n - 1}</a></>
            : <><small>{PHASES[phaseDe(n)]}</small><h2>{pt(r?.titre || (typeJour(n) === 'repos' ? 'Jour de repos' : 'Jour de pratique'))}</h2>{r?.accroche && <p>{r.accroche}</p>}<a class="bouton" href={'#/jour/' + n}>Ouvrir le jour {n}</a></>}
    </section>
    {bilan && <a class="ligne espace" href={'#/bilan/' + bilan}><Icone n="fait" /><span><b>Mon bilan du jour {bilan}.</b><small>Regarde le chemin parcouru depuis le départ</small></span><Icone n="chevron" /></a>}
    <a class="alerte" href="#/tenue"><Icone n="secours" t={30} /><span><b>Je suis tenté(e) maintenant.</b><small>Trois gestes pour les dix prochaines secondes</small></span><Icone n="chevron" /></a>
    <a class="ligne" href="#/releve"><span><b>J'ai chuté.</b><small>Cinq étapes pour te relever aujourd'hui</small></span><Icone n="chevron" /></a>
    <div class="espace"><Compteurs o={o} arreterCombat={arreterCombat} /></div>
    {!prep && <a class="ligne" href="#/carnet"><Icone n="carnet" /><span><b>Mon carnet.</b></span><Icone n="chevron" /></a>}
  </main>;
}

function Parcours({ o }) {
  const n = jourCourant(o), [ph, setPh] = useState(phaseDe(n));
  return <main class="page"><h1>Mon parcours.</h1>
    <h2>Avant de commencer.</h2>
    <div class="liste">{prealables(o).map((id, i) => { const ouv = docOuvert(id, o), lu = estLu(id, o), c = <><i class={lu ? 'num ok' : 'num'}>{lu ? <Icone n="fait" t={16} /> : ouv ? i + 1 : <Icone n="cadenas" t={15} />}</i><span>{pt(titrePrealable(id))}</span></>; return ouv ? <a class="ligne" href={lienPrealable(id)}>{c}<Icone n="chevron" t={18} /></a> : <div class="ligne ferme">{c}</div>; })}</div>
    <h2>Les 90 jours.</h2>
    {[1, 2, 3].map((p) => { const f = o.faits.filter((j) => phaseDe(j) === p).length; return <section class="carte phase">
      <button aria-expanded={ph === p} onClick={() => setPh(ph === p ? 0 : p)}><span><b>{pt(PHASES[p])}</b><small>Jours {p * 30 - 29} à {p * 30}{f ? ` · ${f} vécu${f > 1 ? 's' : ''}` : ''}</small></span><Icone n="chevron" /></button>
      {ph === p && <div class="grille">{Array.from({ length: 30 }, (_, k) => p * 30 - 29 + k).map((j) => { const e = etatJour(j, o), fait = o.faits.includes(j), cl = [fait && 'ok', j === n && e === 'ouvert' && 'ici', e !== 'ouvert' && 'ferme', typeJour(j)].filter(Boolean).join(' '), l = `Jour ${j}${redige(j, o) ? ' : ' + redige(j, o).titre : ''}${e !== 'ouvert' ? ', pas encore ouvert' : fait ? ', vécu' : ''}`;
        return e === 'ouvert' ? <a href={'#/jour/' + j} class={cl} aria-label={l}>{j}</a> : <span class={cl} role="img" aria-label={l}>{j}</span>; })}</div>}
    </section>; })}
    <h2>Mes bilans.</h2><div class="liste">{[0, 30, 60, 90].map((j) => { const ouv = j ? o.bilans[j] || o.faits.includes(j - 1) || o.faits.includes(j) : docOuvert('bilan', o), c = <><i class={o.bilans[j] ? 'num ok' : 'num'}>{o.bilans[j] ? <Icone n="fait" t={16} /> : <Icone n={ouv ? 'chevron' : 'cadenas'} t={15} />}</i><span>{j ? `Jour ${j}.` : 'Au départ.'}</span></>; return ouv ? <a class="ligne" href={'#/bilan/' + j}>{c}</a> : <div class="ligne ferme">{c}</div>; })}</div>
    <p class="doux petit">Vert : jour vécu. Contour orange : jour à vivre. Clair : jour de pratique ou de repos.</p>
  </main>;
}

const Ferme = ({ t }) => <main class="page"><section class="carte centre"><Icone n="cadenas" t={30} /><p>{t}</p><a class="bouton" href="#/parcours">Voir le parcours</a></section></main>;
const Bloc = ({ b, a }) => b.t === 'h' ? <h2 {...a}>{pt(b.x)}</h2> : b.t === 'li' ? <p {...a} class={'point ' + (a?.class || '')}><Texte x={b.x} /></p> : b.t === 'cit' ? <blockquote {...a} class={b.r ? 'or ' + (a?.class || '') : a?.class}><Texte x={b.x} />{b.r && <cite><Texte x={b.r} /></cite>}</blockquote> : <p {...a} class={(b.t === 'pri' ? 'pri ' : '') + (a?.class || '')}><Texte x={b.x} /></p>;
const aDire = (b) => (b.t === 'h' ? pt(b.x) : b.r ? `${b.x} ${b.r}.` : b.x.replace(/\*\*/g, ''));

function Lire({ o, id }) {
  const e = useTexte(charger, id), m = useMarque(id);
  if (!doc(id)) return <Ferme t="Ce texte n'existe pas." />;
  if (!docOuvert(id, o)) return <Ferme t="Ce texte s'ouvre quand tu as lu les précédents, dans l'ordre." />;
  if (!e.d) return <Attente e={e} />;
  const pre = prealables(o), i = pre.indexOf(id), suite = i < 0 ? null : pre[i + 1] ? lienPrealable(pre[i + 1]) : '#/jour/1';
  return <main class="page texte"><h1 {...m(0)}>{pt(e.d.titre.replace(/^Annexe \d — /, ''))}</h1><Ecoute id={id} blocs={[pt(e.d.titre), ...e.d.blocs.map(aDire)]} />
    {e.d.blocs.map((b, k) => <Bloc b={b} a={m(k + 1)} />)}
    {id === 'urgence' && <Ami o={o} />}{suite && <a class="bouton" href={suite} onClick={() => marquerLu(id)}>{estLu(id, o) ? 'Continuer' : "J'ai lu, je continue"}</a>}</main>;
}

function Jour({ o, n }) {
  const e = etatJour(n, o);
  if (e !== 'ouvert' && n !== 24) return <Ferme t={!pretes(o) ? 'Termine d\'abord les étapes « Avant de commencer ».' : e === 'demain' ? `Le jour ${n} s'ouvre demain, après minuit.` : `Le jour ${n} s'ouvre quand tu as vécu le jour ${n - 1}.`} />;
  return redige(n, o) ? <JourTexte o={o} n={n} pur={purete(o)} /> : <JourLibre o={o} n={n} />;
}
// La leçon de pureté complète, pour celui dont c'est le deuxième combat.
function LeconPurete({ o, n }) {
  if (!redige(n, { combats: ['porno'] })) return <Ferme t="Il n'y a pas de leçon ce jour-là." />;
  return etatJour(n, o) === 'ouvert' ? <JourTexte o={o} n={n} pur seule /> : <Ferme t={`Cette leçon s'ouvre avec le jour ${n}.`} />;
}
// Un jour écrit : la leçon, puis le conseil propre à chaque dépendance choisie.
const chargerJour = (cle) => { const [nom, pur] = cle.split('|'); return Promise.all([(pur ? chargerPurete : chargerVoie)(nom), chargerVoie(nom).catch(() => ({ ajouts: {} }))]).then(([d, v]) => ({ ...d, conseils: v.ajouts || {} })); };
function JourTexte({ o, n, pur, seule }) {
  const nom = nomJour(n), cle = nom + (pur ? '|p' : ''), e = useTexte(chargerJour, cle), m = useMarque(cle);
  if (!e.d) return <Attente e={e} />;
  // Le jour est découpé en parties : enseignement, verset, exercice, carnet, prière.
  const d = e.d, tous = [...(d.intro_phase || []), ...d.blocs], parties = []; let p = null;
  tous.forEach((b, i) => { if (b.t === 'h' || !p) { p = { titre: b.t === 'h' ? b.x : '', debut: i, l: [] }; parties.push(p); if (b.t === 'h') return; } p.l.push([b, i]); });
  const genre = (t) => (/^Verset du jour/.test(t) ? 'or' : /^(Exercice|Prière|Journal|Ton pas)/.test(t) ? 'carte' : '');
  const k = d.accroche ? 2 : 1, propres = seule ? [] : voies(o).filter((v) => !(pur && v === 'purete')).map((v) => [v, d.conseils[v] || []]).filter(([, l]) => l.length), dernier = parties.findIndex((q) => /^Ton pas/.test(q.titre));
  const Conseils = () => propres.map(([v, l], i) => <section class="carte conseil"><h2>{i ? 'Et pour ' : 'Pour '}{VOIES[v]}.</h2>{l.map((x, j) => <p {...m(tous.length + k + i * 10 + j)}><Texte x={x} /></p>)}{v === 'purete' && <a class="lien" href={'#/purete/' + n}>Lire la leçon complète sur la pureté</a>}</section>);
  return <main class="page texte"><small class="sur">Jour {n} · {PHASES[phaseDe(n)]}</small><h1 {...m(0)}>{pt(d.titre)}</h1>{d.accroche && <p {...m(1)} class={'accroche ' + m(1).class}>{d.accroche}</p>}
    <Ecoute id={cle} blocs={[`Jour ${n}. ${pt(d.titre)}`, d.accroche, ...tous.map(aDire), ...propres.map(([v, l]) => `Pour ${VOIES[v]}. ${l.join(' ').replace(/\*\*/g, '')}`)].filter(Boolean)} />
    {parties.map((q, i) => <>{i === dernier && <Conseils />}<section class={genre(q.titre)}>{q.titre && q.titre !== 'Enseignement' && <h2 {...m(q.debut + k)}>{pt(q.titre)}</h2>}
      {q.l.map(([b, i]) => b.k !== undefined ? <label class="question"><span {...m(i + k)}>{b.x}</span><textarea rows={3} placeholder="Ma réponse reste sur mon téléphone" value={o.journal[n]?.[b.k] || ''} onInput={(ev) => noter(n, b.k, ev.currentTarget.value)} /></label> : <Bloc b={b} a={m(i + k)} />)}</section></>)}
    {dernier < 0 && <Conseils />}{!seule && <><Points o={o} n={n} /><Fin o={o} n={n} /></>}</main>;
}
const Points = ({ o, n }) => PETITS.includes(n) ? <PetitBilan o={o} n={n} /> : [30, 60, 90].includes(n) && <section class="carte"><h2>Mon bilan du jour {n}.</h2><p>Compare avec ton départ et regarde le chemin parcouru.</p><a class="bouton contour" href={'#/bilan/' + n}>{o.bilans[n] ? 'Revoir mon bilan' : 'Faire mon bilan'}</a></section>;
function JourLibre({ o, n }) {
  const repos = typeJour(n) === 'repos', x = pratique(n), relire = [13, 20].map((j) => redige(j, o));
  return <main class="page texte"><small class="sur">Jour {n} · {PHASES[phaseDe(n)]}</small><h1>{repos ? 'Jour de repos.' : 'Jour de pratique.'}</h1>
    <Bloc b={{ t: 'cit', x: `« ${x.verset} »`, r: x.ref }} />
    <section class="carte"><h2>Ton pas du jour.</h2><p>{x.acte}</p></section>
    <p>Garde aussi ce que tu as appris : la Parole et la prière le matin, le sommeil, le mouvement et tes limites. Si tu chutes, relève-toi et continue au jour suivant.</p>
    <label class="question"><span>Comment s'est passée ma journée ?</span><textarea rows={4} placeholder="Ma réponse reste sur mon téléphone" value={o.journal[n]?.[0] || ''} onInput={(e) => noter(n, 0, e.currentTarget.value)} /></label>
    <Points o={o} n={n} /><div class="liste">{relire.map((r) => <a class="ligne" href={'#/jour/' + r.jour}><span><b>Relire le jour {r.jour}.</b><small>{r.titre}</small></span><Icone n="chevron" /></a>)}</div>
    <Fin o={o} n={n} /></main>;
}
function Fin({ o, n }) {
  if (etatJour(n, o) !== 'ouvert') return null;
  return o.faits.includes(n) ? <p class="carte centre vecu"><Icone n="fait" /> Jour {n} vécu. {n < 90 ? 'À demain pour la suite.' : 'Gloire à Dieu !'}</p>
    : <button class="bouton" onClick={() => { vivreJour(n); location.hash = '#/'; }}>J'ai vécu le jour {n}</button>;
}

function Ami({ o }) {
  const [edite, setE] = useState(false), t = (o.ami.tel || '').replace(/[^\d+]/g, '');
  if (t && !edite) return <section class="carte"><h2>La personne que j'appelle.</h2><div class="deux"><a class="bouton" href={'tel:' + t}><Icone n="tel" /> Appeler {o.ami.nom || ''}</a><a class="bouton contour" href={'sms:' + t + '?body=' + encodeURIComponent("J'ai besoin que tu pries pour moi maintenant. Peux-tu m'appeler ?")}>Envoyer un message</a></div><button class="lien" onClick={() => setE(true)}>Changer de personne</button></section>;
  return <form class="carte" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); garderAmi({ nom: f.get('nom').trim().slice(0, 40), tel: f.get('tel').trim().slice(0, 20) }); setE(false); }}><h2>Qui appeler ?</h2><p>Choisis un frère ou une sœur de confiance, du même sexe que toi. Son numéro reste sur ton téléphone.</p>
    <label>Son prénom<input name="nom" value={o.ami.nom} maxLength={40} /></label><label>Son numéro<input name="tel" type="tel" required value={o.ami.tel} maxLength={20} placeholder="+…" /></label><button class="bouton contour">Garder ce numéro</button></form>;
}
const Lien = ({ h, i, t, s }) => <a class="ligne" href={'#/' + h}>{i && <Icone n={i} />}<span><b>{t}</b>{s && <small>{s}</small>}</span><Icone n="chevron" /></a>;
function Secours({ o }) {
  const l = voies(o), corps = o.debut && l.some((v) => v !== 'purete');
  return <main class="page"><h1>Secours.</h1><p>Dieu a préparé un moyen d'en sortir. Prends-le maintenant.</p>
    <a class="alerte" href="#/tenue"><Icone n="secours" t={30} /><span><b>Je suis tenté(e) maintenant.</b><small>Trois gestes, dix secondes</small></span><Icone n="chevron" /></a>
    <div class="liste"><Lien h="vague" i="vague" t="La vague." s="Respirer jusqu'à ce que l'envie redescende" />{o.debut && <Lien h="releve" i="jour" t="J'ai chuté." s="Cinq étapes pour te relever" />}<Lien h="lire/urgence" i="soin" t="Urgence." s="Malaise, surdose, convulsions, idées de mort" /></div>
    <Ami o={o} />
    <h2>Pour tenir dans la durée.</h2><div class="liste">{o.debut && <><Lien h="noter" t="Noter une envie." s="Une minute, pour voir venir le danger" /><Lien h="envies" t="Comprendre mes envies." s="Mes heures et mes émotions fragiles" /><Lien h="plans" t="Mes raisons et mes plans." s="Ce que l'application me rappellera" /><Lien h="argent" t="L'argent gardé." s="Ce que je ne dépense plus" /></>}<Lien h="prieres" t="Des prières." s="Pour le matin, la nuit, l'envie, la honte" />{corps && <Lien h="fiche" t="Ma fiche pour le soignant." s="À montrer au centre de santé" />}</div><Danger /></main>;
}
const Danger = () => <p class="doux petit">Si tu penses à te faire du mal, ne reste pas seul(e). Appelle tout de suite quelqu'un, ou le numéro d'urgence de ton pays. Si tu ne parviens pas à t'arrêter malgré tes efforts, parle aussi à un médecin ou à un psychologue.</p>;

// Le premier geste dépend de la dépendance ; les deux suivants sont les mêmes pour tous.
const PREMIER = { purete: ['Regarde ailleurs.', 'Pose ton téléphone, ou tourne la tête. Lève-toi.'], tabac: ['Éloigne-toi du tabac.', "Pose ce que tu as en main. Change d'endroit et bois un grand verre d'eau."], alcool: ['Éloigne-toi du verre.', "Pose-le, même s'il est plein. Sors du lieu où l'on boit."], drogue: ["Pars d'ici.", "N'y touche pas. Va tout de suite vers une personne sûre."] };
const GESTES = [['Appelle Jésus à voix haute.', '« Jésus, secours-moi. »'], ['Dis ce verset à voix haute.', '« Dieu, qui est fidèle, ne permettra pas que vous soyez tentés au-delà de vos forces ; mais avec la tentation il préparera aussi le moyen d\'en sortir… »', '1 Corinthiens 10:13']];
const ISSUES = {
  purete: ['Sors de la pièce, et dehors si tu le peux.', 'Laisse ton téléphone dans une autre pièce.', 'Bouge pendant cinq minutes : marche vite, fais des pompes.', 'Chante un cantique à voix haute.', "Va te coucher si c'est l'heure, sans téléphone."],
  tabac: ['Attends dix minutes. Le plus fort de l\'envie passe souvent avant.', 'Bois de l\'eau, mâche quelque chose, lave-toi les dents.', 'Occupe tes mains : lave, range, écris, répare.', 'Marche dehors, loin des fumeurs.', 'Si tu utilises des patchs ou des gommes, suis les conseils du pharmacien.'],
  alcool: ['Pars du bar, de la fête ou de la maison où l\'on boit.', 'Mange quelque chose et bois de l\'eau.', "Vide la bouteille, ou demande à quelqu'un de l'emporter.", 'Rejoins une personne qui ne boit pas.', 'Attends une heure, puis décide encore de ne pas boire.'],
  drogue: ['Va là où il y a des personnes sûres.', 'Ne réponds pas au vendeur. Éteins ton téléphone si besoin.', "Donne ton argent à garder à quelqu'un pour aujourd'hui.", 'Mange, bois de l\'eau, marche.', 'Si ton corps va mal, va au centre de santé.'],
};
function Tenir({ o }) {
  const l = o.debut ? voies(o) : Object.keys(VOIES), [v, setV] = useState(l.length === 1 ? l[0] : null), [i, f] = useState(0), g = v && [PREMIER[v], ...GESTES];
  if (!v) return <main class="page geste"><h1>Qu'est-ce qui t'attire ?</h1><div class="liste">{l.map((x) => <button class="ligne" onClick={() => setV(x)}><span><b>{pt(VOIES[x][0].toUpperCase() + VOIES[x].slice(1)).replace('La pureté.', 'Les images, la masturbation.')}</b></span><Icone n="chevron" /></button>)}</div></main>;
  if (i < 3) return <main class="page geste"><small>Geste {i + 1} sur 3</small><h1 aria-live="polite">{g[i][0]}</h1><p>{g[i][1]}</p>{g[i][2] && <cite>{g[i][2]}</cite>}<button class="bouton" onClick={() => f(i + 1)}>{i < 2 ? "C'est fait" : 'Je l\'ai dit'}</button></main>;
  return <main class="page"><h1>Maintenant, pars.</h1><p>Ne retourne pas là où tu étais. Choisis une de ces issues.</p>
    {o.raisons.length > 0 && <section class="or"><h2>Pourquoi j'arrête.</h2>{o.raisons.map((x) => <p class="point">{x}</p>)}</section>}
    <Ami o={o} /><ol class="issues">{ISSUES[v].map((x) => <li>{x}</li>)}</ol>
    {o.plans.length > 0 && <section class="carte"><h2>Mes plans.</h2>{o.plans.map((x) => <p><b>Si {x.si},</b> alors {x.alors}.</p>)}</section>}
    <div class="liste"><Lien h="vague" i="vague" t="Respirer avec la vague." /><Lien h="bible/besoin/0" i="bible" t="Lire une parole de Dieu." /><Lien h="prieres" i="coeur" t="Prier maintenant." />{o.debut && <Lien h="noter" i="carnet" t="J'ai tenu : noter cette envie." />}</div>{o.debut && <a class="lien" href="#/releve">J'ai chuté</a>}<Danger /></main>;
}
const ETAPES = [['Arrête tout.', "Pose, ferme, jette ce qui reste, et sors du lieu. Une chute coupée court vaut mieux qu'une chute prolongée."], ['Confesse à voix haute.', '« Si nous confessons nos péchés, il est fidèle et juste pour nous les pardonner, et pour nous purifier de toute iniquité. » (1 Jean 1:9)'], ["Appelle quelqu'un dans l'heure.", "Dis simplement : « J'ai chuté. Prie pour moi maintenant. »"], ['Regarde ce qui s\'est passé.', "Dans les 24 heures, sans honte : qu'est-ce qui a ouvert la porte ? Que vas-tu changer ?"], ['Reprends au jour suivant.', "Tu ne reviens pas au jour 1. Tu continues là où tu en étais."]];
function SeRelever({ o, deja }) {
  const [fait, f] = useState([]), [note, setN] = useState(deja), l = voies(o), c = combats(o);
  return <main class="page"><h1>Tu peux te relever.</h1><blockquote class="or">« Car sept fois le juste tombe, et il se relève. »<cite>Proverbes 24:16</cite></blockquote>
    {l.includes('drogue') && <section class="carte danger"><h2>Protège d'abord ta vie.</h2><p>Ne reprends jamais ta dose d'avant : ton corps ne la supporte plus. Ne reste pas seul(e). Si tu as du mal à respirer ou si tu t'endors malgré toi, appelle les secours.</p><a class="lien" href="#/lire/urgence">Ouvrir Urgence</a></section>}
    {l.includes('alcool') && <section class="carte danger"><h2>Attention à l'arrêt brutal.</h2><p>Si tu as rebu pendant plusieurs jours, vois un soignant avant de t'arrêter d'un coup. Tremblements, confusion ou convulsions : va à l'hôpital.</p></section>}
    <div class="liste">{ETAPES.map(([t, x], i) => <button class="ligne etape" aria-pressed={fait.includes(i)} onClick={() => f(fait.includes(i) ? fait.filter((y) => y !== i) : [...fait, i])}><i class={fait.includes(i) ? 'num ok' : 'num'}>{fait.includes(i) ? <Icone n="fait" t={16} /> : i + 1}</i><span><b>{t}</b><small>{x}</small></span></button>)}</div>
    <Ami o={o} /><a class="bouton" href="#/jour/24">Lire le jour 24</a>
    {note ? <p role="status" class="centre espace">C'est noté dans ton carnet. Demain, tu continues.</p> : c.map((x) => <button class="bouton contour" onClick={() => { noterChute(x); setN(true); }}>{c.length > 1 ? `Noter cette chute : ${COMBATS[x].nom[0].toLowerCase() + COMBATS[x].nom.slice(1)}` : 'Noter cette chute dans mon carnet'}</button>)}<Danger /></main>;
}
const chargerPrieres = (cle) => Promise.all([chargerVoie('prieres'), cle === 'p' ? chargerPurete('annexe-4') : null]).then(([v, a]) => {
  const l = []; v.blocs.forEach((b) => (b.t === 'h' ? l.push({ t: b.x, b: [] }) : l[l.length - 1].b.push(b)));
  const p = []; let fin = false; a?.blocs.forEach((b) => { if (/^[A-H]\. /.test(b.x)) p.push({ t: b.x.slice(3), b: [] }); else if (/^Une parole pour finir/.test(b.x)) fin = true; else if (p.length && !fin) p[p.length - 1].b.push(b); });
  return [['Neuf prières pour chaque moment.', l], ['Huit prières pour la pureté.', p]].filter(([, x]) => x.length);
});
function Prieres({ o }) {
  const e = useTexte(chargerPrieres, o.debut && voies(o).includes('purete') ? 'p' : 'v'), [ouv, f] = useState('00');
  if (!e.d) return <Attente e={e} />;
  return <main class="page"><h1>Des prières.</h1><p>Prie à voix haute, puis continue avec tes mots.</p>{e.d.map(([t, l], g) => <><h2>{t}</h2>{l.map((q, i) => { const id = `${g}${i}`; return <section class="carte phase"><button aria-expanded={ouv === id} onClick={() => f(ouv === id ? '' : id)}><b>{pt(q.t)}</b><Icone n="chevron" /></button>{ouv === id && <div class="texte">{q.b.map((b) => <Bloc b={b} />)}</div>}</section>; })}</>)}</main>;
}

function Carnet({ o }) {
  const jours = Object.keys(o.journal).map(Number).filter((j) => Object.values(o.journal[j]).some((x) => x.trim())).sort((a, b) => b - a);
  return <main class="page"><h1>Mon carnet.</h1><p>Tes réponses restent sur ce téléphone. Personne ne peut les lire à distance.</p>
    {!jours.length && <section class="carte centre"><p>Ton carnet est encore vide. Tes premières réponses arriveront ici.</p><a class="bouton" href="#/">Voir ma journée</a></section>}
    {[0, 30, 60, 90].some((j) => o.bilans[j]) && <section class="carte"><h2>Mes bilans.</h2>{[0, 30, 60, 90].filter((j) => o.bilans[j]).map((j) => <a class="lien" href={'#/bilan/' + j}>{j ? `Jour ${j}` : 'Au départ'}</a>)}</section>}
    {o.envies.length > 0 && <Lien h="envies" t="Mes envies notées." s={`${o.envies.length} moment${o.envies.length > 1 ? 's' : ''}`} />}<div class="espace" />
    {jours.map((j) => <PageCarnet o={o} j={j} key={j} />)}
    {o.chutes.length > 0 && <section class="carte"><h2>Mes chutes, sans honte.</h2><p>{o.chutes.length} notée{o.chutes.length > 1 ? 's' : ''}. La dernière : {new Date(dateChute(o.chutes[o.chutes.length - 1])).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}. Tu t'es relevé(e), et tu avances.</p></section>}
  </main>;
}
function PageCarnet({ o, j }) {
  const [ouv, f] = useState(false), e = useTexte((n) => (pratique(j) ? Promise.resolve({ blocs: [{ k: 0, x: "Comment s'est passée ma journée ?" }] }) : Promise.all([chargerPurete(n), chargerVoie(n)]).then((l) => ({ blocs: l.flatMap((d) => d.blocs) }))), nomJour(j));
  return <section class="carte phase"><button aria-expanded={ouv} onClick={() => f(!ouv)}><span><b>Jour {j}.</b><small>{redige(j, o)?.titre || 'Pratique ou repos'}</small></span><Icone n="chevron" /></button>
    {ouv && e.d && e.d.blocs.filter((b) => b.k !== undefined && o.journal[j][b.k]?.trim()).map((b) => <div class="reponse"><small>{b.x}</small><p>{o.journal[j][b.k]}</p></div>)}</section>;
}

function Plus({ o }) {
  const [, f] = useState(0), touches = useRef(0), regler = (c) => { appliquer(c); f((x) => x + 1); };
  return <main class="page"><h1 onClick={() => { if (++touches.current >= 5) location.hash = '#/relecture'; }}>Plus.</h1>
    <div class="liste"><Lien h="carnet" i="carnet" t="Mon carnet." s="Mes réponses, mes bilans, mes envies" /><Lien h="depart" i="parcours" t="Mes combats." s={combats(o).map((c) => COMBATS[c].nom).join(', ')} /></div>
    <h2>Pour durer.</h2><div class="liste">{['garder', 'accompagner', 'questions', 'urgence', 'sources'].map((id) => <a class="ligne" href={'#/lire/' + id}><span>{pt(doc(id).titre)}</span><Icone n="chevron" t={18} /></a>)}</div>
    {voies(o).includes('purete') && [['apres', 'Pour la pureté, aller plus loin.'], ['annexes', 'Pour la pureté, à garder sous la main.']].map(([g, t]) => <><h2>{t}</h2><div class="liste">{DOCS.filter((d) => d.groupe === g).map((d) => <a class="ligne" href={'#/lire/' + d.id}><span>{pt(d.titre.replace(/^(Annexe|Chapitre) \d — /, '').replace(/^FAQ — /, ''))}</span><Icone n="chevron" t={18} /></a>)}</div></>)}
    <h2>Mon affichage.</h2><section class="carte"><div class="choix" role="group" aria-label="Couleurs">{[['auto', 'Automatique'], ['clair', 'Clair'], ['sombre', 'Sombre']].map(([k, t]) => <button aria-pressed={reglages.theme === k} onClick={() => regler({ theme: k })}>{t}</button>)}</div>
      <div class="choix" role="group" aria-label="Taille du texte">{[[1, 'Texte normal'], [1.15, 'Grand'], [1.3, 'Très grand']].map(([k, t]) => <button aria-pressed={reglages.taille === k} onClick={() => regler({ taille: k })}>{t}</button>)}</div></section>
    {!enRelecture() && <><h2>Mes réponses.</h2><section class="carte"><p>Avant de changer de téléphone, garde un fichier de tes réponses. <b>Ne le donne à personne.</b></p><button class="bouton contour" onClick={telecharger}>Garder un fichier</button><Reprise texte="Reprendre un fichier" />
      <button class="lien rouge" onClick={async () => { if (confirm('Effacer tout ton parcours et toutes tes réponses de ce téléphone ? Tu ne pourras pas revenir en arrière.')) { await toutEffacer(); location.hash = '#/'; } }}>Tout effacer</button></section></>}
    <h2>À propos.</h2><section class="carte"><p>Par Yeshaya. Debout est gratuit, sans publicité et sans compte. L'application n'envoie rien : ni tes réponses, ni tes visites.</p><p>Ce parcours est spirituel. Il ne remplace pas un médecin ni un psychologue.</p><p>Nous écrire : <a href={'mailto:' + CONTACT}>{CONTACT}</a></p></section></main>;
}

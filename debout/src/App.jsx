import { useEffect, useState } from 'preact/hooks';
import { DOCS, PHASES, PREALABLES, CONTACT, doc, redige, charger, nomJour, useParcours, estLu, pretes, prochainTexte, docOuvert, jourCourant, phaseDe, typeJour, etatJour, commencer, marquerLu, vivreJour, noter, noterChute, garderAmi, toutEffacer, telecharger, reprendre, reglages, appliquer } from './donnees.js';
import { Icone, pt, Texte, Fenetre, useTexte, Attente, Ecoute, useMarque, Soleil } from './outils.jsx';

const lire = () => location.hash.replace(/^#\/?/, '').split('/');
const ONGLETS = [['', 'jour', "Aujourd'hui"], ['parcours', 'parcours', 'Parcours'], ['secours', 'secours', 'Secours'], ['carnet', 'carnet', 'Carnet'], ['plus', 'plus', 'Plus']];
const ONGLET_DE = { jour: 'parcours', lire: 'parcours', tenue: 'secours', releve: 'secours', prieres: 'secours' };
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
  useEffect(() => { scrollTo(0, ['', 'parcours', 'carnet'].includes(a) ? positions[location.hash] || 0 : 0); }, [cle]);
  if (!o.debut && a !== 'secours' && a !== 'tenue') return <Bienvenue />;
  const ecran = a === 'parcours' ? <Parcours o={o} /> : a === 'jour' ? <Jour o={o} n={Math.min(90, Math.max(1, +b || 1))} key={b} /> : a === 'lire' ? <Lire o={o} id={b} key={b} />
    : a === 'secours' ? <Secours o={o} /> : a === 'tenue' ? <Tenir o={o} /> : a === 'releve' ? <SeRelever o={o} /> : a === 'prieres' ? <Prieres /> : a === 'carnet' ? <Carnet o={o} /> : a === 'plus' ? <Plus o={o} /> : <Accueil o={o} />;
  const actif = ONGLET_DE[a] ?? a, racine = !b && !ONGLET_DE[a];
  return <>
    {!racine && <header class="haut"><button aria-label="Retour" onClick={() => (history.length > 1 ? history.back() : (location.hash = '#/' + (ONGLET_DE[a] || '')))}><Icone n="retour" /></button><b>Debout</b></header>}
    {ecran}
    {o.debut && <nav class="barre" aria-label="Menu">{ONGLETS.map(([l, i, t]) => <a href={'#/' + l} class={actif === l ? 'on' : ''} aria-current={actif === l ? 'page' : undefined}><Icone n={i} t={24} /><span>{t}</span></a>)}</nav>}
    <Fenetre />
  </>;
}

function Bienvenue() {
  return <main class="page bienvenue">
    <div class="tete"><Soleil faits={12} /><div><h1>Debout.</h1><p>90 jours pour te relever, un jour à la fois, avec Jésus.</p></div></div>
    <blockquote class="or">« Car sept fois le juste tombe, et il se relève. »<cite>Proverbes 24:16</cite></blockquote>
    <p>Ce parcours t'aide à sortir de la pornographie et de la masturbation. Chaque jour, tu lis un court enseignement, tu poses un acte et tu pries.</p>
    <ul class="faits"><li><b>Un jour à la fois.</b> Le jour suivant s'ouvre après minuit.</li><li><b>Tu peux tomber sans tout recommencer.</b> Tu te relèves et tu continues.</li><li><b>Personne ne voit tes réponses.</b> Elles restent sur ton téléphone. Il n'y a pas de compte.</li></ul>
    <button class="bouton" onClick={() => { commencer(); location.hash = '#/'; }}>Je commence</button>
    <Reprise texte="J'ai déjà commencé : reprendre mes réponses" />
    <a class="lien" href="#/tenue">Je suis tenté(e) maintenant</a>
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

function Accueil({ o }) {
  const prep = prochainTexte(o), n = jourCourant(o), e = etatJour(n, o), r = redige(n), fini = o.faits.length === 90, k = PREALABLES.indexOf(prep) + 1;
  return <main class="page">
    <div class="tete"><Soleil faits={o.faits.length} /><div><h1>{prep ? 'Avant de commencer.' : fini ? 'Tu es debout.' : e === 'demain' ? `Jour ${n - 1} vécu.` : `Jour ${n}.`}</h1><p>{o.faits.length ? `${o.faits.length} jour${o.faits.length > 1 ? 's' : ''} sur 90` : 'Un jour à la fois'}</p></div></div>
    <section class="carte">
      {prep ? <><small>Lecture {k} sur 7</small><h2>{pt(doc(prep).titre)}</h2><p>Sept textes préparent ton chemin. Ensuite, le jour 1 s'ouvre.</p><a class="bouton" href={'#/lire/' + prep}>Lire</a></>
        : fini ? <><h2>Gloire à Dieu pour ces 90 jours.</h2><p>La marche continue. Lis comment garder la victoire et comment aider quelqu'un d'autre.</p><a class="bouton" href="#/lire/chapitre-5">Garder la victoire</a><a class="bouton contour" href="#/lire/chapitre-7">Aider quelqu'un</a></>
          : e === 'demain' ? <><h2>À demain.</h2><p>Le jour {n} s'ouvre après minuit. Repose-toi : ce que tu as vécu aujourd'hui suffit.</p><a class="bouton contour" href={'#/jour/' + (n - 1)}>Relire le jour {n - 1}</a></>
            : <><small>{PHASES[phaseDe(n)]}</small><h2>{pt(r?.titre || (typeJour(n) === 'repos' ? 'Jour de repos' : 'Jour de pratique'))}</h2>{r?.accroche && <p>{r.accroche}</p>}<a class="bouton" href={'#/jour/' + n}>Ouvrir le jour {n}</a></>}
    </section>
    <a class="alerte" href="#/tenue"><Icone n="secours" t={30} /><span><b>Je suis tenté(e) maintenant.</b><small>Trois gestes pour les dix prochaines secondes</small></span><Icone n="chevron" /></a>
    <a class="ligne" href="#/releve"><span><b>J'ai chuté.</b><small>Cinq étapes pour te relever aujourd'hui</small></span><Icone n="chevron" /></a>
  </main>;
}

function Parcours({ o }) {
  const n = jourCourant(o), [ph, setPh] = useState(phaseDe(n));
  return <main class="page"><h1>Mon parcours.</h1>
    <h2>Avant de commencer.</h2>
    <div class="liste">{PREALABLES.map((id, i) => { const ouv = docOuvert(id, o), lu = estLu(id, o), c = <><i class={lu ? 'num ok' : 'num'}>{lu ? <Icone n="fait" t={16} /> : ouv ? i + 1 : <Icone n="cadenas" t={15} />}</i><span>{pt(doc(id).titre)}</span></>; return ouv ? <a class="ligne" href={'#/lire/' + id}>{c}<Icone n="chevron" t={18} /></a> : <div class="ligne ferme">{c}</div>; })}</div>
    <h2>Les 90 jours.</h2>
    {[1, 2, 3].map((p) => { const f = o.faits.filter((j) => phaseDe(j) === p).length; return <section class="carte phase">
      <button aria-expanded={ph === p} onClick={() => setPh(ph === p ? 0 : p)}><span><b>{pt(PHASES[p])}</b><small>Jours {p * 30 - 29} à {p * 30}{f ? ` · ${f} vécu${f > 1 ? 's' : ''}` : ''}</small></span><Icone n="chevron" /></button>
      {ph === p && <div class="grille">{Array.from({ length: 30 }, (_, k) => p * 30 - 29 + k).map((j) => { const e = etatJour(j, o), fait = o.faits.includes(j), cl = [fait && 'ok', j === n && e === 'ouvert' && 'ici', e !== 'ouvert' && 'ferme', typeJour(j)].filter(Boolean).join(' '), l = `Jour ${j}${redige(j) ? ' : ' + redige(j).titre : ''}${e !== 'ouvert' ? ', pas encore ouvert' : fait ? ', vécu' : ''}`;
        return e === 'ouvert' ? <a href={'#/jour/' + j} class={cl} aria-label={l}>{j}</a> : <span class={cl} role="img" aria-label={l}>{j}</span>; })}</div>}
    </section>; })}
    <p class="doux petit">Vert : jour vécu. Contour orange : jour à vivre. Clair : jour de pratique ou de repos.</p>
  </main>;
}

const Ferme = ({ t }) => <main class="page"><section class="carte centre"><Icone n="cadenas" t={30} /><p>{t}</p><a class="bouton" href="#/parcours">Voir le parcours</a></section></main>;
const Bloc = ({ b, a }) => b.t === 'h' ? <h2 {...a}>{pt(b.x)}</h2> : b.t === 'li' ? <p {...a} class={'point ' + (a?.class || '')}><Texte x={b.x} /></p> : b.t === 'cit' ? <blockquote {...a}><Texte x={b.x} /></blockquote> : <p {...a}><Texte x={b.x} /></p>;

function Lire({ o, id }) {
  const e = useTexte(charger, id), m = useMarque(id);
  if (!doc(id)) return <Ferme t="Ce texte n'existe pas." />;
  if (!docOuvert(id, o)) return <Ferme t="Ce texte s'ouvre quand tu as lu les précédents, dans l'ordre." />;
  if (!e.d) return <Attente e={e} />;
  const i = PREALABLES.indexOf(id), suite = i < 0 ? null : PREALABLES[i + 1] ? '#/lire/' + PREALABLES[i + 1] : '#/jour/1';
  return <main class="page texte"><h1 {...m(0)}>{pt(e.d.titre.replace(/^Annexe \d — /, ''))}</h1><Ecoute id={id} blocs={[pt(e.d.titre), ...e.d.blocs.map((b) => b.x)]} />
    {e.d.blocs.map((b, k) => <Bloc b={b} a={m(k + 1)} />)}
    {suite && <a class="bouton" href={suite} onClick={() => marquerLu(id)}>{estLu(id, o) ? 'Continuer' : "J'ai lu, je continue"}</a>}</main>;
}

function Jour({ o, n }) {
  const e = etatJour(n, o);
  if (e !== 'ouvert' && n !== 24) return <Ferme t={!pretes(o) ? 'Lis d\'abord les sept textes « Avant de commencer ».' : e === 'demain' ? `Le jour ${n} s'ouvre demain, après minuit.` : `Le jour ${n} s'ouvre quand tu as vécu le jour ${n - 1}.`} />;
  return redige(n) ? <JourTexte o={o} n={n} /> : <JourLibre o={o} n={n} />;
}
function JourTexte({ o, n }) {
  const nom = nomJour(n), e = useTexte(charger, nom), m = useMarque(nom);
  if (!e.d) return <Attente e={e} />;
  // Le jour est découpé en parties : enseignement, verset, exercice, carnet, prière.
  const d = e.d, tous = [...(d.intro_phase || []), ...d.blocs], parties = []; let p = null;
  tous.forEach((b, i) => { if (b.t === 'h' || !p) { p = { titre: b.t === 'h' ? b.x : '', debut: i, l: [] }; parties.push(p); if (b.t === 'h') return; } p.l.push([b, i]); });
  const genre = (t) => (/^Verset du jour/.test(t) ? 'or' : /^(Exercice|Prière|Journal)/.test(t) ? 'carte' : '');
  const k = d.accroche ? 2 : 1;
  return <main class="page texte"><small class="sur">Jour {n} · {PHASES[phaseDe(n)]}</small><h1 {...m(0)}>{pt(d.titre)}</h1>{d.accroche && <p {...m(1)} class={'accroche ' + m(1).class}>{d.accroche}</p>}
    <Ecoute id={nom} blocs={[`Jour ${n}. ${pt(d.titre)}`, d.accroche, ...tous.map((b) => (b.t === 'h' ? pt(b.x) : b.x))].filter(Boolean)} />
    {parties.map((q) => <section class={genre(q.titre)}>{q.titre && q.titre !== 'Enseignement' && <h2 {...m(q.debut + k)}>{pt(q.titre)}</h2>}
      {q.l.map(([b, i]) => b.k !== undefined ? <label class="question"><span {...m(i + k)}>{b.x}</span><textarea rows={3} placeholder="Ma réponse reste sur mon téléphone" value={o.journal[n]?.[b.k] || ''} onInput={(ev) => noter(n, b.k, ev.currentTarget.value)} /></label> : <Bloc b={b} a={m(i + k)} />)}</section>)}
    <Fin o={o} n={n} /></main>;
}
function JourLibre({ o, n }) {
  const repos = typeJour(n) === 'repos';
  return <main class="page texte"><small class="sur">Jour {n} · {PHASES[phaseDe(n)]}</small><h1>{repos ? 'Jour de repos.' : 'Jour de pratique.'}</h1>
    <p>{repos ? "Aujourd'hui, repose-toi et adore Dieu avec ton église si tu le peux. Fais un court bilan de ta semaine dans ton carnet." : "Pas de nouvel enseignement aujourd'hui. Garde ce que tu as appris : la Parole et la prière le matin, le sommeil, le mouvement et ton filtre."}</p>
    <p>Si tu chutes, ne reviens pas au jour 1. Relève-toi et continue au jour suivant.</p>
    <label class="question"><span>Comment s'est passée ma journée ?</span><textarea rows={4} placeholder="Ma réponse reste sur mon téléphone" value={o.journal[n]?.[0] || ''} onInput={(e) => noter(n, 0, e.currentTarget.value)} /></label>
    <div class="liste"><a class="ligne" href="#/jour/13"><span><b>Relire le jour 13.</b><small>Le plan d'urgence</small></span><Icone n="chevron" /></a><a class="ligne" href="#/jour/20"><span><b>Relire le jour 20.</b><small>Ton identité en Christ</small></span><Icone n="chevron" /></a></div>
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
function Secours({ o }) {
  return <main class="page"><h1>Secours.</h1><p>Dieu a préparé un moyen d'en sortir. Prends-le maintenant.</p>
    <a class="alerte" href="#/tenue"><Icone n="secours" t={30} /><span><b>Je suis tenté(e) maintenant.</b><small>Trois gestes, dix secondes</small></span><Icone n="chevron" /></a>
    <div class="liste"><a class="ligne" href="#/releve"><span><b>J'ai chuté.</b><small>Cinq étapes pour te relever</small></span><Icone n="chevron" /></a><a class="ligne" href="#/prieres"><span><b>Huit prières.</b><small>Pour le matin, le soir, la tentation, après une chute</small></span><Icone n="chevron" /></a></div>
    <Ami o={o} /><Danger /></main>;
}
const Danger = () => <p class="doux petit">Si tu penses à te faire du mal, ne reste pas seul(e). Appelle tout de suite quelqu'un, ou le numéro d'urgence de ton pays. Si tu ne parviens pas à t'arrêter malgré tes efforts, parle aussi à un médecin ou à un psychologue.</p>;

const GESTES = [['Regarde ailleurs.', 'Pose ton téléphone, ou tourne la tête. Lève-toi.'], ['Appelle Jésus à voix haute.', '« Jésus, secours-moi. »'], ['Dis ce verset à voix haute.', '« Dieu, qui est fidèle, ne permettra pas que vous soyez tentés au-delà de vos forces ; mais avec la tentation il préparera aussi le moyen d\'en sortir… »', '1 Corinthiens 10:13']];
const ISSUES = ['Sors de la pièce, et dehors si tu le peux.', 'Appelle ton frère ou ta sœur de combat.', 'Bouge pendant cinq minutes : marche vite, fais des pompes.', 'Chante un cantique à voix haute.', 'Fais une autre activité : cuisine, livre, travail à finir.', "Va te coucher si c'est l'heure, avec le téléphone dans une autre pièce."];
function Tenir({ o }) {
  const [i, f] = useState(0);
  if (i < 3) return <main class="page geste"><small>Geste {i + 1} sur 3</small><h1 aria-live="polite">{GESTES[i][0]}</h1><p>{GESTES[i][1]}</p>{GESTES[i][2] && <cite>{GESTES[i][2]}</cite>}<button class="bouton" onClick={() => f(i + 1)}>{i < 2 ? "C'est fait" : 'Je l\'ai dit'}</button></main>;
  return <main class="page"><h1>Maintenant, pars.</h1><p>Ne retourne pas là où tu étais. Choisis une de ces issues.</p><ol class="issues">{ISSUES.map((x) => <li>{x}</li>)}</ol><Ami o={o} />
    <a class="bouton contour" href="#/prieres">Prier maintenant</a>{o.debut && <a class="lien" href="#/releve">J'ai chuté</a>}<Danger /></main>;
}
const ETAPES = [['Arrête tout.', "Ferme l'écran, pose le téléphone, sors de la pièce. Une chute coupée court vaut mieux qu'une chute prolongée."], ['Confesse à voix haute.', '« Si nous confessons nos péchés, il est fidèle et juste pour nous les pardonner, et pour nous purifier de toute iniquité. » (1 Jean 1:9)'], ["Appelle quelqu'un dans l'heure.", "Dis simplement : « J'ai chuté. Prie pour moi maintenant. »"], ['Regarde ce qui s\'est passé.', "Dans les 24 heures, sans honte : qu'est-ce qui a ouvert la porte ? Que vas-tu changer ?"], ['Reprends au jour suivant.', "Tu ne reviens pas au jour 1. Tu continues là où tu en étais."]];
function SeRelever({ o }) {
  const [fait, f] = useState([]), [note, setN] = useState(false);
  return <main class="page"><h1>Tu peux te relever.</h1><blockquote class="or">« Car sept fois le juste tombe, et il se relève. »<cite>Proverbes 24:16</cite></blockquote>
    <div class="liste">{ETAPES.map(([t, x], i) => <button class="ligne etape" aria-pressed={fait.includes(i)} onClick={() => f(fait.includes(i) ? fait.filter((y) => y !== i) : [...fait, i])}><i class={fait.includes(i) ? 'num ok' : 'num'}>{fait.includes(i) ? <Icone n="fait" t={16} /> : i + 1}</i><span><b>{t}</b><small>{x}</small></span></button>)}</div>
    <Ami o={o} /><a class="bouton" href="#/jour/24">Lire le jour 24</a>
    {note ? <p role="status" class="centre">C'est noté dans ton carnet. Demain, tu continues.</p> : <button class="bouton contour" onClick={() => { noterChute(); setN(true); }}>Noter cette chute dans mon carnet</button>}<Danger /></main>;
}
function Prieres() {
  const e = useTexte(charger, 'annexe-4'), [ouv, f] = useState(0);
  if (!e.d) return <Attente e={e} />;
  const l = []; e.d.blocs.forEach((b) => { if (/^[A-H]\. /.test(b.x)) l.push({ t: b.x.slice(3), b: [] }); else if (l.length && !/^Une parole pour finir/.test(b.x) && !l.fin) l[l.length - 1].b.push(b); else if (l.length) l.fin = true; });
  return <main class="page"><h1>Huit prières.</h1><p>Prie à voix haute, puis continue avec tes mots.</p>{l.map((q, i) => <section class="carte phase"><button aria-expanded={ouv === i} onClick={() => f(ouv === i ? -1 : i)}><b>{pt(q.t)}</b><Icone n="chevron" /></button>{ouv === i && <div class="texte">{q.b.map((b) => <Bloc b={b} />)}</div>}</section>)}</main>;
}

function Carnet({ o }) {
  const jours = Object.keys(o.journal).map(Number).filter((j) => Object.values(o.journal[j]).some((x) => x.trim())).sort((a, b) => b - a);
  return <main class="page"><h1>Mon carnet.</h1><p>Tes réponses restent sur ce téléphone. Personne ne peut les lire à distance.</p>
    {!jours.length && <section class="carte centre"><p>Ton carnet est encore vide. Tes premières réponses arriveront ici.</p><a class="bouton" href="#/">Voir ma journée</a></section>}
    {jours.map((j) => <PageCarnet o={o} j={j} key={j} />)}
    {o.chutes.length > 0 && <section class="carte"><h2>Mes chutes, sans honte.</h2><p>{o.chutes.length} notée{o.chutes.length > 1 ? 's' : ''}. La dernière : {new Date(o.chutes[o.chutes.length - 1]).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}. Tu t'es relevé(e), et tu avances.</p></section>}
  </main>;
}
function PageCarnet({ o, j }) {
  const [ouv, f] = useState(false), e = useTexte((n) => (redige(j) ? charger(n) : Promise.resolve({ blocs: [{ k: 0, x: "Comment s'est passée ma journée ?" }] })), nomJour(j));
  return <section class="carte phase"><button aria-expanded={ouv} onClick={() => f(!ouv)}><span><b>Jour {j}.</b><small>{redige(j)?.titre || 'Pratique ou repos'}</small></span><Icone n="chevron" /></button>
    {ouv && e.d && e.d.blocs.filter((b) => b.k !== undefined && o.journal[j][b.k]?.trim()).map((b) => <div class="reponse"><small>{b.x}</small><p>{o.journal[j][b.k]}</p></div>)}</section>;
}

function Plus({ o }) {
  const [, f] = useState(0), regler = (c) => { appliquer(c); f((x) => x + 1); };
  return <main class="page"><h1>Plus.</h1>
    {[['apres', 'Pour durer.'], ['annexes', 'À garder sous la main.']].map(([g, t]) => <><h2>{t}</h2><div class="liste">{DOCS.filter((d) => d.groupe === g).map((d) => <a class="ligne" href={'#/lire/' + d.id}><span>{pt(d.titre.replace(/^(Annexe|Chapitre) \d — /, '').replace(/^FAQ — /, ''))}</span><Icone n="chevron" t={18} /></a>)}</div></>)}
    <h2>Mon affichage.</h2><section class="carte"><div class="choix" role="group" aria-label="Couleurs">{[['auto', 'Automatique'], ['clair', 'Clair'], ['sombre', 'Sombre']].map(([k, t]) => <button aria-pressed={reglages.theme === k} onClick={() => regler({ theme: k })}>{t}</button>)}</div>
      <div class="choix" role="group" aria-label="Taille du texte">{[[1, 'Texte normal'], [1.15, 'Grand'], [1.3, 'Très grand']].map(([k, t]) => <button aria-pressed={reglages.taille === k} onClick={() => regler({ taille: k })}>{t}</button>)}</div></section>
    <h2>Mes réponses.</h2><section class="carte"><p>Avant de changer de téléphone, garde un fichier de tes réponses. <b>Ne le donne à personne.</b></p><button class="bouton contour" onClick={telecharger}>Garder un fichier</button><Reprise texte="Reprendre un fichier" />
      <button class="lien rouge" onClick={async () => { if (confirm('Effacer tout ton parcours et toutes tes réponses de ce téléphone ? Tu ne pourras pas revenir en arrière.')) { await toutEffacer(); location.hash = '#/'; } }}>Tout effacer</button></section>
    <h2>À propos.</h2><section class="carte"><p>Par Yeshaya. Debout est gratuit, sans publicité et sans compte. L'application n'envoie rien : ni tes réponses, ni tes visites.</p><p>Ce parcours est spirituel. Il ne remplace pas un médecin ni un psychologue.</p><p>Nous écrire : <a href={'mailto:' + CONTACT}>{CONTACT}</a></p></section></main>;
}

// Les outils d'accompagnement : bilans, envies, plans, vague, argent gardé, fiche pour le soignant.
import { useEffect, useState } from 'preact/hooks';
import { COMBATS, ALERTES, PRODUITS, VOIES, combats, voies, garder, noterEnvie, noterChute, garderBilan, garderPetit, joursLibres, dateChute, soignantDAbord, jourCourant } from './donnees.js';
import { Icone, pt } from './outils.jsx';
import { partager } from './Bible.jsx';

const Puces = ({ l, v, f, nom }) => <div class="puces" role="group" aria-label={nom}>{l.map(([k, t]) => <button type="button" class="puce" aria-pressed={[].concat(v).includes(k)} onClick={() => f(k)}>{t}</button>)}</div>;

// ——— Choisir son combat, puis vérifier s'il faut un soignant avant d'arrêter ———
export function Depart({ o }) {
  const [e, setE] = useState(0), [c, setC] = useState(o.combats || []), [p, setP] = useState(o.produits || []), [a, setA] = useState(o.alertes || []);
  const v = [...new Set(c.map((x) => COMBATS[x].voie))], dedans = (l, x) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]), soin = v.includes('alcool') || v.includes('drogue');
  const etapes = ['choix', ...(v.length > 1 ? ['premier'] : []), ...(v.includes('drogue') ? ['produits'] : []), ...(soin ? ['alertes'] : []), 'fin'], ici = etapes[e];
  useEffect(() => { scrollTo(0, 0); }, [e]);
  const suivant = () => setE(e + 1), Avant = () => e > 0 && <button class="lien" onClick={() => setE(e - 1)}>Revenir en arrière</button>;
  const Case = ({ on, t, f }) => <button class="ligne caseb" role="checkbox" aria-checked={on} onClick={f}><i class={on ? 'num ok' : 'num'}>{on && <Icone n="fait" t={16} />}</i><span>{t}</span></button>;
  if (ici === 'choix') return <main class="page"><h1>De quoi veux-tu te libérer ?</h1><p>Choisis un combat, ou deux. Si tu en as davantage, commence par ceux qui te font le plus de mal. Les autres viendront ensuite.</p>
    <div class="liste">{Object.entries(COMBATS).map(([k, x]) => { const on = c.includes(k), plein = !on && !v.includes(x.voie) && v.length >= 2; return <button class="ligne caseb" role="checkbox" aria-checked={on} disabled={plein} onClick={() => setC(dedans(c, k))}><i class={on ? 'num ok' : 'num'}>{on && <Icone n="fait" t={16} />}</i><span><b>{x.nom}.</b></span></button>; })}</div>
    <p class="doux petit">Personne ne verra ta réponse. Elle reste sur ton téléphone.</p><button class="bouton" disabled={!c.length} onClick={suivant}>Continuer</button></main>;
  if (ici === 'premier') return <main class="page"><h1>Lequel met le plus ta vie en danger ?</h1><p>Il guidera ta leçon de chaque jour. Pour l'autre, tu recevras aussi un conseil chaque jour.</p>
    <div class="liste">{v.map((x) => <button class="ligne" onClick={() => { setC([...c].sort((m, n) => (COMBATS[n].voie === x) - (COMBATS[m].voie === x))); suivant(); }}><span><b>{pt(VOIES[x][0].toUpperCase() + VOIES[x].slice(1))}</b></span><Icone n="chevron" /></button>)}</div><Avant /></main>;
  if (ici === 'produits') return <main class="page"><h1>Que prends-tu ?</h1><p>Chaque produit se quitte d'une façon différente. Ta réponse sert à te protéger.</p><div class="liste">{Object.entries(PRODUITS).map(([k, t]) => <Case on={p.includes(k)} t={t} f={() => setP(dedans(p, k))} />)}</div><button class="bouton" disabled={!p.length} onClick={suivant}>Continuer</button><Avant /></main>;
  if (ici === 'alertes') return <main class="page"><h1>Est-ce que cela te concerne ?</h1><p>Coche tout ce qui est vrai pour toi. Pour certaines personnes, arrêter d'un coup est dangereux.</p><div class="liste">{Object.entries(ALERTES).filter(([k]) => v.includes('alcool') || !['matin', 'beaucoup', 'manque'].includes(k)).map(([k, t]) => <Case on={a.includes(k)} t={t} f={() => setA(dedans(a, k))} />)}</div><button class="bouton" onClick={suivant}>{a.length ? 'Continuer' : 'Rien de tout cela'}</button><Avant /></main>;
  const n = { combats: c, produits: v.includes('drogue') ? p : [], alertes: soin ? a : [] }, rouge = soignantDAbord({ ...n });
  return <main class="page"><h1>{rouge ? "Va d'abord voir un soignant." : 'Tu peux commencer.'}</h1>
    {n.alertes.includes('mort') && <a class="alerte" href="#/lire/urgence"><Icone n="soin" t={30} /><span><b>Tu penses à mourir ?</b><small>Ne reste pas seul(e). Lis cette page et appelle quelqu'un maintenant.</small></span><Icone n="chevron" /></a>}
    {rouge ? <section class="carte danger"><p><b>Ne t'arrête pas d'un coup, et ne t'arrête pas seul(e).</b> D'après tes réponses, un arrêt brutal peut être dangereux pour ton corps. Un centre de santé peut t'aider à arrêter sans risque.</p><p>Tu peux commencer les lectures dès aujourd'hui. L'application préparera une fiche à montrer au soignant.</p></section>
      : <p>Un jour à la fois, avec Jésus. Avant le jour 1, quelques lectures t'aideront à bien partir.{soin && " Si ton corps réagit mal quand tu arrêtes, va voir un soignant."}</p>}
    <button class="bouton" onClick={async () => { await garder(n); location.hash = '#/'; }}>{o.faits.length || o.combats?.length ? 'Garder ce choix' : 'Je commence'}</button><Avant /></main>;
}
export const Soignant = ({ o }) => soignantDAbord(o) && !o.soignant && <section class="carte danger"><h2>Vois un soignant avant d'arrêter.</h2><p>Un arrêt brutal peut être dangereux pour toi. En attendant, lis, prie et ne reste pas seul(e).</p><a class="bouton" href="#/fiche">Ma fiche pour le soignant</a><button class="lien" onClick={() => garder({ soignant: true })}>J'ai vu un soignant</button></section>;

// ——— Jours libres et argent gardé ———
export function Compteurs({ o, arreterCombat }) {
  const l = combats(o), attend = l.filter((c) => !o.arrets[c]), bloque = soignantDAbord(o) && !o.soignant;
  const sub = l.filter((c) => o.arrets[c] && COMBATS[c].voie !== 'purete'), j = sub.length ? Math.min(...sub.map((c) => joursLibres(c, o))) : 0, garde = Math.round((o.argent.semaine / 7) * j);
  if (!o.faits.length && !Object.keys(o.arrets).length) return null;
  return <section class="carte compteurs"><h2>Mon chemin.</h2>{l.filter((c) => o.arrets[c]).map((c) => { const n = joursLibres(c, o); return <p><b class="gros">{n}</b> <span>jour{n > 1 ? 's' : ''} {COMBATS[c].sans}</span></p>; })}{garde > 0 && <p><b class="gros">{garde.toLocaleString('fr-FR')}</b> <span>gardés{o.argent.but && ` pour : ${o.argent.but}`}</span></p>}
    {attend.filter((c) => !(bloque && ['alcool', 'drogue'].includes(c))).map((c) => <button class="bouton contour" onClick={() => arreterCombat(c)}>J'ai arrêté : {COMBATS[c].nom[0].toLowerCase() + COMBATS[c].nom.slice(1)}</button>)}</section>;
}
export function Argent({ o }) {
  const [ok, f] = useState(false);
  return <main class="page"><h1>L'argent gardé.</h1><p>Combien dépensais-tu chaque semaine pour ce produit ? Compte aussi ce que tu payais aux autres.</p><form class="carte" onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.currentTarget); garder({ argent: { semaine: Math.max(0, Math.round(+d.get('s') || 0)), but: d.get('b').trim().slice(0, 100) } }); f(true); }}><label>Par semaine, dans ta monnaie<input name="s" type="number" inputMode="numeric" min="0" required value={o.argent.semaine || ''} /></label><label>À quoi va servir cet argent ?<input name="b" maxLength={100} value={o.argent.but} placeholder="l'école, une dette, un outil…" /></label><button class="bouton">Garder</button></form>{ok && <p role="status" class="centre">C'est gardé. Ton total s'affiche sur la page « Aujourd'hui », à partir de ton jour d'arrêt.</p>}</main>;
}

// ——— La vague : traverser l'envie en respirant ———
export function Vague({ o }) {
  const [n, setN] = useState(-1), [t, setT] = useState(0);
  useEffect(() => { if (n < 0 || n >= 10) return; const a = setTimeout(() => setT(1), 4000), b = setTimeout(() => { setT(0); setN(n + 1); }, 10000); return () => { clearTimeout(a); clearTimeout(b); }; }, [n]);
  const fin = (x) => { noterEnvie({ c: combats(o)[0], force: x, emotion: '', lieu: '', note: 'La vague', chute: false }); location.hash = '#/secours'; };
  if (n < 0) return <main class="page"><h1>La vague.</h1><p>Une envie ressemble à une vague. Elle monte, puis elle redescend. Tu n'as pas à la combattre ni à lui obéir. Reste assis ou debout, les deux pieds au sol.</p><ol class="issues"><li>Où sens-tu l'envie dans ton corps ? Dans la gorge, le ventre, les mains ?</li><li>Dis : « Je sens une envie. Elle va passer. Jésus est avec moi. »</li><li>Respire lentement dix fois avec le cercle.</li></ol><button class="bouton" onClick={() => setN(0)}>Je respire</button></main>;
  if (n < 10) return <main class="page geste souffle"><small>Respiration {n + 1} sur 10</small><div class={'rond' + (t ? ' vide' : '')} aria-hidden="true" /><h1 aria-live="polite">{t ? 'Souffle lentement.' : 'Inspire par le nez.'}</h1><button class="lien" onClick={() => setN(10)}>Passer</button></main>;
  return <main class="page"><h1>Et maintenant ?</h1><p>Ton envie est-elle encore là ?</p><div class="liste">{[['Elle est passée ou plus faible.', 2], ['Elle est pareille.', 6], ['Elle est plus forte.', 9]].map(([x, v]) => <button class="ligne" onClick={() => (v < 5 ? fin(v) : (noterEnvie({ c: combats(o)[0], force: v, emotion: '', lieu: '', note: 'La vague', chute: false }), (location.hash = '#/tenue')))}><span><b>{x}</b></span><Icone n="chevron" /></button>)}</div><button class="lien" onClick={() => { setN(0); setT(0); }}>Recommencer</button></main>;
}

// ——— Noter une envie ou une chute, puis comprendre ———
const EMOTIONS = ['Stress ou peur', 'Tristesse', 'Colère', 'Ennui', 'Solitude', 'Fatigue', 'Faim', 'Honte', 'Joie, fête', 'Manque dans le corps'], LIEUX = ['À la maison', 'Dans ma chambre', 'Au travail ou en cours', 'Dehors', 'Au bar ou à une fête', "Chez quelqu'un"];
export function Noter({ o }) {
  const [x, f] = useState({ c: combats(o)[0], force: 5, emotion: '', lieu: '', note: '', chute: false }), m = (k) => (v) => f({ ...x, [k]: v });
  return <main class="page"><h1>Noter une envie.</h1><p>Une minute suffit. À force de noter, tu verras venir le danger.</p>
    <h2>Que s'est-il passé ?</h2><Puces nom="Que s'est-il passé" l={[[false, "J'ai eu envie, j'ai tenu"], [true, "J'ai chuté"]]} v={x.chute} f={m('chute')} />
    {combats(o).length > 1 && <><h2>Pour quel combat ?</h2><Puces nom="Combat" l={combats(o).map((c) => [c, COMBATS[c].nom])} v={x.c} f={m('c')} /></>}
    <h2>Quelle force avait l'envie ?</h2><Note nom="Force de l'envie" v={x.force} f={m('force')} a="Faible" b="Très forte" />
    <h2>Que ressentais-tu juste avant ?</h2><Puces nom="Émotion" l={EMOTIONS.map((e) => [e, e])} v={x.emotion} f={m('emotion')} /><h2>Où étais-tu ?</h2><Puces nom="Lieu" l={LIEUX.map((e) => [e, e])} v={x.lieu} f={m('lieu')} />
    <label>Qu'est-ce qui t'a aidé, ou qu'est-ce qui a manqué ?<textarea rows={3} maxLength={500} value={x.note} onInput={(e) => m('note')(e.currentTarget.value)} /></label>
    <button class="bouton" onClick={async () => { await noterEnvie(x); if (x.chute) await noterChute(x.c); location.hash = x.chute ? '#/releve/note' : '#/envies'; }}>Garder</button></main>;
}
const moment = (d) => { const h = new Date(d).getHours(); return h < 5 ? 'La nuit' : h < 12 ? 'Le matin' : h < 17 ? "L'après-midi" : h < 22 ? 'Le soir' : 'La nuit'; };
export function Envies({ o }) {
  const l = o.envies, compte = (g) => { const n = {}; l.forEach((x) => { const k = g(x); if (k) n[k] = (n[k] || 0) + 1; }); return Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 5); }, v = l.filter((x) => x.emotion || x.lieu);
  const Barres = ({ t, d }) => d.length > 0 && <section class="carte"><h2>{t}</h2>{d.map(([k, n]) => <div class="barreh"><span>{k}</span><i style={{ width: (n / d[0][1]) * 100 + '%' }} /><b>{n}</b></div>)}</section>;
  const m = compte((x) => moment(x.d)), e = compte((x) => x.emotion), tenues = l.filter((x) => !x.chute).length;
  return <main class="page"><h1>Comprendre mes envies.</h1>{l.length < 3 ? <section class="carte"><p>{l.length ? `Tu as noté ${l.length} moment${l.length > 1 ? 's' : ''}.` : "Tu n'as encore rien noté."} À partir de trois, tu verras ici tes heures et tes émotions les plus fragiles.</p></section>
    : <><p><b>{tenues}</b> envie{tenues > 1 ? 's' : ''} traversée{tenues > 1 ? 's' : ''} sur {l.length} moments notés.{v.length > 2 && e[0] && ` Le plus souvent : ${m[0][0].toLowerCase()}, avec cette émotion : ${e[0][0].toLowerCase()}.`} Prépare un plan « Si… alors… » pour ce moment-là.</p><Barres t="À quel moment ?" d={m} /><Barres t="Avec quelle émotion ?" d={e} /><Barres t="Dans quel lieu ?" d={compte((x) => x.lieu)} /></>}
    <a class="bouton" href="#/noter">Noter une envie</a><a class="bouton contour" href="#/plans">Mes raisons et mes plans</a>
    {l.length > 0 && <><h2>Mes derniers moments.</h2>{l.slice(-10).reverse().map((x) => <section class="carte"><small>{new Date(x.d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</small><p><b>{x.chute ? "J'ai chuté" : "J'ai tenu"}</b>, force {x.force} sur 10{[x.emotion, x.lieu].filter(Boolean).map((y) => ' · ' + y).join('')}</p>{x.note && <p>{x.note}</p>}</section>)}</>}</main>;
}

// ——— Raisons et plans « Si… alors… » ———
export function Plans({ o }) {
  const envoyer = (g) => (e) => { e.preventDefault(); const d = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, v.trim().slice(0, 200)])); if (Object.values(d).every(Boolean)) { g(d); e.currentTarget.reset(); } };
  const Enlever = ({ f }) => <button aria-label="Enlever" onClick={f}><Icone n="fermer" t={18} /></button>;
  return <main class="page"><h1>Mes raisons et mes plans.</h1><p>L'application te les montrera quand l'envie sera forte.</p>
    <h2>Pourquoi j'arrête.</h2>{o.raisons.map((x, i) => <div class="ligne"><span>{x}</span><Enlever f={() => garder({ raisons: o.raisons.filter((_, j) => j !== i) })} /></div>)}<form class="carte" onSubmit={envoyer((d) => garder({ raisons: [...o.raisons, d.r] }))}><label>Une raison qui compte pour moi<input name="r" maxLength={200} required placeholder="mon enfant, mon souffle, ma foi…" /></label><button class="bouton contour">Ajouter</button></form>
    <h2>Si… alors…</h2>{o.plans.map((x, i) => <div class="ligne"><span><b>Si {x.si},</b><small>alors {x.alors}.</small></span><Enlever f={() => garder({ plans: o.plans.filter((_, j) => j !== i) })} /></div>)}<form class="carte" onSubmit={envoyer((d) => garder({ plans: [...o.plans, d] }))}><label>Si…<input name="si" maxLength={200} required placeholder="on m'appelle pour sortir boire" /></label><label>alors…<input name="alors" maxLength={200} required placeholder="je dis non et j'appelle mon frère" /></label><button class="bouton contour">Ajouter</button></form></main>;
}

// ——— Bilans ———
const NOTES = [['La force de mes envies', 'Très faible', 'Très forte'], ['Mon sommeil', 'Très mauvais', 'Très bon'], ['Mon moral', 'Très bas', 'Très bon'], ['Mes liens avec les autres', 'Très abîmés', 'Très bons'], ['Ma vie avec Dieu', 'Très loin', 'Très proche']];
export const PETITS = [7, 14, 21, 28, 37, 44, 51, 58, 65, 72, 79, 86];
const Note = ({ nom, v, f, a, b }) => <div class="note"><input type="range" min="0" max="10" step="1" value={v} aria-label={nom} onInput={(e) => f(+e.currentTarget.value)} /><div><small>{a}</small><b>{v}</b><small>{b}</small></div></div>;
const Q = {
  alcool: ['Mon alcool.', "Pense à ces dernières semaines. Un verre, c'est à peu près une petite bière, un verre de vin ou une dose d'alcool fort. Une grande bouteille de bière de 65 cl compte pour deux à trois verres.", [['À quelle fréquence bois-tu de l\'alcool ?', ['Jamais', 'Une fois par mois ou moins', '2 à 4 fois par mois', '2 à 3 fois par semaine', '4 fois par semaine ou plus']], ['Les jours où tu bois, combien de verres prends-tu ?', ['Aucun, 1 ou 2', '3 ou 4', '5 ou 6', '7 à 9', '10 ou plus']], ["À quelle fréquence prends-tu six verres ou plus en une seule fois ?", ['Jamais', "Moins d'une fois par mois", 'Une fois par mois', 'Une fois par semaine', 'Chaque jour ou presque']]]],
  tabac: ['Mon tabac.', 'Réponds pour ces derniers jours.', [['Après ton réveil, quand fumes-tu ta première cigarette ?', ["Après plus d'une heure, ou je ne fume pas", 'Entre 31 et 60 minutes', 'Entre 6 et 30 minutes', 'Dans les 5 minutes']], ['Combien de cigarettes par jour ?', ['10 ou moins', '11 à 20', '21 à 30', '31 ou plus']]]],
};
const F4 = ['Jamais', 'Parfois', 'Souvent', 'Presque toujours'];
const quatre = (t, x) => [t, 'Pense à ces quatre dernières semaines. Ces questions ne sont pas un test médical. Elles servent à te comparer avec toi-même.', [[`J'ai ${x} plus longtemps ou davantage que prévu.`, F4], ["J'ai essayé de m'arrêter sans y arriver.", F4], ['Cela a abîmé mon travail, mes études, mes relations ou ma santé.', F4], ["J'y ai pensé même quand je faisais autre chose.", F4]]];
Q.drogue = quatre('Ma consommation.', 'consommé'); Q.purete = quatre('Mes écrans et mon corps.', 'cédé');
const total = (b, v) => (b?.r ? Object.entries(b.r).filter(([k]) => k.startsWith(v + '.')).reduce((s, [, x]) => s + x, 0) : 0), aRepondu = (b, v) => b?.r && Object.keys(b.r).some((k) => k.startsWith(v + '.'));
function lecture(v, n) {
  if (v === 'alcool') return n >= 10 ? `Ton résultat est de ${n} sur 12. À ce niveau, une dépendance est possible. Vois un soignant avant d'arrêter.` : n >= 4 ? `Ton résultat est de ${n} sur 12. Ta façon de boire est un risque pour ta santé.` : n === 3 ? 'Ton résultat est de 3 sur 12. Pour une femme, c\'est déjà un risque pour la santé.' : `Ton résultat est de ${n} sur 12. C'est un niveau plus bas. Reste attentif si ce résultat baisse parce que tu viens d'arrêter.`;
  if (v === 'tabac') return n >= 5 ? `Ton résultat est de ${n} sur 6. Ton corps est très habitué à la nicotine. Demande conseil à un soignant ou à un pharmacien : un traitement peut beaucoup t'aider.` : n >= 3 ? `Ton résultat est de ${n} sur 6. Ta dépendance est moyenne.` : `Ton résultat est de ${n} sur 6. Ton corps est peu habitué à la nicotine.`;
  return `Ton résultat est de ${n} sur 12. Plus il baisse, plus tu retrouves ta liberté.`;
}
const Moral = ({ n }) => n <= 3 && <section class="carte danger"><h2>Ton moral est très bas.</h2><p>Ne garde pas cela pour toi. Parle aujourd'hui à une personne sûre, et va voir un soignant si cela dure depuis deux semaines. Si tu penses à mourir, ouvre la page « Urgence » maintenant.</p><a class="bouton" href="#/lire/urgence">Ouvrir Urgence</a></section>;
export function Bilan({ o, j }) {
  const deja = o.bilans[j], [notes, setN] = useState(deja?.notes?.length === 5 ? deja.notes : [5, 5, 5, 5, 5]), [r, setR] = useState(deja?.r || {}), [vu, setVu] = useState(!!deja), l = voies(o), complet = l.every((v) => Q[v][2].every((_, i) => r[v + '.' + i] !== undefined)), d = j > 0 ? o.bilans[0] : null;
  useEffect(() => { scrollTo(0, 0); }, [vu]);
  if (![0, 30, 60, 90].includes(j)) return <main class="page"><p>Ce bilan n'existe pas.</p></main>;
  const h1 = <h1>{j ? `Mon bilan du jour ${j}.` : 'Mon bilan de départ.'}</h1>;
  if (vu) return <main class="page">{h1}{l.map((v) => aRepondu(o.bilans[j], v) && <section class="carte"><h2>{Q[v][0]}</h2><p>{lecture(v, total(o.bilans[j], v))}</p>{aRepondu(d, v) && <p>Au départ, c'était {total(d, v)}.</p>}</section>)}
    <section class="carte"><h2>Mes cinq notes.</h2>{NOTES.map(([n], i) => <p class="ligneb"><span>{n}</span><b>{d?.notes ? `${d.notes[i]} → ` : ''}{notes[i]}</b></p>)}</section><Moral n={notes[2]} />
    <p class="doux petit">Ce bilan n'est pas un diagnostic. Seul un soignant peut en poser un.</p><a class="bouton" href={j ? '#/jour/' + j : '#/jour/1'}>{j ? `Aller au jour ${j}` : 'Aller au jour 1'}</a><button class="bouton contour" onClick={() => setVu(false)}>Modifier mes réponses</button></main>;
  return <main class="page">{h1}<p>Réponds avec vérité. Ces réponses sont pour toi. Tu referas ce bilan aux jours 30, 60 et 90, et tu verras le chemin parcouru.</p>
    {l.map((v) => <section class="carte"><h2>{Q[v][0]}</h2><p class="doux">{Q[v][1]}</p>{Q[v][2].map(([q, rep], i) => <fieldset><legend>{q}</legend><div class="reps">{rep.map((x, n) => <button type="button" aria-pressed={r[v + '.' + i] === n} onClick={() => setR({ ...r, [v + '.' + i]: n })}>{x}</button>)}</div></fieldset>)}</section>)}
    <section class="carte"><h2>Mes cinq notes.</h2>{NOTES.map(([n, a, b], i) => <><p class="nomn">{n}</p><Note nom={n} v={notes[i]} a={a} b={b} f={(x) => setN(notes.map((y, k) => (k === i ? x : y)))} /></>)}</section>
    <button class="bouton" disabled={!complet} onClick={async () => { await garderBilan(j, { notes, r }); setVu(true); }}>{complet ? 'Garder mon bilan' : 'Réponds à toutes les questions'}</button></main>;
}
export function PetitBilan({ o, n }) {
  const deja = o.petits[n], [x, f] = useState(deja || [5, 5, 5, 5, 5]), [ok, setOk] = useState(!!deja), av = PETITS.filter((j) => j < n && o.petits[j]).pop();
  return <section class="carte"><h2>Mon petit bilan.</h2>{ok ? <>{NOTES.map(([t], i) => <p class="ligneb"><span>{t}</span><b>{av ? `${o.petits[av][i]} → ` : ''}{x[i]}</b></p>)}<button class="lien" onClick={() => setOk(false)}>Modifier</button></> : <>{NOTES.map(([t, a, b], i) => <><p class="nomn">{t}</p><Note nom={t} v={x[i]} a={a} b={b} f={(v) => f(x.map((y, k) => (k === i ? v : y)))} /></>)}<button class="bouton contour" onClick={() => { garderPetit(n, x); setOk(true); }}>Garder ce bilan</button></>}{ok && <Moral n={x[2]} />}</section>;
}

// ——— La fiche à montrer au soignant ———
export function Fiche({ o }) {
  const [m, f] = useState(''), b = o.bilans[0], l = ["FICHE POUR LE SOIGNANT", '', "J'ai besoin d'aide pour arrêter : " + combats(o).filter((c) => COMBATS[c].voie !== 'purete' || voies(o).length === 1).map((c) => COMBATS[c].nom.toLowerCase()).join(', ') + '.'];
  if (o.produits.length) l.push('Produits : ' + o.produits.map((p) => PRODUITS[p]).join(' ; ') + '.');
  const a = o.alertes.map((x) => ALERTES[x]); if (a.length) l.push('', 'Ce qui me concerne :', ...a.map((x) => '- ' + x + '.'));
  if (aRepondu(b, 'alcool')) l.push('', `Questionnaire AUDIT-C : ${total(b, 'alcool')} sur 12.`); if (aRepondu(b, 'tabac')) l.push('', `Dépendance au tabac (indice HSI) : ${total(b, 'tabac')} sur 6.`);
  const ch = o.chutes.map(dateChute).pop(); if (ch) l.push('', 'Dernière consommation notée : ' + new Date(ch).toLocaleDateString('fr-FR') + '.');
  if (b?.notes) l.push('', `Sommeil : ${b.notes[1]} sur 10. Moral : ${b.notes[2]} sur 10.`);
  l.push('', 'Mes questions :', '- Est-ce que je peux arrêter d\'un coup, ou faut-il diminuer peu à peu ?', '- Ai-je besoin d\'un médicament pour arrêter sans danger ?', '- Quels signes doivent me faire revenir tout de suite ?', '- Quand est-ce que je vous revois ?', '', 'Ajoute à la main : la quantité par jour, depuis quand, tes traitements et tes allergies.');
  const t = l.join('\n');
  return <main class="page"><h1>Ma fiche pour le soignant.</h1><p>Montre cet écran, ou recopie-le sur une feuille. Un soignant est tenu au secret. Tu peux dire : « Je veux arrêter, et j'ai peur de le faire seul. »</p><pre class="carte fiche">{t}</pre><button class="bouton contour" onClick={async () => f(await partager(t))}>Envoyer ou copier</button>{m && <p role="status" class="centre">{m}</p>}{soignantDAbord(o) && !o.soignant && <button class="bouton" onClick={() => { garder({ soignant: true }); location.hash = '#/'; }}>J'ai vu un soignant</button>}<p class="doux petit">N'envoie cette fiche qu'à une personne sûre.</p></main>;
}
export const jourBilan = (o) => { const n = jourCourant(o); return [90, 60, 30].find((j) => n >= j && etatOk(o, j) && !o.bilans[j]); };
const etatOk = (o, j) => o.faits.includes(j - 1) || o.faits.includes(j);

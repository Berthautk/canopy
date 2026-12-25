// La Bible : la même que dans Yeshaya (cinq versions, recherche, écoute, surlignage, favoris, notes, lecture sans réseau).
import { useEffect, useRef, useState } from 'preact/hooks';
import B from '../content/bible.json';
import V from '../content/voie.json';
import { LIVRES, PAR_CODE, lireReference, ecrireReference, simplifier, cleVerset, lireCle } from './bible/references.js';
import { chargerLivre, textePassage, texteVerset, chercherMot, etatsVersions, verifierVersion, telechargerVersion } from './bible/bible.js';
import { VERSIONS, PAR_ID, versionActive } from './bible/versions.js';
import { annotations, COULEURS, surligner, basculerFavori, ecrireNote, positionLecture, memoriserPosition } from './bible/annotations.js';
import { useSignal } from './bible/signal.js';
import { appliquer } from './donnees.js';
import { useVoix, ecouter, pause, reprendreVoix, arreter } from './voix.js';
import { Icone, pt } from './outils.jsx';

const lien = (r) => `#/bible/lire/${r.code}/${r.c}${r.v ? '/' + r.v : ''}`;
const aller = (h) => { location.hash = h; };
const plat = (t) => (t || '').replace(/\n/g, ' ');
const entre = (a, b) => LIVRES.slice(a - 1, b).map((l) => l.code);
const BLOCS = [['Toute la Bible', null], ['Ancien Testament', entre(1, 39)], ['Psaumes et Proverbes', ['PSA', 'PRO']], ['Prophètes', entre(23, 39)], ['Nouveau Testament', entre(40, 66)], ['Évangiles', entre(40, 43)], ['Épîtres', entre(45, 65)]];
const surTelephone = (e) => e?.statut === 'complet';

export function Bible({ r }) {
  const [, a, b, c, d] = r;
  if (a === 'livres') return <Livres code={b} />;
  if (a === 'lire' && PAR_CODE[b]) { const n = Math.min(PAR_CODE[b].chapitres.length, Math.max(1, +c || 1)); return <Lecture code={b} c={n} vise={+d || 0} suite={d === 'suite'} key={b + n} />; }
  if (a === 'montrer' && PAR_CODE[b]) return <Montrer code={b} c={+c} v={d} />;
  if (a === 'recherche') return <Recherche q={decodeURIComponent(b || '')} key={b} />;
  if (a === 'notes') return <MesVersets />;
  if (a === 'besoin' && V.besoins[+b]) return <Besoin x={V.besoins[+b]} />;
  return <Accueil />;
}

function Accueil() {
  const p = useSignal(positionLecture), et = useSignal(etatsVersions); useEffect(() => { verifierVersion('LSG'); }, []);
  const e = et.LSG || {};
  return <main class="page"><h1>La Bible.</h1>
    {p && <a class="alerte" href={lien({ ...p, v: p.v })}><Icone n="bible" t={28} /><span><b>Reprendre ma lecture.</b><small>{ecrireReference({ code: p.code, c: p.c, v: p.v || undefined })}</small></span><Icone n="chevron" /></a>}
    <div class="liste"><a class="ligne" href="#/bible/livres"><Icone n="livres" /><span><b>Choisir un livre.</b></span><Icone n="chevron" /></a>
      <a class="ligne" href="#/bible/recherche"><Icone n="loupe" /><span><b>Chercher.</b><small>Un mot, un thème ou une référence</small></span><Icone n="chevron" /></a>
      <a class="ligne" href="#/bible/notes"><Icone n="coeur" /><span><b>Mes versets.</b><small>Favoris, surlignages et notes</small></span><Icone n="chevron" /></a></div>
    <h2>Une parole pour maintenant.</h2>
    <div class="liste">{V.besoins.map((x, i) => <a class="ligne" href={'#/bible/besoin/' + i}><span>{x.titre}</span><Icone n="chevron" t={18} /></a>)}</div>
    <h2>Lire sans réseau.</h2><section class="carte">{surTelephone(e) ? <p><Icone n="fait" t={18} /> La Bible Louis Segond est entière sur ton téléphone.</p> : e.statut === 'en-cours' ? <p role="status">Téléchargement : {e.fait} livres sur 66…</p>
      : <><p>{e.statut === 'erreur' ? 'Le téléchargement s\'est arrêté. Touche le bouton pour le reprendre.' : 'Télécharge-la une fois, de préférence en wifi : environ 4 Mo. Elle restera sur ton téléphone.'}</p><button class="bouton contour" onClick={() => telechargerVersion('LSG')}>Télécharger la Bible</button></>}</section>
  </main>;
}
function Besoin({ x }) {
  return <main class="page texte"><h1>{x.titre}</h1><p>Lis lentement, à voix haute si tu peux. Puis parle à Dieu avec tes mots.</p>
    {x.versets.map((v) => <a class="carte resultat" href={lien(v)}><blockquote>« {v.x} »</blockquote><cite>{v.ref}</cite></a>)}</main>;
}
function Presentation({ code }) {
  const x = B.infos[code]; const [o, f] = useState(false); if (!x) return null;
  const r = x.verset && lireReference(x.verset);
  return <section class="carte phase"><button aria-expanded={o} onClick={() => f(!o)}><b>Présentation du livre.</b><Icone n="chevron" /></button>{o && <div class="texte"><p><b>Qui l'a écrit ?</b> {x.auteur}</p><p><b>Pour qui ?</b> {x.pour}</p><p><b>Son message :</b> {x.message}</p>{r && <p><b>À retenir :</b> <a href={lien(r)}>{x.verset}</a></p>}</div>}</section>;
}
function Livres({ code }) {
  const l = PAR_CODE[code], p = positionLecture.valeur, [t, f] = useState(code === 'NT' || (code !== 'AT' && p && LIVRES.indexOf(PAR_CODE[p.code]) > 38) ? 1 : 0);
  if (l) return <main class="page"><h1>{l.nom}.</h1><Presentation code={code} /><h2>Choisis un chapitre.</h2><div class="grille chap">{l.chapitres.map((_, i) => <a href={lien({ code, c: i + 1 })}>{i + 1}</a>)}</div></main>;
  return <main class="page"><h1>Les livres de la Bible.</h1><div class="choix deuxc" role="group" aria-label="Testament">{['Ancien Testament', 'Nouveau Testament'].map((x, i) => <button aria-pressed={t === i} onClick={() => f(i)}>{x}</button>)}</div>
    <div class="livres">{(t ? LIVRES.slice(39) : LIVRES.slice(0, 39)).map((x) => <a class="ligne" href={x.chapitres.length === 1 ? lien({ code: x.code, c: 1 }) : '#/bible/livres/' + x.code}><span>{x.nom}</span><small>{x.chapitres.length}</small></a>)}</div></main>;
}

function Versions({ fermer }) {
  const et = useSignal(etatsVersions); useEffect(() => { VERSIONS.forEach((v) => verifierVersion(v.id)); }, []);
  return <div class="voile" onClick={fermer}><section class="fenetre" role="dialog" aria-label="Versions de la Bible" onClick={(e) => e.stopPropagation()}><header><h2>Versions de la Bible.</h2><button aria-label="Fermer" onClick={fermer}><Icone n="fermer" /></button></header>
    {VERSIONS.map((v) => { const e = et[v.id] || {}, ici = v.id === versionActive(); return <div class={'version' + (ici ? ' ici' : '')}><button aria-pressed={ici} onClick={() => { appliquer({ version: v.id }); fermer(); }}><b>{v.nom}</b><small>{v.annee} · {v.langue === 'en' ? 'anglais' : 'français'}. {v.id === 'LSG' ? 'La version de l\'application.' : v.note}</small></button>
      {surTelephone(e) ? <small><Icone n="fait" t={14} /> Sur ton téléphone</small> : e.statut === 'en-cours' ? <small>{e.fait} / {e.total}…</small> : <button class="lien" onClick={() => telechargerVersion(v.id)}>{e.statut === 'erreur' ? 'Réessayer' : 'Télécharger'}</button>}</div>; })}
    <p class="doux petit">Ces versions sont dans le domaine public. Les leçons citent toujours la Louis Segond 1910.</p></section></div>;
}
const voisin = (code, c, s) => { const l = PAR_CODE[code], i = LIVRES.indexOf(l); return s > 0 ? (c < l.chapitres.length ? { code, c: c + 1 } : LIVRES[i + 1] && { code: LIVRES[i + 1].code, c: 1 }) : c > 1 ? { code, c: c - 1 } : LIVRES[i - 1] && { code: LIVRES[i - 1].code, c: LIVRES[i - 1].chapitres.length }; };
const copier = async (t) => { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } };
export async function partager(texte) { if (navigator.share) { try { await navigator.share({ text: texte }); return ''; } catch (e) { if (e?.name === 'AbortError') return ''; } } return (await copier(texte)) ? 'Texte copié.' : 'Le partage ne fonctionne pas sur ce téléphone.'; }
async function image(texte, ref) {
  await Promise.all([document.fonts.load('700 44px Poppins'), document.fonts.load('400 60px Roboto')]).catch(() => {});
  const T = 1080, k = document.createElement('canvas'); k.width = k.height = T; const x = k.getContext('2d'), g = x.createLinearGradient(0, 0, 0, T);
  g.addColorStop(0, '#182534'); g.addColorStop(.65, '#3B3A4A'); g.addColorStop(1, '#A85F45'); x.fillStyle = g; x.fillRect(0, 0, T, T); x.textAlign = 'center'; x.fillStyle = '#fff';
  let s = 68, l; do { s -= 4; x.font = `400 ${s}px Roboto, sans-serif`; l = ['']; for (const m of `« ${texte} »`.split(' ')) { const t = (l[l.length - 1] + ' ' + m).trim(); if (x.measureText(t).width > T - 170) l.push(m); else l[l.length - 1] = t; } } while (l.length * s * 1.4 > 780 && s > 24);
  const y = (T - l.length * s * 1.4) / 2; l.forEach((t, i) => x.fillText(t, T / 2, y + i * s * 1.4)); x.font = '700 42px Poppins, sans-serif'; x.fillStyle = '#F9B975'; x.fillText(ref, T / 2, y + l.length * s * 1.4 + 34); x.font = '400 28px Roboto, sans-serif'; x.fillStyle = 'rgba(255,255,255,.8)'; x.fillText('Debout · par Yeshaya', T / 2, T - 46);
  const f = new File([await new Promise((ok) => k.toBlob(ok, 'image/png'))], 'verset.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return ''; } catch (e) { if (e?.name === 'AbortError') return ''; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return 'Image enregistrée.';
}

function Lecture({ code, c, vise, suite }) {
  const [ver, setVer] = useState(false), [ch, setCh] = useState(null), [ko, setKo] = useState(false), [sels, setSels] = useState([]), [note, setNote] = useState(null), [msg, setMsg] = useState('');
  const version = versionActive(), an = useSignal(annotations), v = useVoix(), id = `bible-${code}-${c}`, moi = v.id === id, titre = ecrireReference({ code, c }), quitte = useRef(false);
  const prec = voisin(code, c, -1), suiv = voisin(code, c, 1), fr = PAR_ID[version].langue === 'fr';
  const blocs = () => [titre + '.', ...ch.map(plat)];
  const finir = () => { if (suiv) aller(lien(suiv) + '/suite'); };
  useEffect(() => { let ok = true; setCh(null); setKo(false); setSels([]); chargerLivre(code, version).then((l) => { if (ok) { setCh(l.chapitres[c - 1]); memoriserPosition(code, c, vise || null); } }, () => ok && setKo(true)); return () => { ok = false; }; }, [version]);
  useEffect(() => () => { arreter(id); }, []);
  useEffect(() => { if (!ch) return; if (vise) { document.getElementById('v' + vise)?.scrollIntoView({ block: 'center' }); setSels([vise]); } if (suite) ecouter(id, blocs(), 0, finir); }, [ch]);
  useEffect(() => { if (!ch) return; let t; const f = () => { clearTimeout(t); t = setTimeout(() => { for (const e of document.querySelectorAll('.v')) if (e.getBoundingClientRect().top > 110) { memoriserPosition(code, c, +e.id.slice(1)); break; } }, 700); }; addEventListener('scroll', f, { passive: true }); return () => { clearTimeout(t); removeEventListener('scroll', f); }; }, [ch]);
  useEffect(() => { if (msg) { const t = setTimeout(() => setMsg(''), 2600); return () => clearTimeout(t); } }, [msg]);
  const cles = sels.map((n) => cleVerset(code, c, n)), plages = []; sels.forEach((n) => { const p = plages[plages.length - 1]; if (p && n === p[1] + 1) p[1] = n; else plages.push([n, n]); });
  const ref = `${titre}:${plages.map(([a, b]) => (a === b ? a : a + '-' + b)).join(', ')}`, texte = ch ? sels.map((n) => plat(ch[n - 1])).join(' ') : '', cite = `« ${texte} »\n${ref} (${PAR_ID[version].nom})`, fav = cles.length > 0 && cles.every((k) => an[k]?.favori);
  const choisir = (n) => { setNote(null); setSels((l) => (l.includes(n) ? l.filter((x) => x !== n) : [...l, n].sort((a, b) => a - b))); };
  return <main class={'page texte lecture' + (sels.length ? ' choisi' : '')} lang={fr ? 'fr' : 'en'}>
    <div class="lecteur"><a class="puce" href={'#/bible/livres/' + code}>{titre}</a><button class="puce" aria-label={'Version : ' + PAR_ID[version].nom} onClick={() => setVer(true)}>{version}</button><a class="puce" aria-label="Chercher dans la Bible" href="#/bible/recherche"><Icone n="loupe" t={18} /></a>
      {ch && fr && (!moi ? <button class="puce" onClick={() => ecouter(id, blocs(), sels[0] || 0, finir)}><Icone n="lire" t={16} /> Écouter</button> : <><button class="puce" onClick={() => (v.lecture ? pause() : reprendreVoix())}><Icone n={v.lecture ? 'pause' : 'lire'} t={16} /> {v.lecture ? 'Pause' : 'Reprendre'}</button><button class="puce" aria-label="Arrêter" onClick={() => arreter()}><Icone n="fermer" t={16} /></button></>)}</div>
    {moi && v.muet && <p class="doux">La voix de ton téléphone ne répond pas. Installe une voix française dans les réglages de ton téléphone.</p>}
    <h1 data-voix="0">{titre}.</h1>{c === 1 && <Presentation code={code} />}
    {ko && <p>Ce livre n'est pas encore sur ton téléphone. Connecte-toi une fois à Internet, ou télécharge la Bible.</p>}{!ch && !ko && <p class="doux">Chargement…</p>}
    {ch && ch.map((t, i) => { if (!t) return null; const n = i + 1, a = an[cleVerset(code, c, n)] || {}; return <p id={'v' + n} data-voix={n} role="button" tabIndex={0} aria-pressed={sels.includes(n)} onKeyDown={(e) => e.key === 'Enter' && choisir(n)} onClick={() => choisir(n)} class={['v', sels.includes(n) && 'sel', a.couleur && 'surl', moi && v.i === n && 'lu'].filter(Boolean).join(' ')} style={a.couleur ? { '--s': COULEURS[a.couleur] } : undefined}><sup>{n}</sup> {t.split('\n').map((x, j) => <span class={j ? 'vers' : ''}>{x} </span>)}{a.favori && <Icone n="coeur" t={14} />}{a.note && <Icone n="carnet" t={14} />}</p>; })}
    {ch && <div class="deuxb">{prec && <a class="bouton contour" href={lien(prec)}>{PAR_CODE[prec.code].nom} {prec.c}</a>}{suiv && <a class="bouton" href={lien(suiv)}>{PAR_CODE[suiv.code].nom} {suiv.c}</a>}</div>}
    {sels.length > 0 && ch && <section class="actions" role="toolbar" aria-label={'Actions pour ' + ref}><header><b>{ref}</b><button aria-label="Fermer" onClick={() => { setSels([]); setNote(null); }}><Icone n="fermer" t={20} /></button></header>
      {note !== null ? <><label>Ma note<textarea rows={3} maxLength={500} value={note} onInput={(e) => setNote(e.currentTarget.value)} /></label><button class="bouton" onClick={() => { ecrireNote(cles[0], note); setNote(null); setMsg(note.trim() ? 'Note gardée.' : 'Note enlevée.'); }}>Garder la note</button></>
        : <><div class="couleurs">{Object.entries(COULEURS).map(([n, k]) => <button style={{ background: k }} aria-label={'Surligner en ' + n} onClick={() => { surligner(cles, n); setSels([]); }} />)}<button class="puce" onClick={() => { surligner(cles, null); setSels([]); }}>Effacer</button></div>
          <div class="outilsv"><button aria-pressed={fav} onClick={() => { basculerFavori(cles, !fav); setMsg(fav ? 'Retiré des favoris.' : 'Ajouté aux favoris.'); }}><Icone n="coeur" />Favori</button>{sels.length === 1 && <button onClick={() => setNote(an[cles[0]]?.note || '')}><Icone n="carnet" />Note</button>}<button onClick={async () => setMsg((await copier(cite)) ? 'Verset copié.' : 'Copie impossible.')}><Icone n="copier" />Copier</button><button onClick={async () => setMsg(await partager(cite))}><Icone n="partager" />Partager</button><button onClick={async () => setMsg(await image(texte, ref))}><Icone n="image" />Image</button><a href={`#/bible/montrer/${code}/${c}/${plages[0].join('-')}`}><Icone n="agrandir" />Montrer</a></div></>}</section>}
    {msg && <p class="bulle" role="status">{msg}</p>}{ver && <Versions fermer={() => setVer(false)} />}</main>;
}
function Montrer({ code, c, v }) {
  const [t, f] = useState(''), [a, b] = String(v).split('-').map(Number), fin = b > a ? b : null; useEffect(() => { textePassage({ code, c, v: a, fin }).then((l) => f(l.map((x) => plat(x.texte)).join(' ')), () => f('Ce livre n\'est pas encore sur ton téléphone.')); }, [code, c, v]);
  return <main class="page montrer"><h1>{ecrireReference({ code, c, v: a, fin })}.</h1><blockquote class={t.length > 260 ? 'long' : ''}>{t}</blockquote></main>;
}

const themeDe = (q) => { const s = simplifier(q); if (s.length < 3) return null; return B.themes.find((t) => simplifier(t.nom) === s) || B.themes.find((t) => t.cles.some((k) => simplifier(k) === s)); };
function Surligne({ x, mots }) {
  if (!mots?.length) return x; const simple = [...x].map((h) => h.normalize('NFD')[0].toLowerCase()).join(''), l = []; let i = 0;
  for (const m of simple.matchAll(new RegExp(`(^|[^a-z0-9])(${mots.map((z) => z.replace(/[^a-z0-9 ]/g, '.')).join('|')})[a-z]*`, 'g'))) { const d = m.index + m[1].length, e = m.index + m[0].length; l.push(x.slice(i, d), <mark>{x.slice(d, e)}</mark>); i = e; }
  return [...l, x.slice(i)];
}
function Passage({ r }) { const x = lireReference(r), [t, f] = useState('…'); useEffect(() => { x && textePassage(x).then((l) => f(l.map((y) => plat(y.texte)).join(' ')), () => f('Ouvre ce passage quand tu auras du réseau.')); }, [r]); return x && <a class="carte resultat" href={lien(x)}><cite>{ecrireReference(x)}</cite><p>{t.length > 260 ? t.slice(0, 260) + '…' : t}</p></a>; }
function Recherche({ q }) {
  const [t, setT] = useState(q), [res, setRes] = useState(null), [bl, setBl] = useState(0), th = q && themeDe(q), codes = BLOCS[bl][1];
  useEffect(() => { if (!q) return; let ok = true; setRes(null); chercherMot(q, 200, th ? [...new Set([simplifier(q), ...th.mots])] : null, codes).then((x) => ok && setRes(x)); return () => { ok = false; }; }, [q, bl]);
  const valider = (e) => { e.preventDefault(); const s = t.trim(); if (!s) return; const r = lireReference(s); aller(r ? lien(r) : '#/bible/recherche/' + encodeURIComponent(s)); };
  return <main class="page"><h1>Chercher dans la Bible.</h1><form class="cherche" role="search" onSubmit={valider}><input type="search" enterkeyhint="search" aria-label="Mot ou référence" placeholder="paix, colère, Jean 3 16…" value={t} onInput={(e) => setT(e.currentTarget.value)} /><button class="bouton">Chercher</button></form>
    {!q && <><p class="doux">Tape un mot, ou une référence comme « Jn 3 16 » ou « Ps 23 ».</p><h2>Les thèmes.</h2><div class="puces">{B.themes.map((x) => <a class="puce" href={'#/bible/recherche/' + encodeURIComponent(x.nom)}>{x.nom}</a>)}</div></>}
    {q && <><div class="puces defile" role="group" aria-label="Où chercher">{BLOCS.map(([n], i) => <button class="puce" aria-pressed={bl === i} onClick={() => setBl(i)}>{n}</button>)}</div>
      {th && <><h2>{pt('Passages clés : ' + th.nom)}</h2>{th.versets.filter((r) => !codes || codes.includes(lireReference(r)?.code)).map((r) => <Passage r={r} key={r} />)}</>}
      {!res ? <p class="doux" role="status">Recherche dans toute la Bible…</p> : res.erreur ? <p>{res.erreur} Connecte-toi une fois, ou télécharge la Bible.</p> : <><h2>{res.total ? `${res.total} verset${res.total > 1 ? 's' : ''} pour « ${q} ».` : `Aucun verset pour « ${q} ».`}</h2>{!res.total && <p>Essaie un mot plus court ou un mot voisin.</p>}{res.total > res.resultats.length && <p class="doux">Voici les {res.resultats.length} premiers. Ajoute un mot pour préciser.</p>}{res.resultats.map((x) => <a class="carte resultat" href={lien(x)}><cite>{ecrireReference(x)}</cite><p><Surligne x={plat(x.texte)} mots={res.mots} /></p></a>)}</>}</>}</main>;
}
function MonVerset({ k, a }) { const r = lireCle(k), [t, f] = useState(''); useEffect(() => { texteVerset(r.code, r.c, r.v).then((x) => f(plat(x)), () => {}); }, [k]); return <a class="carte resultat" href={lien(r)} style={a.couleur ? { borderLeft: '6px solid ' + COULEURS[a.couleur] } : undefined}><cite>{ecrireReference(r)}</cite>{t && <p>« {t} »</p>}{a.note && <p><b>Ma note :</b> {a.note}</p>}</a>; }
function MesVersets() {
  const an = useSignal(annotations), [g, f] = useState('favori'), l = Object.entries(an).filter(([, a]) => a[g]).sort((x, y) => String(y[1][g === 'note' ? 'noteDate' : g]).localeCompare(String(x[1][g === 'note' ? 'noteDate' : g])));
  return <main class="page"><h1>Mes versets.</h1><div class="choix">{[['favori', 'Favoris'], ['couleur', 'Surlignés'], ['note', 'Notes']].map(([k, n]) => <button aria-pressed={g === k} onClick={() => f(k)}>{n}</button>)}</div><div class="espace">{l.map(([k, a]) => <MonVerset k={k} a={a} key={k} />)}</div>{!l.length && <section class="carte centre"><p>Rien ici pour l'instant. Dans la lecture, touche un verset pour le garder.</p><a class="bouton" href="#/bible/livres">Ouvrir la Bible</a></section>}</main>;
}

import { useState, useEffect, useRef } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { CarteVerset } from '../../composants/Verset.jsx';
import { useVoixActive } from '../../composants/Ecouter.jsx';
import { CONVERSATIONS } from '../../donnees/contenu.js';
import { voix, lireAVoixHaute, pauseVoix, reprendreVoix, arreterVoix } from '../../audio/voix.js';
import { parcours, noterDecision } from '../../donnees/priere.js';
import { notifier } from '../../composants/Notification.jsx';
import { compter } from '../../donnees/mesure.js';
import { useSignal } from '../../outils/signal.js';

// Un nœud dit : des phrases et des versets mêlés (« dit »), puis éventuellement une question finale.
// Les variables {peches}, {s}, {annees}, {total} viennent des réponses déjà données.
const remplir = (t, x) => t.replace(/\{(\w+)\}/g, (m, k) => (k in x ? x[k] : m));
const elements = (n, x) => {
  const l = [...n.dit.map((t) => (typeof t === 'string' ? { texte: remplir(t, x) } : { reference: t.verset })), ...(n.versets || []).map((r) => ({ reference: r }))];
  if (n.question) l.push({ texte: remplir(n.question, x), question: true });
  else if (n.choix?.length) { const d = [...l].reverse().find((e) => e.texte); if (d && /\?\s*$/.test(d.texte)) d.question = true; }   // ancien format : la dernière phrase interrogative
  return l;
};
const blocsDe = (n, x) => elements(n, x).map((e) => (e.reference ? { reference: e.reference } : { texte: e.texte }));
function variables(hist, c) {
  let peches = 0, annees = 20;
  for (const h of hist) { const ch = h.rep && c.noeuds[h.n]?.choix.find((y) => y.texte === h.rep); if (ch?.peche) peches += ch.peche; if (ch?.annees) annees = ch.annees; }
  return { peches, s: peches > 1 ? 's' : '', annees, total: (1825 * annees).toLocaleString('fr-FR') };
}

// Conversation interactive : l'application parle (texte coloré au rythme de la voix),
// puis les réponses apparaissent ; la personne touche la sienne et la conversation continue.
export function Conversation({ id }) {
  const c = CONVERSATIONS.find((x) => x.id === id);
  const v = useSignal(voix), p = useSignal(parcours);
  const [hist, setHist] = useState([{ n: 'debut' }]);     // [{ n: noeud, rep: réponse choisie }]
  const [lus, setLus] = useState([]);
  const bas = useRef(null);
  const etape = hist.length - 1, cour = c?.noeuds[hist[etape].n];
  const vid = `${id}-${etape}`;
  const va = useVoixActive(vid);
  const ici = v.id === vid, lu = lus.includes(etape) || !v.disponible || v.muet;

  useEffect(() => { if (ici && v.termine) setLus((l) => (l.includes(etape) ? l : [...l, etape])); }, [v.termine, v.id]);
  useEffect(() => {
    if (!c || (v.disponible && !v.muet) || lu) return;
    const n = cour.dit.map((t) => (typeof t === 'string' ? t : '')).join(' ').length + ((cour.versets || []).length + cour.dit.filter((t) => typeof t !== 'string').length) * 150;
    const t = setTimeout(() => setLus((l) => [...l, etape]), Math.max(2500, (n / 16) * 1000));
    return () => clearTimeout(t);
  }, [etape, v.muet, v.disponible]);
  useEffect(() => { if (etape) setTimeout(() => bas.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 60); if (cour?.fin) compter('conversation-fin', id + ':' + cour.fin); }, [etape]);
  useEffect(() => () => arreterVoix(), []);
  if (!c) return <div class="page"><p class="ligne__desc">Contenu introuvable.</p></div>;

  const x = variables(hist, c);
  const repondre = (ch) => {
    const h = [...hist.slice(0, -1), { ...hist[etape], rep: ch.texte }, { n: ch.aller }];
    setHist(h);
    if (v.disponible) lireAVoixHaute(`${id}-${h.length - 1}`, blocsDe(c.noeuds[ch.aller], variables(h, c)));
  };
  const recommencer = () => { arreterVoix(); setHist([{ n: 'debut' }]); setLus([]); scrollTo(0, 0); };

  const Bulle = ({ n, actif, x }) => (
    <div class="bulle bulle--chretien conv__app">
      <span class="bulle__avatar" aria-hidden="true"><Icone nom="croix" taille={16} /></span>
      <div class="bulle__corps">
        {elements(n, x).map((e, k) => e.reference
          ? <div class="conv__verset" {...(actif ? va(k) : {})}><CarteVerset reference={e.reference} /></div>
          : <p {...(actif ? va(k) : {})} class={e.question ? 'conv__question' : n.fin === 'priere' && k === 0 ? 'conv__priere' : ''}>{e.texte}</p>)}
      </div>
    </div>
  );

  return (
    <div class="page">
      {etape === 0 && <>
        <div class="theme-hero"><img src={c.image} alt="" />
          <div class="theme-hero__texte"><span class="pastille pastille--or">Conversation · {c.duree_estimee}</span><h2>{c.titre}</h2></div></div>
        <p class="guide-phase" style="margin-top:12px"><Icone nom="info" taille={18} /><span>{c.conseil}</span></p>
      </>}
      <div class="bulles">
        {hist.map((h, k) => <>
          {k === etape && <div ref={bas} style="scroll-margin-top:120px" />}
          {Bulle({ n: c.noeuds[h.n], actif: k === etape, x: variables(hist.slice(0, k), c) })}
          {h.rep && <div class="bulle bulle--ami"><span class="bulle__avatar" aria-hidden="true">🙂</span><div class="bulle__corps"><p>{h.rep}</p></div></div>}
        </>)}
      </div>

      {v.disponible && <div class="etape-commandes" style="margin-top:10px">
        {ici && v.lecture ? <button class="bouton bouton--contour" onClick={pauseVoix}><Icone nom="pause" taille={20} /> Pause</button>
          : ici && !v.termine ? <button class="bouton bouton--contour" onClick={reprendreVoix}><Icone nom="lecture" taille={20} /> Reprendre</button>
          : <button class={'bouton ' + (lu ? 'bouton--contour' : 'bouton--or')} onClick={() => lireAVoixHaute(vid, blocsDe(cour, x))}><Icone nom={lu ? 'rejouer' : 'lecture'} taille={20} /> {lu ? 'Réécouter' : 'Écouter'}</button>}
      </div>}

      {cour.choix.length > 0 && (lu
        ? <div class="conv__choix" role="group" aria-label="Ta réponse"><p class="conv__a-toi"><Icone nom="info" taille={18} /> À toi de répondre : touche ta réponse</p>{cour.choix.map((ch) => <button class="bouton bouton--plein" onClick={() => repondre(ch)}>{ch.texte}</button>)}</div>
        : <p class="ligne__desc" style="text-align:center;margin-top:8px">{v.disponible && !v.muet ? (etape === 0 && !ici ? 'Touche « Écouter » pour commencer.' : 'Les réponses apparaîtront quand la voix aura fini.') : 'Lis le message ; les réponses apparaissent dans un instant.'}</p>)}

      {cour.fin === 'priere' && lu && <>
        {p.decision
          ? <p class="carte bloc" style="text-align:center;margin-top:12px"><Icone nom="verifie" /> Tu as noté le {new Date(p.decision).toLocaleDateString('fr-FR')} que tu as donné ta vie à Jésus. Bienvenue dans la famille de Dieu !</p>
          : <button class="bouton bouton--or" style="width:100%;margin-top:12px" onClick={() => { noterDecision(c.id); notifier('Bienvenue dans la famille de Dieu !'); }}><Icone nom="coeur" taille={20} /> J'ai prié pour recevoir le Seigneur Jésus</button>}
        <section class="carte bloc article" style="margin-top:12px">
          <h3>Et maintenant ?</h3>
          {c.apres.map((t) => <p>{t}</p>)}
          <a class="bouton bouton--plein" href="#/grandir/nouveau-converti" style="width:100%">Commencer le parcours « Nouveau converti »</a>
        </section>
      </>}
      {cour.fin === 'pas-encore' && lu && <a class="bouton bouton--contour" href="#/grandir/decouvrir-jesus" style="width:100%;margin-top:10px">Découvrir Jésus (10 leçons)</a>}
      {etape > 0 && <button class="lien" style="display:block;margin:16px auto 0" onClick={recommencer}>Recommencer la conversation</button>}
      {cour.fin && <p class="source-mention">{c.source}</p>}
    </div>
  );
}

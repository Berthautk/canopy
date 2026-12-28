import { FinEvangile } from '../../composants/DonnerSaVie.jsx';
import { useState, useEffect, useRef } from 'preact/hooks';
import { Icone } from '../../composants/Icone.jsx';
import { CarteVerset } from '../../composants/Verset.jsx';
import { useVoixActive } from '../../composants/Ecouter.jsx';
import { CONVERSATIONS } from '../../donnees/contenu.js';
import { voix, lireAVoixHaute, pauseVoix, reprendreVoix, arreterVoix } from '../../audio/voix.js';
import { concentre } from '../../composants/Navigation.jsx';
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

// Conversation : une question à la fois. La personne touche sa réponse, et la suite s'affiche. « Écouter » est discret ; la page ne tourne jamais toute seule.
export function Conversation({ id }) {
  const c = CONVERSATIONS.find((x) => x.id === id), v = useSignal(voix);
  const [hist, setHist] = useState([{ n: 'debut' }]), suivre = useRef(false);     // [{ n: noeud, rep: réponse choisie }]
  const etape = hist.length - 1, cour = c?.noeuds[hist[etape].n], vid = (n) => `${id}-${n}`, va = useVoixActive(vid(etape));
  const ici = v.id === vid(etape), joue = ici && v.lecture, ecoute = ici && v.termine;
  useEffect(() => { if (cour?.fin) compter('conversation-fin', id + ':' + cour.fin); }, [etape]);
  useEffect(() => () => arreterVoix(), []);
  useEffect(() => { concentre.valeur++; return () => { concentre.valeur--; }; }, []);
  if (!c) return <div class="page"><p class="ligne__desc">Contenu introuvable.</p></div>;
  const x = variables(hist, c), seul = cour.choix.length === 1;
  const montrer = (h, lire) => { arreterVoix(); setHist(h); scrollTo(0, 0); if (lire && suivre.current && v.disponible) lireAVoixHaute(vid(h.length - 1), blocsDe(c.noeuds[h[h.length - 1].n], variables(h, c))); };
  const repondre = (ch) => montrer([...hist.slice(0, -1), { ...hist[etape], rep: ch.texte }, { n: ch.aller }], true);
  const ecouter = () => { if (joue) { suivre.current = false; pauseVoix(); } else { suivre.current = true; if (ici && !v.termine) reprendreVoix(); else lireAVoixHaute(vid(etape), blocsDe(cour, x)); } };
  return (
    <div class="page mq prs">
      {etape === 0 && <img class="prs__image" src={c.image} alt="" />}
      <section class="prs__parole" key={etape}>
        {elements(cour, x).map((e, k) => e.reference ? <div {...va(k)}><CarteVerset reference={e.reference} /></div>
          : <p {...va(k)} class={e.question ? 'prs__question' : cour.fin === 'priere' && k === 0 ? 'conv__priere' : 'prs__texte'}>{e.texte}</p>)}
      </section>
      {!seul && cour.choix.length > 0 && <div class="prs__choix" role="group" aria-label="Ta réponse">{cour.choix.map((ch) => <button type="button" onClick={() => repondre(ch)}>{ch.texte}<Icone nom="chevron" taille={20} /></button>)}</div>}
      {etape === 0 && <p class="prs__conseil"><Icone nom="info" taille={18} /><span>{c.conseil} Durée : {c.duree_estimee}.</span></p>}
      {cour.fin === 'priere' && <FinEvangile source={c.id} depart="non" />}
      {cour.fin === 'pas-encore' && <><FinEvangile source={c.id} /><a class="bouton bouton--contour" href="#/grandir/decouvrir-jesus/1" style="width:100%;margin-top:10px">Mieux connaître Dieu et Jésus</a></>}
      {etape > 0 && <button class="lien" style="display:block;margin:16px auto 0" onClick={() => montrer([{ n: 'debut' }])}>Recommencer la conversation</button>}
      {cour.fin && <p class="source-mention">{c.source}</p>}
      {(etape > 0 || v.disponible || seul) && <div class="pas-bas prs__bas">
        {etape > 0 && <button class="pas-bas__second pas-bas__second--carre" onClick={() => montrer([...hist.slice(0, -2), { n: hist[etape - 1].n }])} aria-label="Question précédente"><Icone nom="precedent" taille={24} /></button>}
        {v.disponible && <button class={'pas-bas__second' + (seul ? ' pas-bas__second--carre' : '')} onClick={ecouter} aria-label={joue ? 'Pause' : ecoute ? 'Réécouter' : 'Écouter'}><Icone nom={joue ? 'pause' : ecoute ? 'rejouer' : 'son'} taille={22} />{!seul && (joue ? ' Pause' : ecoute ? ' Réécouter' : ' Écouter')}</button>}
        {seul && <button class={'pas-bas__suite' + (ecoute ? ' halo' : '')} onClick={() => repondre(cour.choix[0])}>{cour.choix[0].texte.length > 22 ? 'Suivant' : cour.choix[0].texte} <Icone nom="chevron" taille={20} /></button>}
      </div>}
    </div>
  );
}

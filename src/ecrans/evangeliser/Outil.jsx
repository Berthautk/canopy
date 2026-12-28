import { Icone } from '../../composants/Icone.jsx';
import { CarteVerset } from '../../composants/Verset.jsx';
import { useVoixActive } from '../../composants/Ecouter.jsx';
import { OUTILS } from '../../donnees/contenu.js';
import { parcours, noterDecision } from '../../donnees/priere.js';
import { useSignal } from '../../outils/signal.js';
import { useState, useEffect, useRef } from 'preact/hooks';
import { voix, arreterVoix, lireAVoixHaute, pauseVoix, reprendreVoix } from '../../audio/voix.js';
import { notifier } from '../../composants/Notification.jsx';
import { partager } from '../../outils/partage.js';
import { Presentation } from '../../composants/Presentation.jsx';
import { LienVideo } from '../../composants/LienVideo.jsx';
import { concentre } from '../../composants/Navigation.jsx';
import { compter } from '../../donnees/mesure.js';
import { FinEvangile } from '../../composants/DonnerSaVie.jsx';

// Une présentation (Le pont, Les 4 symboles…) : un écran à la fois, un seul gros bouton, « Suivant ». « Écouter » est plus discret.
// La page ne tourne jamais toute seule ; si la personne a lancé l'écoute, l'écran suivant se lit après son appui sur « Suivant ».
export function Outil({ id }) {
  const o = OUTILS.find((x) => x.id === id), p = useSignal(parcours), v = useSignal(voix);
  const [diapo, setDiapo] = useState(false), [fait, setFait] = useState(false);
  const [ordre, setOrdre] = useState(o?.ordres ? Object.keys(o.ordres)[0] : null), [k, setK] = useState(0), suivre = useRef(false);
  const liste = o ? (ordre ? o.ordres[ordre].map((x) => o.etapes[x]) : o.etapes) : [], nb = liste.length, priere = k === nb, e = liste[k];
  const titreDe = (x) => x.titre.replace(/^\d+\.\s*/, '');
  const blocsDe = (n) => n === nb ? [{ texte: 'Prions ensemble. Répète après moi, du fond de ton cœur.' }, { texte: o.priere }]
    : [{ texte: titreDe(liste[n]) + '.' }, ...liste[n].texte.map((t) => ({ texte: t })), ...liste[n].versets.map((r) => ({ reference: r }))];
  const vid = (n) => `${id}-${ordre || ''}-e${n}`, va = useVoixActive(vid(k)), ici = v.id === vid(k), joue = ici && v.lecture, ecoute = ici && v.termine;
  useEffect(() => () => arreterVoix(), []);
  useEffect(() => { concentre.valeur++; return () => { concentre.valeur--; }; }, []);
  if (!o) return <div class="page"><p class="ligne__desc">Contenu introuvable.</p></div>;
  const seLit = v.disponible && !(priere && !o.decision);
  const ecouter = () => { if (joue) { suivre.current = false; pauseVoix(); } else { suivre.current = true; if (ici && !v.termine) reprendreVoix(); else lireAVoixHaute(vid(k), blocsDe(k)); } };
  const aller = (n) => { arreterVoix(); setK(n); scrollTo(0, 0); if (n > k && suivre.current && v.disponible && !(n === nb && !o.decision)) lireAVoixHaute(vid(n), blocsDe(n)); };
  return (
    <div class="page mq prs">
      <div class="prs__barre" role="progressbar" aria-valuemin={1} aria-valuemax={nb + 1} aria-valuenow={k + 1} aria-label="Avancement"><i style={{ width: ((k + 1) / (nb + 1)) * 100 + '%' }} /></div>
      {k === 0 && o.ordres && <div class="segments segments--texte" role="group" aria-label="Commencer par" style="margin-bottom:12px">
        {Object.keys(o.ordres).map((x) => <button aria-pressed={ordre === x} onClick={() => { arreterVoix(); setOrdre(x); setK(0); }}>{x}</button>)}</div>}
      {!priere && <section key={vid(k)}>
        <img class="prs__image" src={e.image} alt="" />
        <h2 class="prs__titre" {...va(0)}>{titreDe(e)}</h2>
        {e.texte.map((t, i) => <p class="prs__texte" {...va(i + 1)}>{t}</p>)}
        {e.versets.map((r, i) => <div {...va(1 + e.texte.length + i)}><CarteVerset reference={r} /></div>)}
        {k === 0 && <p class="prs__conseil"><Icone nom="info" taille={18} /><span>{o.conseil}</span></p>}
      </section>}
      {priere && !o.decision && <FinEvangile source={o.id} />}
      {priere && o.decision && <>
        <section class="carte bloc priere-modele"><h3 {...va(0)}>Prions ensemble</h3><p class="ligne__desc">Répète après moi, du fond de ton cœur.</p><p {...va(1)}><em>{o.priere}</em></p></section>
        <BoutonDecision o={o} p={p} fait={fait} setFait={setFait} style="width:100%;margin-top:12px" classe="bouton bouton--or" />
        <section class="carte bloc article" style="margin-top:12px">
          <h3>Et maintenant ?</h3>
          {o.apres.map((t) => <p>{t}</p>)}
          <a class="bouton bouton--contour" href="#/grandir/enseignement/affermissement-1-le-salut" style="width:100%">Grandir : « Le condamné qui repart libre »</a>
          <a class="bouton bouton--contour" href="#/grandir/nouveau-converti" style="width:100%;margin-top:8px">Commencer le parcours « Nouveau converti »</a>
        </section>
      </>}
      {priere && <>{o.video && <LienVideo url={o.video} auteur={o.video_auteur} />}{o.source && <p class="source-mention">{o.source}</p>}</>}
      {(k === 0 || priere) && <div class="prs__outils">
        <button type="button" onClick={() => { arreterVoix(); setDiapo(true); }}><Icone nom="agrandir" taille={18} /> Plein écran</button>
        <button type="button" onClick={() => partager({ titre: o.titre, texte: o.resume, chemin: 'evangeliser/outil/' + o.id })}><Icone nom="partager" taille={18} /> Partager</button>
      </div>}
      <div class="pas-bas prs__bas">
        {k > 0 && <button class="pas-bas__second pas-bas__second--carre" onClick={() => aller(k - 1)} aria-label="Écran précédent"><Icone nom="precedent" taille={24} /></button>}
        {seLit && <button class={'pas-bas__second' + (k > 0 && !priere ? ' pas-bas__second--carre' : '')} onClick={ecouter} aria-label={joue ? 'Pause' : ecoute ? 'Réécouter' : 'Écouter'}><Icone nom={joue ? 'pause' : ecoute ? 'rejouer' : 'son'} taille={22} />{!(k > 0 && !priere) && (joue ? ' Pause' : ecoute ? ' Réécouter' : ' Écouter')}</button>}
        {!priere && <button class={'pas-bas__suite' + (ecoute ? ' halo' : '')} onClick={() => aller(k + 1)}>Suivant <Icone nom="chevron" taille={20} /></button>}
      </div>
      {diapo && <Presentation id={o.id} titre={o.titre} fermer={() => setDiapo(false)}
        diapos={[...liste.map((x) => ({ image: x.image, titre: x.titre, blocs: [{ texte: titreDe(x) + '.' }, ...x.texte.map((t) => ({ texte: t })), ...x.versets.map((r) => ({ reference: r }))] })),
          ...(o.decision ? [{ image: liste[nb - 1].image, titre: 'Prière', blocs: blocsDe(nb) }] : [])]}
        finale={o.decision ? <BoutonDecision o={o} p={p} fait={fait} setFait={setFait} style="width:100%;margin:8px 0" classe="bouton bouton--or" />
          : <button class="bouton bouton--or" style="width:100%;margin:8px 0" onClick={() => { setDiapo(false); setK(nb); setTimeout(() => document.getElementById('donner-sa-vie')?.scrollIntoView({ behavior: 'smooth' }), 150); }}><Icone nom="coeur" taille={20} /> Et toi, as-tu donné ta vie à Jésus ?</button>} />}
    </div>
  );
}

// « J'ai prié… » : décision pour Jésus (par défaut) ou autre engagement défini par le contenu (ex. revenir à Jésus).
function BoutonDecision({ o, p, fait, setFait, style, classe }) {
  const d = o.decision;
  if (!d) return p.decision
    ? <p class="carte bloc" style="text-align:center"><Icone nom="verifie" /> Tu as noté le {new Date(p.decision).toLocaleDateString('fr-FR')} que tu as donné ta vie à Jésus. Bienvenue dans la famille de Dieu !</p>
    : <button class={classe} style={style} onClick={() => { noterDecision(o.id); notifier('Bienvenue dans la famille de Dieu !'); }}><Icone nom="coeur" taille={20} /> J'ai prié pour recevoir le Seigneur Jésus</button>;
  return fait
    ? <p class="carte bloc" style="text-align:center"><Icone nom="verifie" /> {d.message}</p>
    : <button class={classe} style={style} onClick={() => { compter(d.evenement, o.id); setFait(true); notifier(d.message); }}><Icone nom="coeur" taille={20} /> {d.bouton}</button>;
}

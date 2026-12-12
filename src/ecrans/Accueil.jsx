import { useEffect, useState } from 'preact/hooks';
import { activites, enCours, fidelite, detailFidelite } from '../donnees/activites.js';
import { LigneReprise } from './Fidelite.jsx';
import { lienDisciple, actualiserDisciple } from '../donnees/suivi.js';
import { rendezVousAVenir, quand, telechargerAgenda, rappelerSiProche, rappelsPossibles, rappelsEtat, autoriserRappels } from '../donnees/rendezVous.js';
import { Icone } from '../composants/Icone.jsx';
import { usePassage, cheminMontrer } from '../composants/Verset.jsx';
import { Carrousel, Diapo } from '../composants/Carrousel.jsx';
import { BandeauTelephone } from '../composants/BandeauTelephone.jsx';
import { prochainParcours } from './grandir/NouveauConverti.jsx';
import { CartePlanJour } from './bible/Plan.jsx';
import { versetDuJour, veilleDuMoment, enseignementDuJour, meditationDuJour, ENSEIGNEMENTS, CYCLE_VEILLES, NIVEAUX, suiteDuNiveau, lienDe } from '../donnees/contenu.js';
import { jourDuCycle } from '../donnees/veilles.js';
import { themeDeLaSemaine } from '../donnees/nuit.js';
import { pourLaSemaine } from '../donnees/suggestions.js';
import { orizon, jourCourant } from '../donnees/orizon.js';
import { parcours } from '../donnees/priere.js';
import { lectures } from '../donnees/lectures.js';
import { plan } from '../bible/plans.js';
import { profil } from '../donnees/profil.js';
import { rythme, temps, chargerRythme, bilan, ACTIVITES } from '../donnees/rythme.js';
import { derniereEcoute, jouer, formatTemps, lecteur } from '../audio/lecteur.js';
import { useSignal } from '../outils/signal.js';
import { ecrireReference } from '../bible/references.js';
import { chercherBesoin } from '../donnees/chercherBesoin.js';
import { BESOINS, besoinDeLaSemaine, prieresDu } from '../donnees/besoins.js';

// Quatre grandes portes, une par pilier de Yeshaya : prier, lire la Parole, être enseigné, évangéliser.
const TUILES = [
  ['#/priere', 'prier-femme-bible-matin', 'Prier', () => { const v = veilleDuMoment(); return v ? `${v.titre} · ${v.heures}` : 'Veilles, prières et combat spirituel'; }],
  ['#/bible', 'bible-ouverte-table', 'Lire la Bible', 'Lire, écouter, méditer, même sans internet'],
  ['#/grandir', 'grandir-groupe-manguier', 'Les enseignements', 'Pour t\'affermir, niveau après niveau'],
  ['#/evangeliser', 'partager-conversation-boutique', 'Accompagner', 'Suivre un nouveau converti, parler de Jésus avec amour'],
];

// « Comment vas-tu aujourd'hui ? » : un toucher, et la Parole répond tout de suite, avec une prière qui va avec.
// [id, mot, icône, verset, route, libellé du bouton]
const HUMEURS = [
  ['inquiet', 'Inquiet', 'lune', 'Philippiens 4:6-7', 'priere/theme/priere-angoisse', 'Prier contre l\'angoisse'],
  ['malade', 'Malade', 'croix', 'Ésaïe 53:5', 'priere/theme/priere-malades', 'Prier pour la guérison'],
  ['decourage', 'Découragé', 'flamme', 'Ésaïe 40:31', 'priere/theme/priere-foi-et-confiance', 'Prier pour la foi'],
  ['seul', 'Seul', 'groupe', 'Deutéronome 31:8', 'priere/theme/priere-connaitre-jesus', 'Prier pour connaître Jésus'],
  ['faute', 'Coupable', 'coeur', '1 Jean 1:9', 'priere/theme/priere-moment-de-repentance', 'Prier dans la repentance'],
  ['merci', 'Heureux', 'soleil', 'Psaume 103:1-2', 'priere/maintenant', 'Louer Dieu maintenant'],
];

function ReponseHumeur({ h }) {
  const etat = usePassage(h[3]);
  return (
    <div class="humeur__reponse" role="status">
      <p class="humeur__verset">{etat.texte ? '« ' + court(etat.texte, 260) + ' »' : etat.erreur ? '' : '…'}</p>
      <p class="humeur__ref">{h[3]}</p>
      <div class="humeur__actions">
        <a class="bouton bouton--or bouton--petit" href={'#/' + h[4]}>{h[5]}</a>
        {etat.ref && <a class="bouton bouton--clair bouton--petit" href={'#/' + cheminMontrer(etat.ref)}>Lire le passage</a>}
      </div>
    </div>
  );
}

// Le premier verset du sujet trouvé, pour donner tout de suite une parole.
function VersetTrouve({ sujet }) {
  const etat = usePassage(sujet.versets?.[0]);
  return (
    <a class="humeur__trouve humeur__trouve--verset" href={'#/bible/sujets/' + sujet.id}>
      <span class="humeur__type">Versets · {sujet.titre}</span>
      {etat.texte && <span class="humeur__verset">« {court(etat.texte, 200)} »</span>}
      {etat.ref && <span class="humeur__ref">{ecrireReference(etat.ref)}</span>}
      <span class="humeur__voir">Voir tous les versets <Icone nom="chevron" taille={16} /></span>
    </a>
  );
}

function Autre() {
  const [texte, setTexte] = useState(() => sessionStorage.getItem('yeshaya:humeur-autre') || '');
  const [res, setRes] = useState({ pour: null, trouve: null });
  useEffect(() => {
    sessionStorage.setItem('yeshaya:humeur-autre', texte);
    const t = setTimeout(() => setRes({ pour: texte, trouve: texte.trim().length >= 3 ? chercherBesoin(texte) : null }), 250);
    return () => clearTimeout(t);
  }, [texte]);
  const assez = texte.trim().length >= 3, pret = res.pour === texte, trouve = res.trouve;
  return (
    <div class="humeur__reponse humeur__autre">
      <label class="humeur__label" for="humeur-texte">Dis-le avec tes mots</label>
      <textarea id="humeur-texte" class="humeur__champ" rows={2} value={texte} onInput={(e) => setTexte(e.currentTarget.value)}
        placeholder="Par exemple : j'ai peur pour mon examen, mon mari est malade…" />
      {assez && trouve && <div class="humeur__resultats" aria-live="polite">
        {trouve.versets && <VersetTrouve key={trouve.versets.objet.id} sujet={trouve.versets.objet} />}
        {trouve.prieres.map((x) => (
          <a class="humeur__trouve" href={x.lien}><span class="humeur__type">{x.type === 'besoin' ? 'Prières' : 'Prière'}</span>
            <span class="humeur__nom">{x.objet.nom_court ? x.objet.titre : x.objet.titre}</span><Icone nom="chevron" taille={16} /></a>))}
        {trouve.enseignements.map((x) => (
          <a class="humeur__trouve" href={x.lien}><span class="humeur__type">Enseignement</span>
            <span class="humeur__nom">{x.objet.titre}</span><Icone nom="chevron" taille={16} /></a>))}
      </div>}
      {assez && pret && !trouve && <p class="humeur__rien">Je n'ai pas trouvé de contenu avec ces mots. Essaie un autre mot, ou prie avec la prière sur mesure.</p>}
      {assez && <a class="bouton bouton--or bouton--petit" href={'#/priere/chercher?q=' + encodeURIComponent(texte.trim())}>Prier pour ce que j'ai écrit</a>}
    </div>
  );
}

function CommentVasTu() {
  const [choix, setChoix] = useState(null);
  const prenom = useSignal(profil).prenom;
  const h = HUMEURS.find((x) => x[0] === choix);
  const basculer = (id) => setChoix(choix === id ? null : id);
  return (
    <section class="humeur" aria-label="Comment vas-tu aujourd'hui ?">
      <h2 class="humeur__titre">Comment vas-tu aujourd'hui{prenom ? ', ' + prenom : ''} ?</h2>
      <p class="humeur__sous">Dis-le à Dieu. Voici une parole et une prière pour ce que tu vis.</p>
      <div class="humeur__grille">
        {HUMEURS.map(([id, mot, icone]) => (
          <button class={'humeur__tuile' + (choix === id ? ' humeur__tuile--active' : '')} aria-pressed={choix === id} onClick={() => basculer(id)}>
            <Icone nom={icone} taille={22} /><span>{mot}</span>
          </button>))}
        <button class={'humeur__tuile humeur__tuile--autre' + (choix === 'autre' ? ' humeur__tuile--active' : '')} aria-pressed={choix === 'autre'} onClick={() => basculer('autre')}>
          <Icone nom="note" taille={22} /><span>Autre chose…</span>
        </button>
      </div>
      {h && <ReponseHumeur key={h[0]} h={h} />}
      {choix === 'autre' && <Autre />}
    </section>
  );
}

const court = (s, n) => (s && s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s || '');

const IMAGE_PRIERE = { 1: '/assets/priere/priere-en-famille.webp', 2: '/assets/priere/mains-levees.webp', 3: '/assets/priere/priere-pour-eglise.webp', 4: '/assets/priere/priere-pour-la-nation.webp', 5: '/assets/priere/priere-pour-le-monde.webp', 6: '/assets/priere/priere-pour-un-malade.webp', 7: '/assets/priere/mains-levees.webp' };
const IMAGE_SEMAINE = { 1: '/assets/photos/prier-famille-repas.webp', 2: '/assets/photos/fardeau-factures.webp', 3: '/assets/photos/plus-famille-eglise.webp', 4: '/assets/photos/partager-marche-village.webp', 5: '/assets/photos/partager-conversation-boutique.webp', 6: '/assets/photos/fardeau-enfant-malade.webp', 7: '/assets/photos/prier-colline-soleil.webp' };

// « Aujourd'hui » : une seule grande action (prier maintenant), puis quatre portes vers ce qui change chaque jour.
function Aujourdhui() {
  const etat = usePassage(versetDuJour());
  const pl = useSignal(plan);
  const ens = enseignementDuJour(new Date()), med = meditationDuJour(new Date()), v = veilleDuMoment();
  const j = v ? CYCLE_VEILLES.find((x) => x.numero === jourDuCycle()) : null;
  const hero = v
    ? { lien: '#/priere/veille/' + v.id.replace('veille-', ''), image: v.image, titre: 'Prier maintenant', sous: v.titre + ' · ' + v.heures, bouton: 'Commencer' }
    : etat.ref ? { lien: '#/' + cheminMontrer(etat.ref), image: '/assets/photos/banniere-accueil.webp', titre: 'Verset du jour', sous: etat.texte ? '« ' + court(etat.texte, 90) + ' »' : ecrireReference(etat.ref), bouton: 'Lire' } : null;
  const portes = [
    etat.ref && ['#/' + cheminMontrer(etat.ref), '/assets/photos/banniere-accueil.webp', 'Verset', 'Du jour · ' + ecrireReference(etat.ref)],
    ens && ['#/grandir/enseignement/' + ens.id, ens.image, 'Enseignement', 'Du jour · ' + ens.lecture_minutes + ' min'],
    med && ['#/bible/meditation', '/assets/photos/bible-ouverte-table.webp', 'Méditation', 'Du jour · ' + med.reference],
    ['#/bible/plan', '/assets/photos/prier-femme-bible-matin.webp', 'Plan de lecture', pl ? 'Continuer mon plan' : 'Lire la Bible en un an'],
  ].filter(Boolean);
  return (
    <>
      {hero && (
        <a class="hero" href={hero.lien}>
          <img src={hero.image} alt="" loading="eager" />
          <span class="hero__texte">
            <b>{hero.titre}</b>
            <span class="hero__sous">{hero.sous}</span>
            {j && <span class="hero__jour">Aujourd'hui : {j.priere}</span>}
            <span class="hero__bouton">{hero.bouton} <Icone nom="chevron" taille={18} /></span>
          </span>
        </a>)}
      <h2 class="titre-section sous-rubrique">Aujourd'hui</h2>
      <div class="portes">
        {portes.map(([lien, image, titre, desc]) => (
          <a class="porte" href={lien}>
            <img src={image} alt="" loading="lazy" />
            <span class="porte__texte"><b>{titre}</b><small>{desc}</small></span>
          </a>))}
      </div>
    </>
  );
}

// Deux chiffres simples, calculés sur ce téléphone : ce que j'ai terminé, ce que j'ai commencé.
function MesChiffres() {
  const v = useSignal(activites), f = fidelite(v), d = detailFidelite(v);
  if (!f.commencees) return null;
  return (
    <a class="chiffres" href="#/fidelite" aria-label="Ma fidélité" style="flex-wrap:wrap">
      <span class="chiffre"><b>{f.finies}</b><small>activité{f.finies > 1 ? 's' : ''} terminée{f.finies > 1 ? 's' : ''}</small></span>
      <span class="chiffre"><b>{f.commencees}</b><small>activité{f.commencees > 1 ? 's' : ''} commencée{f.commencees > 1 ? 's' : ''}</small></span>
      <small style="flex:1 1 100%;text-align:center;margin-top:6px;color:var(--texte)">Ces 30 derniers jours : {d.map(([nom, fini, tot]) => `${nom} ${fini}/${tot}`).join(' · ')}</small>
    </a>
  );
}

// Un enseignement par niveau (Fondations, Maturité 1 à 5), qui change chaque jour et défile toutes les 6 secondes.
function BanniereNiveaux() {
  const jour = Math.floor(Date.now() / 864e5), par = Object.fromEntries(ENSEIGNEMENTS.map((e) => [e.id, e]));
  const diapos = NIVEAUX.map((n, k) => {
    const liste = (n.enseignements || []).map((id) => par[id]).filter((e) => e && e.image);
    if (!liste.length) return null;
    const e = liste[(jour + k * 7) % liste.length];
    return <Diapo lien={'#/grandir/enseignement/' + e.id} image={e.image} etiquette={n.nom} titre={e.titre} texte={e.lecture_minutes ? e.lecture_minutes + ' min de lecture' : ''} />;
  }).filter(Boolean);
  if (diapos.length < 2) return null;
  return <Carrousel diapos={diapos} delai={6000} etiquette="Enseignements du jour" />;
}

// Un moyen simple de joindre l'équipe : un message WhatsApp.
const LIEN_WHATSAPP = 'https://wa.me/message/MLZROIFZLESLK1';
function EcrisNous() {
  return (
    <a class="ecris-nous" href={LIEN_WHATSAPP} target="_blank" rel="noopener noreferrer">
      <Icone nom="partager" taille={22} />
      <span><b>Une question ? Un problème ?</b><small>Écris-nous sur WhatsApp</small></span>
      <Icone nom="chevron" taille={20} />
    </a>
  );
}

// Le thème de la semaine : chaque semaine, un autre thème (la famille, le travail, l'Église, le pays…).
// En dessous de la bannière : des enseignements surtout, une ou deux prières, qui changent d'une semaine à l'autre.
function ThemeDeLaSemaine() {
  if (!CYCLE_VEILLES.length) return null;
  const jour = themeDeLaSemaine(CYCLE_VEILLES), { enseignements, prieres } = pourLaSemaine(jour);
  const titresEns = new Set(enseignements.map((e) => e.titre.toLowerCase()));
  const prieresSeules = prieres.filter((p) => !titresEns.has(p.titre.toLowerCase()));
  const mot = (jour.mots || [jour.court])[0];
  // Un rail qui se fait glisser du doigt : léger sur l'accueil (une seule ligne de petites cartes), sans défilement automatique.
  return (
    <section class="semaine" aria-label={'Cette semaine : ' + jour.theme}>
      <div class="semaine__tete">
        <div><span class="pastille pastille--or pastille--mini">Cette semaine</span><h2>{jour.theme}</h2></div>
        <a class="lien" href={'#/priere/chercher?q=' + encodeURIComponent(mot)}>Prier</a>
      </div>
      <div class="semaine__rail">
        {enseignements.map((e) => (
          <a class="semaine__carte" href={'#/grandir/enseignement/' + e.id}>
            <img src={e.image} alt="" loading="lazy" />
            <b>{e.titre}</b><small>Enseignement · {e.lecture_minutes} min</small>
          </a>))}
        {prieresSeules.map((p) => (
          <a class="semaine__carte semaine__carte--priere" href={p.lien}>
            <img src={p.image || IMAGE_SEMAINE[jour.numero] || '/assets/priere/priere-en-groupe.webp'} alt="" loading="lazy" />
            <b>{p.titre}</b><small>Prière</small>
          </a>))}
        <a class="semaine__carte semaine__carte--priere" href={'#/priere/chercher?q=' + encodeURIComponent(mot)}>
          <img src={IMAGE_PRIERE[jour.numero] || '/assets/priere/mains-levees.webp'} alt="" loading="lazy" />
          <b>Prier pour {jour.court}</b><small>Un sujet à la fois</small>
        </a>
      </div>
    </section>
  );
}

// Une seule carte : la meilleure prochaine étape pour cette personne, choisie selon ce qu'elle a déjà commencé.
// « Mon chemin » : chaque jour, trois pas d'environ 10 minutes (un verset, une prière, une leçon), selon mon niveau.
// Tout reste sur ce téléphone : le niveau choisi dans Enseignements et les pas cochés aujourd'hui.
const CLE_CHEMIN = 'yeshaya:chemin';
const aujourdhui = () => new Date().toISOString().slice(0, 10);
const lireChemin = () => { try { const c = JSON.parse(localStorage.getItem(CLE_CHEMIN) || '{}'); return c.date === aujourdhui() ? c.faits || [] : []; } catch { return []; } };
const estFaitNiveau = (x, lus, p) => (x.type === 'nc' ? (p.faits || []).includes(x.n) : x.type === 'dj' ? (p.dj || []).includes(x.n) : x.type === 'orizon' ? false : lus.includes(x.id));

function MonChemin() {
  const etat = usePassage(versetDuJour());
  const { lus } = useSignal(lectures), p = useSignal(parcours);
  const [faits, setFaits] = useState(lireChemin);
  let niv = 'fondations'; try { niv = localStorage.getItem('yeshaya:niveau-grandir') || 'fondations'; } catch {}
  const N = NIVEAUX.find((x) => x.id === niv) || NIVEAUX[0];
  const suite = suiteDuNiveau(N), fait = suite.filter((x) => estFaitNiveau(x, lus, p)).length;
  const lecon = suite.find((x) => !estFaitNiveau(x, lus, p));
  const priere = prieresDu(BESOINS[new Date().getDay() % BESOINS.length])[0] || prieresDu(besoinDeLaSemaine())[0];
  const cocher = (id) => { const f = faits.includes(id) ? faits : [...faits, id]; setFaits(f); try { localStorage.setItem(CLE_CHEMIN, JSON.stringify({ date: aujourdhui(), faits: f })); } catch {} };
  const pas = [
    etat.ref && ['verset', '#/' + cheminMontrer(etat.ref), 'bible', 'Lire le verset du jour', ecrireReference(etat.ref)],
    priere && ['priere', '#/priere/theme/' + priere.id, 'priere', 'Prier', priere.nom_court || priere.titre],
    lecon && ['lecon', lienDe(lecon), 'ampoule', 'Ma leçon', lecon.titre],
  ].filter(Boolean);
  const nb = pas.filter(([id]) => faits.includes(id)).length;
  return (
    <section class="mon-chemin" aria-label="Mon chemin">
      <div class="mon-chemin__tete">
        <span class="pastille pastille--or pastille--mini">Mon chemin · {N.nom}</span>
        <h2 class="mon-chemin__titre">{nb === pas.length && pas.length ? 'Bravo, ton chemin du jour est fait' : '10 minutes avec Dieu aujourd\'hui'}</h2>
        <p class="mon-chemin__sous">{nb} sur {pas.length} aujourd'hui · {fait} sur {suite.length} leçons du niveau</p>
      </div>
      <ol class="mon-chemin__pas">
        {pas.map(([id, lien, icone, titre, desc]) => (
          <li><a class={'mon-chemin__lien' + (faits.includes(id) ? ' mon-chemin__lien--fait' : '')} href={lien} onClick={() => cocher(id)}>
            <span class="mon-chemin__coche"><Icone nom={faits.includes(id) ? 'verifie' : icone} taille={18} /></span>
            <span class="mon-chemin__texte"><b>{titre}</b><small>{desc}</small></span>
            <Icone nom="chevron" taille={18} />
          </a></li>))}
      </ol>
      <a class="lien mon-chemin__niveau" href="#/grandir/enseignements">Changer de niveau</a>
    </section>
  );
}

function ProchaineEtape({ reprendre }) {
  const p = useSignal(parcours), o = useSignal(orizon), pl = useSignal(plan), { lus, dernier } = useSignal(lectures);
  const carte = (lien, image, tag, titre, desc) => (
    <a class="carte ligne carte-parcours prochaine-etape" href={lien}>
      {image && <img src={image} alt="" loading="lazy" />}
      <span class="ligne__corps"><span class="pastille pastille--or pastille--mini">{tag}</span>
        <span class="ligne__titre" style="display:block">{titre}</span>
        <span class="ligne__desc">{desc}</span></span>
      <Icone nom="chevron" taille={20} />
    </a>
  );
  if (reprendre) return (
    <button class="carte ligne carte-parcours prochaine-etape" onClick={() => jouer(reprendre.piste)} style="width:100%;text-align:left">
      <span class="continuer__icone"><Icone nom="lecture" taille={22} /></span>
      <span class="ligne__corps"><span class="pastille pastille--or pastille--mini">Ta prochaine étape</span>
        <span class="ligne__titre" style="display:block">Continuer l'écoute : {reprendre.piste.titre}</span>
        <span class="ligne__desc">{formatTemps(reprendre.position)} sur {formatTemps(reprendre.duree)}</span></span>
      <Icone nom="chevron" taille={20} />
    </button>
  );
  const pc = prochainParcours(p);
  if (pc) return carte(pc.lien, pc.image, 'Ta prochaine étape · ' + pc.tag, pc.titre, pc.desc);
  if (o.faits.length && o.faits.length < 90) return carte('#/orizon/jour/' + jourCourant(), '/assets/temoignage/chaines-brisees.webp', 'Ta prochaine étape', 'Vaincre en 90 jours : jour ' + jourCourant(), 'Ta journée t\'attend. Un thème à la fois.');
  if (pl) return <CartePlanJour style="margin:0" />;
  const reprise = dernier && !lus.includes(dernier) ? ENSEIGNEMENTS.find((e) => e.id === dernier) : null;
  if (reprise) return carte('#/grandir/enseignement/' + reprise.id, reprise.image, 'Ta prochaine étape', 'Reprendre : ' + reprise.titre, 'Là où tu t\'es arrêté.');
  if (!(p.dj || []).length && !p.faits.length && !lus.length) return carte('#/grandir/niveau/fondations', '/assets/jesus/jesus-main-tendue.webp', 'Nouveau ici ?', 'Commence par les Fondations', 'Qui est Dieu, qui est Jésus, comment lui donner ta vie : les enseignements de base, dans l\'ordre.');
  return null;
}

const duree = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')}` : `${Math.round(m)} min`);

// Mes temps avec Dieu : calculé sur ce téléphone seulement, jamais envoyé nulle part.
function MesTemps() {
  useSignal(temps); useSignal(rythme);
  useEffect(() => { if (rythme.valeur === null) chargerRythme(); }, []);
  const b = bilan(7);
  const l = Object.entries(b).map(([k, v]) => ({ k, ...ACTIVITES[k], minutes: v.minutes })).filter((x) => x.minutes >= 1).sort((a, c) => c.minutes - a.minutes);
  const total = l.reduce((s, x) => s + x.minutes, 0);
  if (!total) return null;
  return (
    <>
      <div class="titre-rang">
        <h2 class="titre-section sous-rubrique" style="margin:0">Mes temps avec Dieu</h2>
        <a class="lien" href="#/equilibre">Tout voir</a>
      </div>
      <p class="ligne__desc" style="margin:-6px 4px 10px">Ces 7 derniers jours, {duree(total)} au total. Ce décompte reste sur ton téléphone.</p>
      <div class="stats-perso">
        {l.slice(0, 4).map((x) => (
          <div class="stat-perso">
            <span class="stat-perso__nom"><Icone nom={x.icone} taille={15} /> {x.nom}</span>
            <b>{duree(x.minutes)}</b>
            <span class="stat-perso__part"><i style={{ width: Math.max(4, (x.minutes / total) * 100) + '%' }} /></span>
            <span class="stat-perso__pc">{Math.round((x.minutes / total) * 100)} % de ton temps</span>
          </div>
        ))}
      </div>
    </>
  );
}

const salutation = (prenom) => {
  const h = new Date().getHours(), mot = h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';
  return prenom ? `${mot}, ${prenom}` : mot;
};

// Écran 2 : accueil.
// « Voici où tu étais » : ce qui est commencé et pas fini, avec un mot de bon retour.
function Reprises() {
  const v = useSignal(activites);
  const liste = enCours(v), f = fidelite(v);
  if (!liste.length) return f.commencees > 0 ? <a class="carte reprises reprises--mince" href="#/fidelite">Ma fidélité : {f.finies} terminé{f.finies > 1 ? 's' : ''} sur {f.commencees} commencé{f.commencees > 1 ? 's' : ''} ces 30 jours</a> : null;
  const h = liste.length ? (Date.now() - new Date(liste[0].maj)) / 36e5 : 0;
  const mot = !liste.length ? null : h >= 72 ? 'Bon retour ! Ça fait quelques jours : reprends doucement là où tu t\'étais arrêté.' : h >= 6 ? 'Bon retour ! Continue avec ce que tu avais commencé.' : 'Voici où tu étais.';
  return (
    <section class="carte reprises">
      {liste.length > 0 && <><h2>{mot}</h2>{liste.slice(0, 3).map((a) => <LigneReprise a={a} oubliable />)}</>}
      {f.commencees > 0 && <a class="reprises__fidelite" href="#/fidelite" style="display:block;margin-top:8px;color:inherit;text-decoration:none">
        <small>Ma fidélité : {f.finies} terminé{f.finies > 1 ? 's' : ''} sur {f.commencees} commencé{f.commencees > 1 ? 's' : ''} ces 30 jours</small>
        <div class="fidelite__barre"><i style={{ width: Math.round(f.taux * 100) + '%' }} /></div></a>}
    </section>
  );
}

// Rendez-vous d'accompagnement : visible par le berger et par le disciple, avec rappel.
function RendezVous() {
  const lien = useSignal(lienDisciple);
  const [, force] = useState(0);
  useEffect(() => { actualiserDisciple().then(() => { force((n) => n + 1); rappelerSiProche(); }); }, []);
  const liste = rendezVousAVenir(new Date(), lien).slice(0, 2);
  const [etat, setEtat] = useState(rappelsEtat());
  if (!liste.length) return null;
  return (
    <section class="carte rendez-vous">
      <h2 class="rendez-vous__titre"><Icone nom="calendrier" taille={20} /> {liste.length > 1 ? 'Tes rendez-vous' : 'Ton rendez-vous'}</h2>
      {liste.map((r) => (
        <div class="rendez-vous__ligne">
          <p><b>{r.role === 'berger' ? 'Rencontre avec ' + r.avec : 'Rencontre avec ton berger'}</b><br />{quand(r.rdv)}{r.lieu ? ' · ' + r.lieu : ''}</p>
          <button class="lien" onClick={() => telechargerAgenda(r)}>Ajouter à mon agenda</button>
        </div>
      ))}
      {rappelsPossibles() && etat === 'default' && <button class="bouton bouton--contour rendez-vous__rappel" onClick={async () => { await autoriserRappels(); setEtat(rappelsEtat()); rappelerSiProche(); }}>Me rappeler la veille et le jour même</button>}
    </section>
  );
}

// L'accueil tient en quelques blocs : un mot, une question, une grande action, la suite de ce que j'ai commencé,
// les quatre piliers, puis ce qui change chaque jour et chaque semaine. Les chiffres détaillés sont dans « Ma fidélité » (menu).
export function Accueil() {
  const prenom = useSignal(profil).prenom;
  const derniere = useSignal(derniereEcoute);
  const piste = useSignal(lecteur).piste;
  const reprendre = derniere && derniere.position > 5 && derniere.position < derniere.duree - 5 && piste?.id !== derniere.piste.id ? derniere : null;
  const v = useSignal(activites);
  const aDesReprises = enCours(v).length > 0;
  return (
    <div class="page accueil">
      <header class="accueil__tete">
        <h2>{salutation(prenom)}</h2>
        <p>Que la paix de Dieu soit avec toi aujourd'hui.</p>
      </header>

      <CommentVasTu />

      <MonChemin />

      <Aujourdhui />

      {aDesReprises ? <Reprises /> : <ProchaineEtape reprendre={reprendre} />}

      <RendezVous />

      <h2 class="titre-section sous-rubrique">Que veux-tu faire ?</h2>
      <nav class="tuiles" aria-label="Rubriques">
        {TUILES.map(([lien, photo, titre, desc]) => (
          <a class="tuile" href={lien}>
            <img src={'/assets/photos/' + photo + '.webp'} alt="" loading="lazy" />
            <b>{titre}</b><span>{typeof desc === 'function' ? desc() : desc}</span>
          </a>
        ))}
      </nav>

      <ThemeDeLaSemaine />

      <BandeauTelephone />
    </div>
  );
}

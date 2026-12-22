import { useState, useEffect } from 'preact/hooks';
import { Icone } from '../composants/Icone.jsx';
import { partager, copier } from '../outils/partage.js';
import { notifier } from '../composants/Notification.jsx';
import { Publier } from './admin/Publier.jsx';
import { testerComptage } from '../donnees/mesure.js';
import { Historique } from './admin/Historique.jsx';
import { THEMES, dateLongue } from '../donnees/priereDuJour.js';
import { SECTIONS, JEUX, nomRubrique, nomDe, nomParcours, propre, livreBible, nomMeditation, JOURS_PARCOURS_LISTE, ENSEIGNEMENTS, PRIERES, OUTILS, APPROCHES, EVANGELISATION, DIALOGUES, CONVERSATIONS } from './admin/nomsRapport.js';
import { LECONS } from './accompagner/Formation.jsx';
import { tousLesPas, nomPas } from './accompagner/Accompagner.jsx';

// Espace administrateur : lecture des statistiques anonymes (mot de passe défini dans Cloudflare).
// Tous les noms viennent de admin/nomsRapport.js : ce sont ceux qui s'affichent aujourd'hui dans l'application.
const NOMS_JEUX = Object.entries(JEUX).map(([id, titre]) => ({ id, titre }));
const JOURS_PAUL = THEMES.map((t) => ({ id: 'paul-' + t.jour, titre: dateLongue(t.jour) + ' · ' + t.titre }));
const STRICT = new Set(['priere-du-jour', 'theme-priere']);   // on n'affiche que ce qui existe encore
const AUTRES_PRIE = { mesure: 'Prière sur mesure' };
const nomPrie = (k) => (k.startsWith('pq-') ? 'Pour un proche : un jour prié' : k.startsWith('veille-') ? '(retiré) Veille de prière' : nomDe([...JOURS_PAUL, ...PRIERES], k, AUTRES_PRIE));
const TYPES = [
  ['enseignement', 'Enseignements', [...ENSEIGNEMENTS, ...JOURS_PARCOURS_LISTE]], ['priere-du-jour', 'Prier comme Paul : jours ouverts', JOURS_PAUL],
  ['theme-priere', 'Prière › Évangélisation : fiches de prière ouvertes', PRIERES], ['outil', 'Annoncer l\'Évangile : méthodes ouvertes', OUTILS],
  ['approche', 'Selon sa religion : approches ouvertes', APPROCHES], ['article', 'Évangéliser : articles ouverts', EVANGELISATION], ['dialogue', 'Conversations : dialogues ouverts', DIALOGUES],
  ['version-bible', 'Versions de la Bible choisies', [{ id: 'lsg', titre: 'Louis Segond' }, { id: 'dby', titre: 'Darby' }, { id: 'mar', titre: 'David Martin' }, { id: 'pgr', titre: 'Perret-Gentil et Rilliet' }, { id: 'kjv', titre: 'King James' }]],
  ['plan', 'Bible en un an', [{ id: 'commence-classique', titre: 'Plans commencés : classique' }, { id: 'commence-parallele', titre: 'Plans commencés : Ancien et Nouveau Testament' }, { id: 'commence-thematique', titre: 'Plans commencés : thématique (Yeshaya)' }, { id: 'chapitre-lu', titre: 'Chapitres lus' }, { id: 'jour-termine', titre: 'Jours de lecture terminés' }]],
  ['bible-livre', 'Bible : livres les plus lus (chapitres ouverts)', []],
  ['etape-priere', 'Prière sur mesure : jusqu\'où vont les gens', []], ['etape-nuit', 'Nuit de prière : jusqu\'où vont les gens', []], ['etape-veille', '(retiré) Veille de prière : jusqu\'où allaient les gens', []],
  ['reprendre', 'Accueil : « Reprendre » appuyé', []], ['parcours', 'Parcours (jours suivis)', []], ['j-ai-prie', '« J\'ai prié » (prières terminées)', []],
  ['jeu', 'Jouer et apprendre : jeux ouverts', NOMS_JEUX], ['questions-reussies', 'Enseignements compris (toutes les questions réussies)', [...ENSEIGNEMENTS, ...JOURS_PARCOURS_LISTE]],
];
const NOMS_ACTIVITE = { nuit: 'Nuit de prière', priere: 'Prière sur mesure', enseignement: 'Enseignements', jeune: 'Jeûne', plan: 'Bible en un an (lecture du jour)', veille: '(retiré) Veille de prière, remplacée par la Prière du jour' };
const nomReprise = (k) => NOMS_ACTIVITE[k] || k;
// Nom d'une ligne d'un type de contenu.
const nomLigne = (t, liste, k) => t === 'parcours' ? nomParcours(k) : t.startsWith('etape-') ? k.replace('a-', '') + ' % atteint' : t === 'bible-livre' ? livreBible(k)
  : t === 'j-ai-prie' ? nomPrie(k) : t === 'reprendre' ? nomReprise(k) : nomDe(liste, k);

// Toutes les autres actions comptées dans l'application, avec leur nom.
const PAS = tousLesPas();
const nomTheme = (k) => { const p = PAS.find((x) => propre(x.id) === k); return p ? nomPas(p) : k; };
const ACTIONS = [
  ['fin-evangile-oui', 'Après une présentation de l\'Évangile : « Oui, j\'ai donné ma vie à Jésus » (déjà fait)'],
  ['fin-evangile-non', 'Après une présentation de l\'Évangile : « Pas encore »'],
  ['priere-salut-debut', 'Prière pour recevoir Jésus commencée'],
  ['message-audio', 'Évangéliser › Message à écouter : écoute lancée'], ['message-partage', 'Message à écouter : partagé'], ['message-recevoir', 'Message à écouter : « Je veux recevoir Jésus »'], ['message-vers-accompagner', 'Message à écouter : vers « Être accompagné pas à pas »'],
  ['conversation-fin', 'Conversations guidées : menées jusqu\'au bout'], ['engagement', 'Enseignements : engagements pris'], ['enseignement-fini', 'Enseignements : questions de fin vérifiées'],
  ['meditation', 'Bible › Méditation du jour : réponses enregistrées', nomMeditation], ['verset-memorise', 'Mémoriser un verset : versets mémorisés'], ['niveau-reussi', 'Le Chemin de la foi : niveaux réussis'],
  ['pour-quelqu-un', 'Prière › Pour un proche : prières commencées'], ['pour-quelqu-un-jour', 'Prière › Pour un proche : jours priés'],
  ['rappel-jour', 'Rappel de chaque jour (proposé à la fin de la journée)', (k) => ({ heure: 'Heure choisie', google: 'Mis dans Google Agenda', fichier: 'Fichier d\'agenda' }[k] || k)],
  ['rappel-parcours', 'Mes 30 premiers jours avec Christ : rappel quotidien réglé'],
  ['rythme-cree', 'Mon équilibre : rythme créé'], ['rythme-calendrier', 'Mon équilibre : ajouté au calendrier du téléphone'], ['rappel-enregistre', 'Mon équilibre : rappels enregistrés'],
  ['defi-jour', 'Mes outils de disciple › Défi de 21 jours : jours vécus'], ['verset-appris', 'Le verset de la semaine : appris par cœur'],
  ['liste5-prie', 'Ma liste des 5 : « J\'ai prié pour lui/elle »'], ['liste5-parle', 'Ma liste des 5 : « Je lui ai parlé de Jésus »'], ['orizon-jour', 'Vaincre en 90 jours : jours vécus'],
  ['formation-berger', 'Suivi › Formation du berger : leçons terminées', (k) => LECONS.find((l) => l.id === k)?.titre || k],
  ['suivi-disciple-inscrit', 'Suivi : personnes inscrites par un berger'], ['suivi-rejoint', 'Suivi : convertis reliés à leur berger (code entré)'], ['suivi-seul', 'Suivi : convertis qui avancent seuls, sans berger'],
  ['suivi-pas-en-cours', 'Suivi : rencontres faites, thème à continuer', nomTheme], ['suivi-pas-fini', 'Suivi : thèmes validés terminés par le berger', nomTheme], ['fiche-imprimee', 'Suivi : fiches ou carnets imprimés', nomTheme],
];
const DEJA = new Set(['ouverture', 'rubrique', 'nouvel-appareil', 'appareil-actif', 'appareil-revenu', 'decision', 'retour', 'sujet-prie', 'demande-priere', 'commence', 'termine', ...TYPES.map((t) => t[0]), ...ACTIONS.map((a) => a[0])]);
const nomCompteur = (cle) => {
  const [t, d] = cle.split(':');
  if (t === 'ouverture') return 'Ouvertures · ' + (SECTIONS[d] || d);
  if (t === 'rubrique') return 'Rubrique · ' + nomRubrique(d);
  const ty = TYPES.find((x) => x[0] === t);
  if (ty && d) return ty[1] + ' · ' + nomLigne(t, ty[2], d);
  const ac = ACTIONS.find((x) => x[0] === t);
  if (ac) return ac[1] + (d ? ' · ' + (ac[2] ? ac[2](d) : d) : '');
  return d ? t.replace(/-/g, ' ') + ' · ' + d : t.replace(/-/g, ' ');
};
const nombre = (n) => n.toLocaleString('fr-FR');

function CetAppareil() {
  const lire = () => { try { return localStorage.getItem('yeshaya:ne-pas-compter') === '1'; } catch { return false; } };
  const [oui, setOui] = useState(lire()), [test, setTest] = useState('');
  const changer = (v) => { try { v ? localStorage.setItem('yeshaya:ne-pas-compter', '1') : localStorage.removeItem('yeshaya:ne-pas-compter'); } catch {} setOui(v); };
  return (
    <section class="carte bloc"><h3>Cet appareil</h3>
      <p class="ligne__desc">Pour ne pas fausser les chiffres : coche si c'est ton téléphone ou un téléphone de test.</p>
      <label style="display:flex;gap:10px;align-items:center"><input type="checkbox" checked={oui} onChange={(e) => changer(e.target.checked)} /> Ne pas compter cet appareil dans les statistiques</label>
      <p class="ligne__desc" style="margin-top:8px"><b>{oui ? 'Cet appareil n\'est PAS compté.' : 'Cet appareil est compté.'}</b></p>
      <button class="bouton bouton--contour bouton--petit" onClick={async () => { setTest('…'); const r = await testerComptage(); setTest(r.exclu ? 'Non compté : la case ci-dessus est cochée.' : r.coupe ? 'Non compté : « Compter ma visite » est sur Non dans Paramètres.' : !r.enLigne ? 'Pas de connexion internet.' : r.erreur ? 'Le serveur ne répond pas : ' + r.erreur : r.statut === 200 ? 'Envoi réussi (serveur : OK). Va dans Chiffres et appuie sur Actualiser : tu dois voir au moins 1 connecté. Code de ce téléphone : ' + r.id : 'Le serveur a refusé : code ' + r.statut + ' ' + (r.reponse || '')); }}>Tester le comptage de ce téléphone</button>
      {test && <p class="ligne__desc" style="margin-top:8px">{test}</p>}
    </section>
  );
}

// Un chiffre et sa phrase, en mots simples.
const Chiffre = ({ n, texte }) => <p class="admin-chiffre"><b>{nombre(n)}</b><span>{texte}</span></p>;
const Part = ({ n, sur, nom, texte, classe }) => (
  <div class={'admin-part admin-part--' + classe}><p><b>{nombre(n)}</b><span><strong>{nom}</strong>{texte}</span></p><i><em style={{ width: (sur ? (n / sur) * 100 : 0) + '%' }} /></i></div>);

export function Admin() {
  const [mdp, setMdp] = useState(() => { try { return sessionStorage.getItem('yeshaya:admin') || ''; } catch { return ''; } });
  const [jours, setJours] = useState(30);
  const [etat, setEtat] = useState({ charge: false });
  const [onglet, setOnglet] = useState(() => { try { return sessionStorage.getItem('yeshaya:admin-onglet') || 'publier'; } catch { return 'publier'; } });
  const changerOnglet = (o) => { setOnglet(o); try { sessionStorage.setItem('yeshaya:admin-onglet', o); } catch {} window.scrollTo(0, 0); };

  async function charger(m = mdp, silencieux = false) {
    if (!silencieux) setEtat({ charge: true });
    try {
      const r = await fetch('/api/stats?jours=' + jours, { headers: { authorization: 'Bearer ' + m }, cache: 'no-store', signal: AbortSignal.timeout?.(20000) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) { if (!silencieux) setEtat({ erreur: d.erreur || 'Service indisponible (' + r.status + ').' }); return; }
      try { sessionStorage.setItem('yeshaya:admin', m); } catch {}
      const q = await fetch('/api/priere', { headers: { authorization: 'Bearer ' + m }, cache: 'no-store', signal: AbortSignal.timeout?.(20000) }).then((x) => x.json()).catch(() => ({}));
      setEtat({ lignes: d.lignes, depuis: d.depuis, suivi: d.suivi, presence: d.presence, debut: d.depuisLeDebut, majLe: new Date().toISOString(), requetes: q.requetes || [] });
    } catch (e) { if (silencieux) return; setEtat({ erreur: e?.name === 'TimeoutError' ? 'Le serveur ne répond pas (20 s). Réessaie dans un moment.' : 'Pas de connexion internet.' }); }
  }
  // Mot de passe déjà donné pendant cette session : on entre directement en revenant dans l'espace administrateur.
  useEffect(() => { if (mdp) charger(mdp); }, []);
  useEffect(() => { if (mdp && etat.lignes) charger(); }, [jours]);
  // Les chiffres du moment se rafraîchissent tout seuls toutes les 30 secondes.
  useEffect(() => { if (!etat.lignes) return; const t = setInterval(() => charger(mdp, true), 30000); return () => clearInterval(t); }, [!!etat.lignes, mdp, jours]);

  if (!etat.lignes) return (
    <div class="page">
      <section class="carte bloc">
        <h3><span class="ligne__icone"><Icone nom="cadenas" /></span> Espace administrateur</h3>
        <p class="ligne__desc">Publier des témoignages et des annonces, lire les demandes de prière, voir les chiffres de l'application.</p>
        <form onSubmit={(e) => { e.preventDefault(); charger(); }}>
          <input class="champ" type="password" autocomplete="current-password" placeholder="Mot de passe" value={mdp} onInput={(e) => setMdp(e.currentTarget.value)} />
          <button class="bouton bouton--plein" style="width:100%;margin-top:10px" disabled={!mdp || etat.charge}>{etat.charge ? 'Chargement…' : 'Entrer'}</button>
        </form>
        {etat.erreur && <p class="ligne__desc" style="color:var(--rouge, #b3261e);margin-top:8px">{etat.erreur}</p>}
      </section>
    </div>
  );

  const L = etat.lignes;
  const nouvelles = (etat.requetes || []).filter((r) => !r.lu).length;
  const total = (f) => L.filter((l) => f(l.cle)).reduce((s, l) => s + l.n, 0);
  const parType = (t, liste) => { const x = parCle(t); return STRICT.has(t) ? x.filter(([k]) => liste.some((e) => propre(e.id) === k)) : x; };
  const parCle = (prefixe) => {
    const m = {}; for (const l of L) if (l.cle.startsWith(prefixe + ':')) { const k = l.cle.slice(prefixe.length + 1); m[k] = (m[k] || 0) + l.n; }
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  };
  const totalType = (t) => total((c) => c === t || c.startsWith(t + ':'));
  const decisions = totalType('decision');
  const sections = parCle('ouverture').filter(([k]) => SECTIONS[k]);
  const maxSection = Math.max(1, ...sections.map(([, n]) => n));
  const parJour = {}; for (const l of L) if (l.cle.startsWith('decision') || l.cle === 'ouverture:accueil') { const o = parJour[l.jour] || (parJour[l.jour] = { d: 0, v: 0 }); if (l.cle.startsWith('decision')) o.d += l.n; else o.v += l.n; }
  const jourListe = Object.entries(parJour).sort();
  // Personnes actives par jour : le plus juste des deux comptages. Depuis le 15 décembre, le serveur compte chaque téléphone
  // une fois par jour (exact) ; avant, seul le compteur envoyé par le téléphone existait (des envois se perdaient).
  const actifsParJour = {}; for (const l of L) if (l.cle === 'appareil-actif') actifsParJour[l.jour] = (actifsParJour[l.jour] || 0) + l.n;
  for (const x of etat.presence?.uniquesParJour || []) if (x.jour >= etat.depuis) actifsParJour[x.jour] = Math.max(actifsParJour[x.jour] || 0, x.n);
  const aujourdhui = new Date().toISOString().slice(0, 10), hier = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  actifsParJour[aujourdhui] = Math.max(actifsParJour[aujourdhui] || 0, etat.presence?.uniques?.maintenant || 0);
  const valeursActifs = Object.values(actifsParJour).filter((n) => n > 0);
  // Moyenne sur tous les jours depuis le premier jour compté de la période (les jours sans personne comptent pour 0).
  const premierJour = Object.keys(actifsParJour).filter((j) => actifsParJour[j] > 0).sort()[0];
  const nbJours = premierJour ? Math.round((Date.parse(aujourdhui) - Date.parse(premierJour)) / 864e5) + 1 : 0;
  const moyenneActifs = nbJours ? Math.round(valeursActifs.reduce((a, b) => a + b, 0) / nbJours) : 0;
  const maxJour = Math.max(1, ...jourListe.map(([, o]) => o.v));
  const pu = etat.presence?.uniques, debutTel = etat.presence?.debutTelephones ? new Date(etat.presence.debutTelephones).toLocaleDateString('fr-FR') : null;
  const telTotal = Math.max(etat.debut?.appareils || 0, pu?.tous || 0);
  const su = etat.suivi;
  const autres = [...ACTIONS.map(([t, nom, f]) => [t, nom, f, totalType(t)]),
    ...[...new Set(L.map((l) => l.cle.split(':')[0]))].filter((t) => !DEJA.has(t) && !t.startsWith('etape-')).map((t) => [t, t.replace(/-/g, ' '), null, totalType(t)])].filter((x) => x[3] > 0);

  // Le rapport en texte : tout ce que montre cette page, sans aucune donnée personnelle.
  const rapport = () => {
    const l = [];
    const pr = etat.presence, ligne = (nom, v) => l.push(`- ${nom} : ${v}`);
    l.push(`RAPPORT YESHAYA · ${new Date().toLocaleString('fr-FR')} · période : ${jours} derniers jours (depuis le ${new Date(etat.depuis).toLocaleDateString('fr-FR')})`);
    if (pr) { l.push('', 'EN CE MOMENT'); ligne('Personnes connectées maintenant', pr.enLigne); ligne('Pointe de connectés aujourd\'hui (en même temps)', pr.pointeAujourdhui); ligne('Minutes passées dans l\'application aujourd\'hui (tous ensemble)', pr.minutesAujourdhui);
      if (pr.parHeure.length) ligne('Pointe par heure (heure du Cameroun)', pr.parHeure.map((h) => `${(+h.h + 1) % 24}h:${h.pointe}`).join(' ')); }
    l.push('', 'AUDIENCE');
    ligne('Téléphones différents depuis le début', telTotal + (debutTel ? ` (au moins : le comptage exact par téléphone a commencé le ${debutTel})` : ''));
    ligne('Nouveaux téléphones sur la période', total((c) => c === 'nouvel-appareil') + (debutTel ? ` (chiffre trop bas avant le ${debutTel})` : ''));
    ligne('Personnes actives aujourd\'hui (depuis 1 h du matin, heure du Cameroun)', actifsParJour[aujourdhui] || 0); ligne('Personnes actives hier (de 1 h à 1 h, heure du Cameroun)', actifsParJour[hier] || 0);
    ligne('Record de personnes actives en un jour', Math.max(0, ...valeursActifs)); ligne(`Personnes actives par jour (moyenne sur ${nbJours} jour${nbJours > 1 ? 's' : ''})`, moyenneActifs);
    ligne('Visites de retour (un téléphone revient un autre jour ; compté une fois par jour)', total((c) => c === 'appareil-revenu'));
    if (pu?.revenus != null) ligne('Téléphones revenus au moins un autre jour' + (debutTel ? ` (depuis le ${debutTel})` : ''), pu.revenus);
    ligne('Accueil : « Reprendre » appuyé', total((c) => c.startsWith('reprendre:')));
    ligne('Décisions pour Jésus (« J\'ai prié pour recevoir Jésus »)', decisions); ligne('Retours à Jésus (« Reviens à ton premier amour »)', totalType('retour'));
    ligne('Sujets de prière cochés « prié »', total((c) => c === 'sujet-prie')); ligne('Demandes de prière envoyées', total((c) => c === 'demande-priere'));
    ligne('Enseignements ouverts (chaque ouverture compte)', total((c) => c.startsWith('enseignement:'))); ligne('Enseignements terminés', parCle('termine').find(([x]) => x === 'enseignement')?.[1] || 0);
    if (decisions) { l.push('', 'D\'OÙ VIENNENT LES DÉCISIONS'); for (const [k, n] of parCle('decision')) ligne(k === 'parcours' ? 'Mes 30 premiers jours avec Christ' : k === 'app' ? 'Autre page' : nomDe([...OUTILS, ...APPROCHES, ...DIALOGUES, ...CONVERSATIONS], k), n); }
    if (su) { l.push('', 'NOUVEAUX CONVERTIS (une ligne = des personnes, compté exactement)'); ligne('Convertis reliés à leur berger', su.rejoints); ligne('· Actifs (parcours bougé ces 14 jours)', su.actifs14); ligne('· Silencieux (rien depuis 2 à 4 semaines)', Math.max(0, su.rejoints - su.actifs14 - su.endormis)); ligne('· Endormis (rien depuis 30 jours)', su.endormis); ligne('En plus : inscrits par un berger, pas encore reliés', Math.max(0, su.crees - su.rejoints)); ligne('· dont depuis plus de 3 jours', su.attenteCode); ligne('Inscrits par un berger ces 7 jours', su.nouveaux7); ligne('Rencontres prévues', su.rdvAVenir); ligne('Thèmes du carnet envoyés au berger (au moins une réponse)', su.carnets); }
    const ct = parCle('commence');
    if (ct.length) { l.push('', 'COMMENCER ET FINIR'); for (const [k, n] of ct) { const f = parCle('termine').find(([x]) => x === k)?.[1] || 0; ligne(NOMS_ACTIVITE[k] || k, `${f} terminés sur ${n} commencés (${Math.round((f / n) * 100)} %)`); } }
    if (pu) { l.push('', 'PERSONNES DIFFÉRENTES (un téléphone = une personne' + (debutTel ? `, comptées depuis le ${debutTel}` : '') + ')'); ligne('En ce moment', pu.maintenant); ligne('24 dernières heures', pu.h24); ligne('7 derniers jours', pu.j7); ligne('30 derniers jours', pu.j30); ligne('Depuis le début de ce comptage', pu.tous); }
    if (parCle('rubrique').length) { l.push('', 'PAGES LES PLUS OUVERTES'); for (const [k, n] of parCle('rubrique').slice(0, 30)) ligne(nomRubrique(k), n); }
    l.push('', 'OÙ VONT LES UTILISATEURS (ouvertures de chaque partie)'); for (const [k, n] of sections) ligne(SECTIONS[k], n);
    for (const [t, libelle, liste] of TYPES) { const x = parType(t, liste); if (!x.length) continue; l.push('', libelle.toUpperCase()); for (const [k, n] of x.slice(0, 15)) ligne(nomLigne(t, liste, k), n); }
    if (autres.length) { l.push('', 'AUTRES ACTIONS DANS L\'APPLICATION'); for (const [t, nom, f, n] of autres) { ligne(nom, n); if (f) for (const [k, m] of parCle(t).slice(0, 8)) l.push(`   · ${f(k)} : ${m}`); } }
    l.push('', 'DEMANDES DE PRIÈRE : ' + (etat.requetes || []).filter((r) => !r.lu).length + ' nouvelle(s) sur ' + (etat.requetes || []).length + ' (contenu non inclus dans ce rapport)');
    return l.join('\n');
  };

  return (
    <div class="page admin">
      <div class="segments admin-onglets" role="group" aria-label="Rubriques de l'administration">
        {[['publier', 'Publier'], ['demandes', 'Demandes' + (nouvelles ? ' (' + nouvelles + ')' : '')], ['chiffres', 'Chiffres'], ['plus', 'Plus']].map(([k, t]) => <button aria-pressed={onglet === k} onClick={() => changerOnglet(k)}>{t}</button>)}
      </div>
      <p class="admin-resume">{etat.presence && <span><b>{nombre(etat.presence.enLigne)}</b> connecté{etat.presence.enLigne > 1 ? 's' : ''} maintenant</span>}<span><b>{nombre(actifsParJour[aujourdhui] || 0)}</b> actifs aujourd'hui</span><span><b>{nouvelles}</b> demande{nouvelles > 1 ? 's' : ''} de prière nouvelle{nouvelles > 1 ? 's' : ''}</span></p>
      {onglet === 'publier' && <Publier mdp={mdp} />}
      {onglet === 'demandes' && <Requetes liste={etat.requetes} mdp={mdp} recharger={() => charger()} />}
      {onglet === 'plus' && <>
        <CetAppareil />
        <section class="carte bloc"><h3>Quitter l'espace administrateur</h3>
          <p class="ligne__desc">Sur un téléphone partagé, sors toujours de l'espace administrateur.</p>
          <button class="bouton bouton--contour" onClick={() => { try { sessionStorage.removeItem('yeshaya:admin'); } catch {} setMdp(''); setEtat({ charge: false }); }}>Se déconnecter</button></section>
      </>}
      {onglet === 'chiffres' && <>
      {(() => { try { return localStorage.getItem('yeshaya:ne-pas-compter') === '1'; } catch { return false; } })() && <p class="carte bloc" style="border-color:var(--or)"><b>Ce téléphone n'est pas compté</b> (case cochée dans Plus → Cet appareil). Tu ne te vois donc pas dans « connectés maintenant ».</p>}
      {su && <section class="carte bloc admin-simple">
        <h3>Les nouveaux convertis</h3>
        <div class="admin__direct"><b>{nombre(su.rejoints)}</b><span>nouveaux convertis reliés à leur berger<br /><small>Un converti = une personne. Compté exactement, depuis le début.</small></span></div>
        <Part n={su.actifs14} sur={su.rejoints} nom="Actifs" texte="Leur parcours a bougé ces 14 derniers jours" classe="ok" />
        <Part n={Math.max(0, su.rejoints - su.actifs14 - su.endormis)} sur={su.rejoints} nom="Silencieux" texte="Rien depuis 2 à 4 semaines : leur berger devrait prendre des nouvelles" classe="or" />
        <Part n={su.endormis} sur={su.rejoints} nom="Endormis" texte="Rien depuis plus de 30 jours : à appeler" classe="gris" />
        <h4>En plus de ces {nombre(su.rejoints)} personnes</h4>
        <Chiffre n={Math.max(0, su.crees - su.rejoints)} texte="inscrites par un berger, mais pas encore reliées : code pas encore entré, ou pas de téléphone" />
        <p class="ligne__desc">Dont {nombre(su.attenteCode)} depuis plus de 3 jours : le berger peut leur redonner le code.</p>
        <h4>Et aussi</h4>
        <Chiffre n={su.nouveaux7} texte="inscrites par un berger ces 7 derniers jours" />
        <Chiffre n={su.rdvAVenir} texte="rencontres prévues" />
        <Chiffre n={su.carnets} texte="thèmes du carnet envoyés aux bergers (un converti peut en envoyer plusieurs)" />
      </section>}
      <section class="carte bloc admin-simple">
        <h3>Les personnes qui ouvrent Yeshaya</h3>
        {etat.presence && <div class="admin__direct"><b>{nombre(etat.presence.enLigne)}</b><span>en ce moment<br /><small>Mis à jour à {new Date(etat.majLe).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</small></span></div>}
        <Chiffre n={actifsParJour[aujourdhui] || 0} texte="aujourd'hui" />
        <Chiffre n={actifsParJour[hier] || 0} texte="hier" />
        {pu && <Chiffre n={pu.j7} texte="ces 7 derniers jours" />}
        {pu && <Chiffre n={pu.j30} texte="ces 30 derniers jours" />}
        <Chiffre n={telTotal} texte="depuis le début (au moins)" />
        {pu?.revenus != null && <Chiffre n={pu.revenus} texte="sont revenues au moins un autre jour" />}
        <p class="ligne__desc">On compte des téléphones, sans nom. Quelqu'un qui a deux téléphones compte deux fois. Les nouveaux convertis sont aussi dedans : n'additionne pas les deux tableaux.</p>
      </section>

      <h2 class="titre-section">Ce qu'ils font dans Yeshaya</h2>
      <div class="segments" role="group" aria-label="Période">
        {[[7, '7 jours'], [30, '30 jours'], [90, '3 mois'], [365, '1 an']].map(([j, t]) => <button aria-pressed={jours === j} onClick={() => setJours(j)}>{t}</button>)}
      </div>
      <section class="carte bloc admin-simple">
        <h3>Ce que Dieu fait</h3>
        <Chiffre n={decisions} texte="fois « J'ai prié pour recevoir Jésus »" />
        <Chiffre n={totalType('retour')} texte="retours à Jésus (« Reviens à ton premier amour »)" />
        <Chiffre n={total((c) => c === 'demande-priere')} texte="demandes de prière reçues" />
        <Chiffre n={total((c) => c === 'sujet-prie')} texte="sujets de prière cochés « prié »" />
        <Chiffre n={parCle('termine').find(([x]) => x === 'enseignement')?.[1] || 0} texte="enseignements lus jusqu'au bout" />
        <p class="ligne__desc">Depuis le {new Date(etat.depuis).toLocaleDateString('fr-FR')}. Ici on compte des gestes : une même personne peut en faire plusieurs.</p>
      </section>
      <details class="admin-plus"><summary>Les pages ouvertes</summary>
      <p class="ligne__desc">Ce sont des <b>ouvertures</b>, pas des personnes : quelqu'un qui ouvre la Bible 5 fois compte 5.</p>
      <section class="carte bloc"><h3>Les grandes parties de Yeshaya</h3>
        {sections.map(([k, n]) => <div class="admin__barre"><span>{SECTIONS[k]}</span><i style={{ width: (n / maxSection) * 100 + '%' }} /><b>{nombre(n)}</b></div>)}
        {!sections.length && <p class="ligne__desc">Pas encore de données.</p>}
      </section>
      {parCle('rubrique').length > 0 && <section class="carte bloc"><h3>Pages les plus ouvertes</h3>
        {parCle('rubrique').slice(0, 30).map(([k, n]) => <p class="admin__ligne"><span>{nomRubrique(k)}</span><b>{nombre(n)}</b></p>)}</section>}
      {TYPES.map(([t, libelle, liste]) => { const l = t.startsWith('etape-') ? parCle(t).sort((a, b) => +a[0].slice(2) - +b[0].slice(2)) : parType(t, liste); return l.length > 0 && (
        <section class="carte bloc"><h3>{libelle}</h3>{l.slice(0, 15).map(([k, n]) => <p class="admin__ligne"><span>{nomLigne(t, liste, k)}</span><b>{nombre(n)}</b></p>)}</section>); })}
      </details>
      <details class="admin-plus"><summary>Ce qui est commencé et terminé</summary>
      {parCle('commence').length > 0 && <section class="carte bloc"><h3>Commencer et finir</h3>
        <p class="ligne__desc">Combien de personnes vont jusqu'au bout de ce qu'elles commencent. Un taux bas veut dire que la rubrique est trop longue, trop lourde, ou pas assez fluide.</p>
        {parCle('commence').map(([k, n]) => { const f = parCle('termine').find(([x]) => x === k)?.[1] || 0; return <p class="admin__ligne"><span>{NOMS_ACTIVITE[k] || k}</span><b>{nombre(f)} sur {nombre(n)} · {Math.round((f / n) * 100)} %</b></p>; })}
      </section>}
      {decisions > 0 && <section class="carte bloc"><h3>D'où viennent les décisions</h3>
        {parCle('decision').map(([k, n]) => <p class="admin__ligne"><span>{k === 'parcours' ? 'Mes 30 premiers jours avec Christ' : k === 'app' ? 'Autre page' : nomDe([...OUTILS, ...APPROCHES, ...DIALOGUES, ...CONVERSATIONS], k)}</span><b>{n}</b></p>)}</section>}
      {!parCle('commence').length && !decisions && <p class="ligne__desc">Pas encore de données sur cette période.</p>}
      </details>
      <details class="admin-plus"><summary>Tous les autres chiffres</summary>
      <section class="carte bloc"><h3>Fréquentation</h3>
        {etat.presence && <>
        <Chiffre n={etat.presence.pointeAujourdhui} texte="connectés en même temps aujourd'hui, au maximum" />
        <Chiffre n={etat.presence.minutesAujourdhui} texte="minutes passées dans Yeshaya aujourd'hui, tous ensemble" />
        {etat.presence.parHeure.length > 0 && <div class="admin__jours admin__heures" title="Pointe de connectés, heure par heure (UTC)">{etat.presence.parHeure.map((h) => <span title={`${(+h.h + 1) % 24} h (Cameroun) : pointe ${h.pointe}`} style={{ height: Math.max(6, (h.pointe / Math.max(1, ...etat.presence.parHeure.map((x) => x.pointe))) * 100) + '%' }} />)}</div>}
        {etat.presence.parHeure.length > 0 && <p class="ligne__desc">Barres : pointe de connectés heure par heure, de {(+etat.presence.parHeure[0].h + 1) % 24} h à {(+etat.presence.parHeure[etat.presence.parHeure.length - 1].h + 1) % 24} h, heure du Cameroun. Le comptage réel commence le {etat.presence.depuis ? new Date(etat.presence.depuis + ':00Z').toLocaleDateString('fr-FR') : 'jour de la mise à jour'}.</p>}
        </>}
        {pu && <Chiffre n={pu.h24} texte="personnes ces 24 dernières heures" />}
        <Chiffre n={Math.max(0, ...valeursActifs)} texte="personnes en un jour : le record de la période" />
        <Chiffre n={moyenneActifs} texte={`personnes par jour en moyenne (sur ${nbJours} jours)`} />
        <Chiffre n={total((c) => c === 'nouvel-appareil')} texte="nouveaux téléphones sur la période" />
        <Chiffre n={total((c) => c === 'appareil-revenu')} texte="visites de retour (comptées une fois par jour)" />
        <Chiffre n={total((c) => c.startsWith('enseignement:'))} texte="ouvertures d'enseignements" />
        {etat.debut && <>
        {debutTel && <p class="ligne__desc">Comptage exact par téléphone depuis le {debutTel} : {nombre(pu?.tous || 0)}. L'ancien compteur, envoyé par les téléphones, n'en avait reçu que {nombre(etat.debut.appareils)} : une partie de ses envois se perdaient.</p>}
        {etat.debut.premierJour && <p class="ligne__desc">Premier comptage : {new Date(etat.debut.premierJour).toLocaleDateString('fr-FR')}. Un téléphone compte une fois ; une personne qui a deux téléphones, ou qui efface ses données, compte deux fois. Avant la mise à jour du 2 décembre, seuls ceux qui avaient accepté étaient comptés : les premiers chiffres sont donc trop bas.</p>}
        </>}
      </section>
      {jourListe.length > 1 && <section class="carte bloc"><h3>Jour par jour</h3><p class="ligne__desc">Barre : ouvertures de l'application · point doré : décisions</p>
        <div class="admin__jours">{jourListe.map(([j, o]) => <span title={`${j} : ${o.v} ouvertures, ${o.d} décisions`} style={{ height: Math.max(4, (o.v / maxJour) * 100) + '%' }}>{o.d > 0 && <em />}</span>)}</div></section>}
      {autres.length > 0 && <section class="carte bloc"><h3>Autres actions dans l'application</h3>
        {autres.map(([t, nom, f, n]) => <><p class="admin__ligne"><span>{nom}</span><b>{nombre(n)}</b></p>{f && parCle(t).slice(0, 8).map(([x, m]) => <p class="admin__ligne" style="padding-left:14px;opacity:.8"><span>· {f(x)}</span><b>{nombre(m)}</b></p>)}</>)}</section>}
      <Historique mdp={mdp} nomCompteur={nomCompteur} />
      </details>
      <div class="admin__actions carte bloc">
        <h3>Envoyer ce rapport</h3>
        <p class="ligne__desc">Tout ce que tu vois ici, en un seul texte, pour me l'envoyer sans captures.</p>
        <div class="verset__actions">
          <button class="bouton bouton--or bouton--petit" onClick={async () => { await copier(rapport()); notifier('Rapport copié : colle-le dans ta conversation'); }}><Icone nom="copier" taille={18} /> Copier le rapport</button>
          <button class="bouton bouton--contour bouton--petit" onClick={() => partager({ titre: 'Rapport Yeshaya', texte: rapport() })}><Icone nom="partager" taille={18} /> Partager</button>
          <button class="bouton bouton--contour bouton--petit" onClick={() => window.print()}><Icone nom="telecharger" taille={18} /> Enregistrer en PDF</button>
        </div>
      </div>
      </>}
      {onglet !== 'publier' && <button class="bouton bouton--contour" style="width:100%;margin-top:12px" onClick={() => charger()}><Icone nom="rejouer" taille={18} /> Actualiser</button>}
    </div>
  );
}

function Requetes({ liste = [], mdp, recharger }) {
  const action = (methode, id, q = '') => fetch(`/api/priere?id=${id}${q}`, { method: methode, headers: { authorization: 'Bearer ' + mdp } }).then(recharger);
  const nonLues = liste.filter((r) => !r.lu).length;
  return (
    <>
      <h2 class="titre-section">Demandes de prière et messages ({nonLues} nouvelle{nonLues > 1 ? 's' : ''})</h2>
      <p class="ligne__desc" style="margin:0 4px 8px">Envoyées depuis « Demander la prière » ou « Nous écrire » (messages marqués). Elles s'effacent toutes seules après 12 mois.</p>
      {!liste.length && <p class="ligne__desc">Aucune demande pour le moment.</p>}
      {liste.map((r) => (
        <section class={'carte bloc requete' + (r.lu ? ' requete--lue' : '')}>
          <p class="ligne__desc">{new Date(r.recu).toLocaleString('fr-FR')}{r.prenom ? ' · ' + r.prenom : ''}</p>
          {r.texte.startsWith('[Message] ') ? <p><b>Message à l'équipe :</b> {r.texte.slice(10)}</p> : <p>{r.texte}</p>}
          {r.repondre ? <p><b>Souhaite être recontacté :</b> {r.contact}</p> : null}
          <div class="verset__actions">
            <button class="bouton bouton--petit bouton--contour" onClick={() => action('PATCH', r.id, r.lu ? '&lu=0' : '&lu=1')}>{r.texte.startsWith('[Message] ') ? (r.lu ? 'Remettre à traiter' : 'Traité') : r.lu ? 'Remettre en prière' : "J'ai prié"}</button>
            <button class="bouton bouton--petit bouton--contour" onClick={() => confirm('Supprimer cette demande ?') && action('DELETE', r.id)}>Supprimer</button>
          </div>
        </section>
      ))}
    </>
  );
}

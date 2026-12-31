import { useState, useEffect } from 'preact/hooks';
import { jourDeDouala } from '../outils/jour.js';
import { Icone } from '../composants/Icone.jsx';
import { partager, copier } from '../outils/partage.js';
import { notifier } from '../composants/Notification.jsx';
import { Repondre, ETATS, whatsapp } from './admin/Repondre.jsx';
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
const nomPrie = (k) => (k.startsWith('pq-') ? 'Pour un proche : un jour prié' : k.startsWith('veille-') ? 'Veille de prière' : nomDe([...JOURS_PAUL, ...PRIERES], k, AUTRES_PRIE));
const TYPES = [
  ['enseignement', 'Enseignements', [...ENSEIGNEMENTS, ...JOURS_PARCOURS_LISTE]], ['priere-du-jour', 'Prier comme Paul : jours ouverts', JOURS_PAUL],
  ['theme-priere', 'Prière › Évangélisation : fiches de prière ouvertes', PRIERES], ['outil', 'Annoncer l\'Évangile : méthodes ouvertes', OUTILS],
  ['approche', 'Selon sa religion : approches ouvertes', APPROCHES], ['article', 'Évangéliser : articles ouverts', EVANGELISATION], ['dialogue', 'Conversations : dialogues ouverts', DIALOGUES],
  ['version-bible', 'Versions de la Bible choisies', [{ id: 'lsg', titre: 'Louis Segond' }, { id: 'dby', titre: 'Darby' }, { id: 'mar', titre: 'David Martin' }, { id: 'pgr', titre: 'Perret-Gentil et Rilliet' }, { id: 'kjv', titre: 'King James' }]],
  ['plan', 'Bible en un an', [{ id: 'commence-yeshaya', titre: 'Plans commencés : toute la Bible avec Yeshaya' }, { id: 'commence-classique', titre: 'Plans commencés : classique' }, { id: 'commence-parallele', titre: 'Plans commencés : Ancien et Nouveau Testament' }, { id: 'commence-thematique', titre: 'Plans commencés : thématique (Yeshaya)' }, { id: 'chapitre-lu', titre: 'Chapitres lus' }, { id: 'jour-termine', titre: 'Jours de lecture terminés' }]],
  ['bible-livre', 'Bible : livres les plus lus (chapitres ouverts)', []],
  ['etape-priere', 'Prière sur mesure : jusqu\'où vont les gens', []], ['etape-nuit', 'Nuit de prière : jusqu\'où vont les gens', []], ['etape-veille', 'Veille de prière : jusqu\'où allaient les gens', []],
  ['reprendre', 'Accueil : « Reprendre » appuyé', []], ['parcours', 'Parcours (jours suivis)', []], ['j-ai-prie', '« J\'ai prié » (prières terminées)', []],
  ['jeu', 'Jeux ouverts', NOMS_JEUX], ['questions-reussies', 'Enseignements compris (toutes les questions réussies)', [...ENSEIGNEMENTS, ...JOURS_PARCOURS_LISTE]],
];
const NOMS_ACTIVITE = { nuit: 'Nuit de prière', priere: 'Prière sur mesure', enseignement: 'Enseignements', jeune: 'Jeûne', retraite: 'Retraite spirituelle', plan: 'Bible en un an (lecture du jour)', veille: 'Veille de prière, remplacée par la Prière du jour' };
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
  ['meditation', 'Bible › Méditation du jour : réponses enregistrées', nomMeditation], ['verset-memorise', 'Gravé dans mon cœur : versets mémorisés'], ['niveau-reussi', 'La Montée : niveaux réussis'],
  ['pour-quelqu-un', 'Prière › Pour un proche : prières commencées'], ['pour-quelqu-un-jour', 'Prière › Pour un proche : jours priés'],
  ['rappel-parcours', 'Mes 30 premiers jours avec Christ : rappel quotidien réglé'],
  ['rythme-cree', 'Mon équilibre : rythme créé'], ['rythme-calendrier', 'Mon équilibre : ajouté au calendrier du téléphone'], ['rappel-enregistre', 'Mon équilibre : rappels enregistrés'],
  ['defi-jour', 'Mes outils de disciple › Défi de 21 jours : jours vécus'], ['verset-appris', 'Le verset de la semaine : appris par cœur'],
  ['liste5-prie', 'Ma liste des 5 : « J\'ai prié pour lui/elle »'], ['liste5-parle', 'Ma liste des 5 : « Je lui ai parlé de Jésus »'], ['orizon-jour', '90 jours (retiré) : jours vécus'],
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

const VUES = ['detail', 'suivi', 'historique', 'rapport'];   // sous-pages de « Chiffres » (titres dans app.jsx)
export function Admin({ page }) {
  const vue = VUES.includes(page) ? page : '';
  useEffect(() => { if (vue) { setOnglet('chiffres'); try { sessionStorage.setItem('yeshaya:admin-onglet', 'chiffres'); } catch {} } }, [vue]);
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
      // Messagerie : tant qu'elle n'est pas ouverte sur le serveur, cette partie reste comme avant.
      const c = await fetch('/api/messages?tout=1', { headers: { authorization: 'Bearer ' + m }, cache: 'no-store', signal: AbortSignal.timeout?.(20000) }).then((x) => x.json()).catch(() => ({}));
      setEtat({ conversations: c.conversations, lignes: d.lignes, depuis: d.depuis, suivi: d.suivi, presence: d.presence, debut: d.depuisLeDebut, majLe: new Date().toISOString(), requetes: q.requetes || [] });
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
        {etat.erreur && <p class="ligne__desc" style="color:var(--rouge);margin-top:8px">{etat.erreur}</p>}
      </section>
    </div>
  );

  const L = etat.lignes;
  const nouvelles = (etat.requetes || []).filter((r) => (etat.conversations?.[r.id] ? etat.conversations[r.id].etat === 'nouveau' : !r.lu)).length;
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
  // Personnes actives par jour. Depuis le 15 décembre : le serveur compte chaque téléphone une seule fois (exact), et on ne lit QUE lui.
  // Avant : seul le compteur envoyé par le téléphone existe (approximatif : certains envois se perdaient, d'autres partaient deux fois).
  const EXACT = '2026-12-15', exacts = Object.fromEntries((etat.presence?.uniquesParJour || []).map((x) => [x.jour, x.n]));
  const actifsParJour = {}; for (const l of L) if (l.cle === 'appareil-actif' && l.jour < EXACT) actifsParJour[l.jour] = (actifsParJour[l.jour] || 0) + l.n;
  for (const [j, n] of Object.entries(exacts)) if (j >= etat.depuis) actifsParJour[j] = n;
  const aujourdhui = jourDeDouala(), hier = jourDeDouala(Date.now() - 864e5);
  // Accueil : les sept derniers jours, et les parties de contenu les plus ouvertes (sans l'accueil ni les réglages).
  const sept = Array.from({ length: 7 }, (_, i) => { const j = jourDeDouala(Date.now() - (6 - i) * 864e5); return [j, exacts[j] || 0]; });
  const parties = sections.filter(([k]) => !['accueil', 'plus', 'parametres', 'admin', 'telechargements', 'confidentialite', 'a-propos', 'sauvegarde'].includes(k)).slice(0, 6);
  const valeursActifs = Object.values(actifsParJour).filter((n) => n > 0);
  // Moyenne sur tous les jours depuis le premier jour compté de la période (les jours sans personne comptent pour 0).
  const premierJour = Object.keys(actifsParJour).filter((j) => actifsParJour[j] > 0).sort()[0];
  const nbJours = premierJour ? Math.round((Date.parse(aujourdhui) - Date.parse(premierJour)) / 864e5) + 1 : 0;
  const moyenneActifs = nbJours ? Math.round(valeursActifs.reduce((a, b) => a + b, 0) / nbJours) : 0;
  const maxJour = Math.max(1, ...jourListe.map(([, o]) => o.v));
  const pu = etat.presence?.uniques, debutTel = etat.presence?.debutTelephones ? new Date(etat.presence.debutTelephones).toLocaleDateString('fr-FR') : null;
  const telTotal = pu?.tous || etat.debut?.appareils || 0;
  const autres = [...ACTIONS.map(([t, nom, f]) => [t, nom, f, totalType(t)]),
    ...[...new Set(L.map((l) => l.cle.split(':')[0]))].filter((t) => !DEJA.has(t) && !t.startsWith('etape-')).map((t) => [t, t.replace(/-/g, ' '), null, totalType(t)])].filter((x) => x[3] > 0);

  // Le rapport en texte : tout ce que montre cette page, sans aucune donnée personnelle.
  const rapport = () => {
    const l = [];
    const pr = etat.presence, su = etat.suivi, ligne = (nom, v) => l.push(`- ${nom} : ${v}`);
    l.push(`RAPPORT YESHAYA · ${new Date().toLocaleString('fr-FR')} · période : ${jours} derniers jours (depuis le ${new Date(etat.depuis).toLocaleDateString('fr-FR')})`);
    if (pr) { l.push('', 'EN CE MOMENT'); ligne('Personnes connectées maintenant', pr.enLigne); ligne('Pointe de connectés aujourd\'hui (en même temps)', pr.pointeAujourdhui); ligne('Minutes passées dans l\'application aujourd\'hui (tous ensemble)', pr.minutesAujourdhui);
      if (pr.parHeure.length) ligne('Pointe par heure (heure du Cameroun)', pr.parHeure.map((h) => `${(+h.h + 1) % 24}h:${h.pointe}`).join(' ')); }
    l.push('', 'AUDIENCE');
    ligne('Téléphones différents depuis le début', telTotal + (debutTel ? ` (comptage exact, commencé le ${debutTel})` : ''));
    ligne('Dont visites éclair (moins de 2 minutes en tout)', pu?.eclairs?.tous ?? 'inconnu');
    ligne('Personnes actives aujourd\'hui (depuis minuit, heure du Cameroun)', actifsParJour[aujourdhui] || 0); ligne('Personnes actives hier', actifsParJour[hier] || 0);
    ligne('Record de personnes actives en un jour', Math.max(0, ...valeursActifs)); ligne(`Personnes actives par jour (moyenne sur ${nbJours} jour${nbJours > 1 ? 's' : ''})`, moyenneActifs);
    if (pu?.revenus != null) ligne('Téléphones revenus au moins un autre jour' + (debutTel ? ` (depuis le ${debutTel})` : ''), pu.revenus);
    ligne('Accueil : « Reprendre » appuyé', total((c) => c.startsWith('reprendre:')));
    ligne('Décisions pour Jésus (« J\'ai prié pour recevoir Jésus »)', decisions); ligne('Retours à Jésus (« Reviens à ton premier amour »)', totalType('retour'));
    ligne('Sujets de prière cochés « prié »', total((c) => c === 'sujet-prie')); ligne('Demandes de prière envoyées', total((c) => c === 'demande-priere'));
    ligne('Enseignements ouverts (chaque ouverture compte)', total((c) => c.startsWith('enseignement:'))); ligne('Enseignements terminés', parCle('termine').find(([x]) => x === 'enseignement')?.[1] || 0);
    if (decisions) { l.push('', 'D\'OÙ VIENNENT LES DÉCISIONS'); for (const [k, n] of parCle('decision')) ligne(k === 'parcours' ? 'Mes 30 premiers jours avec Christ' : k === 'app' ? 'Autre page' : k === 'enseignement' ? 'Fin d\'un enseignement' : nomDe([...OUTILS, ...APPROCHES, ...DIALOGUES, ...CONVERSATIONS], k), n); }
    if (su) { l.push('', 'SUIVI DES NOUVEAUX CONVERTIS (comptés sur le serveur, exacts)'); ligne('Suivis créés par des bergers', su.crees); ligne('Convertis reliés à leur berger', su.rejoints); ligne('Nouveaux suivis (7 j)', su.nouveaux7); ligne('Suivis actifs (14 j)', su.actifs14); ligne('Suivis endormis (rien depuis 30 j)', su.endormis); ligne('Codes jamais utilisés (plus de 3 j)', su.attenteCode); ligne('Rendez-vous à venir', su.rdvAVenir); ligne('Thèmes du carnet envoyés au berger (au moins une réponse)', su.carnets); }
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
      {!vue && <div class="segments admin-onglets" role="group" aria-label="Rubriques de l'administration">
        {[['publier', 'Publier'], ['demandes', 'Demandes' + (nouvelles ? ' (' + nouvelles + ')' : '')], ['chiffres', 'Chiffres'], ['plus', 'Plus']].map(([k, t]) => <button aria-pressed={onglet === k} onClick={() => changerOnglet(k)}>{t}</button>)}
      </div>}
      {!vue && onglet !== 'chiffres' && <p class="admin-resume">{etat.presence && <span><b>{nombre(etat.presence.enLigne)}</b> connecté{etat.presence.enLigne > 1 ? 's' : ''} maintenant</span>}<span><b>{nombre(actifsParJour[aujourdhui] || 0)}</b> actifs aujourd'hui</span><span><b>{nouvelles}</b> demande{nouvelles > 1 ? 's' : ''} de prière nouvelle{nouvelles > 1 ? 's' : ''}</span></p>}
      {onglet === 'publier' && <Publier mdp={mdp} />}
      {onglet === 'demandes' && <Requetes liste={etat.requetes} conversations={etat.conversations} mdp={mdp} recharger={() => charger(mdp, true)} />}
      {onglet === 'plus' && <>
        <CetAppareil />
        <section class="carte bloc"><h3>Quitter l'espace administrateur</h3>
          <p class="ligne__desc">Sur un téléphone partagé, sors toujours de l'espace administrateur.</p>
          <button class="bouton bouton--contour" onClick={() => { try { sessionStorage.removeItem('yeshaya:admin'); } catch {} setMdp(''); setEtat({ charge: false }); }}>Se déconnecter</button></section>
      </>}
      {onglet === 'chiffres' && !vue && <div class="mq adc">
      {(() => { try { return localStorage.getItem('yeshaya:ne-pas-compter') === '1'; } catch { return false; } })() && <p class="carte bloc" style="border-color:var(--or)"><b>Ce téléphone n'est pas compté</b> (case cochée dans Plus → Cet appareil). Tu ne te vois donc pas dans « connectés maintenant ».</p>}
        <section class="adc-jour">
          <small>Aujourd'hui, depuis minuit</small><strong>{nombre(actifsParJour[aujourdhui] || 0)}</strong>
          <p>personne{(actifsParJour[aujourdhui] || 0) > 1 ? 's ont' : ' a'} ouvert Yeshaya</p>
          <p class="adc-jour__bas"><i aria-hidden="true" />{nombre(etat.presence?.enLigne || 0)} en ce moment · {nombre(actifsParJour[hier] || exacts[hier] || 0)} hier</p>
        </section>
        <h2 class="mq-titre">Les 7 derniers jours</h2>
        <div class="adc-carte adc-semaine">{sept.map(([j, n]) => <div key={j}><b>{nombre(n)}</b><i class={j === aujourdhui ? 'adc-auj' : ''} style={{ height: Math.max(3, (n / Math.max(1, ...sept.map((x) => x[1]))) * 70) + 'px' }} /><span aria-label={new Date(j + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'long' })}>{'DLMMJVS'[new Date(j + 'T12:00:00Z').getUTCDay()]}</span></div>)}</div>
        {pu && <div class="adc-deux">
          <div class="adc-carte"><b>{nombre(pu.j7)}</b><span>personne{pu.j7 > 1 ? 's' : ''} en 7 jours{pu.eclairs?.j7 > 0 && <small>dont {nombre(pu.eclairs.j7)} visite{pu.eclairs.j7 > 1 ? 's' : ''} éclair*</small>}</span></div>
          <div class="adc-carte"><b>{nombre(pu.revenus)}</b><span>revenue{pu.revenus > 1 ? 's' : ''} un autre jour{debutTel && <small>depuis le {debutTel}</small>}</span></div>
        </div>}
        {pu?.eclairs?.j7 > 0 && <p class="adc-note">* Vues un seul moment, moins de 2 minutes. La plupart des tests automatiques d'avant le 24 décembre sont dans ce groupe.</p>}
        <h2 class="mq-titre">Les fruits, sur {jours} jours</h2>
        <div class="adc-deux">
          <div class="adc-carte"><b>{nombre(decisions)}</b><span>décision{decisions > 1 ? 's' : ''} pour Jésus</span></div>
          <div class="adc-carte"><b>{nombre(total((c) => c === 'demande-priere'))}</b><span>demandes de prière</span></div>
          <div class="adc-carte"><b>{nombre(parCle('termine').find(([x]) => x === 'enseignement')?.[1] || 0)}</b><span>enseignements terminés</span></div>
          {etat.suivi && <div class="adc-carte"><b>{nombre(etat.suivi.rejoints)}</b><span>convertis reliés à leur berger<small>depuis le début</small></span></div>}
        </div>
        {etat.depuis <= '2026-12-24' && <p class="adc-note">Décisions, demandes, enseignements et ouvertures d'avant le 24 décembre : chiffres trop hauts, car certains envois partaient deux fois.</p>}
        <h2 class="mq-titre">Où vont les gens, sur {jours} jours</h2>
        <div class="adc-carte">{parties.length ? parties.map(([k, n]) => <p class="adc-barre"><span>{SECTIONS[k]}</span><i><u style={{ width: (n / parties[0][1]) * 100 + '%' }} /></i><b>{nombre(n)}</b></p>) : <p class="ligne__desc">Pas encore de données.</p>}
          {parties.length > 0 && <p class="adc-note">Nombre d'ouvertures : une personne peut ouvrir plusieurs fois.</p>}</div>
        <h2 class="mq-titre">Pour aller plus loin</h2>
        {[['detail', 'Tout le détail', 'Pages, méthodes, jeux, prières ouvertes'], ['suivi', 'Suivi des convertis', 'Actifs, endormis, rendez-vous'], ['historique', 'Historique', 'Jour par jour, depuis le lancement'], ['rapport', 'Envoyer le rapport', 'Copier, partager ou garder en PDF']].map(([k, t, d]) =>
          <a class="mq-ligne adc-ligne" href={'#/admin/' + k}><span><b>{t}</b><small>{d}</small></span><Icone nom="chevron" taille={20} /></a>)}
      </div>}
      {onglet === 'chiffres' && vue === 'detail' && <>
      <div class="segments" role="group" aria-label="Période" style="margin-top:12px">
        {[7, 30, 90, 365].map((j) => <button aria-pressed={jours === j} onClick={() => setJours(j)}>{j} j</button>)}
      </div>
      <p class="ligne__desc" style="margin:8px 4px">Depuis le {new Date(etat.depuis).toLocaleDateString('fr-FR')}. Tous les téléphones qui ouvrent Yeshaya sont comptés, sans nom ni identifiant. Chaque téléphone compte une fois par jour (une personne avec deux téléphones compte deux fois).</p>
      <p class="carte bloc"><b>À savoir.</b> Jusqu'au 24 décembre 2026, sortir de l'application sur un réseau lent pouvait envoyer deux fois les mêmes chiffres. Les ouvertures, les décisions et les actions d'avant cette date sont donc trop hautes, sans qu'on sache de combien. Le nombre de téléphones, lui, n'est pas touché.</p>
      <div class="admin__chiffres">
        <div class="carte"><b>{nombre(actifsParJour[aujourdhui] || 0)}</b><span>personnes actives aujourd'hui (depuis minuit, heure du Cameroun)</span></div>
        <div class="carte"><b>{nombre(actifsParJour[hier] || 0)}</b><span>personnes actives hier</span></div>
        {pu?.revenus != null && <div class="carte"><b>{nombre(pu.revenus)}</b><span>téléphones revenus au moins un autre jour{debutTel ? ' (depuis le ' + debutTel + ')' : ''}</span></div>}
        <div class="carte"><b>{nombre(Math.max(0, ...valeursActifs))}</b><span>record de personnes actives en un jour</span></div>
        <div class="carte"><b>{nombre(moyenneActifs)}</b><span>personnes actives par jour (moyenne sur {nbJours} jours)</span></div>
        <div class="carte"><b>{nombre(decisions)}</b><span>décisions pour Jésus (« J'ai prié pour recevoir Jésus »)</span></div>
        <div class="carte"><b>{nombre(total((c) => c.startsWith('retour:')))}</b><span>retours à Jésus (« Reviens à ton premier amour »)</span></div>
        <div class="carte"><b>{nombre(total((c) => c === 'sujet-prie'))}</b><span>sujets de prière cochés « prié »</span></div>
        <div class="carte"><b>{nombre(total((c) => c === 'demande-priere'))}</b><span>demandes de prière envoyées</span></div>
        <div class="carte"><b>{nombre(total((c) => c.startsWith('enseignement:')))}</b><span>enseignements ouverts (chaque ouverture compte)</span></div>
        <div class="carte"><b>{nombre(parCle('termine').find(([x]) => x === 'enseignement')?.[1] || 0)}</b><span>enseignements terminés</span></div>
      </div>
      {etat.presence && <section class="carte bloc admin__moment">
        <h3>En ce moment</h3>
        <div class="admin__direct"><b>{nombre(etat.presence.enLigne)}</b><span>personne{etat.presence.enLigne > 1 ? 's' : ''} connectée{etat.presence.enLigne > 1 ? 's' : ''} en ce moment<br /><small>application ouverte à l'écran · mis à jour {new Date(etat.majLe).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</small></span></div>
        {etat.presence.uniques && <div class="admin__uniques">
          <p class="admin__ligne"><span>Personnes différentes, ces 24 dernières heures{pu.eclairs && <small style="display:block">dont {nombre(pu.eclairs.h24)} visite{pu.eclairs.h24 > 1 ? 's' : ''} éclair</small>}</span><b>{nombre(etat.presence.uniques.h24)}</b></p>
          <p class="admin__ligne"><span>Personnes différentes, ces 7 derniers jours{pu.eclairs && <small style="display:block">dont {nombre(pu.eclairs.j7)} visite{pu.eclairs.j7 > 1 ? 's' : ''} éclair</small>}</span><b>{nombre(etat.presence.uniques.j7)}</b></p>
          <p class="admin__ligne"><span>Personnes différentes, ces 30 derniers jours{pu.eclairs && <small style="display:block">dont {nombre(pu.eclairs.j30)} visite{pu.eclairs.j30 > 1 ? 's' : ''} éclair</small>}</span><b>{nombre(etat.presence.uniques.j30)}</b></p>
          <p class="admin__ligne"><span>Téléphones comptés depuis le début de ce nouveau comptage</span><b>{nombre(etat.presence.uniques.tous)}</b></p>
          <p class="ligne__desc">Un téléphone = une personne. Visite éclair : un téléphone vu un seul moment, moins de 2 minutes en tout. La plupart des tests automatiques faits sur le site avant le 24 décembre 2026 sont dans ce groupe.</p>
        </div>}
        <p class="ligne__desc">Aujourd'hui, depuis minuit : pointe de <b>{nombre(etat.presence.pointeAujourdhui)}</b> connectés en même temps · <b>{nombre(etat.presence.minutesAujourdhui)}</b> minutes passées dans l'application.</p>
        {etat.presence.parHeure.length > 0 && <div class="admin__jours admin__heures" title="Pointe de connectés, heure par heure (UTC)">{etat.presence.parHeure.map((h) => <span title={`${(+h.h + 1) % 24} h (Cameroun) : pointe ${h.pointe}`} style={{ height: Math.max(6, (h.pointe / Math.max(1, ...etat.presence.parHeure.map((x) => x.pointe))) * 100) + '%' }} />)}</div>}
        {etat.presence.parHeure.length > 0 && <p class="ligne__desc">Barres : pointe de connectés heure par heure, de {(+etat.presence.parHeure[0].h + 1) % 24} h à {(+etat.presence.parHeure[etat.presence.parHeure.length - 1].h + 1) % 24} h, heure du Cameroun. Le comptage réel commence le {etat.presence.depuis ? new Date(etat.presence.depuis + ':00Z').toLocaleDateString('fr-FR') : 'jour de la mise à jour'}.</p>}
      </section>}
      {etat.debut && <section class="carte bloc"><h3>Depuis le début</h3>
        <p class="admin__ligne"><span>Téléphones différents qui ont ouvert Yeshaya</span><b>{nombre(telTotal)}</b></p>
        {debutTel && <p class="ligne__desc">Comptage exact par téléphone, commencé le {debutTel}.</p>}
        {etat.debut.premierJour && <p class="ligne__desc">Premier comptage : {new Date(etat.debut.premierJour).toLocaleDateString('fr-FR')}. Un téléphone compte une fois ; une personne qui a deux téléphones, ou qui efface ses données, compte deux fois. Avant la mise à jour du 2 décembre, seuls ceux qui avaient accepté étaient comptés : les premiers chiffres sont donc trop bas.</p>}
      </section>}
      {parCle('rubrique').length > 0 && <section class="carte bloc"><h3>Pages les plus ouvertes</h3>
        {parCle('rubrique').slice(0, 30).map(([k, n]) => <p class="admin__ligne"><span>{nomRubrique(k)}</span><b>{nombre(n)}</b></p>)}</section>}
      {parCle('commence').length > 0 && <section class="carte bloc"><h3>Commencer et finir</h3>
        <p class="ligne__desc">Combien de choses commencées sont allées jusqu'au bout (une personne peut en commencer plusieurs). Un taux bas veut dire que la rubrique est trop longue, trop lourde, ou pas assez fluide.</p>
        {parCle('commence').map(([k, n]) => { const f = parCle('termine').find(([x]) => x === k)?.[1] || 0; return <p class="admin__ligne"><span>{NOMS_ACTIVITE[k] || k}</span><b>{nombre(f)} sur {nombre(n)} · {Math.round((f / n) * 100)} %</b></p>; })}
      </section>}
      {decisions > 0 && <section class="carte bloc"><h3>D'où viennent les décisions</h3>
        {parCle('decision').map(([k, n]) => <p class="admin__ligne"><span>{k === 'parcours' ? 'Mes 30 premiers jours avec Christ' : k === 'app' ? 'Autre page' : k === 'enseignement' ? 'Fin d\'un enseignement' : nomDe([...OUTILS, ...APPROCHES, ...DIALOGUES, ...CONVERSATIONS], k)}</span><b>{n}</b></p>)}</section>}
      <section class="carte bloc"><h3>Où vont les utilisateurs</h3>
        {sections.map(([k, n]) => <div class="admin__barre"><span>{SECTIONS[k]}</span><i style={{ width: (n / maxSection) * 100 + '%' }} /><b>{nombre(n)}</b></div>)}
        {!sections.length && <p class="ligne__desc">Pas encore de données.</p>}
      </section>
      {jourListe.length > 1 && <section class="carte bloc"><h3>Jour par jour</h3><p class="ligne__desc">Barre : nombre de fois où l'accueil a été ouvert · point doré : décisions</p>
        <div class="admin__jours">{jourListe.map(([j, o]) => <span title={`${j} : accueil ouvert ${o.v} fois, ${o.d} décisions`} style={{ height: Math.max(4, (o.v / maxJour) * 100) + '%' }}>{o.d > 0 && <em />}</span>)}</div></section>}
      {TYPES.map(([t, libelle, liste]) => { const l = t.startsWith('etape-') ? parCle(t).sort((a, b) => +a[0].slice(2) - +b[0].slice(2)) : parType(t, liste); return l.length > 0 && (
        <section class="carte bloc"><h3>{libelle}</h3>{l.slice(0, 15).map(([k, n]) => <p class="admin__ligne"><span>{nomLigne(t, liste, k)}</span><b>{nombre(n)}</b></p>)}</section>); })}
      {autres.length > 0 && <section class="carte bloc"><h3>Autres actions dans l'application</h3>
        {autres.map(([t, nom, f, n]) => <><p class="admin__ligne"><span>{nom}</span><b>{nombre(n)}</b></p>{f && parCle(t).slice(0, 8).map(([x, m]) => <p class="admin__ligne" style="padding-left:14px;opacity:.8"><span>· {f(x)}</span><b>{nombre(m)}</b></p>)}</>)}</section>}
      </>}
      {onglet === 'chiffres' && vue === 'suivi' && (etat.suivi ? <section class="carte bloc"><h3>Accompagner : suivi des nouveaux convertis</h3>
        <p class="ligne__desc">Totaux exacts, comptés sur le serveur (pas besoin que la personne ait accepté les statistiques). Aucun prénom ni aucune réponse n'apparaît ici.</p>
        <div class="admin__chiffres">
          <div class="carte"><b>{nombre(etat.suivi.crees)}</b><span>suivis créés par des bergers</span></div>
          <div class="carte"><b>{nombre(etat.suivi.rejoints)}</b><span>nouveaux convertis reliés à leur berger</span></div>
          <div class="carte"><b>{nombre(etat.suivi.nouveaux7)}</b><span>nouveaux suivis ces 7 jours</span></div>
          <div class="carte"><b>{nombre(etat.suivi.actifs14)}</b><span>suivis actifs ces 14 jours</span></div>
          <div class="carte"><b>{nombre(etat.suivi.endormis)}</b><span>suivis endormis (rien depuis 30 jours)</span></div>
          <div class="carte"><b>{nombre(etat.suivi.attenteCode)}</b><span>codes jamais utilisés (plus de 3 jours)</span></div>
          <div class="carte"><b>{nombre(etat.suivi.rdvAVenir)}</b><span>rendez-vous à venir</span></div>
          <div class="carte"><b>{nombre(etat.suivi.carnets)}</b><span>thèmes du carnet envoyés au berger (au moins une réponse)</span></div>
        </div></section> : <p class="ligne__desc">Le suivi n'a pas répondu. Touche « Actualiser ».</p>)}
      {onglet === 'chiffres' && vue === 'historique' && <Historique exacts={exacts} mdp={mdp} nomCompteur={nomCompteur} />}
      {onglet === 'chiffres' && vue === 'rapport' && <>
      <div class="segments" role="group" aria-label="Période" style="margin-top:12px">
        {[7, 30, 90, 365].map((j) => <button aria-pressed={jours === j} onClick={() => setJours(j)}>{j} j</button>)}
      </div>
      <div class="admin__actions carte bloc">
        <h3>Envoyer ce rapport</h3>
        <p class="ligne__desc">Tous les chiffres, en un seul texte, pour me l'envoyer sans captures.</p>
        <div class="verset__actions">
          <button class="bouton bouton--or bouton--petit" onClick={async () => { await copier(rapport()); notifier('Rapport copié : colle-le dans ta conversation'); }}><Icone nom="copier" taille={18} /> Copier le rapport</button>
          <button class="bouton bouton--contour bouton--petit" onClick={() => partager({ titre: 'Rapport Yeshaya', texte: rapport() })}><Icone nom="partager" taille={18} /> Partager</button>
          <button class="bouton bouton--contour bouton--petit" onClick={() => window.print()}><Icone nom="telecharger" taille={18} /> Enregistrer en PDF</button>
        </div>
      </div>
        <pre class="carte bloc adc-rapport">{rapport()}</pre>
      </>}
      {onglet !== 'publier' && <button class="bouton bouton--contour" style="width:100%;margin-top:12px" onClick={() => charger()}><Icone nom="rejouer" taille={18} /> Actualiser</button>}
    </div>
  );
}

function Requetes({ liste = [], conversations, mdp, recharger }) {
  const [ouvert, setOuvert] = useState(0), choisi = liste.find((r) => r.id === ouvert && conversations?.[r.id]);
  const action = (methode, id, q = '') => fetch(`/api/priere?id=${id}${q}`, { method: methode, headers: { authorization: 'Bearer ' + mdp } }).then(recharger);
  const nonLues = liste.filter((r) => (conversations?.[r.id] ? conversations[r.id].etat === 'nouveau' : !r.lu)).length;
  if (choisi) return <Repondre r={choisi} conv={conversations[ouvert]} mdp={mdp} recharger={recharger} fermer={() => setOuvert(0)} />;
  return (
    <>
      <h2 class="titre-section">Demandes de prière et messages ({nonLues} nouvelle{nonLues > 1 ? 's' : ''})</h2>
      <p class="ligne__desc" style="margin:0 4px 8px">Envoyées depuis « Demander la prière » ou « Nous écrire » (messages marqués). Elles s'effacent toutes seules après 12 mois.</p>
      {!liste.length && <p class="ligne__desc">Aucune demande pour le moment.</p>}
      {liste.map((r) => (
        <section class={'carte bloc requete' + (r.lu ? ' requete--lue' : '')}>
          <p class="ligne__desc">{new Date(r.recu).toLocaleString('fr-FR')}{r.prenom ? ' · ' + r.prenom : ''}{conversations?.[r.id] && <em class={'adm-etat adm-etat--' + conversations[r.id].etat}>{ETATS[conversations[r.id].etat]}</em>}</p>
          {r.texte.startsWith('[Message] ') ? <p style="white-space:pre-line"><b>{r.texte.match(/^\[Message\] \[([^\]]+)\]/)?.[1] || "Message à l'équipe"} :</b> {r.texte.replace(/^\[Message\] (\[[^\]]+\] ?)?/, '')}</p> : <p>{r.texte}</p>}
          {r.repondre ? <p><b>Souhaite être recontacté :</b> {r.contact}</p> : null}
          <div class="verset__actions">
            {conversations?.[r.id] ? <button class="bouton bouton--petit bouton--or" onClick={() => setOuvert(r.id)}>Répondre</button>
              : r.repondre && whatsapp(r.contact) ? <a class="bouton bouton--petit bouton--contour" href={whatsapp(r.contact)} target="_blank" rel="noopener noreferrer">Répondre sur WhatsApp</a> : null}
            <button class="bouton bouton--petit bouton--contour" onClick={() => action('PATCH', r.id, r.lu ? '&lu=0' : '&lu=1')}>{r.texte.startsWith('[Message] ') ? (r.lu ? 'Remettre à traiter' : 'Traité') : r.lu ? 'Remettre en prière' : "J'ai prié"}</button>
            <button class="bouton bouton--petit bouton--contour" onClick={() => confirm('Supprimer cette demande ?') && action('DELETE', r.id)}>Supprimer</button>
          </div>
        </section>
      ))}
    </>
  );
}

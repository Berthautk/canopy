import { useState, useEffect } from 'preact/hooks';
import { Icone } from '../composants/Icone.jsx';
import { partager, copier } from '../outils/partage.js';
import { notifier } from '../composants/Notification.jsx';
import { Publier } from './admin/Publier.jsx';
import { testerComptage } from '../donnees/mesure.js';
import { Historique } from './admin/Historique.jsx';
import { THEMES, dateLongue } from '../donnees/priereDuJour.js';
import { ENSEIGNEMENTS, PRIERES, OUTILS, APPROCHES, EVANGELISATION, DIALOGUES } from '../donnees/contenu.js';

// Espace administrateur : lecture des statistiques anonymes (mot de passe défini dans Cloudflare).
const SECTIONS = { accueil: 'Accueil', priere: 'Prière', grandir: 'Grandir', evangeliser: 'Évangéliser', bible: 'Bible', jouer: 'Jeux', ecouter: 'Écoute' };
const NOMS_JEUX = [['petits', 'Petits enfants'], ['bloc', 'Blocs de jeux (choix par âge)'], ['themes', 'Quiz par thème'], ['course', 'La course de la vie'],
  ['chemin', 'Le Chemin de la foi'], ['qui-suis-je', 'Qui suis-je ?'], ['ordre', 'Remets dans l\'ordre'], ['complete', 'Complète le verset'],
  ['memoriser', 'Mémoriser un verset'], ['duel', 'Duel à deux'], ['pelerin', 'Le Pèlerin'], ['badges', 'Badges'], ['defi', 'Défi biblique du jour'],
  ['tribunal', 'Le Tribunal de la Parole'], ['quiz-du-jour', 'Quiz du jour'], ['yeux', 'Ouvre les yeux']].map(([id, titre]) => ({ id, titre }));
const nomParcours = (k) => {
  const m = k.match(/^(decouvrir-jesus|nouveau-converti)(?:-(\d+))?$/); if (!m) return k;
  return (m[1] === 'decouvrir-jesus' ? 'Découvrir Jésus' : 'Nouveau converti') + (m[2] ? ' · jour ' + m[2] : ' · page d\'accueil');
};
const JOURS_PAUL = THEMES.map((t) => ({ id: 'paul-' + t.jour, titre: dateLongue(t.jour) + ' · ' + t.titre }));
const STRICT = new Set(['priere-du-jour', 'theme-priere', 'j-ai-prie']);   // on n'affiche que ce qui existe encore
const TYPES = [
  ['enseignement', 'Enseignements', ENSEIGNEMENTS], ['priere-du-jour', 'Prier comme Paul : jours ouverts', JOURS_PAUL],
  ['theme-priere', 'Évangélisation : prières ouvertes', PRIERES], ['outil', 'Présenter l\'Évangile', OUTILS],
  ['approche', 'Approches d\'évangélisation', APPROCHES], ['article', 'Articles (évangéliser)', EVANGELISATION], ['dialogue', 'Dialogues', DIALOGUES],
  ['version-bible', 'Versions de la Bible choisies', [{ id: 'lsg', titre: 'Louis Segond' }, { id: 'dby', titre: 'Darby' }, { id: 'mar', titre: 'David Martin' }, { id: 'pgr', titre: 'Perret-Gentil et Rilliet' }, { id: 'kjv', titre: 'King James' }]],
  ['plan', 'Bible en un an', [{ id: 'commence-classique', titre: 'Plans commencés : classique' }, { id: 'commence-parallele', titre: 'Plans commencés : Ancien et Nouveau Testament' }, { id: 'commence-thematique', titre: 'Plans commencés : thématique (Yeshaya)' }, { id: 'chapitre-lu', titre: 'Chapitres lus' }, { id: 'jour-termine', titre: 'Jours de lecture terminés' }]],
    ['etape-priere', 'Prières sur mesure : jusqu\'où vont les gens', []], ['etape-nuit', 'Nuits de prière : jusqu\'où vont les gens', []], ['reprendre', 'Reprises appuyées (accueil)', []], ['parcours', 'Parcours (jours suivis)', []], ['j-ai-prie', '« J\'ai prié » (moments terminés)', [...JOURS_PAUL, ...PRIERES]], ['jeu', 'Jeux', NOMS_JEUX], ['questions-reussies', 'Enseignements compris (questions réussies)', ENSEIGNEMENTS],
];
const propre = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
const AUTRES_NOMS = { mesure: 'Prière sur mesure', priere: 'Prière sur mesure', nuit: 'Nuit de prière', jeune: 'Jeûne', enseignement: 'Enseignement', plan: 'Bible en un an' };
const nomDe = (liste, id) => (liste || []).find((x) => propre(x.id) === id)?.titre || AUTRES_NOMS[id] || (liste && liste.length > 5 && id.length > 12 ? '(contenu retiré) ' + id : id);
const NOMS_ACTIVITE = { nuit: 'Nuits de prière', priere: 'Prières sur mesure', enseignement: 'Enseignements', jeune: 'Jeûne', plan: 'Bible en un an' };
const NOMS_RUBRIQUES = { 'priere-jour': 'Prière du jour (Prier comme Paul)', 'priere-jours': 'Prier comme Paul : tous les jours', 'priere-evangelisation': 'Prière : Évangélisation', 'priere-nuit': 'Nuit de prière', 'priere-jeune': 'Jeûne',
  'priere-journal': 'Mon journal de prière', 'priere-pour-quelqu-un': 'Prier pour un proche', 'priere-proche': 'Prier pour un proche', 'priere-theme': 'Prière : fiche d\'évangélisation', 'priere-demander': 'Demander la prière', 'bible-livres': 'Bible : livres', 'bible-lire': 'Bible : lecture',
  'bible-plan': 'Bible en un an', 'bible-sujets': 'Bible : versets par sujet', 'bible-meditation': 'Méditation', 'grandir-enseignement': 'Enseignements (lecture)', 'grandir-enseignements': 'Enseignements (liste)', 'grandir-niveau': 'Enseignements : niveaux',
  'grandir-nouveau-converti': 'Nouveau converti', 'grandir-decouvrir-jesus': 'Découvrir Jésus', 'evangeliser-outil': 'Évangéliser : outils', 'evangeliser-approche': 'Évangéliser : approches', 'evangeliser-article': 'Évangéliser : articles' };
const nomRubrique = (k) => NOMS_RUBRIQUES[k] || k.replace(/-/g, ' › ');
const nomCompteur = (cle) => {
  const [t, d] = cle.split(':');
  if (t === 'ouverture') return 'Ouvertures · ' + (SECTIONS[d] || d);
  if (t === 'rubrique') return 'Rubrique · ' + nomRubrique(d);
  const ty = TYPES.find((x) => x[0] === t);
  if (ty && d) return ty[1] + ' · ' + nomDe(ty[2], d);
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
  const decisions = total((c) => c === 'decision' || c.startsWith('decision:'));
  const sections = parCle('ouverture').filter(([k]) => SECTIONS[k]);
  const maxSection = Math.max(1, ...sections.map(([, n]) => n));
  const parJour = {}; for (const l of L) if (l.cle.startsWith('decision') || l.cle === 'ouverture:accueil') { const o = parJour[l.jour] || (parJour[l.jour] = { d: 0, v: 0 }); if (l.cle.startsWith('decision')) o.d += l.n; else o.v += l.n; }
  const jourListe = Object.entries(parJour).sort();
  const actifsParJour = {}; for (const l of L) if (l.cle === 'appareil-actif') actifsParJour[l.jour] = (actifsParJour[l.jour] || 0) + l.n;
  const aujourdhui = new Date().toISOString().slice(0, 10), hier = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const valeursActifs = Object.values(actifsParJour);
  const moyenneActifs = valeursActifs.length ? Math.round(valeursActifs.reduce((a, b) => a + b, 0) / valeursActifs.length) : 0;
  const maxJour = Math.max(1, ...jourListe.map(([, o]) => o.v));

  // Le rapport en texte : tout ce que montre cette page, sans aucune donnée personnelle.
  const rapport = () => {
    const l = [];
    const pr = etat.presence, su = etat.suivi, ligne = (nom, v) => l.push(`- ${nom} : ${v}`);
    l.push(`RAPPORT YESHAYA · ${new Date().toLocaleString('fr-FR')} · période : ${jours} derniers jours (depuis le ${new Date(etat.depuis).toLocaleDateString('fr-FR')})`);
    if (pr) { l.push('', 'EN CE MOMENT'); ligne('Personnes connectées maintenant', pr.enLigne); ligne('Pointe de connectés aujourd\'hui', pr.pointeAujourdhui); ligne('Minutes passées dans l\'application aujourd\'hui', pr.minutesAujourdhui);
      if (pr.parHeure.length) ligne('Pointe par heure (heure du Cameroun)', pr.parHeure.map((h) => `${(+h.h + 1) % 24}h:${h.pointe}`).join(' ')); }
    l.push('', 'AUDIENCE');
    if (etat.debut) ligne('Téléphones depuis le début', etat.debut.appareils);
    ligne('Nouveaux téléphones sur la période', total((c) => c === 'nouvel-appareil'));
    ligne('Actifs aujourd\'hui (jour UTC)', actifsParJour[aujourdhui] || 0); ligne('Actifs hier', actifsParJour[hier] || 0); ligne('Retours (téléphone qui revient un autre jour)', total((c) => c === 'appareil-revenu')); ligne('Reprises appuyées depuis l\'accueil', total((c) => c.startsWith('reprendre:'))); ligne('Record d\'actifs en un jour', Math.max(0, ...valeursActifs)); ligne('Actifs par jour (moyenne)', moyenneActifs);
    ligne('Décisions pour Jésus', decisions); ligne('Retours à Jésus', total((c) => c.startsWith('retour:')));
    ligne('Sujets de prière priés', total((c) => c === 'sujet-prie')); ligne('Demandes de prière envoyées', total((c) => c === 'demande-priere'));
    ligne('Enseignements ouverts', total((c) => c.startsWith('enseignement:'))); ligne('Enseignements terminés', parCle('termine').find(([x]) => x === 'enseignement')?.[1] || 0);
    if (su) { l.push('', 'SUIVI DES NOUVEAUX CONVERTIS'); ligne('Suivis créés', su.crees); ligne('Convertis reliés', su.rejoints); ligne('Nouveaux suivis (7 j)', su.nouveaux7); ligne('Suivis actifs (14 j)', su.actifs14); ligne('Suivis endormis (30 j)', su.endormis); ligne('Codes jamais utilisés (3 j+)', su.attenteCode); ligne('Rendez-vous à venir', su.rdvAVenir); ligne('Thèmes du carnet remplis', su.carnets); }
    const ct = parCle('commence');
    if (ct.length) { l.push('', 'COMMENCER ET FINIR'); for (const [k, n] of ct) { const f = parCle('termine').find(([x]) => x === k)?.[1] || 0; ligne(NOMS_ACTIVITE[k] || k, `${f} terminés sur ${n} commencés (${Math.round((f / n) * 100)} %)`); } }
    if (pr?.uniques) { l.push('', 'PERSONNES DIFFÉRENTES (un téléphone = une personne)'); ligne('En ce moment', pr.uniques.maintenant); ligne('24 dernières heures', pr.uniques.h24); ligne('7 derniers jours', pr.uniques.j7); ligne('30 derniers jours', pr.uniques.j30); ligne('Depuis le début du comptage par téléphone', pr.uniques.tous); }
    if (parCle('rubrique').length) { l.push('', 'RUBRIQUES LES PLUS OUVERTES'); for (const [k, n] of parCle('rubrique').slice(0, 25)) ligne(nomRubrique(k), n); }
    l.push('', 'OÙ VONT LES UTILISATEURS (ouvertures)'); for (const [k, n] of sections) ligne(SECTIONS[k], n);
    for (const [t, libelle, liste] of TYPES) { const x = parType(t, liste); if (!x.length) continue; l.push('', libelle.toUpperCase()); for (const [k, n] of x.slice(0, 15)) ligne(t === 'parcours' ? nomParcours(k) : t.startsWith('etape-') ? k.replace('a-', '') + ' % atteint' : nomDe(liste, k), n); }
    l.push('', 'DEMANDES DE PRIÈRE : ' + (etat.requetes || []).filter((r) => !r.lu).length + ' nouvelle(s) sur ' + (etat.requetes || []).length + ' (contenu non inclus dans ce rapport)');
    return l.join('\n');
  };

  return (
    <div class="page admin">
      <div class="segments admin-onglets" role="group" aria-label="Rubriques de l'administration">
        {[['publier', 'Publier'], ['demandes', 'Demandes' + (nouvelles ? ' (' + nouvelles + ')' : '')], ['chiffres', 'Chiffres'], ['plus', 'Plus']].map(([k, t]) => <button aria-pressed={onglet === k} onClick={() => changerOnglet(k)}>{t}</button>)}
      </div>
      <p class="admin-resume">{etat.presence && <span><b>{nombre(etat.presence.enLigne)}</b> connecté{etat.presence.enLigne > 1 ? 's' : ''} maintenant</span>}<span><b>{nombre(Math.max(actifsParJour[aujourdhui] || 0, etat.presence?.uniquesParJour?.find((x) => x.jour === aujourdhui)?.n || 0, etat.presence?.uniques?.maintenant || 0))}</b> actifs aujourd'hui</span><span><b>{nouvelles}</b> demande{nouvelles > 1 ? 's' : ''} de prière nouvelle{nouvelles > 1 ? 's' : ''}</span></p>
      {onglet === 'publier' && <Publier mdp={mdp} />}
      {onglet === 'demandes' && <Requetes liste={etat.requetes} mdp={mdp} recharger={() => charger()} />}
      {onglet === 'plus' && <>
        <CetAppareil />
        <section class="carte bloc"><h3>Quitter l'espace administrateur</h3>
          <p class="ligne__desc">Sur un téléphone partagé, sors toujours de l'espace administrateur.</p>
          <button class="bouton bouton--contour" onClick={() => { try { sessionStorage.removeItem('yeshaya:admin'); } catch {} setMdp(''); setEtat({ charge: false }); }}>Se déconnecter</button></section>
      </>}
      {onglet === 'chiffres' && <>
      <div class="segments" role="group" aria-label="Période" style="margin-top:12px">
        {[7, 30, 90, 365].map((j) => <button aria-pressed={jours === j} onClick={() => setJours(j)}>{j} j</button>)}
      </div>
      <p class="ligne__desc" style="margin:8px 4px">Depuis le {new Date(etat.depuis).toLocaleDateString('fr-FR')}. Tous les téléphones qui ouvrent Yeshaya sont comptés, sans nom ni identifiant. Chaque téléphone compte une fois par jour (une personne avec deux téléphones compte deux fois).</p>
      {(() => { try { return localStorage.getItem('yeshaya:ne-pas-compter') === '1'; } catch { return false; } })() && <p class="carte bloc" style="border-color:var(--or)"><b>Ce téléphone n'est pas compté</b> (case cochée dans Plus → Cet appareil). Tu ne te vois donc pas dans « connectés maintenant ».</p>}
      {etat.presence && <section class="carte bloc admin__moment">
        <h3>En ce moment</h3>
        <div class="admin__direct"><b>{nombre(etat.presence.enLigne)}</b><span>personne{etat.presence.enLigne > 1 ? 's' : ''} connectée{etat.presence.enLigne > 1 ? 's' : ''} en ce moment<br /><small>application ouverte à l'écran · mis à jour {new Date(etat.majLe).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</small></span></div>
        {etat.presence.uniques && <div class="admin__uniques">
          <p class="admin__ligne"><span>Personnes différentes, ces 24 dernières heures</span><b>{nombre(etat.presence.uniques.h24)}</b></p>
          <p class="admin__ligne"><span>Personnes différentes, ces 7 derniers jours</span><b>{nombre(etat.presence.uniques.j7)}</b></p>
          <p class="admin__ligne"><span>Personnes différentes, ces 30 derniers jours</span><b>{nombre(etat.presence.uniques.j30)}</b></p>
          <p class="admin__ligne"><span>Téléphones comptés depuis le début de ce nouveau comptage</span><b>{nombre(etat.presence.uniques.tous)}</b></p>
          <p class="ligne__desc">Un téléphone = une personne. Le comptage par téléphone commence à la mise en ligne de cette version : les chiffres montent à mesure que les téléphones se mettent à jour.</p>
        </div>}
        <p class="ligne__desc">Aujourd'hui : pointe de <b>{nombre(etat.presence.pointeAujourdhui)}</b> connectés en même temps · <b>{nombre(etat.presence.minutesAujourdhui)}</b> minutes passées dans l'application.</p>
        {etat.presence.parHeure.length > 0 && <div class="admin__jours admin__heures" title="Pointe de connectés, heure par heure (UTC)">{etat.presence.parHeure.map((h) => <span title={`${(+h.h + 1) % 24} h (Cameroun) : pointe ${h.pointe}`} style={{ height: Math.max(6, (h.pointe / Math.max(1, ...etat.presence.parHeure.map((x) => x.pointe))) * 100) + '%' }} />)}</div>}
        {etat.presence.parHeure.length > 0 && <p class="ligne__desc">Barres : pointe de connectés heure par heure, de {(+etat.presence.parHeure[0].h + 1) % 24} h à {(+etat.presence.parHeure[etat.presence.parHeure.length - 1].h + 1) % 24} h, heure du Cameroun. Le comptage réel commence le {etat.presence.depuis ? new Date(etat.presence.depuis + ':00Z').toLocaleDateString('fr-FR') : 'jour de la mise à jour'}.</p>}
      </section>}
      {etat.debut && <section class="carte bloc"><h3>Depuis le début</h3>
        <p class="admin__ligne"><span>Téléphones qui ont ouvert Yeshaya</span><b>{nombre(etat.debut.appareils)}</b></p>
        {etat.debut.premierJour && <p class="ligne__desc">Premier comptage : {new Date(etat.debut.premierJour).toLocaleDateString('fr-FR')}. Un téléphone compte une fois ; une personne qui a deux téléphones, ou qui efface ses données, compte deux fois. Avant la mise à jour du 2 décembre, seuls ceux qui avaient accepté étaient comptés : les premiers chiffres sont donc trop bas.</p>}
      </section>}
      {parCle('rubrique').length > 0 && <section class="carte bloc"><h3>Rubriques les plus ouvertes</h3>
        {parCle('rubrique').slice(0, 25).map(([k, n]) => <p class="admin__ligne"><span>{nomRubrique(k)}</span><b>{nombre(n)}</b></p>)}</section>}
      <Historique mdp={mdp} nomCompteur={nomCompteur} />
      <div class="admin__actions carte bloc">
        <h3>Envoyer ce rapport</h3>
        <p class="ligne__desc">Tout ce que tu vois ici, en un seul texte, pour me l'envoyer sans captures.</p>
        <div class="verset__actions">
          <button class="bouton bouton--or bouton--petit" onClick={async () => { await copier(rapport()); notifier('Rapport copié : colle-le dans ta conversation'); }}><Icone nom="copier" taille={18} /> Copier le rapport</button>
          <button class="bouton bouton--contour bouton--petit" onClick={() => partager({ titre: 'Rapport Yeshaya', texte: rapport() })}><Icone nom="partager" taille={18} /> Partager</button>
          <button class="bouton bouton--contour bouton--petit" onClick={() => window.print()}><Icone nom="telecharger" taille={18} /> Enregistrer en PDF</button>
        </div>
      </div>
      <div class="admin__chiffres">
        <div class="carte"><b>{nombre(total((c) => c === 'nouvel-appareil'))}</b><span>nouveaux téléphones sur la période</span></div>
        <div class="carte"><b>{nombre(Math.max(actifsParJour[aujourdhui] || 0, etat.presence?.uniquesParJour?.find((x) => x.jour === aujourdhui)?.n || 0, etat.presence?.uniques?.maintenant || 0))}</b><span>personnes actives aujourd'hui (depuis minuit UTC)</span></div>
        <div class="carte"><b>{nombre(actifsParJour[hier] || 0)}</b><span>personnes actives hier</span></div>
        <div class="carte"><b>{nombre(total((c) => c === 'appareil-revenu'))}</b><span>retours : un téléphone qui revient un autre jour</span></div>
        <div class="carte"><b>{nombre(Math.max(0, ...valeursActifs))}</b><span>record de personnes actives en un jour</span></div>
        <div class="carte"><b>{nombre(moyenneActifs)}</b><span>personnes actives par jour (moyenne)</span></div>
        <div class="carte"><b>{nombre(decisions)}</b><span>ont dit avoir donné leur vie à Jésus</span></div>
        <div class="carte"><b>{nombre(total((c) => c.startsWith('retour:')))}</b><span>ont prié pour revenir à Jésus</span></div>
        <div class="carte"><b>{nombre(total((c) => c === 'sujet-prie'))}</b><span>sujets de prière priés</span></div>
        <div class="carte"><b>{nombre(total((c) => c === 'demande-priere'))}</b><span>demandes de prière envoyées</span></div>
        <div class="carte"><b>{nombre(total((c) => c.startsWith('enseignement:')))}</b><span>enseignements ouverts</span></div>
        <div class="carte"><b>{nombre(parCle('termine').find(([x]) => x === 'enseignement')?.[1] || 0)}</b><span>enseignements terminés</span></div>
      </div>
      {etat.suivi && <section class="carte bloc"><h3>Suivi des nouveaux convertis</h3>
        <p class="ligne__desc">Totaux exacts, comptés sur le serveur (pas besoin que la personne ait accepté les statistiques). Aucun prénom ni aucune réponse n'apparaît ici.</p>
        <div class="admin__chiffres">
          <div class="carte"><b>{nombre(etat.suivi.crees)}</b><span>suivis créés par des bergers</span></div>
          <div class="carte"><b>{nombre(etat.suivi.rejoints)}</b><span>nouveaux convertis reliés à leur berger</span></div>
          <div class="carte"><b>{nombre(etat.suivi.nouveaux7)}</b><span>nouveaux suivis ces 7 jours</span></div>
          <div class="carte"><b>{nombre(etat.suivi.actifs14)}</b><span>suivis actifs ces 14 jours</span></div>
          <div class="carte"><b>{nombre(etat.suivi.endormis)}</b><span>suivis endormis (rien depuis 30 jours)</span></div>
          <div class="carte"><b>{nombre(etat.suivi.attenteCode)}</b><span>codes jamais utilisés (plus de 3 jours)</span></div>
          <div class="carte"><b>{nombre(etat.suivi.rdvAVenir)}</b><span>rendez-vous à venir</span></div>
          <div class="carte"><b>{nombre(etat.suivi.carnets)}</b><span>pas du carnet remplis par les convertis</span></div>
        </div></section>}
      {parCle('commence').length > 0 && <section class="carte bloc"><h3>Commencer et finir</h3>
        <p class="ligne__desc">Combien de personnes vont jusqu'au bout de ce qu'elles commencent. Un taux bas veut dire que la rubrique est trop longue, trop lourde, ou pas assez fluide.</p>
        {parCle('commence').map(([k, n]) => { const f = parCle('termine').find(([x]) => x === k)?.[1] || 0; return <p class="admin__ligne"><span>{NOMS_ACTIVITE[k] || k}</span><b>{nombre(f)} sur {nombre(n)} · {Math.round((f / n) * 100)} %</b></p>; })}
      </section>}
      {decisions > 0 && <section class="carte bloc"><h3>D'où viennent les décisions</h3>
        {parCle('decision').map(([k, n]) => <p class="admin__ligne"><span>{k === 'parcours' ? 'Parcours Nouveau converti' : k === 'app' ? 'Autre' : nomDe([...OUTILS, ...APPROCHES, ...DIALOGUES], k)}</span><b>{n}</b></p>)}</section>}
      <section class="carte bloc"><h3>Où vont les utilisateurs</h3>
        {sections.map(([k, n]) => <div class="admin__barre"><span>{SECTIONS[k]}</span><i style={{ width: (n / maxSection) * 100 + '%' }} /><b>{nombre(n)}</b></div>)}
        {!sections.length && <p class="ligne__desc">Pas encore de données.</p>}
      </section>
      {jourListe.length > 1 && <section class="carte bloc"><h3>Jour par jour</h3><p class="ligne__desc">Barre : ouvertures de l'application · point doré : décisions</p>
        <div class="admin__jours">{jourListe.map(([j, o]) => <span title={`${j} : ${o.v} ouvertures, ${o.d} décisions`} style={{ height: Math.max(4, (o.v / maxJour) * 100) + '%' }}>{o.d > 0 && <em />}</span>)}</div></section>}
      {TYPES.map(([t, libelle, liste]) => { const l = t.startsWith('etape-') ? parCle(t).sort((a, b) => +a[0].slice(2) - +b[0].slice(2)) : parType(t, liste); return l.length > 0 && (
        <section class="carte bloc"><h3>{libelle}</h3>{l.slice(0, 15).map(([k, n]) => <p class="admin__ligne"><span>{t === 'parcours' ? nomParcours(k) : t.startsWith('etape-') ? k.replace('a-', '') + ' % du parcours atteint' : nomDe(liste, k)}</span><b>{nombre(n)}</b></p>)}</section>); })}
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
      <h2 class="titre-section">Demandes de prière ({nonLues} nouvelle{nonLues > 1 ? 's' : ''})</h2>
      <p class="ligne__desc" style="margin:0 4px 8px">Envoyées depuis « Demander la prière ». Elles s'effacent toutes seules après 12 mois.</p>
      {!liste.length && <p class="ligne__desc">Aucune demande pour le moment.</p>}
      {liste.map((r) => (
        <section class={'carte bloc requete' + (r.lu ? ' requete--lue' : '')}>
          <p class="ligne__desc">{new Date(r.recu).toLocaleString('fr-FR')}{r.prenom ? ' · ' + r.prenom : ''}</p>
          <p>{r.texte}</p>
          {r.repondre ? <p><b>Souhaite être recontacté :</b> {r.contact}</p> : null}
          <div class="verset__actions">
            <button class="bouton bouton--petit bouton--contour" onClick={() => action('PATCH', r.id, r.lu ? '&lu=0' : '&lu=1')}>{r.lu ? 'Remettre en prière' : "J'ai prié"}</button>
            <button class="bouton bouton--petit bouton--contour" onClick={() => confirm('Supprimer cette demande ?') && action('DELETE', r.id)}>Supprimer</button>
          </div>
        </section>
      ))}
    </>
  );
}

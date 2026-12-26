// Prier en couple : relier les deux téléphones, lire ensemble, prier phase après phase, et voir la fidélité de chacun.
import { useState, useEffect, useRef } from 'preact/hooks';
import { Icone, Vignette } from '../../composants/Icone.jsx';
import { TexteRefs } from '../../composants/TexteRefs.jsx';
import { notifier } from '../../composants/Notification.jsx';
import { useConcentre, lireProgres, garderProgres, effacerProgres } from '../../composants/PileCartes.jsx';
import { useSignal } from '../../outils/signal.js';
import { copier } from '../../outils/partage.js';
import { voix, lireAVoixHaute, arreterVoix } from '../../audio/voix.js';
import { adapter, profilDe, aujourdhui, retirer, pq } from '../../donnees/pourQuelquun.js';
import { chargerProgramme, POUR_QUELQUUN } from '../../donnees/contenu.js';
import { leJour } from '../../outils/jour.js';
import { noterPriere } from '../../donnees/priere.js';
import { compter } from '../../donnees/mesure.js';
import { extraireCode, formaterCode } from '../../donnees/suivi.js';
import { lien, mesHeures, heure, AUTRE, prenomDe, direHeure, creerLien, rejoindre, synchroniser, ouvrirPriere, finirPriere, maFinDuJour, autreAujourdhui, envoyerPlace, appeler, rouvrir, quitter, oublierArret, notifsPossibles, prevu, proposer, accepter, prochain, agenda, dureeNuit, minutesDe, NUIT, estNuit, nomSoiree, ficheSoiree, jourDe, fichierDe, activerNotifs, couperNotifs, fidelite } from '../../donnees/couple.js';

const ID = 'couple-31';
const BENEDICTION = "Que l’Éternel te bénisse, et qu’il te garde ! Que l’Éternel fasse luire sa face sur toi, et qu’il t’accorde sa grâce ! Que l’Éternel tourne sa face vers toi, et qu’il te donne la paix ! (Nombres 6.24-26)";
const envoyer = (texte) => { if (navigator.share) navigator.share({ text: texte }).catch(() => {}); else open('https://wa.me/?text=' + encodeURIComponent(texte), '_blank'); };
const adresse = () => location.origin + '/#/priere/couple';

// Le code et le prénom sont seuls sur leur ligne : sur WhatsApp, un appui long les copie sans le reste.
export const messageCouple = (code, deMoi, a) => `${a}, prions ensemble chaque jour, même quand nous sommes loin.

Ouvre ce lien dans Yeshaya :
${adresse()}?code=${code}&prenom=${encodeURIComponent(a)}

Ou touche « Prière », « Prier en couple », puis « J'ai reçu un code ».

Le code :
${code}

Ton prénom à écrire :
${a}

${deMoi}`;

// ---------- J'ai reçu un code ----------
export function EntrerCode({ code = '', prenom = '', retour }) {
  const [t, setT] = useState(code), [p, setP] = useState(prenom), [e, setE] = useState(''), [attente, setAttente] = useState(false);
  // Le message entier peut être collé : le code et le prénom y sont retrouvés.
  const coller = (x) => { setE(''); setT(x); const c = extraireCode(x), m = /prénom à écrire\s*:\s*([^\n]+)/i.exec(x); if (c && x.length > 12) { setT(formaterCode(c)); if (m) setP(m[1].trim()); } };
  const valider = async () => {
    const c = extraireCode(t); if (!c) return setE('Ce code n\'est pas complet. Il ressemble à ABC-1234.');
    setAttente(true); setE('');
    try { await rejoindre(c, p.trim()); compter('pour-quelqu-un', 'couple-lien'); notifier('Vos deux téléphones sont reliés.'); location.hash = '#/priere/couple'; retour?.(); scrollTo(0, 0); }
    catch (x) { setE(x.message); } finally { setAttente(false); }
  };
  return (
    <section class="carte bloc pq-reglages">
      <label class="pq-question" for="cp-code">Le code reçu, ou tout le message</label>
      <textarea id="cp-code" class="champ" rows="2" value={t} placeholder="ABC-1234" autocapitalize="characters" onInput={(x) => coller(x.currentTarget.value)} />
      <label class="pq-question" for="cp-prenom">Ton prénom</label>
      <input id="cp-prenom" class="champ" value={p} maxLength={40} placeholder="Comme dans le message" onInput={(x) => setP(x.currentTarget.value)} />
      {e && <p class="cp-erreur" role="alert">{e}</p>}
      <button class="bouton bouton--or" style="width:100%;margin-top:16px" disabled={!t.trim() || !p.trim() || attente} onClick={valider}>{attente ? 'Un instant…' : 'Prier ensemble'}</button>
      {retour && <button class="lien" style="margin-top:12px" onClick={retour}>Je n'ai pas de code</button>}
    </section>
  );
}

// ---------- Relier l'autre téléphone ----------
export function LienCouple({ c }) {
  const l = useSignal(lien), [ouvert, setOuvert] = useState(false), [recu, setRecu] = useState(false), [att, setAtt] = useState(false), [arret, setArret] = useState('');
  const faire = async (f, dit) => { setAtt(true); try { await f(); dit && notifier(dit); return true; } catch (e) { notifier(e.message); return false; } finally { setAtt(false); } };
  const copie = async (quoi, texte) => notifier((await copier(texte)) ? quoi + ' copié' : 'Copie impossible sur ce téléphone');
  if (l?.arret) return <section class="carte bloc"><p class="pq-p" style="margin-top:0">Le lien entre vos deux téléphones est coupé. Vos jours de prière sont gardés ici, et tu peux continuer.</p><button class="bouton bouton--contour" style="width:100%" onClick={oublierArret}>J'ai compris</button></section>;
  if (recu) return <EntrerCode retour={() => setRecu(false)} />;
  if (!l?.cle) return (
    <section class="carte bloc cp-lien">
      <h2>Prier ensemble, même loin.</h2>
      <p class="pq-p">Reliez vos deux téléphones : vous aurez les mêmes sujets, le même jour, et chacun saura quand l'autre prie.</p>
      {ouvert ? <><p class="pq-question">Qui tient ce téléphone ?</p>
        <div class="segments">{[['mari', c.nom], ['epouse', c.conjoint]].map(([r, n]) => <button type="button" disabled={att} onClick={() => faire(() => creerLien(r))}>{n}</button>)}</div>
        <p class="ligne__desc" style="margin-top:12px">Vos prénoms, ceux de vos enfants, le jour où vous en êtes et vos heures de prière passent par notre serveur pour arriver sur l'autre téléphone. Ce que vous dites à Dieu n'est jamais envoyé.</p></>
        : <><button class="bouton bouton--or" style="width:100%" onClick={() => setOuvert(true)}><Icone nom="partager" taille={18} /> Inviter mon conjoint</button>
          <button class="bouton bouton--contour" style="width:100%;margin-top:8px" onClick={() => setRecu(true)}>J'ai reçu un code</button>
          <p class="ligne__desc" style="margin:12px 0 0">Tu peux aussi continuer seul, ou à deux sur ce téléphone. Rien d'autre ne change.</p></>}
    </section>);
  const a = prenomDe(AUTRE[l.moi], c), moi = prenomDe(l.moi, c), msg = messageCouple(l.code, moi, a);
  if (!l.relie) return (
    <section class="carte bloc acc-code-carte cp-lien">
      <h2>Le code pour {a}.</h2>
      <p class="acc-code-grand" onClick={() => copie('Code', l.code)}>{l.code}</p>
      <div class="acc-code-boutons">
        <button class="bouton bouton--contour bouton--petit" onClick={() => copie('Code', l.code)}><Icone nom="copier" taille={16} /> Copier le code</button>
        <button class="bouton bouton--contour bouton--petit" onClick={() => copie('Prénom', a)}><Icone nom="copier" taille={16} /> Copier le prénom</button>
      </div>
      <p class="ligne__desc">Prénom à écrire : <b class="acc-selection">{a}</b></p>
      <button class="bouton bouton--or" style="width:100%" onClick={() => envoyer(msg)}><Icone nom="partager" taille={18} /> Envoyer le code à {a}</button>
      <button class="bouton bouton--contour" style="width:100%;margin-top:8px" onClick={() => copie('Message', msg)}><Icone nom="copier" taille={18} /> Copier le message</button>
      <button class="lien" style="margin-top:12px" disabled={att} onClick={async () => { if (await faire(synchroniser)) notifier(lien.valeur.relie ? `${a} est là.` : `${a} n'a pas encore entré le code.`); }}>{a} a entré le code ?</button>
      <p class="ligne__desc">En attendant, tu peux commencer à prier. {a} te retrouvera au même jour.</p>
      <button class="lien" disabled={att} onClick={() => faire(quitter)}>Annuler cette invitation</button>
    </section>);
  return (
    <details class="carte bloc pq-comment"><summary><Icone nom="groupe" taille={18} /> Relié avec {a}</summary>
      <button class="bouton bouton--contour" style="width:100%" disabled={att} onClick={() => (l.notif ? faire(couperNotifs, 'Notifications arrêtées sur ce téléphone.') : faire(activerNotifs, 'Notifications activées.'))}><Icone nom="cloche" taille={18} /> {l.notif ? 'Arrêter les notifications' : 'Activer les notifications'}</button>
      {arret === 'tel' ? <p class="pq-attente" style="display:grid"><span>L'ancien téléphone de {a} ne sera plus relié. Le code servira une nouvelle fois.</span><button class="bouton bouton--contour" disabled={att} onClick={() => faire(rouvrir).then(() => setArret(''))}>Continuer</button></p>
        : <button class="bouton bouton--contour" style="width:100%;margin-top:8px" onClick={() => setArret('tel')}>{a} a changé de téléphone</button>}
      {arret === 'fin' ? <p class="pq-attente" style="display:grid"><span>Tes heures de prière seront effacées du serveur. Le programme reste sur ce téléphone.</span><button class="bouton bouton--contour" disabled={att} onClick={() => faire(quitter)}>Oui, couper le lien</button></p>
        : <button class="lien" style="display:block;margin:12px auto 0" onClick={() => setArret('fin')}>Couper le lien</button>}
    </details>);
}

// ---------- L'autre, aujourd'hui ----------
export function AutreAujourdhui({ c, bouton = true }) {
  const l = useSignal(lien); useSignal(mesHeures);
  const [att, setAtt] = useState(false);
  if (!l?.relie) return null;
  const a = prenomDe(AUTRE[l.moi], c), x = autreAujourdhui(l), fini = maFinDuJour();
  const inviter = async () => {
    setAtt(true);
    try { await appeler(); notifier(`${a} vient de recevoir ton appel.`); }
    catch (e) { if (/activé les notifications/.test(e.message)) envoyer(`${a}, je t'attends pour prier : ${adresse()}`); else notifier(e.message); } finally { setAtt(false); }
  };
  return (
    <section class="carte bloc cp-autre">
      <p class="cp-autre__etat"><i class={x?.fin ? 'cp-point cp-point--fini' : x ? 'cp-point cp-point--ici' : 'cp-point'} />
        <span>{x?.fin ? <><b>{a} a prié aujourd'hui.</b> Terminé à {direHeure(x.fin)}.{fini ? '' : ' À ton tour.'}</> : x ? <><b>{a} a ouvert la prière.</b> À {direHeure(x.debut)}.</> : <b>{a} n'a pas encore ouvert la prière.</b>}</span></p>
      {fini && x?.fin ? <p class="cp-encourage">Vous avez prié tous les deux aujourd'hui. Merci, Seigneur.</p>
        : bouton && !x?.fin && <button class="bouton bouton--contour" style="width:100%" disabled={att} onClick={inviter}><Icone nom="cloche" taille={18} /> Dire à {a} : « Je t'attends »</button>}
      {!l.notif && notifsPossibles() && Notification.permission !== 'denied' && <button class="lien" style="margin-top:10px" disabled={att} onClick={async () => { setAtt(true); try { await activerNotifs(); notifier('Notifications activées.'); } catch (e) { notifier(e.message); } finally { setAtt(false); } }}>Être prévenu quand {a} prie</button>}
    </section>);
}

// ---------- Le rendez-vous : la même heure chaque jour, et les nuits de prière ----------
const SEMAINE = [[1, 'Lun'], [2, 'Mar'], [3, 'Mer'], [4, 'Jeu'], [5, 'Ven'], [6, 'Sam'], [0, 'Dim']];
const direH = (h) => direHeure(h).replace(/\u00a000$/, '');
const direDuree = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}`);
const direJours = (l) => (l.length === 7 ? 'tous les jours' : SEMAINE.filter(([j]) => l.includes(j)).map(([, t]) => t.toLowerCase()).join(', '));
const direNuit = (x) => { const [a, m, j] = x.date.split('-').map(Number); return `${new Date(a, m - 1, j).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}, de ${direH(x.debut)} à ${direH(x.fin)}`; };
const samedi = () => { const d = new Date(); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7)); return aujourdhui(d); };
export function RendezVous({ c }) {
  const l = useSignal(lien), p = useSignal(prevu), relie = !!l?.relie, a = relie ? prenomDe(AUTRE[l.moi], c) : '';
  const [edit, setEdit] = useState(null), [att, setAtt] = useState(false), [, battre] = useState(0);
  useEffect(() => { const t = setInterval(() => battre((x) => x + 1), 30000); return () => clearInterval(t); }, []);
  const faire = async (f, dit) => { setAtt(true); try { await f(); dit && notifier(dit); setEdit(null); } catch (e) { notifier(e.message); } finally { setAtt(false); } };
  const suivant = prochain(p), min = suivant && Math.ceil((suivant.d - Date.now()) / 6e4);
  const neuve = { quoi: 'nuit', date: samedi(), debut: '22:00', fin: '01:00' }, louange = p.nuit && !estNuit(p.nuit.fiche);
  const tropTard = edit?.quoi === 'nuit' && edit.date && edit.debut && edit.fin && !prochain({ nuit: { ...edit, ok: true } });
  const genre = (l) => setEdit({ ...edit, louange: l, ...(l ? { debut: '20:00', fin: '21:00' } : { debut: '22:00', fin: '01:00' }) });
  const etat = (quoi, x, dire) => !x ? null : relie && !x.ok && x.par !== l.moi
    ? <><p class="cp-rdv"><b>{a} propose {dire}.</b></p><button class="bouton bouton--or" style="width:100%" disabled={att} onClick={() => faire(() => accepter(quoi), 'C\'est convenu.')}>D'accord</button></>
    : <><p class="cp-rdv"><b>{dire.replace(/^./, (y) => y.toUpperCase())}</b>{relie && !x.ok && <span>{a} doit encore répondre.</span>}</p>
      {x.ok && <button class="bouton bouton--contour" style="width:100%" onClick={() => agenda(quoi)}><Icone nom="cloche" taille={18} /> Faire sonner mon téléphone</button>}</>;
  const Boutons = (valeur, pret) => <><button class="bouton bouton--or" style="width:100%;margin-top:14px" disabled={att || !pret} onClick={() => faire(() => proposer(edit.quoi, valeur), relie ? `${a} va recevoir ta proposition.` : 'C\'est enregistré.')}>{relie ? `Proposer à ${a}` : 'Enregistrer'}</button><button class="lien" style="margin-top:12px" onClick={() => setEdit(null)}>Annuler</button></>;
  const passee = p.nuit && !prochain({ nuit: { ...p.nuit, ok: true } });
  return (
    <section class="carte bloc cp-lien cp-rendezvous">
      <h2>Votre rendez-vous.</h2>
      {suivant && <p class="cp-compte">{min <= 0 ? <b>{suivant.nuit ? `Votre ${nomSoiree(suivant.nuit.fiche).toLowerCase()} a commencé.` : 'C\'est votre heure.'}</b> : <>{suivant.nuit ? nomSoiree(suivant.nuit.fiche) + ' dans' : 'On se retrouve dans'} <b>{min < 60 ? `${min} min` : min < 1440 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}` : `${Math.floor(min / 1440)} jour${min >= 2880 ? 's' : ''}`}</b></>}</p>}
      {edit?.quoi === 'rdv' ? <><label class="pq-question" for="cp-heure">À quelle heure ?</label><input id="cp-heure" type="time" class="champ" value={edit.heure} onInput={(x) => setEdit({ ...edit, heure: x.currentTarget.value })} />
        <p class="pq-question">Quels jours ?</p><div class="chips cp-jours">{SEMAINE.map(([j, t]) => <button type="button" class={'chip' + (edit.jours.includes(j) ? ' chip--actif' : '')} aria-pressed={edit.jours.includes(j)} onClick={() => setEdit({ ...edit, jours: edit.jours.includes(j) ? edit.jours.filter((y) => y !== j) : [...edit.jours, j].sort() })}>{t}</button>)}</div>
        {Boutons({ heure: edit.heure, jours: edit.jours }, edit.heure && edit.jours.length)}</>
        : <>{p.rdv ? etat('rdv', p.rdv, `${direH(p.rdv.heure)}, ${direJours(p.rdv.jours)}`) : <p class="pq-p" style="margin-top:0">Choisissez une heure, et retrouvez-vous chaque jour devant Dieu, où que vous soyez.</p>}
          <button class={'bouton ' + (p.rdv ? 'bouton--contour' : 'bouton--or')} style="width:100%;margin-top:8px" onClick={() => setEdit({ quoi: 'rdv', heure: p.rdv?.heure || '21:00', jours: p.rdv?.jours || [0, 1, 2, 3, 4, 5, 6] })}>{p.rdv ? 'Changer l\'heure' : 'Choisir notre heure'}</button></>}
      <h3 class="cp-sous"><Icone nom={louange ? 'musique' : 'lune'} taille={20} /> {louange ? 'Soirée de louange' : 'Nuit de prière'}</h3>
      {edit?.quoi === 'nuit' ? <><div class="segments" style="margin-bottom:4px" role="group" aria-label="Nuit ou soirée"><button type="button" aria-pressed={!edit.louange} onClick={() => genre(false)}>Nuit de prière</button><button type="button" aria-pressed={!!edit.louange} onClick={() => genre(true)}>Soirée de louange</button></div><label class="pq-question" for="cp-date">Quel soir ?</label><input id="cp-date" type="date" class="champ" min={aujourdhui()} value={edit.date} onInput={(x) => setEdit({ ...edit, date: x.currentTarget.value })} />
        <p class="pq-question">De quelle heure à quelle heure ?</p>
        <div class="chips">{(edit.louange ? [['20:00', '21:00'], ['21:00', '22:00'], ['20:00', '22:00']] : [['22:00', '00:00'], ['22:00', '01:00'], ['22:00', '04:30']]).map(([d, f]) => { const oui = edit.debut === d && edit.fin === f; return <button type="button" class={'chip' + (oui ? ' chip--actif' : '')} aria-pressed={oui} onClick={() => setEdit({ ...edit, debut: d, fin: f })}>{direH(d)} à {f === '00:00' ? 'minuit' : direH(f)}</button>; })}</div>
        <div class="cp-deux"><label>Début<input type="time" class="champ" value={edit.debut} onInput={(x) => setEdit({ ...edit, debut: x.currentTarget.value })} /></label><label>Fin<input type="time" class="champ" value={edit.fin} onInput={(x) => setEdit({ ...edit, fin: x.currentTarget.value })} /></label></div>
        {edit.debut && edit.fin && edit.debut !== edit.fin && <p class="ligne__desc" style="margin:8px 0 0">{direDuree(dureeNuit(edit))} {edit.louange ? 'de louange, sans rien demander.' : 'de prière. Le temps est partagé entre toutes les phases.'}</p>}
        {tropTard && <p class="cp-erreur" role="alert">Cette heure est déjà passée. Choisissez un autre soir.</p>}
        {Boutons({ date: edit.date, debut: edit.debut, fin: edit.fin, fiche: ficheSoiree(edit.date, edit.louange) }, edit.date && edit.debut && edit.fin && edit.debut !== edit.fin && !tropTard)}</>
        : p.nuit ? <>{passee ? <p class="cp-rdv"><b>Le moment prévu est passé.</b><span>Choisissez un autre soir quand vous serez prêts.</span></p> : etat('nuit', p.nuit, direNuit(p.nuit))}
          {!passee && suivant?.nuit && min <= 60 && <a class="bouton bouton--or" style="width:100%;margin-top:8px" href="#/priere/couple/nuit"><Icone nom={louange ? 'musique' : 'lune'} taille={18} /> {louange ? 'Entrer dans la louange' : 'Entrer dans la nuit de prière'}</a>}
          <button class="bouton bouton--contour" style="width:100%;margin-top:8px" onClick={() => setEdit({ quoi: 'nuit', ...p.nuit, louange, ...(passee ? { date: samedi() } : {}) })}>Changer ce moment</button>
          <button class="lien" style="margin-top:12px" disabled={att} onClick={() => faire(() => proposer('nuit', null), 'C\'est retiré.')}>Retirer ce moment</button></>
        : <><p class="pq-p" style="margin-top:0">Un week-end, trois heures ou presque toute la nuit : c'est vous qui décidez.</p><button class="bouton bouton--contour" style="width:100%" onClick={() => setEdit(neuve)}>Programmer une nuit ou une soirée</button></>}
    </section>);
}

// ---------- La fidélité ----------
const JOURS = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
const quand = (d) => { const [a, m, j] = d.split('-').map(Number); return new Date(a, m - 1, j); };
const direDate = (x) => (x ? `${quand(x.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}${x.fin ? ' à ' + direHeure(x.fin) : ''}` : '');
export function Fidelite({ c }) {
  const l = useSignal(lien), m = useSignal(mesHeures), f = fidelite(l, m), relie = !!l?.relie || (l?.jours || []).some((x) => x.role === f.autre);
  const total = f.mois.mari + f.mois.epouse; if (!total) return null;
  const lignes = relie ? [f.moi, f.autre] : [f.moi];
  const mot = !relie ? (f.mois[f.moi] > 1 ? 'Chaque jour de prière est une pierre dans votre maison. Continuez.' : 'Le premier jour est posé. Le deuxième vous attend.')
    : f.semaineDeux >= 6 ? 'Une semaine presque entière à deux devant Dieu. Gardez ce rendez-vous, il vous garde.'
    : f.semaineDeux >= 3 ? 'Votre rendez-vous prend racine. Choisissez une heure fixe, et tenez-la.'
    : f.semaineDeux >= 1 ? 'Vous vous êtes retrouvés devant Dieu cette semaine. Quel jour sera le prochain ?'
    : f.moisDeux ? 'Dieu vous attend sans reproche. Reprenez ce soir, là où vous êtes.' : 'Le même jour, tous les deux devant Dieu : commencez aujourd\'hui.';
  return (
    <section class="carte bloc cp-fidele">
      <h2>{relie ? 'Votre fidélité.' : 'Vos jours de prière.'}</h2>
      {relie && <p class="cp-grand"><b>{f.semaineDeux}</b><span>{f.semaineDeux > 1 ? 'jours priés' : 'jour prié'} par vous deux<br />ces sept derniers jours</span></p>}
      <div class="cp-semaine" role="img" aria-label={lignes.map((r) => `${relie ? prenomDe(r, c) : 'Prière'} : ${f.semaine.filter((d) => f.a(r, d)).length} jours sur 7`).join('. ')}>
        <span />{f.semaine.map((d) => <small>{JOURS[quand(d).getDay()]}</small>)}
        {lignes.map((r) => [<b>{relie ? prenomDe(r, c) : 'Prié'}</b>, ...f.semaine.map((d) => <i class={f.a(r, d) ? (relie && f.deux(d) ? 'cp-j cp-j--deux' : 'cp-j cp-j--un') : 'cp-j'}>{f.a(r, d) && <Icone nom="verifie" taille={14} />}</i>)])}
      </div>
      {relie && <p class="ligne__desc cp-legende"><i class="cp-j cp-j--deux" /> tous les deux <i class="cp-j cp-j--un" /> l'un de vous</p>}
      <ul class="cp-lignes">{lignes.map((r) => <li><b>{relie ? prenomDe(r, c) : 'En trente jours'}</b><span>{f.mois[r]} {f.mois[r] > 1 ? 'jours' : 'jour'}{relie ? ' en un mois' : ''}</span>{f.dernier[r] && <small>Dernière prière : {direDate(f.dernier[r])}</small>}</li>)}
        {relie && <li><b>Tous les deux</b><span>{f.moisDeux} {f.moisDeux > 1 ? 'jours' : 'jour'} en un mois</span></li>}</ul>
      <p class="cp-encourage">{mot}</p>
    </section>);
}

// ---------- La prière d'aujourd'hui : d'abord le texte à lire ensemble, puis la prière ----------
export function useProgramme(id) {
  const [d, setD] = useState(null);
  useEffect(() => { let ok = true; setD(null); chargerProgramme(id).then((x) => ok && setD({ ...x, de: id })).catch(() => ok && setD({ de: id, erreur: true })); return () => { ok = false; }; }, [id]);
  return d?.de === id ? d : null;
}
const Attente = ({ d }) => <div class="page"><p class={d ? 'verset__erreur' : 'verset__attente'} style="margin-top:16px">{d ? 'Cette prière n\'est pas encore sur ton téléphone. Connecte-toi une fois à internet pour l\'ouvrir.' : 'Chargement…'}</p></div>;

// #/priere/couple : la prière du jour, et rien d'autre à choisir. À minuit, la suivante la remplace, sauf si le couple est en train de prier.
export function EcranCouple({ page, fiche, modifier }) {
  useSignal(leJour); const l = useSignal(lien), [gele, setGele] = useState('');
  useEffect(() => { if (!l?.cle) return; synchroniser(); const t = setInterval(() => !document.hidden && synchroniser(), 60000); return () => clearInterval(t); }, [l?.cle]);
  const c = profilDe(ID), date = gele || aujourdhui(), d = useProgramme(fichierDe(date));
  if (page === 'nous') return <NotreCouple c={c} modifier={modifier} />;
  if (page === 'nuit') return <Soiree fiche={fiche} />;
  const j = d?.jours?.find((x) => x.n === jourDe(date));
  return j ? <JourCouple key={date} {...{ j, n: j.n, date }} occuper={(oui) => setGele(oui ? date : '')} /> : <Attente d={d} />;
}
// La nuit de prière ou la soirée de louange que le couple a programmée. Elle reste la même jusqu'à la fin, même après minuit.
function Soiree({ fiche }) {
  const [x] = useState(() => { const p = prevu.valeur.nuit; return p && (!fiche || p.fiche === fiche) ? { fiche: p.fiche, date: p.date <= aujourdhui() ? p.date : aujourdhui(), nuit: p } : { fiche: fiche || ficheSoiree(aujourdhui()), date: aujourdhui(), nuit: null }; });
  const d = useProgramme(ID), j = d?.jours?.find((y) => y.n === x.fiche);
  return j ? <JourCouple j={j} n={x.fiche} date={x.date} nuit={x.nuit} /> : <Attente d={d} />;
}

function JourCouple({ j, n, date, nuit = null, occuper }) {
  const l = useSignal(lien), c = profilDe(ID), a = (t, cit) => adapter(t, c, cit), v = useSignal(voix), [prier, setPrier] = useState(false), pr = useSignal(prevu);
  useSignal(mesHeures);
  const lit = n % 2 ? c.nom : c.conjoint, benit = n % 2 ? c.conjoint : c.nom, normal = j.type === 'normal', numero = normal ? n : NUIT + n;
  const maFin = normal ? maFinDuJour() : null, moment = prochain(pr), bientot = normal && moment?.nuit && moment.d - Date.now() < 36e5;
  const attend = l?.relie && ['rdv', 'nuit'].some((q) => pr[q] && !pr[q].ok && pr[q].par !== l.moi), autre = l?.relie ? prenomDe(AUTRE[l.moi], c) : '';
  // Une soirée ouverte avant l'heure, pour la lire, ne prévient personne. La prière du jour est notée après quelques secondes de lecture.
  const aFaire = normal ? !maFin : !nuit || Date.now() > new Date(`${nuit.date}T${nuit.debut}`) - 36e5;
  const noter = () => { if (aFaire) ouvrirPriere(numero, date); };
  useEffect(() => { const t = setTimeout(noter, 12000); return () => { clearTimeout(t); arreterVoix(); }; }, []);
  const ouvrir = (oui) => { occuper?.(oui); setPrier(oui); if (oui) { arreterVoix(); noter(); } };
  const phases = j.phases.map((p, k) => ({ ...p, titre: a(p.titre), points: [...p.points.map((t) => a(t)), ...(normal && k === j.phases.length - 1 ? [BENEDICTION] : [])] }));
  const lire = `${a(j.titre)} ` + (normal ? `Texte du jour, ${j.ref} : ${a(j.citation, true)} ${a(j.partage)} Ce que nous contemplons de Dieu : ${a(j.contemple)} À vous dire : ${a(j.question)}` : [j.intro, j.comment].filter(Boolean).map((t) => a(t)).join(' '));
  const enLecture = v.id === 'cp-lire' && v.lecture;
  return (
    <div class="page pq-texte cp-jour">
      <p class="pq-jour__phase">{normal ? quand(date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (x) => x.toUpperCase()) : nomSoiree(n)} · {c.nom} et {c.conjoint}</p>
      <h2 class="pq-jour__titre">{a(j.titre)}</h2>
      {maFin && <p class="cp-autre__etat cp-bandeau"><i class="cp-point cp-point--fini" /><span><b>{l?.relie ? 'Tu as prié' : 'Vous avez prié'} aujourd'hui, à {direHeure(maFin.fin)}.</b> Une nouvelle prière s'ouvre à minuit.</span></p>}
      {bientot && <a class="bouton bouton--or" style="width:100%;margin:10px 0" href="#/priere/couple/nuit"><Icone nom={estNuit(moment.nuit.fiche) ? 'lune' : 'musique'} taille={20} /> Entrer dans votre {nomSoiree(moment.nuit.fiche).toLowerCase()}</a>}
      {attend && normal && <a class="mq-ligne" href="#/priere/couple/nous"><Vignette image="f-prier-proche" /><span><b>{autre} te propose un rendez-vous</b><small>Regarde et réponds</small></span><Icone nom="chevron" taille={20} /></a>}
      <AutreAujourdhui c={c} bouton={normal} />
      <h3 class="cp-etape"><i>1</i> {normal ? 'Lisez ensemble' : 'Avant de commencer'}</h3>
      <button class="bouton bouton--contour cp-ecouter" onClick={() => (enLecture ? arreterVoix() : lireAVoixHaute('cp-lire', [{ texte: lire }]))}><Icone nom={enLecture ? 'pause' : 'son'} taille={18} /> {enLecture ? 'Arrêter' : 'Écouter'}</button>
      {normal ? <section class="carte bloc cp-lecture">
        <p class="ligne__desc" style="margin-top:0">{lit} lit à voix haute.</p>
        <blockquote class="cp-verset">« {a(j.citation, true)} »<cite><TexteRefs texte={j.ref} /></cite></blockquote>
        <p>{a(j.partage)}</p>
        <p class="cp-contemple"><b>Ce que nous contemplons de Dieu.</b> {a(j.contemple)}</p>
        <p class="cp-question"><small>À vous dire</small>{a(j.question)}</p>
        <p class="ligne__desc" style="margin-bottom:0">Répondez l'un après l'autre. Celui qui écoute ne se défend pas.</p>
      </section> : <section class="carte bloc cp-lecture"><p style="margin-top:0"><TexteRefs texte={a(j.intro)} /></p>{j.comment && <p>{a(j.comment)}</p>}
        {j.type === 'nuit' && <p class="cp-contemple"><b>Vous travaillez demain, ou les enfants sont petits ?</b> Choisissez la version courte, puis couchez-vous en paix. Dieu regarde le cœur, pas l'horloge.</p>}</section>}
      <h3 class="cp-etape"><i>2</i> Priez ensemble</h3>
      <button class={'bouton ' + (maFin ? 'bouton--contour' : 'bouton--or')} style="width:100%" onClick={() => ouvrir(true)}><Icone nom="priere" taille={20} /> {maFin ? 'Prier encore' : 'Entrer dans la prière'}</button>
      <p class="ligne__desc" style="margin:10px 4px">Vous êtes loin l'un de l'autre ? Appelez-vous, puis entrez dans la prière.{l?.relie ? ' Vos deux écrans avancent ensemble.' : ''}</p>
      <details class="carte bloc pq-comment"><summary><Icone nom="liste" taille={18} /> Tous les sujets d'aujourd'hui</summary>
        {phases.map((p, k) => <section class="pq-creneau"><h4 class="pq-moment">{k + 1} · {p.titre}</h4>{p.refs && <p class="ligne__desc"><TexteRefs texte={p.refs} /></p>}<ul class="pq-liste">{p.points.map((t) => <li><TexteRefs texte={t} /></li>)}</ul></section>)}
        {phases.some((p) => p.id === 'combat') && <p class="source-mention">Les prières de combat s'inspirent aussi de celles de l'évangéliste Sophonie Blaise, ministère Amoureux de Jésus, avec son autorisation.</p>}</details>
      {j.lecture && <p class="pq-p"><b>Avant demain, lisez ensemble :</b> <TexteRefs texte={j.lecture} />.</p>}
      {normal ? <a class="mq-ligne cp-nous" href="#/priere/couple/nous"><Vignette image="f-accompagner" /><span><b>Notre couple</b><small>{l?.relie ? 'Rendez-vous, nuit de prière, fidélité' : 'Relier nos deux téléphones, choisir notre heure'}</small></span><Icone nom="chevron" taille={20} /></a>
        : <a class="bouton bouton--contour" href="#/priere/couple" style="width:100%;margin-top:10px">Retour</a>}
      {prier && <SeanceCouple {...{ n: numero, cle: 'couple-' + (normal ? date : 'soiree-' + n), phases, c, lit, benit, normal, type: j.type, lecture: j.lecture, nuit, date, compte: aFaire, fermer: () => ouvrir(false) }} />}
    </div>);
}

// Tout le reste, sur une page à part : relier, s'accorder sur une heure, programmer une nuit, voir sa fidélité.
function NotreCouple({ c, modifier }) {
  const l = useSignal(lien), [arret, setArret] = useState(false), e = POUR_QUELQUUN.etapes.find((x) => x.id === ID);
  return (
    <div class="page">
      <h2 class="titre-section">{c.nom} et {c.conjoint}</h2>
      {l?.relie ? <><RendezVous c={c} /><Fidelite c={c} /><LienCouple c={c} /></> : <><LienCouple c={c} /><RendezVous c={c} /><Fidelite c={c} /></>}
      <details class="carte bloc pq-comment"><summary><Icone nom="info" taille={18} /> Comment ça marche ?</summary><p class="pq-p">{e.description}</p>{e.intro.map((b) => (b.t === 'h' ? <h3 class="pq-sous">{b.x}</h3> : <p class={b.t === 'li' ? 'pq-li' : 'pq-p'}><TexteRefs texte={b.x} /></p>))}</details>
      <a class="bouton bouton--or" style="width:100%;margin-top:10px" href="#/priere/couple"><Icone nom="priere" taille={20} /> La prière d'aujourd'hui</a>
      <button class="bouton bouton--contour" style="width:100%;margin-top:8px" onClick={modifier}>Changer nos prénoms</button>
      {arret ? <div class="pq-attente" style="display:grid;margin-top:10px"><span>Prier en couple quittera ton accueil. Tes autres prières ne changent pas.</span><button class="bouton bouton--contour" onClick={async () => { if (l) { try { await quitter(); } catch (x) { return notifier(x.message); } } retirer(ID); location.hash = '#/priere'; }}>Oui, arrêter</button><button class="lien" onClick={() => setArret(false)}>Non, continuer</button></div>
        : <button class="lien" style="display:block;margin:12px auto 0" onClick={() => setArret(true)}>Arrêter de prier en couple</button>}
    </div>);
}

// ---------- Sur l'accueil : où en est la prière de cette personne, ou des deux ----------
export function CarteCouple() {
  const v = useSignal(pq), c = profilDe(ID, v), l = useSignal(lien), m = useSignal(mesHeures), pr = useSignal(prevu); useSignal(leJour);
  const [, battre] = useState(0);
  useEffect(() => { if (!c) return; const t = setInterval(() => { battre((x) => x + 1); if (l?.cle && !document.hidden) synchroniser(); }, 60000); return () => clearInterval(t); }, [!!c, l?.cle]);
  if (!c) return null;
  const f = fidelite(l, m, v), relie = !!l?.relie, auj = aujourdhui(), roles = relie ? [f.moi, f.autre] : [f.moi];
  const mien = [...m, ...(l?.jours || []).filter((x) => x.role === f.moi)].filter((x) => x.date === auj), pour = { [f.moi]: mien.find((x) => x.fin) || mien[0], [f.autre]: relie ? autreAujourdhui(l) : null };
  const moiFini = !!pour[f.moi]?.fin, autreFini = !!pour[f.autre]?.fin, p = prochain(pr), min = p && Math.ceil((p.d - Date.now()) / 6e4);
  const etat = (x) => (x?.fin ? `A prié à ${direHeure(x.fin)}` : x ? `En prière depuis ${direHeure(x.debut)}` : 'Pas encore aujourd\'hui');
  const nb = (r) => f.semaine.filter((d) => f.a(r, d)).length;
  const dans = p && (p.nuit || min > 0 || !moiFini) && (min <= 0 ? (p.nuit ? `Votre ${nomSoiree(p.nuit.fiche).toLowerCase()} a commencé.` : 'C\'est votre heure de prière.') : `${p.nuit ? nomSoiree(p.nuit.fiche) : 'Prochain rendez-vous'} ${min < 60 ? `dans ${min} min` : p.d.toDateString() === new Date().toDateString() ? `à ${direHeure(heure(p.d))}` : p.d.toLocaleDateString('fr-FR', { weekday: 'long' }) + ' à ' + direHeure(heure(p.d))}`);
  return (
    <section class="cp-accueil" aria-label="Notre prière à deux">
      <div class="mq-equipe__entete"><h2 class="mq-titre">Notre prière à deux.</h2><a href="#/priere/couple/nous">Notre couple ›</a></div>
      <div class="mq-carte cp-accueil__carte">
        <div class="cp-accueil__gens">{roles.map((r) => <p><i class={'cp-point' + (pour[r]?.fin ? ' cp-point--fini' : pour[r] ? ' cp-point--ici' : '')} /><span><b>{relie ? prenomDe(r, c) : `${c.nom} et ${c.conjoint}`}</b><small>{!relie && pour[r]?.fin ? `Vous avez prié à ${direHeure(pour[r].fin)}` : etat(pour[r])}</small></span></p>)}</div>
        <div class="cp-semaine" role="img" aria-label={roles.map((r) => `${relie ? prenomDe(r, c) : 'Prière'} : ${nb(r)} jours sur 7`).join('. ')}>
          <span />{f.semaine.map((d) => <small>{JOURS[quand(d).getDay()]}</small>)}
          {roles.map((r) => [<b>{relie ? prenomDe(r, c) : 'Prié'}</b>, ...f.semaine.map((d) => <i class={f.a(r, d) ? (relie && f.deux(d) ? 'cp-j cp-j--deux' : 'cp-j cp-j--un') : 'cp-j'}>{f.a(r, d) && <Icone nom="verifie" taille={14} />}</i>)])}
        </div>
        <p class="cp-accueil__mot"><span>{relie ? <><b>{f.semaineDeux}</b> {f.semaineDeux > 1 ? 'jours' : 'jour'} à deux cette semaine · <b>{f.moisDeux}</b> en trente jours</> : <><b>{nb(f.moi)}</b> {nb(f.moi) > 1 ? 'jours' : 'jour'} cette semaine · <b>{f.mois[f.moi]}</b> en trente jours</>}</span></p>
        {dans && <p class="cp-accueil__mot"><Icone nom={p.nuit ? 'lune' : 'cloche'} taille={18} /> <span>{dans}</span></p>}
        {moiFini ? <p class="cp-encourage">{relie ? (autreFini ? 'Vous avez prié tous les deux aujourd\'hui. Merci, Seigneur.' : `Tu as prié. ${prenomDe(f.autre, c)} peut encore te rejoindre aujourd'hui.`) : 'C\'est fait pour aujourd\'hui. Une nouvelle prière s\'ouvre à minuit.'}</p>
          : <a class="mq-bouton" href={p?.nuit && min <= 60 ? '#/priere/couple/nuit' : '#/priere/couple'}><Icone nom="priere" taille={22} /> {autreFini ? 'Prier à mon tour' : pour[f.autre] ? `Rejoindre ${prenomDe(f.autre, c)}` : 'Prier maintenant'}</a>}
      </div>
    </section>);
}

// Chaque phase s'ouvre par son propre écran, puis ses sujets viennent un par un.
const APPEL = {
  ouverture: 'Déposez tout ce qui vous sépare de Dieu, et l\'un de l\'autre.', nouvelles: 'Racontez-vous ce que Dieu a fait.', louange: 'Ne demandez rien. Regardez à Dieu.', merci: 'Dites merci, chose après chose.',
  foyer: 'Tenez-vous par la main, et priez l\'un pour l\'autre.', proches: 'Appelez chacun par son nom devant Dieu.', combat: 'Levez-vous. Priez à haute voix, avec autorité, au nom de Jésus-Christ. Votre ennemi n\'est jamais une personne.', cloture: 'Remettez tout à Dieu, et bénissez-vous.',
};
const RE_REF = /\s*\(((?:[123] )?[A-ZÉ][a-zéèêïëô]+ \d+[.:][^()]*)\)/;
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function SeanceCouple({ n, cle, phases, c, lit, benit, normal, type, lecture, nuit, date, compte: compte0, fermer }) {
  const [compte] = useState(compte0);
  useConcentre();
  const l = useSignal(lien), v = useSignal(voix), relie = !!l?.relie, autre = relie ? prenomDe(AUTRE[l.moi], c) : '', moi = relie ? prenomDe(l.moi, c) : '';
  // La liste complète : un écran d'entrée, puis les sujets de la phase. Le numéro « k » est le même sur les deux téléphones, quelle que soit la durée choisie.
  const toutes = phases.flatMap((p, x) => [{ phase: x, entree: true }, ...p.points.map((t, y) => ({ phase: x, t, y }))]).map((s, k) => ({ ...s, k }));
  const courtes = toutes.filter((s) => s.entree || s.y < (phases[s.phase].id === 'combat' ? 3 : 1) || (normal && s.phase === phases.length - 1));
  const nb = (x) => x.filter((s) => !s.entree).length;
  const [reprise] = useState(() => { const p = lireProgres(cle); return p?.k > 0 && p.k < toutes.length && Date.now() - p.date < 864e5 ? p : null; });
  const [reg, setReg] = useState(null), [k, setK] = useState(0), [reste, setReste] = useState(0), [fini, setFini] = useState(false), [pause, setPause] = useState(false);
  const [place, setPlace] = useState(null);
  const vu = useRef(-1), ici = useRef(null), corps = useRef();
  const slides = reg?.mode === 'courte' ? courtes : toutes, i = Math.max(0, slides.findIndex((s) => s.k >= k)), s = slides[i], p = phases[s.phase];
  const sujets = slides.filter((x) => !x.entree), num = sujets.indexOf(s) + 1, combat = p.id === 'combat';
  // Le temps d'un sujet : le même pour tous, ou, pendant une nuit, la part de sa phase dans la nuit entière.
  const poids = (x) => (phases.some((y) => y.minutes) ? x.minutes || 0 : x.points.length), somme = phases.reduce((t, x) => t + poids(x), 0), dureePhase = (x, r) => (poids(phases[x]) / somme) * r.nuit;
  const temps = (x, r) => (!r || x.entree ? 0 : r.nuit ? Math.round((dureePhase(x.phase, r) * 60) / phases[x.phase].points.length) : r.min ? Math.round((r.min * 60) / nb(r.mode === 'courte' ? courtes : toutes)) : 0);
  const parSujet = temps(s, reg);
  // L'horaire de la phase, calculé sur les heures que le couple a choisies.
  const horaire = (() => { if (!reg?.nuit || !reg.debut) return ''; let m = minutesDe(reg.debut); for (let x = 0; x < s.phase; x++) m += dureePhase(x, reg); const h = (t) => { t = Math.round(t) % 1440; return `${Math.floor(t / 60)} h ${String(t % 60).padStart(2, '0')}`; }; return `${h(m)} à ${h(m + dureePhase(s.phase, reg))}`; })();

  // L'écran reste allumé pendant la prière.
  useEffect(() => { let w, vif = true; const f = () => navigator.wakeLock?.request('screen').then((x) => (vif ? (w = x) : x.release())).catch(() => {}); f(); const d = () => !document.hidden && f(); document.addEventListener('visibilitychange', d); return () => { vif = false; document.removeEventListener('visibilitychange', d); w?.release?.(); arreterVoix(); }; }, []);
  useEffect(() => { const t = (e) => { if (e.key === 'Escape') fermer(); }; addEventListener('keydown', t); return () => removeEventListener('keydown', t); }, []);

  // Où en est l'autre : demandé toutes les dix secondes, seulement pendant la prière.
  ici.current = reg && !fini ? { jour: n, i: s.k, mode: reg.mode } : null;
  const parler = async (envoi) => {
    if (!relie || document.hidden) return;
    try { const d = await envoyerPlace(envoi); setPlace(d.place && d.place.jour === n && d.heure - d.place.quand < 90000 ? d.place : null); } catch { /* pas de réseau : chacun continue sur son téléphone */ }
  };
  useEffect(() => { if (!relie) return; let tour = 0; parler(undefined); const t = setInterval(() => parler(ici.current && ++tour % 4 === 0 ? ici.current : undefined), 10000); return () => { clearInterval(t); envoyerPlace(null).catch(() => {}); }; }, [relie]);
  useEffect(() => { if (reg && !fini) { garderProgres(cle, { k: s.k, reg }); parler(ici.current); } }, [k, reg, fini]);
  // L'autre a touché « Amen » : cet écran avance avec lui. S'il est bien plus loin, on propose seulement de le rejoindre.
  useEffect(() => {
    if (!reg || fini || !place || place.i <= vu.current) return;
    vu.current = place.i;
    const but = slides.findIndex((x) => x.k >= place.i);
    if (but > i && but <= i + 2) aller(slides[but].k);
  }, [place]);

  const aller = (x) => { arreterVoix(); setK(x); setReste(temps(slides.find((y) => y.k >= x) || slides[0], reg)); setPause(false); corps.current?.scrollTo?.(0, 0); };
  useEffect(() => { if (!parSujet || s.entree || fini || pause || reste <= 0) return; const t = setTimeout(() => setReste(reste - 1), 1000); return () => clearTimeout(t); }, [reste, parSujet, k, fini, pause]);
  const commencer = (r, x = 0) => { vu.current = Math.max(vu.current, x); setReg(r); setK(x); setReste(temps((r.mode === 'courte' ? courtes : toutes).find((y) => y.k >= x), r)); };
  const terminer = async () => {
    arreterVoix(); setFini(true); effacerProgres(cle); compter('pour-quelqu-un-jour', ID); noterPriere('pq-' + ID);
    if (compte) await finirPriere(n, date);
  };
  const suivant = () => (i + 1 < slides.length ? aller(slides[i + 1].k) : terminer());

  const Tete = <header class="cp-tete"><button onClick={fermer} aria-label="Fermer"><Icone nom="fermer" taille={24} /></button>
    <div class="cp-segments" role="progressbar" aria-label="Avancement" aria-valuenow={i} aria-valuemax={slides.length}>{phases.map((_, x) => { const g = slides.filter((y) => y.phase === x), a = g.filter((y) => slides.indexOf(y) < i).length; return <i><b style={{ width: (reg ? (fini ? 100 : (a / g.length) * 100) : 0) + '%' }} /></i>; })}</div></header>;

  if (!reg) {
    const enDirect = place && toutes[place.i];
    const choix = type === 'nuit' ? [...(nuit ? [[`De ${direH(nuit.debut)} à ${direH(nuit.fin)}`, `${nb(toutes)} sujets, ${direDuree(dureeNuit(nuit))}`, { mode: 'complete', nuit: dureeNuit(nuit), debut: nuit.debut }]] : [['3 heures', `${nb(toutes)} sujets`, { mode: 'complete', nuit: 180 }], ['5 heures', `${nb(toutes)} sujets`, { mode: 'complete', nuit: 300 }]]), ['À notre rythme', `${nb(toutes)} sujets, sans minuterie`, { mode: 'complete', min: 0 }], ['Une heure', `${nb(courtes)} sujets`, { mode: 'courte', min: 60 }]]
      : [...(nuit ? [[`De ${direH(nuit.debut)} à ${direH(nuit.fin)}`, `${nb(toutes)} sujets, ${direDuree(dureeNuit(nuit))}`, { mode: 'complete', nuit: dureeNuit(nuit), debut: nuit.debut }]] : []), ['À notre rythme', `${nb(toutes)} sujets, sans minuterie`, { mode: 'complete', min: 0 }], ...(type === 'louange' ? [] : [['15 minutes', `${nb(courtes)} sujets`, { mode: 'courte', min: 15 }]]), ['30 minutes', `${nb(toutes)} sujets`, { mode: 'complete', min: 30 }], ['1 heure', `${nb(toutes)} sujets`, { mode: 'complete', min: 60 }]];
    return <div class="cp-seance" role="dialog" aria-modal="true" aria-label="Choisir la durée">{Tete}<div class="cp-corps cp-corps--choix"><h2>Combien de temps avez-vous ?</h2>
      {enDirect && <button class="cp-choix cp-choix--or" onClick={() => commencer({ mode: place.mode, min: 0, ...(nuit && place.mode === 'complete' ? { nuit: dureeNuit(nuit), debut: nuit.debut } : {}) }, place.i)}><b>Rejoindre {autre}</b><small>{phases[enDirect.phase].titre}</small></button>}
      {reprise && <button class="cp-choix cp-choix--or" onClick={() => commencer(reprise.reg, reprise.k)}><b>Reprendre</b><small>{phases[toutes[reprise.k].phase].titre}</small></button>}
      {choix.map(([t, d, r]) => <button class="cp-choix" onClick={() => commencer(r)}><b>{t}</b><small>{d}</small></button>)}</div></div>;
  }
  if (fini) return <div class="cp-seance" role="dialog" aria-modal="true" aria-label="Prière terminée">{Tete}<div class="cp-corps cp-corps--centre"><Icone nom="priere" taille={46} />
    <h2>Amen !</h2><p class="cp-phrase">Dieu vous a entendus. {relie ? `${autre} verra que tu as terminé.` : 'Gardez ce moment dans votre cœur.'}</p>
    {lecture && <p class="cp-phrase cp-petit">Avant demain, lisez ensemble : {lecture}.</p>}</div>
    <footer class="cp-pied"><button class="cp-suivant" onClick={() => { fermer(); location.hash = '#/priere/couple'; }}>Terminer</button></footer></div>;

  const ecart = place && slides.findIndex((x) => x.k >= place.i) - i;
  const Avec = relie && <p class="cp-avec" aria-live="polite"><i class={place ? 'cp-point cp-point--ici' : 'cp-point'} />{place ? (ecart > 0 ? <><span>{autre} est plus loin.</span><button onClick={() => aller(place.i)}>Rejoindre</button></> : `${autre} prie avec toi`) : `${autre} n'est pas dans la prière`}</p>;
  if (s.entree) return <div class={'cp-seance' + (combat ? ' cp-seance--combat' : '')} role="dialog" aria-modal="true" aria-label={p.titre} key={s.k}>{Tete}<div class="cp-corps cp-corps--centre">{Avec}
    <small class="cp-num">Phase {s.phase + 1} sur {phases.length}{horaire && ` · ${horaire}`}</small><h2 class="cp-titre-phase">{p.titre}</h2><p class="cp-phrase">{APPEL[p.id]}</p>
    {p.verset ? <p class="cp-phrase cp-petit"><TexteRefs texte={p.verset} /></p> : p.refs && <p class="cp-phrase cp-petit"><TexteRefs texte={p.refs} /></p>}</div>
    <footer class="cp-pied">{i > 0 && <button class="cp-rond" onClick={() => aller(slides[i - 1].k)} aria-label="Précédent"><Icone nom="retour" taille={22} /></button>}<button class="cp-suivant" onClick={suivant}>Entrer</button></footer></div>;

  const ref = RE_REF.exec(s.t)?.[1], texte = s.t.replace(RE_REF, '').replace(/\s+([.!])/g, (m, x) => (x === '!' ? ' !' : '.')).trim(), benir = normal && s.phase === phases.length - 1 && s.t === BENEDICTION;
  const parle = v.id === 'cp-sujet' && v.lecture, tour = benir ? `${benit} pose la main sur ${lit} et dit :` : `${(num % 2 ? lit : benit)} lit. Puis priez tous les deux.`;
  return (
    <div class={'cp-seance' + (combat ? ' cp-seance--combat' : '')} role="dialog" aria-modal="true" aria-label={`${p.titre}, sujet ${num} sur ${sujets.length}`}>{Tete}
      <div class="cp-corps" ref={corps}>{Avec}
        <small class="cp-num">{p.titre} · {num} sur {sujets.length}</small>
        <div class="cp-sujet" key={s.k}><span class="cp-guillemet" aria-hidden="true">“</span><p class={texte.length > 210 ? 'cp-long' : texte.length > 125 ? 'cp-moyen' : ''}>{texte}</p>{ref && <p class="cp-ref"><TexteRefs texte={ref} /></p>}</div>
        <p class="cp-tour">{tour}</p>
      </div>
      {parSujet > 0 && <div class="cp-temps"><button class="cp-horloge" onClick={() => setPause(!pause)} aria-label={pause ? 'Reprendre le temps' : 'Mettre le temps en pause'} style={{ '--p': reste / parSujet }}><span>{pause ? <Icone nom="lecture" taille={20} /> : reste > 0 ? fmt(reste) : 'Amen'}</span></button><span>{reste > 0 ? 'Priez maintenant ce sujet.' : 'Quand vous êtes prêts, passez au sujet suivant.'}</span><button class="cp-plus" onClick={() => setReste(reste + 60)}>+ 1 min</button></div>}
      <footer class="cp-pied">
        <button class="cp-rond" onClick={() => aller(slides[i - 1].k)} aria-label="Précédent"><Icone nom="retour" taille={22} /></button>
        <button class="cp-rond" aria-pressed={parle} onClick={() => (parle ? arreterVoix() : lireAVoixHaute('cp-sujet', [{ texte: s.t }]))} aria-label={parle ? 'Arrêter la voix' : 'Écouter ce sujet'}><Icone nom={parle ? 'pause' : 'son'} taille={22} /></button>
        <button class="cp-suivant" onClick={suivant}>{i + 1 < slides.length ? 'Amen, suivant' : 'Amen, terminer'}</button>
      </footer>
    </div>);
}

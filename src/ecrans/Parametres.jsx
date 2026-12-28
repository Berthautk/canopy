import { useEffect, useRef, useState } from 'preact/hooks';
import { VERSION_PLAY } from '../outils/play.js';
import { Icone } from '../composants/Icone.jsx';
import { choisirComptage } from '../donnees/mesure.js';
import { reglages, modifierReglages, COULEURS_MOT } from '../donnees/reglages.js';
import { useSignal } from '../outils/signal.js';
import { voixFr, genreVoix, lireAVoixHaute } from '../audio/voix.js';
import { profil, changerPhoto, retirerPhoto, changerPrenom } from '../donnees/profil.js';
import { discret, reglerDiscret, cacherMaintenant } from '../donnees/discret.js';
import { FormulaireDiscret } from '../composants/FormulaireDiscret.jsx';
import { Avatar } from '../composants/Avatar.jsx';
import { notifier } from '../composants/Notification.jsx';
import { telechargerSauvegarde, partagerSauvegarde, lireSauvegarde, restaurer, libelle, derniereSauvegarde, rappelerPlusTard } from '../donnees/sauvegarde.js';

// Voix de lecture : femme ou homme, ou une voix précise du téléphone. Le choix vaut pour toute l'application.
function ChoixVoix({ r }) {
  const [liste, setListe] = useState(voixFr());
  useEffect(() => { const f = () => setListe(voixFr()); try { speechSynthesis.addEventListener('voiceschanged', f); } catch {} const t = setTimeout(f, 800); return () => { clearTimeout(t); try { speechSynthesis.removeEventListener('voiceschanged', f); } catch {} }; }, []);
  const essayer = () => setTimeout(() => lireAVoixHaute('essai-voix', [{ texte: 'Car Dieu a tant aimé le monde qu\'il a donné son Fils unique.' }]), 50);
  const hommes = liste.some((v) => genreVoix(v) === 'homme'), femmes = liste.some((v) => genreVoix(v) === 'femme');
  return (
    <>
      <p class="ligne__desc" style="margin:0 0 6px">Voix</p>
      <div class="segments" role="group" aria-label="Voix">
        {[['auto', 'Par défaut'], ['femme', 'Femme'], ['homme', 'Homme']].map(([g, t]) => (
          <button aria-pressed={(r.genreVoix || 'auto') === g && !r.voix} onClick={() => { modifierReglages({ genreVoix: g, voix: null }); essayer(); }}>{t}</button>))}
      </div>
      {liste.length > 0 && ((r.genreVoix === 'homme' && !hommes) || (r.genreVoix === 'femme' && !femmes)) &&
        <p class="ligne__desc" style="margin-top:6px">Ton téléphone n'a pas de voix française {r.genreVoix === 'homme' ? 'd\'homme' : 'de femme'} reconnue. Choisis une voix dans la liste ci-dessous, ou installe-en une dans les réglages du téléphone (Synthèse vocale).</p>}
      {liste.length > 1 && <details style="margin-top:8px"><summary class="lien">Toutes les voix françaises du téléphone ({liste.length})</summary>
        <div class="liste" style="margin-top:8px">{liste.map((v) => (
          <button class={'carte ligne' + (r.voix === v.voiceURI ? ' ligne--choisie' : '')} aria-pressed={r.voix === v.voiceURI} onClick={() => { modifierReglages({ voix: v.voiceURI }); essayer(); }}>
            <span class="ligne__corps"><span class="ligne__titre">{v.name}</span><span class="ligne__desc">{{ homme: 'Homme', femme: 'Femme' }[genreVoix(v)] || 'Voix'} · {v.lang}{v.localService ? '' : ' · en ligne'}</span></span>
            {r.voix === v.voiceURI && <Icone nom="verifie" taille={20} />}</button>))}</div></details>}
      <button class="bouton bouton--contour bouton--petit" style="margin-top:10px" onClick={essayer}><Icone nom="lecture" taille={16} /> Essayer la voix</button>
    </>
  );
}

// Sauvegarder / restaurer la progression (fichier .json, partage WhatsApp possible).
function MesDonnees() {
  const entree = useRef(null);
  const [aRestaurer, setARestaurer] = useState(null);
  const [erreur, setErreur] = useState('');
  const [date, setDate] = useState(derniereSauvegarde);
  async function choisir(e) {
    const f = e.target.files?.[0]; e.target.value = ''; setErreur('');
    if (!f) return;
    try { setARestaurer(await lireSauvegarde(f)); } catch (x) { setErreur(x.message); }
  }
  return (
    <>
      <div class="carte ligne-bloc">
        <div class="ligne">
          <span class="ligne__icone"><Icone nom="sauvegarder" /></span>
          <span class="ligne__corps"><span class="ligne__titre" style="display:block">Sauvegarder ma progression</span>
            <span class="ligne__desc">Favoris, notes, journal, plan, parcours, badges, réglages et photo, dans un fichier à garder.{date && <><br /><b>Dernière sauvegarde : {date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</b></>}</span></span>
        </div>
        <p class="ligne__desc" style="margin:0;padding:0 14px 12px"><b>Ne donne ce fichier à personne.</b> Il contient tes notes, ton journal et ton carnet. Celui qui l'a peut tout lire.</p>
        <div class="verset__actions" style="padding:0 12px 12px">
          <button class="bouton bouton--plein bouton--petit" onClick={async () => { const k = await telechargerSauvegarde(); setDate(derniereSauvegarde()); notifier(`Sauvegarde enregistrée (${k.length} éléments)`); }}>
            <Icone nom="telecharger" taille={18} /> Enregistrer le fichier</button>
          <button class="bouton bouton--whatsapp bouton--petit" onClick={async () => { const r = await partagerSauvegarde(); setDate(derniereSauvegarde()); if (r === 'impossible') notifier('Partage impossible ici : enregistrez le fichier, puis envoyez-le.'); }}>
            <Icone nom="partager" taille={18} /> Me l'envoyer (WhatsApp…)</button>
        </div>
      </div>
      <div class="carte ligne-bloc">
        <div class="ligne">
          <span class="ligne__icone"><Icone nom="restaurer" /></span>
          <span class="ligne__corps"><span class="ligne__titre" style="display:block">Restaurer ma progression</span>
            <span class="ligne__desc">Sur un nouveau téléphone, ou après avoir réinstallé l'application.</span></span>
        </div>
        <div style="padding:0 12px 12px">
          {!aRestaurer ? <button class="bouton bouton--contour bouton--petit" onClick={() => entree.current.click()}>Choisir le fichier de sauvegarde</button> : (
            <div class="restauration">
              <p><b>Sauvegarde du {new Date(aRestaurer.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</b></p>
              <p class="ligne__desc">Contient : {Object.keys(aRestaurer.donnees).map(libelle).join(', ')}.</p>
              <p class="restauration__alerte">Vos données actuelles sur ce téléphone seront remplacées.</p>
              <div class="note-edition__pied">
                <button class="bouton bouton--contour bouton--petit" onClick={() => setARestaurer(null)}>Annuler</button>
                <button class="bouton bouton--plein bouton--petit" onClick={async () => { await restaurer(aRestaurer); notifier('Progression restaurée'); setTimeout(() => location.reload(), 700); }}>Restaurer</button>
              </div>
            </div>
          )}
          {erreur && <p class="verset__erreur" style="margin-top:8px">{erreur}</p>}
          <input ref={entree} type="file" accept="application/json,.json" hidden onChange={choisir} />
        </div>
      </div>
    </>
  );
}

// Page à part, ouverte depuis « Mon espace » : sauvegarder, restaurer. (Aussi dans les Paramètres.)
export function Sauvegarde() {
  useEffect(rappelerPlusTard, []);   // la page est ouverte : le petit rappel de Mon espace attendra un mois
  return (
    <div class="page mq me">
      <p class="me-intro">Yeshaya n'a pas de compte : tes notes, ton journal et tes progrès sont gardés seulement sur ce téléphone. Fais un fichier de sauvegarde et garde-le ailleurs, par exemple en te l'envoyant sur WhatsApp.</p>
      <div class="liste"><MesDonnees /></div>
      <p class="me-intro">Les enseignements et la Bible téléchargés ne sont pas dans le fichier : tu les télécharges de nouveau.</p>
    </div>
  );
}

// Section « Mon profil » : photo et prénom, gardés uniquement sur ce téléphone.
function MonProfil() {
  const p = useSignal(profil);
  const entree = useRef(null);
  const [message, setMessage] = useState('');
  const [prenom, setPrenom] = useState(p.prenom);
  useEffect(() => setPrenom(p.prenom), [p.prenom]);

  async function choisir(e) {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    setMessage('Préparation de la photo…');
    try { await changerPhoto(f); setMessage('Photo enregistrée sur ce téléphone.'); }
    catch { setMessage('Cette image ne peut pas être lue. Essayez une autre photo.'); }
  }

  return (
    <section class="carte profil">
      <button class="profil__photo" onClick={() => entree.current.click()} aria-label="Changer ma photo de profil">
        <Avatar taille={96} />
        <span class="profil__badge" aria-hidden="true"><Icone nom="appareil" taille={16} /></span>
      </button>
      <div class="profil__corps">
        <label class="profil__label" for="prenom">Mon prénom (facultatif)</label>
        <input id="prenom" class="champ" value={prenom} maxLength={40} placeholder="Ex. : Grâce"
          onInput={(e) => setPrenom(e.currentTarget.value)} onBlur={() => changerPrenom(prenom)} autocomplete="given-name" />
        <div class="profil__actions">
          <button class="bouton bouton--plein bouton--petit" onClick={() => entree.current.click()}>
            {p.photo ? 'Changer la photo' : 'Ajouter une photo'}
          </button>
          {p.photo && <button class="bouton bouton--contour bouton--petit" onClick={() => { retirerPhoto(); setMessage('Photo retirée.'); }}>Retirer</button>}
        </div>
      </div>
      <input ref={entree} type="file" accept="image/*" hidden onChange={choisir} />
      {message && <p class="profil__message" role="status">{message}</p>}
      <p class="profil__note"><Icone nom="bouclier" taille={14} /> Ta photo reste sur ce téléphone. Elle n'est jamais envoyée sur internet.</p>
    </section>
  );
}

const TAILLES = [['normal', 'Normale'], ['grand', 'Grande'], ['tres-grand', 'Très grande']];
const THEMES = [['clair', 'Clair', 'soleil'], ['sombre', 'Sombre', 'lune'], ['auto', 'Auto', 'reglages']];

function Segments({ options, valeur, surChoix, libelle }) {
  return (
    <div class="segments" role="group" aria-label={libelle}>
      {options.map(([v, texte, icone]) => (
        <button aria-pressed={valeur === v} onClick={() => surChoix(v)}>
          {icone && <Icone nom={icone} taille={16} style="vertical-align:-3px;margin-right:5px" />}{texte}
        </button>
      ))}
    </div>
  );
}

// Écran 13 : paramètres. Pas de compte, pas de déconnexion, pas de choix de langue (application en français).
function ModeDiscret() {
  const d = useSignal(discret);
  const [change, setChange] = useState('');
  return (
    <div class="carte param-bloc">
      <p class="ligne__desc">Pour cacher que tu utilises Yeshaya. Un bouton cache l'application derrière une calculatrice. <b>Rien n'est effacé</b> : tape ton code puis « = » et tu retrouves tout, exactement comme avant.</p>
      {d.actif ? <>
        <p class="ligne__desc"><Icone nom="verifie" taille={15} /> Mode discret actif. Un petit œil barré apparaît dans l'application : touche-le pour tout cacher.</p>
        {!d.secours && <p class="disc__erreur">Tu n'as pas encore de date de secours. Sans elle, un code oublié bloque l'application.</p>}
        <label class="acc-case-ligne" style="gap:10px;align-items:center"><input type="checkbox" checked={d.auSortir} onChange={(e) => reglerDiscret({ auSortir: e.currentTarget.checked })} /> Cacher aussi quand je quitte l'application</label>
        {change ? <><FormulaireDiscret key={change} avecCode={change === 'code'} avecDate={change === 'date'} bouton="Enregistrer" surFini={() => setChange('')} />
          <button type="button" class="disc__lien" onClick={() => setChange('')}>Annuler</button></>
          : <><div class="disc__choix">
            <button type="button" class="bouton bouton--contour" onClick={() => setChange('code')}>Changer mon code</button>
            <button type="button" class="bouton bouton--contour" onClick={() => setChange('date')}>{d.secours ? 'Changer ma date' : 'Choisir ma date'}</button>
            <button type="button" class="bouton bouton--contour" onClick={() => reglerDiscret({ actif: false })}>Désactiver</button>
            <button type="button" class="bouton bouton--or" onClick={cacherMaintenant}>Cacher maintenant</button>
          </div></>}
      </> : <FormulaireDiscret avecCode avecDate bouton="Activer le mode discret" />}
      <p class="ligne__desc" style="margin-top:10px">Code oublié ? Tape ta date de secours puis « = ». Si tu oublies aussi cette date, personne ne pourra rouvrir l'application. Les rappels deviennent neutres (« Rappel »), sans le nom de l'application.</p>
    </div>
  );
}

// « Réglages et aide » : une liste courte, chaque ligne ouvre sa propre page.
export const REGLAGES = { profil: 'Mon profil', affichage: 'Affichage', voix: 'Lecture à voix haute', discret: 'Mode discret', donnees: 'Mes données et sauvegarde' };
const avecDiscret = () => !VERSION_PLAY || discret.valeur.actif;
const NOMS_TAILLE = { normal: 'normal', grand: 'grand', 'tres-grand': 'très grand' }, NOMS_THEME = Object.fromEntries(THEMES);

export function Parametres() {
  const r = useSignal(reglages), p = useSignal(profil), d = useSignal(discret), sauve = derniereSauvegarde();
  const lignes = [
    ['parametres/profil', 'mon-espace', 'rose', 'Mon profil', p.prenom || 'Mon prénom et ma photo'],
    ['parametres/affichage', 'texte', 'orange', 'Affichage', `Texte ${NOMS_TAILLE[r.taille || 'normal']}, thème ${NOMS_THEME[r.theme || 'auto'].toLowerCase()}`],
    ['parametres/voix', 'casque', 'bleu', 'Lecture à voix haute', 'La voix et la couleur des mots'],
    avecDiscret() && ['parametres/discret', 'oeil', 'ardoise', 'Mode discret', d.actif ? 'Activé' : "Cacher l'application"],
    ['parametres/donnees', 'sauvegarde', 'vert', 'Mes données et sauvegarde', sauve ? 'Sauvegardé le ' + sauve.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : 'Garder ou retrouver mes progrès'],
    ['telechargements', 'installer', 'prune', 'Installer Yeshaya', "Sur ton téléphone, même sans internet"],
    ['ecrire', 'nous-ecrire', 'rose', 'Nous écrire', 'Une question, un problème, une idée'],
    ['confidentialite', 'confidentialite', 'prune', 'Confidentialité', 'Ce qui reste sur ton téléphone'],
    ['a-propos', 'a-propos', 'bleu', 'À propos', `Version ${__VERSION__}, nouveautés, crédits`],
    !VERSION_PLAY && ['admin', 'cle', 'ardoise', 'Espace des responsables', "Réservé à l'équipe de Yeshaya"],
  ].filter(Boolean);
  return (
    <div class="page mq reg">
      <nav class="mn-bloc" aria-label="Réglages et aide">
        {lignes.map(([l, ic, c, t, x]) => <a class="mq-ligne mq-ligne--carre" href={'#/' + l}><i class={'carre carre--' + c}><Icone nom={ic} taille={22} /></i><span><b>{t}</b><small>{x}</small></span><Icone nom="chevron" taille={22} /></a>)}
      </nav>
    </div>
  );
}

function Affichage() {
  const r = useSignal(reglages);
  return (
    <>
      <div class="carte param-bloc">
        <div class="param-bloc__titre"><span class="ligne__icone"><Icone nom="texte" /></span> Taille du texte</div>
        <Segments libelle="Taille du texte" options={TAILLES} valeur={r.taille} surChoix={(taille) => modifierReglages({ taille })} />
        <p class="param-apercu">« Aperçu : voici la taille du texte des versets et des enseignements. »</p>
      </div>
      <div class="carte param-bloc">
        <div class="param-bloc__titre"><span class="ligne__icone"><Icone nom="lune" /></span> Thème</div>
        <Segments libelle="Thème" options={THEMES} valeur={r.theme} surChoix={(theme) => modifierReglages({ theme })} />
        <p class="ligne__desc" style="margin-top:8px">« Auto » suit le réglage de ton téléphone.</p>
      </div>
    </>);
}
function Voix() {
  const r = useSignal(reglages);
  return (
      <div class="carte param-bloc">
        <ChoixVoix r={r} />
        <p class="ligne__desc" style="margin:14px 0 8px">Pendant que la voix lit, le texte change de couleur au fur et à mesure.</p>
        <Segments libelle="Suivi du texte" options={[['mot', 'Mot par mot'], ['paragraphe', 'Paragraphe']]} valeur={r.suivi} surChoix={(suivi) => modifierReglages({ suivi })} />
        <p class="ligne__desc" style="margin:12px 0 6px">Couleur du mot prononcé</p>
        <div class="couleurs-mot" role="group" aria-label="Couleur du mot prononcé">
          {Object.entries(COULEURS_MOT).map(([nom, c]) => (
            <button aria-pressed={r.couleurMot === nom} aria-label={nom} style={{ background: c[0], color: c[1] }} onClick={() => modifierReglages({ couleurMot: nom })}>
              {r.couleurMot === nom ? <Icone nom="verifie" taille={18} /> : nom[0].toUpperCase() + nom.slice(1)}</button>
          ))}
        </div>
        <p class="param-apercu">« <span style={{ color: 'var(--mot-lu)' }}>Car Dieu a tant</span> <mark style={{ background: 'var(--mot-fond)', color: 'var(--mot-texte)', borderRadius: '4px', padding: '0 2px' }}>aimé</mark> le monde… »</p>
      </div>
  );
}
function Donnees() {
  const r = useSignal(reglages), [persistant, setPersistant] = useState(null);
  useEffect(() => { navigator.storage?.persisted?.().then(setPersistant).catch(() => {}); }, []);
  return (
      <div class="liste">
        <MesDonnees />
        <div class="carte param-bloc">
          <div class="param-bloc__titre"><span class="ligne__icone"><Icone nom="donnees" /></span> Données et confidentialité</div>
          <p class="ligne__desc">Ton profil, ton journal, tes notes et tes réponses restent sur ce téléphone et ne sont jamais envoyés.
            {persistant === true && ' Stockage protégé contre l\'effacement automatique.'}</p>
          <p class="ligne__desc" style="margin-top:8px"><b>Compter ma visite</b> : Yeshaya compte, sans nom ni contact (avec seulement un nombre aléatoire propre à ton téléphone, sans lien avec toi), combien de personnes l'utilisent, quelles rubriques sont ouvertes et combien de personnes sont connectées en ce moment. Cela aide à améliorer l'application et à prier pour ses utilisateurs.</p>
          <Segments libelle="Compter ma visite" options={[['oui', 'Oui'], ['non', 'Non']]} valeur={r.compterVisite === false ? 'non' : 'oui'} surChoix={(v) => choisirComptage(v === 'oui')} />
          <a class="lien" href="#/confidentialite" style="display:inline-block;margin-top:8px">Lire la politique de confidentialité</a>
        </div>
      </div>
  );
}
export function PageReglage({ id }) {
  return <div class="page mq reg reg--page">{{ profil: <MonProfil />, affichage: <Affichage />, voix: <Voix />, discret: <ModeDiscret />, donnees: <Donnees /> }[id]}</div>;
}

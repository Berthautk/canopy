// Les deux questions du départ : « As-tu fait la paix avec Jésus ? », puis « Quel est ton témoignage avec Jésus ? ».
// Elles viennent après la vision et la confidentialité, une seule fois ; elles se rouvrent dans Mon espace (« Ma paix avec Jésus »).
import { useEffect, useState } from 'preact/hooks';
import { get, set } from 'idb-keyval';
import { Icone, Embleme } from '../composants/Icone.jsx';
import { useSignal } from '../outils/signal.js';
import { lienDisciple } from '../donnees/suivi.js';
import { useRetourFerme } from '../composants/PileCartes.jsx';

const PAIX = [['oui', 'verifie', 'vert', 'Oui', "J'en ai la conviction"], ['pas-sur', 'question', 'orange', 'Je ne suis pas sûr', 'Je voudrais en être certain'], ['pas-encore', 'debut', 'prune', 'Non, pas encore', 'Je veux savoir comment faire']];
const TEMOIN = [['nouveau', 'coeur', 'orange', 'Je viens de lui donner ma vie', 'Je veux bien commencer'], ['marche', 'marche', 'bleu', 'Je marche avec lui chaque jour', 'Je veux encore grandir'], ['eloigne', 'revenir', 'rose', 'Je me suis éloigné de lui', 'Je veux revenir']];
export const CLE_TEMOIGNAGE = 'yeshaya:mon-temoignage';

const Choix = ({ l, choisir }) => l.map(([id, icone, couleur, titre, texte]) => (
  <button type="button" class="premiere__choix" onClick={() => choisir(id)}><i class={'carre carre--' + couleur} aria-hidden="true"><Icone nom={icone} taille={26} /></i><span><b>{titre}</b><small>{texte}</small></span><Icone nom="chevron" taille={22} trait={2.6} /></button>));
const Retour = ({ faire }) => <button type="button" class="premiere__retour" onClick={faire} aria-label="Retour"><Icone nom="retour" taille={23} /></button>;

// Le témoignage : facultatif, gardé sur le téléphone. Yeshaya ne juge jamais ce qui est écrit.
function Temoignage({ retour, finir }) {
  useRetourFerme(retour);
  const [t, setT] = useState(null), [mot, setMot] = useState('');
  useEffect(() => { get(CLE_TEMOIGNAGE).then((x) => { setT(x || {}); setMot(x?.libre || ''); }).catch(() => setT({})); }, []);
  const garder = async () => { if (mot.trim()) await set(CLE_TEMOIGNAGE, { avant: '', rencontre: '', apres: '', ...t, libre: mot.trim() }).catch(() => {}); finir('marche'); };
  const ancien = t && !t.libre && (t.avant || t.rencontre || t.apres);
  return (
    <div class="premiere premiere--texte" key="t">
      <Retour faire={retour} />
      <h1><label for="mon-temoin">Raconte comment tu as donné ta vie à Jésus</label></h1>
      <p class="premiere__sous">Ta vie avant, le jour où c'est arrivé, et ce qui a changé.</p>
      <textarea id="mon-temoin" class="premiere__zone" rows={7} value={mot} disabled={!t} onInput={(e) => setMot(e.currentTarget.value)} placeholder="Avant, je…" />
      <p class="premiere__note">{ancien ? 'Le témoignage que tu as déjà écrit est gardé dans « Mon témoignage ».' : 'Ce texte reste sur ton téléphone, dans « Mon témoignage ».'}</p>
      <div class="premiere__bas">
        <button type="button" class="mq-bouton" disabled={!mot.trim()} onClick={garder}>Garder mon témoignage</button>
        <button type="button" class="premiere__lien" onClick={() => finir('marche')}>Plus tard</button>
        <button type="button" class="premiere__lien" onClick={() => finir('pas-sur')}>En fait, je ne suis pas sûr</button>
      </div>
    </div>);
}

// finir(reponse) ; quitter : seulement quand la personne rouvre les questions depuis Mon espace.
export function Questions({ finir, quitter }) {
  const [etape, setEtape] = useState('paix'), lien = useSignal(lienDisciple);
  useEffect(() => { scrollTo(0, 0); document.querySelector('.premiere')?.scrollTo(0, 0); }, [etape]);
  if (etape === 'temoignage') return <Temoignage retour={() => setEtape('temoin')} finir={finir} />;
  const un = etape === 'paix';
  return (
    <div class={'premiere' + (un ? '' : ' premiere--deux')} key={etape}>
      {!un ? <DeuxiemeRetour retour={() => setEtape('paix')} /> : quitter && <Retour faire={quitter} />}
      <Embleme carte class="premiere__logo" width="84" height="82" />
      <h1>{un ? 'As-tu fait la paix avec Jésus ?' : 'Quel est ton témoignage avec Jésus ?'}</h1>
      <p class="premiere__sous">{un ? <>Si tu mourais aujourd'hui, <span class="insecable">as-tu</span> la conviction d'aller au ciel ?</> : 'Choisis la phrase qui te ressemble.'}</p>
      {un ? <Choix l={PAIX} choisir={(id) => (id === 'oui' ? setEtape('temoin') : finir(id))} /> : <Choix l={TEMOIN} choisir={(id) => (id === 'marche' ? setEtape('temoignage') : finir(id))} />}
      {quitter && (lien?.mode === 'relie'
        ? <a class="premiere__lien" href="#/accompagner/disciple">En parler à mon berger</a>
        : <a class="premiere__lien" href="#/ecrire?sujet=accompagnement">Nous écrire</a>)}
      {!['relie', 'attente'].includes(lien?.mode) && <a class="premiere__code" href="#/accompagner/code"><Icone nom="cle" taille={21} /> J'ai reçu un code de mon berger</a>}
    </div>);
}
function DeuxiemeRetour({ retour }) { useRetourFerme(retour); return <Retour faire={retour} />; }

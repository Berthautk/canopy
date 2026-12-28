import { useEffect, useState } from 'preact/hooks';
import { Icone } from '../composants/Icone.jsx';
import { ancienParcours, garderFichier, NOUVELLE_ADRESSE } from '../donnees/ancienParcours.js';
import { remplacer } from '../outils/routeur.js';

// Pour les personnes déjà en chemin. Les autres sont conduites à Grandir.
export function Demenagement() {
  const [o, setO] = useState(null), [garde, setGarde] = useState(false);
  useEffect(() => { ancienParcours().then((x) => (x ? setO(x) : remplacer('grandir'))); }, []);
  if (!o) return <div class="page"><p class="verset__attente" style="margin-top:16px">Un instant…</p></div>;
  const n = o.faits?.length || 0;
  return (
    <div class="page">
      <section class="carte bloc" style="margin-top:12px">
        <h3>Ton parcours déménage.</h3>
        <p>Il a maintenant sa propre application, plus discrète : <b>Debout</b>. {n > 0 && <>Tu as déjà vécu <b>{n} jour{n > 1 ? 's' : ''}</b> : tu peux reprendre là où tu en es. </>}Tes réponses sont gardées sur ce téléphone. Rien n'est effacé.</p>
        <p><b>1.</b> Garde tes réponses dans un fichier.</p>
        <button class={'bouton ' + (garde ? 'bouton--contour' : 'bouton--plein')} style="width:100%" onClick={() => { garderFichier(o); setGarde(true); }}><Icone nom="telecharger" taille={18} /> Garder mes réponses dans un fichier</button>
        {garde && <p class="ligne__desc" role="status">Le fichier s'appelle « mon-parcours.json ». Il est dans tes téléchargements. Ne le donne à personne.</p>}
        <p style="margin-top:16px"><b>2.</b> Ouvre Debout, touche « J'ai déjà commencé : reprendre mes réponses », puis choisis ce fichier.</p>
        <a class={'bouton ' + (garde ? 'bouton--plein' : 'bouton--contour')} style="width:100%" href={NOUVELLE_ADRESSE} target="_blank" rel="noopener noreferrer">Ouvrir la nouvelle application</a>
      </section>
      <section class="carte bloc" style="margin-top:12px">
        <h3>Ne reste pas seul(e).</h3>
        <p>« Dieu, qui est fidèle, ne permettra pas que vous soyez tentés au-delà de vos forces ; mais avec la tentation il préparera aussi le moyen d'en sortir, afin que vous puissiez la supporter. » (1 Corinthiens 10:13)</p>
        <p>Si la tentation vient, pose ton téléphone, sors de la pièce, appelle Jésus à voix haute, puis appelle une personne de confiance.</p>
        <a class="bouton bouton--contour" style="width:100%" href="#/ecrire?sujet=accompagnement">Demander à être accompagné</a>
      </section>
    </div>
  );
}

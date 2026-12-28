// Ce que l'équipe joint à une réponse : un enseignement, une prière, ou un verset (son texte vient de la Bible de l'application).
import { useEffect, useState } from 'preact/hooks';
import { Icone } from './Icone.jsx';
import { lireReference } from '../bible/references.js';
import { textePassage } from '../bible/bible.js';

export function Joint({ j, retirer }) {
  const [verset, setVerset] = useState(''), bible = !!j && j.lien.startsWith('bible/');
  useEffect(() => { let ici = true; setVerset(''); const r = bible && lireReference(j.titre); if (r) textePassage(r).then((l) => ici && setVerset(l.map((v) => v.texte).join(' '))).catch(() => {}); return () => { ici = false; }; }, [j?.lien, j?.titre]);
  if (!j) return null;
  const nom = bible ? 'Un verset' : j.lien.startsWith('priere/') ? 'Une prière' : 'Un enseignement';
  const dedans = <><i class={'carre carre--' + (bible ? 'bleu' : 'prune')}><Icone nom={bible ? 'bible' : j.lien.startsWith('priere/') ? 'priere' : 'enseignements'} taille={22} /></i><span><small>{nom}</small><b>{j.titre}</b></span></>, texte = verset && <q>{verset}</q>;
  return retirer ? <div class="msg-joint">{dedans}<button type="button" onClick={retirer} aria-label="Retirer"><Icone nom="fermer" taille={20} /></button>{texte}</div> : <a class="msg-joint" href={'#/' + j.lien}>{dedans}<Icone nom="chevron" taille={20} />{texte}</a>;
}

import { useState } from 'preact/hooks';
import { discret, reglerDiscret, codeValide, dateValide } from '../donnees/discret.js';
import { notifier } from './Notification.jsx';

const chiffres = (e) => e.currentTarget.value.replace(/\D/g, '').slice(0, 8);
const enDate = (c) => [c.slice(0, 2), c.slice(2, 4), c.slice(4)].filter(Boolean).join('/');

// Choisir son code (tapé deux fois) et sa date de secours.
export function FormulaireDiscret({ avecCode, avecDate, bouton, surFini }) {
  const [code, setCode] = useState(''), [code2, setCode2] = useState(''), [date, setDate] = useState(''), [voir, setVoir] = useState(false), [erreur, setErreur] = useState('');
  const valider = (e) => {
    e.preventDefault();
    const ancien = discret.valeur, leCode = avecCode ? code : ancien.code, laDate = avecDate ? date : ancien.secours;
    const probleme = avecCode && !codeValide(code) ? 'Le code doit avoir de 4 à 8 chiffres.'
      : avecCode && code !== code2 ? 'Les deux codes ne sont pas pareils. Tape-les de nouveau.'
        : avecDate && !dateValide(date) ? 'Cette date n\'existe pas. Écris le jour, le mois et l\'année : 14/08/2019.'
          : leCode === laDate ? 'Le code et la date de secours doivent être différents.' : '';
    setErreur(probleme);
    if (probleme) return;
    reglerDiscret({ actif: true, code: leCode, secours: laDate }); notifier('C\'est enregistré'); surFini?.();
  };
  const type = voir ? 'text' : 'password';
  return (
    <form class="disc-form" onSubmit={valider} autocomplete="off">
      {avecCode && <>
        <label class="etiquette-champ" for="discret-code">Ton code secret (4 à 8 chiffres)</label>
        <input id="discret-code" class="champ" type={type} inputmode="numeric" value={code} onInput={(e) => setCode(chiffres(e))} autocomplete="off" />
        <label class="etiquette-champ" for="discret-code2">Le même code, encore une fois</label>
        <input id="discret-code2" class="champ" type={type} inputmode="numeric" value={code2} onInput={(e) => setCode2(chiffres(e))} autocomplete="off" />
        <button type="button" class="disc__lien" onClick={() => setVoir(!voir)}>{voir ? 'Cacher le code' : 'Voir le code'}</button>
      </>}
      {avecDate && <>
        <label class="etiquette-champ" for="discret-date">Ta date de secours (jour, mois, année)</label>
        <input id="discret-date" class="champ" type="text" inputmode="numeric" placeholder="14/08/2019" value={enDate(date)} onInput={(e) => { const c = chiffres(e); e.currentTarget.value = enDate(c); setDate(c); }} autocomplete="off" />
        <p class="disc__aide">Une date que tu n'oublieras pas et que les autres ne devineront pas. Pas ta date de naissance.{dateValide(date) && <> Code oublié ? Sur la calculatrice, tape <b>{date}</b> puis <b>=</b></>}</p>
      </>}
      {erreur && <p class="disc__erreur" role="alert">{erreur}</p>}
      <button type="submit" class="bouton bouton--or" style="width:100%">{bouton}</button>
    </form>);
}

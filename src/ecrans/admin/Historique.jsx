import { useState } from 'preact/hooks';

// « Historique depuis le lancement » : tout ce que le serveur a gardé, jour par jour, sans rien effacer.
// Lu à la demande (un seul appel, jusqu'à 10 ans en arrière), à côté du nouveau comptage par téléphone.
const nombre = (n) => n.toLocaleString('fr-FR');
const dateCourte = (j) => new Date(j + 'T12:00:00Z').toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
const somme = (o, f) => Object.entries(o).filter(([c]) => f(c)).reduce((s, [, n]) => s + n, 0);

export function Historique({ mdp, nomCompteur, exacts = {} }) {
  const [etat, setEtat] = useState({ ouvert: false });
  const [tout, setTout] = useState(false);
  async function charger() {
    setEtat({ ouvert: true, charge: true });
    try {
      const r = await fetch('/api/stats?jours=3650', { headers: { authorization: 'Bearer ' + mdp }, cache: 'no-store', signal: AbortSignal.timeout?.(25000) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) { setEtat({ ouvert: true, erreur: d.erreur || 'Service indisponible (' + r.status + ').' }); return; }
      setEtat({ ouvert: true, lignes: d.lignes });
    } catch { setEtat({ ouvert: true, erreur: 'Pas de connexion, ou le serveur ne répond pas. Réessaie.' }); }
  }
  const titre = <h3>Historique depuis le lancement</h3>;
  if (!etat.ouvert) return (
    <section class="carte bloc">{titre}
      <p class="ligne__desc">Tout ce que le serveur a gardé depuis le début des statistiques (14 novembre 2026), jour par jour. Rien n'est effacé : c'est un historique à part, à côté du nouveau comptage.</p>
      <button class="bouton bouton--or bouton--petit" onClick={charger}>Afficher l'historique complet</button>
    </section>);
  if (etat.charge) return <section class="carte bloc">{titre}<p class="ligne__desc">Chargement…</p></section>;
  if (etat.erreur) return <section class="carte bloc">{titre}<p class="ligne__desc">{etat.erreur}</p><button class="bouton bouton--contour bouton--petit" onClick={charger}>Réessayer</button></section>;

  const L = etat.lignes || [];
  if (!L.length) return <section class="carte bloc">{titre}<p class="ligne__desc">Le serveur n'a aucune ligne de statistiques.</p></section>;
  const jours = {}, cles = {};
  for (const l of L) {
    (jours[l.jour] = jours[l.jour] || {})[l.cle] = (jours[l.jour][l.cle] || 0) + l.n;
    const c = cles[l.cle] || (cles[l.cle] = { n: 0, premier: l.jour, dernier: l.jour });
    c.n += l.n; if (l.jour < c.premier) c.premier = l.jour; if (l.jour > c.dernier) c.dernier = l.jour;
  }
  Object.entries(exacts).forEach(([j, n]) => { if (n && j >= '2026-12-15' && !jours[j]) jours[j] = {}; });   // un jour sans compteur mais avec des téléphones existe aussi
  const liste = Object.keys(jours).sort().reverse();
  const premier = liste[liste.length - 1], dernier = liste[0];
  const col = (o) => ({
    actifs: o['appareil-actif'] || 0, nouveaux: o['nouvel-appareil'] || 0, ouvertures: somme(o, (c) => c.startsWith('ouverture:')),
    decisions: somme(o, (c) => c === 'decision' || c.startsWith('decision:')), termines: somme(o, (c) => c.startsWith('termine:')),
  });
  const actifsDe = (j) => (j >= '2026-12-15' ? exacts[j] || 0 : col(jours[j]).actifs);   // depuis le 15 décembre : le compte exact du serveur
  const tot = col(Object.fromEntries(Object.entries(cles).map(([c, v]) => [c, v.n])));
  const groupes = Object.entries(cles).sort((a, b) => b[1].n - a[1].n);
  const vus = tout ? groupes : groupes.slice(0, 40);
  const cellule = 'padding:4px 6px;text-align:right;white-space:nowrap';
  return (
    <section class="carte bloc">{titre}
      <p class="ligne__desc">Du {dateCourte(premier)} au {dateCourte(dernier)} · {liste.length} jour{liste.length > 1 ? 's' : ''} avec des données.</p>
      <p class="ligne__desc"><b>Lis ceci :</b> « Actifs » est exact depuis le 15 décembre (chaque téléphone compte une fois par jour). Avant cette date, c'est un ordre de grandeur : des envois se perdaient, d'autres partaient deux fois. Les autres colonnes sont trop hautes jusqu'au 24 décembre, à cause de ces envois en double.</p>
      <p class="admin__ligne"><span>Total : téléphones actifs (somme des jours)</span><b>{nombre(liste.reduce((s, j) => s + actifsDe(j), 0))}</b></p>
      <p class="admin__ligne"><span>Total : nouveaux téléphones (ancien compteur, trop haut)</span><b>{nombre(tot.nouveaux)}</b></p>
      <p class="admin__ligne"><span>Total : ouvertures de rubriques</span><b>{nombre(tot.ouvertures)}</b></p>
      <p class="admin__ligne"><span>Total : décisions pour Jésus</span><b>{nombre(tot.decisions)}</b></p>
      <p class="admin__ligne"><span>Total : choses terminées</span><b>{nombre(tot.termines)}</b></p>

      <h4 style="margin:14px 0 6px">Jour par jour</h4>
      <div style="overflow:auto;max-height:340px;border:1px solid var(--bordure, #ddd);border-radius:10px">
        <table style="border-collapse:collapse;width:100%;font-size:.82rem">
          <thead><tr style="position:sticky;top:0;background:var(--surface, #fff)"><th style="padding:4px 6px;text-align:left">Jour</th><th style={cellule}>Actifs</th><th style={cellule}>Nouv.</th><th style={cellule}>Ouv.</th><th style={cellule}>Déc.</th><th style={cellule}>Term.</th></tr></thead>
          <tbody>{liste.map((j) => { const c = col(jours[j]); return <tr style="border-top:1px solid var(--bordure, #eee)"><td style="padding:4px 6px;white-space:nowrap">{dateCourte(j)}{j < '2026-12-15' ? ' *' : ''}</td><td style={cellule}>{nombre(actifsDe(j))}</td><td style={cellule}>{nombre(c.nouveaux)}</td><td style={cellule}>{nombre(c.ouvertures)}</td><td style={cellule}>{nombre(c.decisions)}</td><td style={cellule}>{nombre(c.termines)}</td></tr>; })}</tbody>
        </table>
      </div>
      <p class="ligne__desc">Nouv. = nouveaux téléphones · Ouv. = ouvertures de rubriques · Déc. = décisions pour Jésus · Term. = choses terminées. * avant le 15 décembre : approximatif.</p>

      <h4 style="margin:14px 0 6px">Totaux par compteur (avec première et dernière date)</h4>
      {vus.map(([c, v]) => <p class="admin__ligne" style="flex-wrap:wrap"><span>{nomCompteur(c)}<small style="display:block;color:var(--texte-doux)">du {dateCourte(v.premier)} au {dateCourte(v.dernier)}</small></span><b>{nombre(v.n)}</b></p>)}
      {groupes.length > 40 && <button class="bouton bouton--contour bouton--petit" onClick={() => setTout(!tout)}>{tout ? 'Voir moins' : `Voir les ${groupes.length} compteurs`}</button>}
    </section>
  );
}

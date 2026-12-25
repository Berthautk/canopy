// Protections ajoutées à l'espace administrateur (décembre 2026) :
//  - un plafond GLOBAL d'échecs, qui barre une attaque répartie sur des milliers d'adresses différentes ;
//  - les envois sans adresse ne contournent plus le frein (ils partagent un seul seau).
import { faireDB, req, lireRep } from './d1.mjs';
import { onRequestGet as statsGet } from '../../functions/api/stats.js';
import { blocAdresse } from '../../functions/_stats.js';

let ko = 0; const ok = (c, m) => { if (!c) { ko++; console.log('  ÉCHEC :', m); } else console.log('  ok :', m); };
const essai = (env, o) => lireRep(statsGet({ request: req({}, o), env }).then((r) => r));
const appel = (env, o) => lireRep(statsGetSync(env, o));
async function statsGetSync(env, o) { return statsGet({ request: req({}, o), env }); }

// --- A. Attaque répartie : un mauvais mot de passe depuis des milliers d'adresses différentes ---
{
  const DB = faireDB(), env = { DB, ADMIN_MOT_DE_PASSE: 'un-vrai-mot-de-passe-long', SANS_DELAI: true };
  let refus = 0, bloque = 0;
  for (let i = 0; i < 205; i++) {
    const r = await lireRep(await statsGet({ request: req({}, { auth: 'Bearer faux' + i, ip: '9.0.' + ((i >> 8) & 255) + '.' + (i & 255) }), env }));
    if (r.statut === 401) refus++; else if (r.statut === 429) bloque++;
  }
  // Chaque adresse n'essaie qu'une fois : le frein par adresse (10) ne les attrape jamais. Seul le plafond global (200) les arrête.
  ok(refus === 200 && bloque === 5, 'plafond global : 200 échecs tolérés puis tout est bloqué, même venant d\'adresses neuves (' + refus + ' refus, ' + bloque + ' blocages)');
  const bon = await lireRep(await statsGet({ request: req({}, { auth: 'Bearer un-vrai-mot-de-passe-long', ip: '77.77.77.77' }), env }));
  ok(bon.statut === 429, 'une fois le plafond global atteint, même le bon mot de passe depuis une adresse neuve est bloqué');
}

// --- B. Le va-et-vient normal de l'administrateur ne déclenche jamais le frein ---
{
  const DB = faireDB(), env = { DB, ADMIN_MOT_DE_PASSE: 'un-vrai-mot-de-passe-long', SANS_DELAI: true };
  let bon = 0;
  for (let i = 0; i < 40; i++) { const r = await lireRep(await statsGet({ request: req({}, { auth: 'Bearer un-vrai-mot-de-passe-long', ip: '4.4.4.4' }), env })); if (r.ok) bon++; }
  ok(bon === 40, 'l\'administrateur peut recharger sa page autant qu\'il veut : seuls les échecs comptent (' + bon + '/40)');
}

// --- C. Sans adresse (en-tête absent ou falsifié), le frein s'applique quand même ---
{
  const DB = faireDB(), env = { DB, ADMIN_MOT_DE_PASSE: 'un-vrai-mot-de-passe-long', SANS_DELAI: true };
  let refus = 0, bloque = 0;
  for (let i = 0; i < 14; i++) {
    const r = await lireRep(await statsGet({ request: req({}, { auth: 'Bearer faux' + i, ip: '' }), env }));
    if (r.statut === 401) refus++; else if (r.statut === 429) bloque++;
  }
  ok(refus === 10 && bloque === 4, 'sans adresse, les essais sont freinés comme les autres, pas de contournement (' + refus + ' refus, ' + bloque + ' blocages)');
}

// --- D. IPv6 : changer d'adresse dans le même bloc /64 ne contourne pas le frein ---
{
  const DB = faireDB(), env = { DB, ADMIN_MOT_DE_PASSE: 'un-vrai-mot-de-passe-long', SANS_DELAI: true };
  let refus = 0, bloque = 0;
  for (let i = 0; i < 14; i++) {
    const r = await lireRep(await statsGet({ request: req({}, { auth: 'Bearer faux' + i, ip: '2001:db8:1:2::' + (i + 1).toString(16) }), env }));
    if (r.statut === 401) refus++; else if (r.statut === 429) bloque++;
  }
  ok(refus === 10 && bloque === 4, 'IPv6 : une connexion qui change d\'adresse à chaque essai est freinée comme les autres (' + refus + ' refus, ' + bloque + ' blocages)');
  const voisin = await lireRep(await statsGet({ request: req({}, { auth: 'Bearer un-vrai-mot-de-passe-long', ip: '2001:db8:1:3::1' }), env }));
  ok(voisin.ok, 'IPv6 : une autre connexion n\'est pas punie');
  ok(blocAdresse('2001:0db8:0001:0002:0:0:0:5') === blocAdresse('2001:db8:1:2::9') && blocAdresse('::1') === '0:0:0:0::/64' && blocAdresse('1.2.3.4') === '1.2.3.4', 'IPv6 : toutes les écritures d\'une adresse donnent le même bloc, IPv4 inchangée');
}

console.log(ko ? '\n>>> ' + ko + ' ÉCHEC(S)' : '\n>>> tout passe');
process.exit(ko ? 1 : 0);

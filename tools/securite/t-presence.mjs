import { faireDB, req, lireRep } from './d1.mjs';
import { onRequestPost as battement } from '../../functions/api/presence.js';
import { presenceDuMoment } from '../../functions/api/presence.js';
const DB = faireDB(), env = { DB };
let ko = 0; const ok = (c, m) => { if (!c) { ko++; console.log('  ÉCHEC :', m); } else console.log('  ok :', m); };
const P = async (o) => lireRep(await battement({ request: req({}, o), env }));

for (let i = 0; i < 3; i++) ok((await P({ ip: '1.1.1.' + i })).ok, 'battement ' + (i + 1));
let p = await presenceDuMoment(DB);
ok(p.enLigne === 3, 'trois téléphones connectés en ce moment (' + p.enLigne + ')');
ok(p.minutesAujourdhui === 3 && p.pointeAujourdhui === 3, 'pointe et minutes du jour');
ok((await P({ origin: 'https://mechant.example' })).statut === 403, 'un autre site ne peut pas envoyer de battement');
ok((await presenceDuMoment(DB, new Date(Date.now() + 10 * 6e4))).enLigne === 0, 'dix minutes plus tard, plus personne de connecté');
const colonnes = (await DB.prepare('PRAGMA table_info(presence)').all()).results.map((c) => c.name).sort().join(',');
ok(colonnes === 'minute,n', 'la base ne garde qu\'un nombre par minute (colonnes : ' + colonnes + ')');
console.log(ko ? '\n>>> ' + ko + ' ÉCHEC(S)' : '\n>>> tout passe'); process.exit(ko ? 1 : 0);

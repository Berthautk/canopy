// « Prier comme Paul » recommence au jour 1 après le jour 365.
import { rangDe, ficheDuRang, rangDeFiche, dateDuRang, prieeAuRang, suffixeDuRang } from '../../src/donnees/anneePaul.js';
import { readdirSync, readFileSync } from 'node:fs';
let ko = 0; const ok = (c, m) => { console.log((c ? '  ok : ' : '  KO : ') + m); if (!c) ko++; };
const D = new URL('../../content/priere-paul/', import.meta.url);
const jours = readdirSync(D).filter((f) => f.startsWith('index-')).flatMap((f) => JSON.parse(readFileSync(new URL(f, D))).jours.map((j) => j.jour)).sort((a, b) => a - b);
ok(jours.length === 365 && jours.every((j, i) => j === i + 1), 'les 365 jours sont écrits, sans trou ni doublon');
const f = (t) => ficheDuRang(rangDe(Date.parse(t)), 365);
ok(f('2026-12-14T22:59:00Z') === 0 && f('2026-12-14T23:00:00Z') === 1, 'le jour 1 commence à minuit, heure de Douala');
ok(f('2027-12-14T22:59:00Z') === 365 && f('2027-12-14T23:00:00Z') === 1 && f('2027-12-16T12:00:00Z') === 2, 'le 15 décembre 2027, on repart du jour 1');
ok(ficheDuRang(400, 330) === 330, 'année incomplète : on reste sur le dernier jour écrit');
ok(rangDeFiche(200, 5, 365) === 200 && rangDeFiche(3, 370, 365) === 368 && rangDeFiche(200, 370, 365) === 200 && rangDeFiche(1, 365, 365) === 1, 'dernière parution de chaque fiche');
ok(dateDuRang(366).toISOString().slice(0, 10) === '2027-12-15', 'la date du deuxième tour');
ok(prieeAuRang(['2026-12-15T08:00:00Z'], 1) && !prieeAuRang(['2026-12-15T08:00:00Z'], 366) && prieeAuRang(['2027-12-15T08:00:00Z'], 366) && !prieeAuRang(undefined, 1), 'priée l\'an dernier ne compte pas pour cette année');
ok(suffixeDuRang(365) === '' && suffixeDuRang(366) === '-tour2' && suffixeDuRang(731) === '-tour3', 'les clés du téléphone changent à chaque tour');
console.log(ko ? `>>> ${ko} échec(s)` : '>>> tout passe'); process.exit(ko ? 1 : 0);

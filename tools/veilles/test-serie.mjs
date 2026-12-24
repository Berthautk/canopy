import { joursPries, serieEnCours, meilleureSerie, phraseDeSerie, serieDuCarnet } from '../../src/donnees/veilles.js';
let ko=0; const ok=(c,m)=>{ if(!c){ko++;console.log('  ÉCHEC :',m);} else console.log('  ok :',m); };
const j=(s)=>new Date(s+'T08:00:00').toISOString();
const A={ 'paul-1':[j('2026-11-22'),j('2026-11-23'),j('2026-11-24')], 'paul-2':[j('2026-11-24'),j('2026-11-20')] };
const lui=new Date('2026-11-24T20:00:00');
ok(joursPries(A).length===4,'4 jours distincts : le même jour prié deux fois ne compte qu\'une fois');
let s=serieEnCours(A,lui); ok(s.serie===3&&!s.pasEncorePrieAujourdhui,'3 jours de suite, aujourd\'hui prié');
s=serieEnCours(A,new Date('2026-11-25T07:00:00')); ok(s.serie===3&&s.enDanger,'le lendemain matin, pas encore prié : la série de 3 est vivante mais en danger');
s=serieEnCours(A,new Date('2026-11-26T07:00:00')); ok(s.serie===0,'deux jours sans prier : la série retombe à 0');
ok(meilleureSerie(A)===3,'meilleure série : 3');
ok(serieEnCours({},lui).serie===0,'personne qui n\'a jamais prié : 0, sans erreur');
// série qui traverse la fin du mois
const B={'paul-3':[j('2026-11-29'),j('2026-11-30'),j('2026-12-01'),j('2026-12-02')]};
ok(serieEnCours(B,new Date('2026-12-02T10:00:00')).serie===4,'une série qui passe du 30 novembre au 1er décembre tient');
// toutes les prières comptent : par thème, pour un proche, un sujet du journal, la nuit
const C={'paul-1':[j('2026-11-20')],'theme-famille':[j('2026-11-21')],'pq-maladie':[j('2026-11-22')],'sujet-a':[j('2026-11-23')],'nuit-x':[j('2026-11-24')]};
ok(serieEnCours(C,lui).serie===5&&meilleureSerie(C)===5,'5 jours de suite avec 5 sortes de prières');
ok(/première prière/.test(phraseDeSerie({serie:0,enDanger:false},0)),'phrase pour un débutant');
ok(/garder ta série/.test(phraseDeSerie({serie:5,enDanger:true},9)),'phrase quand la série est en danger');
// la série du carnet (berger et nouveau converti) ; le 24 novembre 2026 est un mardi
const cle=(n)=>{const d=new Date(lui);d.setDate(d.getDate()-n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const trente=Array.from({length:30},(_,i)=>cle(i));
ok(serieDuCarnet(trente,lui)===30,'carnet : 30 jours de suite, pas bloqué à 14');
ok(serieDuCarnet(trente.slice(1),lui)===29,"carnet : aujourd'hui pas encore fait, la série d'hier tient");
ok(serieDuCarnet(trente.filter((k)=>new Date(k+'T12:00').getDay()!==0),lui)===26,'carnet : un dimanche vide ne coupe pas la série');
ok(serieDuCarnet([cle(0),cle(1),cle(4)],lui)===2,'carnet : des jours manqués coupent la série');
ok(serieDuCarnet([],lui)===0,'carnet vide : 0');
console.log(ko?'\n>>> '+ko+' ÉCHEC(S)':'\n>>> tout passe'); process.exit(ko?1:0);

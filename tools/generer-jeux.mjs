// Prépare public/jeux/donnees.js : les questions, personnages, histoires et versets des jeux, tirés de content/ et de la Bible (LSG).
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const lis = (p) => JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8'));
const dossier = (d) => readdirSync(new URL('../content/' + d, import.meta.url)).filter((f) => f.endsWith('.json')).sort().map((f) => lis(`content/${d}/${f}`));
const LIVRES = lis('public/bible/index.json').livres;
const simple = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\s.]/g, '');
const NOMS = new Map();
for (const l of LIVRES) for (const n of [l.nom, ...l.abr]) if (!NOMS.has(simple(n))) NOMS.set(simple(n), l);
for (const [k, c] of [['ps', 'PSA'], ['psaume', 'PSA'], ['jn', 'JHN'], ['es', 'ISA'], ['ec', 'ECC'], ['ap', 'REV'], ['ac', 'ACT'], ['actes', 'ACT']]) NOMS.set(k, LIVRES.find((l) => l.code === c));
const ref = (t) => { const m = String(t).trim().match(/^(.+?)\s*(\d+)(?:\s*[:.]\s*(\d+)(?:\s*-\s*(\d+))?)?/); const l = m && NOMS.get(simple(m[1])); if (!l) { console.warn('référence non lue :', t); return null; } return { l, c: +m[2], v: +(m[3] || 1), f: +(m[4] || 0) }; };
const nomLivre = (l) => (l.code === 'PSA' ? 'Psaume' : l.nom);
const ecrit = (t) => { const r = ref(t); return r ? `${nomLivre(r.l)} ${r.c}.${r.v}${r.f ? '-' + r.f : ''}` : t; };
const textes = {};
const verset = (t) => { const r = ref(t); if (!r || r.f) return null; const b = (textes[r.l.fichier] ??= lis('public/bible/' + r.l.fichier.replace(/^.*\//, ''))).chapitres; const x = b[r.c - 1]?.[r.v - 1]; return x ? { r: ecrit(t), l: r.l.nom, t: x.replace(/\s*\n\s*/g, ' ').replace(/^(Cantique de David|De David|Psaume de David|Cantique des degrés)\.\s*/, '').trim() } : null; };
const q = (x) => ({ ...(x.id && { id: x.id }), q: x.question, ...(x.type === 'vf' ? { vf: x.vrai } : { c: x.choix, j: x.reponse }), e: x.explication, r: ecrit(x.reference), ...(x.niveau && { n: x.niveau }) });
const quiz = dossier('quiz').sort((a, b) => a.theme.localeCompare(b.theme, 'fr')).map((t) => ({ id: t.id.replace('quiz-', ''), n: t.theme, q: t.questions.map(q) }));
const parId = Object.fromEntries(quiz.flatMap((t) => t.q.map((x) => [x.id, x])));
const D = {
  quiz,
  niveaux: lis('content/jeux/chemin-de-la-foi.json').niveaux.map((n) => ({ id: n.id, n: n.titre, s: n.sous_titre, q: n.questions.map((x) => (x.id && !x.question ? parId[x.id] : q(x))).filter(Boolean) })),
  persos: lis('content/jeux/qui-suis-je.json').personnages.map((p) => ({ id: p.id, n: p.nom, i: p.indices.map((x) => [x.texte, ecrit(x.reference)]), c: p.choix, j: p.reponse })),
  histoires: lis('content/jeux/remets-dans-l-ordre.json').histoires.map((h) => ({ id: h.id, n: h.titre, e: h.etapes.map((x) => [x.texte, ecrit(x.reference)]) })),
  themes: dossier('themes-bible').sort((a, b) => a.ordre - b.ordre).map((t) => ({ n: t.nom, v: t.versets.map(verset).filter((v) => v && v.t.length > 40) })),
  sujets: dossier('sujets-versets').map((s) => ({ n: s.titre, v: s.versets.map(verset).filter(Boolean) })),
  jour: lis('content/versets-du-jour.json').versets.map(verset).filter(Boolean),
  arc: verset('Genèse 9.13'),
  livres: LIVRES.map((l) => [l.nom, l.code, l.fichier.replace(/^.*\//, '')]),
  messages: (await import('../src/jeux/messages.js')).MESSAGES,
};
const typo = (t) => t.replace(/« /g, '«\u00a0').replace(/ ([»?!:;])/g, '\u00a0$1').replace(/(^|[ (])([123]) (?=[A-ZÉ])/g, '$1$2\u00a0');
writeFileSync(new URL('../public/jeux/donnees.js', import.meta.url), 'window.D=' + JSON.stringify(D, (k, v) => (typeof v === 'string' ? typo(v) : v)) + ';\n');
console.log(`public/jeux/donnees.js : ${quiz.reduce((a, t) => a + t.q.length, 0)} questions de quiz, ${D.niveaux.reduce((a, n) => a + n.q.length, 0)} de niveaux, ${D.persos.length} personnages, ${D.histoires.length} histoires, ${D.themes.reduce((a, t) => a + t.v.length, 0)} versets de thèmes`);

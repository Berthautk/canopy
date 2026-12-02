// Ajoute une version de la Bible du domaine public à l'application.
// Usage : node tools/bible/ajouter-version.mjs <fichier-scrollmapper.json> <identifiant> [--force]
// Le fichier vient de https://github.com/scrollmapper/bible_databases (formats/json/…).
// Sortie : public/bible/<identifiant>/NN-CODE.json, au même format que la Louis Segond (public/bible/NN-CODE.json).
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';

const RACINE = new URL('../../', import.meta.url).pathname;
const [, , source, id] = process.argv;
if (!source || !id) { console.error('Usage : node tools/bible/ajouter-version.mjs <fichier.json> <ID>'); process.exit(1); }
const entree = JSON.parse(readFileSync(source, 'utf8'));
const dossierLSG = RACINE + 'public/bible/';
const fichiers = readdirSync(dossierLSG).filter((f) => /^\d\d-[0-9A-Z]{3}\.json$/.test(f)).sort();
if (fichiers.length !== 66) throw new Error('Louis Segond : 66 livres attendus, ' + fichiers.length + ' trouvés');
if (entree.books.length < 66) throw new Error('La version source a moins de 66 livres');
const sortie = RACINE + 'public/bible/' + id + '/';
mkdirSync(sortie, { recursive: true });

let ecarts = 0;
fichiers.forEach((f, i) => {
  const ref = JSON.parse(readFileSync(dossierLSG + f, 'utf8'));
  const livre = entree.books[i];
  const chapitres = ref.chapitres.map((vref, ci) => {
    const ch = livre.chapters.find((x) => x.chapter === ci + 1);
    const n = Math.max(vref.length, ch ? Math.max(0, ...ch.verses.map((v) => v.verse)) : 0);
    const l = Array.from({ length: n }, () => '');
    for (const v of ch?.verses || []) l[v.verse - 1] = String(v.text || '').replace(/\s+/g, ' ').trim();
    if (!ch || n !== vref.length) ecarts++;
    return l;
  });
  writeFileSync(sortie + f, JSON.stringify({ code: ref.code, nom: ref.nom, chapitres }));
});
const taille = readdirSync(sortie).length;
console.log(`${id} : ${taille} livres écrits dans public/bible/${id}/ (${ecarts} chapitres dont le nombre de versets diffère de la Louis Segond : normal pour certaines versions)`);

// Copie la Bible de Yeshaya (5 versions du domaine public) avant chaque construction : un seul texte à tenir à jour dans le dépôt.
import { cpSync, readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
const R = new URL('../../', import.meta.url).pathname, D = new URL('../', import.meta.url).pathname;
if (!existsSync(R + 'public/bible/index.json')) throw new Error("La Bible n'a pas été trouvée dans ../public/bible : construis depuis le dépôt complet.");
cpSync(R + 'public/bible', D + 'public/bible', { recursive: true });
const lire = (f) => JSON.parse(readFileSync(R + f, 'utf8'));
const themes = readdirSync(R + 'content/themes-bible').filter((x) => x.endsWith('.json')).map((x) => lire('content/themes-bible/' + x)).sort((a, b) => a.ordre - b.ordre).map(({ nom, cles, mots, versets }) => ({ nom, cles, mots, versets }));
writeFileSync(D + 'content/bible.json', JSON.stringify({ index: lire('public/bible/index.json'), infos: lire('content/livres-bible.json'), themes }));

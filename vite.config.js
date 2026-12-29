import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';

// Index des enseignements : seules les informations de la liste (titre, auteur, résumé…) entrent dans l'app.
// Le texte complet de chaque enseignement est un fichier séparé, téléchargé à l'ouverture (dossier dist/contenus/).
const CHAMPS_INDEX = ['id', 'titre', 'theme', 'serie', 'auteur', 'resume', 'image', 'lecture_minutes', 'video', 'audio', 'duree',
  'exemple', 'visible_des', 'visible_accueil_jusqu_au', 'date_ajout', 'autorisation'];
function indexEnseignements() {
  const ID = 'virtual:enseignements-index', RID = '\0' + ID, racine = new URL('./content/enseignements', import.meta.url).pathname;
  const fichiers = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? fichiers(p) : p.endsWith('.json') ? [p] : []; });
  return {
    name: 'index-enseignements',
    resolveId: (id) => (id === ID ? RID : null),
    load(id) {
      if (id !== RID) return null;
      const liste = fichiers(racine).map((f) => {
        this.addWatchFile(f);
        const d = JSON.parse(readFileSync(f, 'utf8'));
        const m = Object.fromEntries(CHAMPS_INDEX.filter((k) => d[k] !== undefined).map((k) => [k, d[k]]));
        return { ...m, traduit: !!d.traduction, chemin: '/content/enseignements/' + relative(racine, f).split('\\').join('/') };
      });
      return 'export default ' + JSON.stringify(liste);
    },
  };
}

// Écran d'ouverture : il doit s'afficher avant tout le reste, et la sécurité du site (_headers) n'accepte que ses scripts à lui.
function ouverture() {
  return {
    name: 'ouverture',
    // La feuille de style de l'application passe après l'écran d'ouverture : il s'affiche sans l'attendre.
    transformIndexHtml: { order: 'post', handler: (html) => {
      const styles = html.match(/<link rel="stylesheet"[^>]*>/g) || [];
      return styles.reduce((h, l) => h.replace(l, ''), html).replace('<div id="app">', styles.join('') + '<div id="app">');
    } },
    closeBundle() {
      const d = new URL('./dist/', import.meta.url).pathname, html = readFileSync(d + 'index.html', 'utf8');
      const cles = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
      const h = readFileSync(d + '_headers', 'utf8');
      if (!cles.length || !h.includes("script-src 'self'")) throw new Error("Ouverture : autorisation du script introuvable dans _headers");
      writeFileSync(d + '_headers', h.replace(/script-src 'self'[^;]*/, "script-src 'self' " + cles.join(' ')));
    },
  };
}

// Le logo de l'onglet : les navigateurs gardent l'image longtemps, d'après son adresse. L'adresse porte donc l'empreinte de l'image :
// un nouveau logo a une nouvelle adresse, et le navigateur le redemande aussitôt.
// Le logo de l'application installée (manifest) : le téléphone ne le change que si le NOM du fichier change. Si l'image change sous le même nom, on arrête tout.
const LOGOS_INSTALLES = { 'yeshaya-prune-192.png': 'effeba0b', 'yeshaya-prune-512.png': '6efb8905', 'yeshaya-prune-maskable-1024.png': '2e268fda' };
function logos() {
  const lire = (f) => createHash('sha256').update(readFileSync(new URL('./public/' + f, import.meta.url))).digest('hex').slice(0, 8);
  const marquer = (html) => html.replace(/(<link rel="(?:icon|apple-touch-icon)" href="\/)([^"?]+)"/g, (_, a, f) => `${a}${f}?i=${lire(f)}"`);
  return {
    name: 'logos',
    buildStart() {
      const noms = new Set([...readFileSync(new URL('./public/manifest.webmanifest', import.meta.url), 'utf8').matchAll(/"\/icons\/([^"]+)"/g)].map((m) => m[1]));
      for (const n of noms) if (LOGOS_INSTALLES[n] !== lire('icons/' + n)) throw new Error(`Logo « ${n} » : l'image a changé. Donne-lui un nouveau nom, dans le manifest et dans LOGOS_INSTALLES (${lire('icons/' + n)}).`);
    },
    transformIndexHtml: marquer,
    closeBundle() { const f = new URL('./dist/decouvrir.html', import.meta.url); writeFileSync(f, marquer(readFileSync(f, 'utf8'))); },
  };
}

// Chaque chapitre de la Bible (Louis Segond) dans son petit fichier : sur un réseau lent, le chapitre choisi arrive tout de suite, le livre entier ensuite (src/bible/bible.js).
function chapitres() {
  return {
    name: 'chapitres',
    closeBundle() {
      const d = new URL('./dist/bible/', import.meta.url).pathname;
      for (const l of JSON.parse(readFileSync(d + 'index.json', 'utf8')).livres) {
        const dossier = d + 'ch/' + l.fichier.replace('.json', '/'); mkdirSync(dossier, { recursive: true });
        JSON.parse(readFileSync(d + l.fichier, 'utf8')).chapitres.forEach((ch, i) => writeFileSync(dossier + (i + 1) + '.json', JSON.stringify(ch)));
      }
    },
  };
}

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig({
  define: { __VERSION__: JSON.stringify(version) },
  plugins: [
    indexEnseignements(),
    preact(),
    ouverture(),
    logos(),
    chapitres(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,       // enregistrement fait à la main dans src/main.jsx
      manifest: false,             // on garde public/manifest.webmanifest
      workbox: {
        ignoreURLParametersMatching: [/^utm_/, /^fbclid$/, /^i$/],   // i : empreinte des logos (logos)
        importScripts: ['sw-essai.js', 'sw-protection.js?v=' + version, 'sw-notifications.js?v=' + version],   // la version du cache : la changer dans package.json fait passer tous les téléphones à la nouvelle version.   // clic sur une notification de rappel
        clientsClaim: true,   // contrôle la page dès la 1re visite : ce qui est ouvert est gardé pour le hors ligne
        skipWaiting: true,
        // Coquille de l'app : précachée pour fonctionner hors ligne dès la 1re visite.
        globPatterns: ['**/*.{js,css,html,woff2,ico,webmanifest}', 'icons/*.{png,svg}', 'jeux/portraits/*.webp', 'jeux/scenes/*.webp', 'jeux/affiches/*.webp'],
        // Les illustrations ne sont pas précachées (poids) : mises en cache à la demande, ou toutes d'un coup (Mes téléchargements).
        globIgnores: ['**/404.html', '**/essai.*', 'assets/**', 'bible/**', 'islam/**', 'contenus/couple-an-*'],   // l'année du couple : le mois en cours et le suivant sont gardés à la demande (donnees/couple.js)
          // les textes (contenus/) sont précachés : toute l'app fonctionne hors ligne
        // Les deux photos du haut (Accueil et Prière) : là dès l'installation, même sans connexion.
        additionalManifestEntries: ['accueil/accueil-priere-prune', 'accueil/bible-ouverte-prune', 'bible/couverture'].map((n) => { const f = `assets/${n}.webp`; return { url: f, revision: createHash('md5').update(readFileSync('public/' + f)).digest('hex') }; }),
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/essai/, /^\/api\//, /^\/audio\//, /^\/confidentialite\.html/, /^\/jeux\//, /^\/decouvrir/, /^\/partage\//],
        runtimeCaching: [
          {
            // Texte des enseignements : téléchargé à l'ouverture, puis gardé pour la lecture hors ligne.
            urlPattern: ({ url }) => url.pathname.startsWith('/contenus/'),
            handler: 'CacheFirst',
            options: { cacheName: 'yeshaya-enseignements' },
          },
          {
            // La Bible : téléchargée une fois, puis lue depuis le téléphone (même cache que src/bible/bible.js).
            urlPattern: ({ url }) => url.pathname.startsWith('/bible/'),
            handler: 'CacheFirst',
            options: { cacheName: 'yeshaya-bible', plugins: [{ cacheWillUpdate: async ({ response }) => (response.status === 200 && !(response.headers.get('content-type') || '').includes('text/html') ? response : null) }] },
          },
          {
            // Le Coran en français : une sourate par fichier, téléchargée à l'ouverture, puis lue depuis le téléphone.
            urlPattern: ({ url }) => url.pathname.startsWith('/islam/coran/'),
            handler: 'CacheFirst',
            options: { cacheName: 'yeshaya-islam' },
          },
          {
            // Audios : servis depuis le téléphone s'ils ont été téléchargés (bouton « Télécharger »),
            // avec réponse aux requêtes partielles (Range) indispensables au lecteur.
            // Aucun audio n'est mis en cache automatiquement : seule la réponse marquée par l'app est gardée.
            urlPattern: ({ url }) => /\.(mp3|m4a|ogg|opus)$/i.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'yeshaya-audio',
              rangeRequests: true,
              cacheableResponse: { headers: { 'x-yeshaya-telecharge': 'oui' } },
            },
          },
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/assets/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'yeshaya-images',
              // Un fichier absent renvoie la page d'accueil avec le code 200 : on ne garde jamais du HTML à la place d'une image.
              plugins: [{ cacheWillUpdate: async ({ response }) => (response.status === 200 && !(response.headers.get('content-type') || '').includes('text/html') ? response : null) }],
              expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
    }),
  ],
  // Le code de l'app va dans dist/app/ (et non dist/assets/, réservé aux illustrations de public/assets).
  build: {
    target: 'es2019', assetsInlineLimit: 0, assetsDir: 'app',
    rollupOptions: { output: {
      // Le code de l'app change souvent ; les bibliothèques et les textes (prières, veilles, parcours…) rarement.
      // En les séparant, une mise à jour ne fait retélécharger au téléphone que le code qui a changé (environ 3 fois moins).
      manualChunks: (id) => {
        if (id.includes('node_modules')) return 'bibliotheques';
        // Prier comme Paul : un fichier par mois, chargé au besoin (gardé hors ligne lui aussi). Un fichier de plus de 2 Mo bloque la mise en ligne.
        if (/\/content\/priere-paul\/mois-/.test(id)) return;
        if (/\/content\/(?!enseignements|programmes|accompagnement|islam|_modeles)[^/]+.*\.json$/.test(id)) return 'textes';
      },
      chunkFileNames: (c) => (/\/content\/(enseignements|programmes|islam)\//.test(c.facadeModuleId || '') ? 'contenus/[name]-[hash].js' : 'app/[name]-[hash].js') } },
  },
});

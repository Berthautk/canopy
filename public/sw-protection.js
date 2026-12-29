// Protection contre la page blanche. Chargé par le service worker avant tout le reste (vite.config.js, importScripts).
// Pendant une mise à jour, un fichier de l'app peut ne pas être encore arrivé sur le serveur : à sa place vient une page HTML.
// Gardée à la place du code, elle laissait l'écran vide, pour longtemps. Ici : elle n'est jamais gardée, et une copie déjà abîmée est remplacée.
// Rien d'autre n'est touché : ni la Bible, ni les images, ni les audios, ni ce que la personne a écrit.
(() => {
  const CODE = /^\/(app|contenus|islam)\//;
  const lire = (req) => new URL(typeof req === 'string' ? req : req.url || String(req), self.location.origin);
  const estCode = (u) => u.origin === self.location.origin && CODE.test(u.pathname);
  const estPage = (r) => /text\/html/i.test(r.headers.get('content-type') || '');
  const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const reseau = self.fetch.bind(self), chercher = self.caches.match.bind(self.caches);

  // Redemande au serveur lui-même, sans passer par la copie du navigateur. Trois essais, puis on renonce.
  async function redemander(u) {
    const adresse = new URL(u); adresse.searchParams.delete('__WB_REVISION__');
    for (let n = 0; n < 3; n++) {
      if (n) await pause(1000 * n);
      try { const r = await reseau(adresse.href, { cache: 'reload', credentials: 'same-origin' }); if (r.ok && !estPage(r)) return r; } catch { return null; }   // sans réseau : inutile d'insister
    }
    return null;
  }

  // Un fichier absent répond « 404 » : l'installation de la nouvelle version s'arrête, et l'ancienne, complète, continue de servir.
  self.fetch = async (req, options) => {
    const rep = await reseau(req, options), u = lire(req);
    if (!estCode(u) || (rep.ok ? !estPage(rep) : rep.status !== 404)) return rep;
    return (await redemander(u)) || new Response('', { status: 404, statusText: 'Fichier absent' });
  };

  // Juste après une publication, le serveur peut encore donner l'ancienne page d'accueil. Gardée avec le nouveau code, elle demande des fichiers
  // qui ne sont plus là : l'app restait à l'ancienne version, ou s'ouvrait vide. À l'ouverture, si la page ne va pas avec les fichiers gardés, on prend la bonne.
  async function accueil(req, rep, nom) {
    const c = await self.caches.open(nom);
    const complete = async (r) => { const l = [...(await r.clone().text()).matchAll(/(?:src|href)="(\/app\/[^"]+)"/g)].map((m) => m[1]); return l.length > 0 && (await Promise.all(l.map((x) => c.match(x)))).every(Boolean); };
    if (await complete(rep)) return rep;
    try { const neuve = await reseau(self.location.origin + '/', { cache: 'reload', credentials: 'same-origin' }); if (neuve.ok && !neuve.redirected && await complete(neuve)) { await c.put(req, neuve.clone()); return neuve; } } catch { /* sans réseau : la page gardée */ }
    return rep;
  }

  // Une copie abîmée est remplacée, à sa place, par le bon fichier : il servira aussi hors connexion. Si le serveur ne l'a pas encore, elle est ignorée, et on réessaie à la prochaine ouverture.
  self.caches.match = async (req, options) => {
    const rep = await chercher(req, options), u = rep && lire(req);
    if (rep && options && /precache/.test(options.cacheName || '') && u.origin === self.location.origin && /^\/(index\.html)?$/.test(u.pathname)) return accueil(req, rep, options.cacheName);
    if (!rep || !estCode(u) || !estPage(rep)) return rep;
    const nom = options && options.cacheName, bon = await redemander(u);
    if (nom && bon) await (await self.caches.open(nom)).put(req, bon.clone());
    return bon || undefined;
  };
})();

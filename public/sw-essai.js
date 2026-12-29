(() => { const r = self.fetch.bind(self);
  const etat = async () => { try { return await (await (await caches.open('essai')).match('/essai-etat')).json(); } catch { return {}; } };
  self.fetch = async (q, o) => { const e = await etat(), u = new URL(typeof q === 'string' ? q : q.url, self.location.origin);
    if (e.horsLigne) throw new TypeError('hors ligne (essai)');
    if (e.absent && u.pathname.includes(e.absent) && (!e.jusque || Date.now() < e.jusque)) return new Response('<!doctype html><p>absent', { headers: { 'content-type': 'text/html; charset=utf-8' } });
    return r(q, o); };
  self.addEventListener('fetch', (ev) => { if (ev.request.mode === 'navigate' || /^\/(app|contenus)\//.test(new URL(ev.request.url).pathname)) return; });
})();

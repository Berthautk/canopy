// Clic sur une notification de rappel : ouvre (ou remet au premier plan) Yeshaya sur la bonne page.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const lien = (e.notification.data && e.notification.data.lien) || '';
  const url = self.location.origin + '/' + lien;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    for (const c of cs) { if ('focus' in c) { c.navigate?.(url); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});

// Notification venue du serveur, même application fermée (prière en couple : « Marie a ouvert la prière »).
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch { /* message illisible */ }
  e.waitUntil(self.registration.showNotification(d.titre || 'Yeshaya', { body: d.corps || 'Un message pour toi.', tag: d.tag, renotify: !!d.tag, icon: '/icons/yeshaya-lumiere-192.png', data: { lien: String(d.lien || '').replace(/^\/+/, '') } }));
});

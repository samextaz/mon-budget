// Service worker de Mon Budget : appli hors ligne + résumé du soir.
importScripts('core.js');

const CACHE = 'mon-budget-v12';
const FILES = ['./', './index.html', './core.js', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Réseau d'abord (pour recevoir les mises à jour), cache si hors ligne.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }) // contourne le cache de 10 min de GitHub Pages : les mises à jour arrivent tout de suite
      .then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});

// Notification envoyée par le dépôt privé mon-budget-sync (contenu chiffré de bout en bout par le protocole Web Push).
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let p = {};
    try { p = e.data ? e.data.json() : {}; } catch (_) { p = { kind: 'msg', title: 'Mon Budget', body: e.data ? e.data.text() : '' }; }
    let title = p.title || 'Mon Budget', body = p.body || '';
    if (p.kind === 'cfg') {
      try {
        S = normalize(await idbGet('state'));
        applyConfig(p);
        S.updatedAt = Date.now();
        await idbSet('state', S);
        title = 'Mon Budget mis à jour ✨'; body = p.note || 'Tes crédits et ton épargne ont été mis à jour.';
      } catch (err) { title = 'Mon Budget'; body = 'Mise à jour reçue : ouvre l’appli.'; }
    } else if (p.kind !== 'msg') {
      try {
        S = normalize(await idbGet('state'));
        applySync(p);
        S.updatedAt = Date.now();
        await idbSet('state', S);
        ({ title, body } = nightSummary(p));
      } catch (err) {
        title = 'Mon Budget';
        body = 'Nouvelles opérations reçues : ouvre l’appli pour les voir.';
      }
    }
    await self.registration.showNotification(title, { body, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'resume-soir', data: { url: './' } });
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) return c.focus();
    return clients.openWindow('./');
  }));
});

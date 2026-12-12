/* Service worker: بيخلي البرنامج يفتح بسرعة ومن غير شريط المتصفح
   الملفات الأساسية (الصفحات والإعدادات) بتتجاب من النت الأول
   عشان أي تحديث يوصله على طول، والكاش بيبقى احتياطي لو النت قطع. */
var CACHE = 'attendance-v4';
var SHELL = [
  './',
  './index.html',
  './manager.html',
  './three.min.js',
  './config.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return c.addAll(SHELL).catch(function () {});
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  // طلبات السيرفر (Apps Script) تروح على النت على طول
  if (url.origin !== self.location.origin) return;

  var isCore = req.mode === 'navigate' ||
    /\.(html|js|json)$/.test(url.pathname) ||
    url.pathname.slice(-1) === '/';

  if (isCore) {
    // نت الأول، والكاش احتياطي
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) {
          return hit || caches.match('./index.html');
        });
      })
    );
    return;
  }

  // الصور والأيقونات: كاش الأول
  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      });
    })
  );
});

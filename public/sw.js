/* Service Worker — أذكار المسلم
 * - الموقع يفتح من غير إنترنت بعد أول زيارة
 * - الأصوات اللي اتسمعت أو اتحفظت بتشتغل أوفلاين
 * - مواقيت الصلاة آخر نسخة محفوظة لو النت فاصل
 * - الإشعارات: الضغط عليها يفتح الصفحة المطلوبة
 */
const VERSION = 'v1';
const SHELL = `adhkar-shell-${VERSION}`;
const RUNTIME = `adhkar-runtime-${VERSION}`;
const AUDIO = 'adhkar-audio-v1'; // ثابت عشان الأصوات المحفوظة ما تتمسحش مع كل تحديث

const SCOPE = self.registration.scope; // مثال: https://site.com/  أو  https://user.github.io/repo/
const INDEX = new URL('index.html', SCOPE).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((c) => c.addAll([INDEX, new URL('manifest.json', SCOPE).href, new URL('icons/icon-192.png', SCOPE).href]))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const keep = [SHELL, RUNTIME, AUDIO];
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('adhkar-') && !keep.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const networkFirst = async (request, cacheName, fallbackUrl) => {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(request);
    if (res && res.ok) cache.put(fallbackUrl || request, res.clone());
    return res;
  } catch (e) {
    const cached = (await cache.match(fallbackUrl || request)) || (await caches.match(fallbackUrl || request));
    if (cached) return cached;
    throw e;
  }
};

const cacheFirst = async (request, cacheName) => {
  const cached = await caches.match(request);
  if (cached) return cached;
  const res = await fetch(request);
  if (res && res.ok) (await caches.open(cacheName)).put(request, res.clone());
  return res;
};

const staleWhileRevalidate = async (request, cacheName) => {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((res) => {
      if (res && (res.ok || res.type === 'opaque')) cache.put(request, res.clone());
      return res;
    })
    .catch(() => cached);
  return cached || network;
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;

  // صفحات الموقع: من النت أولًا، ولو مفيش نت من النسخة المحفوظة
  if (request.mode === 'navigate' && sameOrigin) {
    event.respondWith(networkFirst(request, SHELL, INDEX));
    return;
  }

  // الأصوات: لو محفوظة تشتغل من الجهاز، ولو لأ تتجاب من النت وتتحفظ في الخلفية
  if (sameOrigin && url.pathname.endsWith('.mp3')) {
    event.respondWith(
      caches.open(AUDIO).then(async (cache) => {
        const cached = await cache.match(url.href);
        if (cached) return cached;
        event.waitUntil(
          fetch(url.href)
            .then((res) => res.ok && cache.put(url.href, res))
            .catch(() => {})
        );
        return fetch(request);
      })
    );
    return;
  }

  // ملفات البناء (JS/CSS) أسماؤها بتتغير مع كل تحديث، فالمحفوظ دايمًا صح
  if (sameOrigin && url.pathname.includes('/static/')) {
    event.respondWith(cacheFirst(request, RUNTIME));
    return;
  }

  // مواقيت الصلاة: من النت، ولو فاصل آخر نسخة
  if (url.hostname === 'api.aladhan.com') {
    event.respondWith(networkFirst(request, RUNTIME));
    return;
  }

  // الخطوط والصور وباقي الملفات
  if (sameOrigin || url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    event.respondWith(staleWhileRevalidate(request, RUNTIME));
  }
});

// الضغط على الإشعار يفتح الصفحة
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || './', SCOPE).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ('focus' in client) {
          client.navigate(target).catch(() => {});
          return client.focus();
        }
      }
      return self.clients.openWindow(target);
    })
  );
});

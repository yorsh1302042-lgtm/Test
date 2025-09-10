// Bump this value when releasing changes to force clients to update cached assets
const CACHE_NAME = 'jorge-portfolio-v1.4';
const NAV_FALLBACK = '/index.html';
const urlsToCache = [
  '/mpjv.html',
  '/index.html',
  '/style.css',
  '/scrpts.js',
  '/manifest.json',
  '/i18n/es.json',
  '/i18n/en.json',
  '/data/cv-es.json',
  '/data/cv-en.json',
  '/public/logo.png',
  '/public/PersonalLogo.png',
  '/public/Curriculum Vitae (Español).pdf',
  '/public/Curriculum Vitae (English).pdf',
  'https://cdn.tailwindcss.com',
  'https://unpkg.com/lucide@latest/dist/umd/lucide.js',
  'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap'
];

// Install event
self.addEventListener('install', event => {
  console.log('Service Worker: Installing...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Service Worker: Caching files');
        return cache.addAll(urlsToCache);
      })
      .then(() => {
        console.log('Service Worker: Installed successfully');
        return self.skipWaiting();
      })
      .catch(err => {
        console.log('Service Worker: Cache failed', err);
      })
  );
});

// Activate event
self.addEventListener('activate', event => {
  console.log('Service Worker: Activating...');
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log('Service Worker: Deleting old cache', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      console.log('Service Worker: Activated successfully');
      return self.clients.claim();
    })
  );
});

// Fetch event - Network First strategy for dynamic content, Cache First for static assets
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests and non-http(s)
  if (request.method !== 'GET' || !url.protocol.startsWith('http')) return;

  // Handle navigation requests (when user opens root or types URL)
  if (request.mode === 'navigate' || request.destination === 'document') {
    // Network first for navigations so users get the latest index
    event.respondWith(
      fetch(request)
        .then(response => {
          // If successful, update cache for fallback and return network response
          const resClone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(NAV_FALLBACK, resClone));
          return response;
        })
        .catch(() => {
          // If network fails, attempt to serve cached navigation fallback
          return caches.match(NAV_FALLBACK);
        })
    );
    return;
  }

  // Network First for API calls and JSON
  if (url.pathname.includes('/api/') || url.pathname.endsWith('.json')) {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response && response.status === 200) {
            const responseClone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, responseClone));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Cache First for other static assets
  event.respondWith(
    caches.match(request).then(response => {
      if (response) return response;
      return fetch(request).then(networkResponse => {
        // Only cache valid basic responses
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
          return networkResponse;
        }
        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, responseToCache));
        return networkResponse;
      }).catch(() => {
        // If both cache and network fail and it's a navigation, return fallback
        if (request.destination === 'document') return caches.match(NAV_FALLBACK);
      });
    })
  );
});

// Background sync for form submissions
self.addEventListener('sync', event => {
  if (event.tag === 'contact-form-sync') {
    event.waitUntil(
      // Handle offline form submissions here
      console.log('Service Worker: Syncing contact form data')
    );
  }
});

// Push notifications (for future use)
self.addEventListener('push', event => {
  if (event.data) {
    const data = event.data.json();
    const options = {
      body: data.body,
      icon: '/public/PersonalLogo.png',
      badge: '/public/PersonalLogo.png',
      vibrate: [100, 50, 100],
      data: {
        dateOfArrival: Date.now(),
        primaryKey: data.primaryKey
      },
      actions: [
        {
          action: 'explore',
          title: 'Ver Portfolio',
          icon: '/public/logo.png'
        },
        {
          action: 'close',
          title: 'Cerrar',
          icon: '/public/PersonalLogo.png'
        }
      ]
    };

    event.waitUntil(
      self.registration.showNotification(data.title, options)
    );
  }
});

// Handle notification clicks
self.addEventListener('notificationclick', event => {
  event.notification.close();

  if (event.action === 'explore') {
    event.waitUntil(
      clients.openWindow('/mpjv.html')
    );
  }
});

// Handle messages from main thread
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
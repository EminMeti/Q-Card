const CACHE_NAME = 'quiz-app-v8'; // Sürümü güncelledik ki eski hatalı önbelleği silsin

// YENİ KLASÖR YAPISINA GÖRE GÜNCELLENMİŞ LİSTE
const urlsToCache = [
  '/',
  '/index.html',
  '/homepage.html',
  '/usersPage.html',
  '/admin.html',
  '/css/global.css',
  '/css/sidebar.css',
  '/css/flashcard.css',
  '/css/profile.css',
  '/css/admin.css',
  '/js/firebaseInit.js',
  '/js/auth.js',
  '/js/hotkeys.js',
  '/js/script.js',
  '/js/userPages.js',
  '/js/admin.js',
  '/assets/icon-192.png',
  '/assets/icon-512.png'
];

// --- KURULUM (INSTALL) ---
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Önbellek açıldı ve dosyalar yükleniyor...');
        return cache.addAll(urlsToCache);
      })
      .catch((err) => console.log('Önbelleğe almada hata:', err))
  );
});

// --- ESKİ ÖNBELLEĞİ TEMİZLEME (ACTIVATE) ---
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Eski önbellek siliniyor:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// --- VERİ ÇEKME (FETCH) - SENİN ESKİ VE GÜZEL KODUN ---
self.addEventListener('fetch', (event) => {
  // 1. Google API'leri ve Firestore'u pas geç (Gerçek zamanlı veri bozulmasın)
  if (event.request.url.includes('firestore') || event.request.url.includes('googleapis')) {
    return;
  }

  // 2. Eklentileri ve Canlı Sunucu (WebSocket) linklerini pas geç (Hataları önler)
  if (!event.request.url.startsWith('http')) {
    return;
  }

  // 3. Network-First Mantığı (Önce internetten çek, yoksa önbellekten ver)
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        const responseClone = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          // ignoreSearch: true diyerek ?openTopic=8 gibi ekleri temizle
          cache.put(event.request, responseClone);
        });
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request, { ignoreSearch: true });
      })
  );
});
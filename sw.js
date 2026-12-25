// 识食 Service Worker v18：清理旧缓存，确保星环快门与体重记录版即时生效
const CACHE_NAME = 'shishi-pwa-v18';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', () => {
  // 直接放行实时网络请求
});

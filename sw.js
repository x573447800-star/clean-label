// 识食 Service Worker v11：清理旧暗黑缓存，网络直出确保年轻轻奢浅色新版即时生效
const CACHE_NAME = 'shishi-pwa-v13';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', () => {
  // 直接放行网络请求，确保迭代即时生效
});

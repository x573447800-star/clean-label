// 识食 Service Worker v23：清理旧缓存，确保 7 天免费试用与会员解锁版即时生效
const CACHE_NAME = 'shishi-pwa-v23';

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

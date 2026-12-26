// 识食 Service Worker v24：清理旧缓存，确保月/季/年卡（¥9.9/¥19.9/¥49.9）新版即时生效
const CACHE_NAME = 'shishi-pwa-v24';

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

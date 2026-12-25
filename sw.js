// 懂食汇 Service Worker v7：主动清理所有旧版本缓存，网络直出确保手机端最新暗黑版即时生效
const CACHE_NAME = 'dongshihui-pwa-v8';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', () => {
  // 放行实时网络请求，确保原型与视觉迭代即时同步
});

// 清配料 Service Worker v6：主动清理所有旧版本缓存，网络直出确保手机端热更新即时生效
const CACHE_NAME = 'clean-label-pwa-v6';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', () => {
  // 直接放行浏览器网络请求，避免原型迭代期间拦截旧版 JS/MJS
});

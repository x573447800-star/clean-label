// 识食 Service Worker v28：极净三栏（正餐 / 宠粮 / 配料）+ 顶栏体重入口即时生效
const CACHE_NAME = 'shishi-pwa-v28';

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

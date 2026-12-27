// 识食 Service Worker v27：清理旧缓存，确保识宠粮第 4 栏与免填 Key 云端直拍通道即时生效
const CACHE_NAME = 'shishi-pwa-v27';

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

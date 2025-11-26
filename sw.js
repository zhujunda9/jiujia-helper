const CACHE_NAME = 'dui-helper-v4';
const urlsToCache = [
  './',
  './index.html',
  './manifest.json',
  './icon.png',
  './images/equipment.jpg',
  './images/monitor.jpg',
  './images/print_slip.jpg',
  './images/blood_tubes.jpg',
  './images/tube_barcode.jpg',
  './images/platform_1.jpg',
  './images/platform_2.jpg',
  './images/platform_3.jpg'
];

// 安装 Service Worker
self.addEventListener('install', event => {
  console.log('Service Worker: 安装中...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Service Worker: 正在缓存核心文件');
        // 使用 addAll 但捕获可能的错误，避免单个文件失败导致整个安装失败
        return cache.addAll(urlsToCache).catch(error => {
          console.error('缓存某些文件时失败:', error);
          // 即使部分文件缓存失败，也继续完成安装
        });
      })
      .then(() => {
        // 强制 Service Worker 立即激活，不等待其他标签页关闭
        return self.skipWaiting();
      })
  );
});

// 激活 Service Worker
self.addEventListener('activate', event => {
  console.log('Service Worker: 激活中...');
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          // 删除所有旧版本的缓存
          if (cacheName !== CACHE_NAME) {
            console.log('Service Worker: 删除旧缓存', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      // 立即控制所有客户端
      return self.clients.claim();
    })
  );
});

// 拦截请求 - 增强版
self.addEventListener('fetch', event => {
  // 只缓存 GET 请求
  if (event.request.method !== 'GET') return;
  
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // 如果缓存中有，直接返回
        if (response) {
          return response;
        }
        
        // 否则从网络请求，并缓存新资源
        return fetch(event.request).then(networkResponse => {
          // 只缓存成功的响应
          if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
            return networkResponse;
          }
          
          // 克隆响应，因为响应流只能读取一次
          const responseToCache = networkResponse.clone();
          
          caches.open(CACHE_NAME)
            .then(cache => {
              cache.put(event.request, responseToCache);
            });
            
          return networkResponse;
        }).catch(() => {
          // 网络请求失败时的备选方案
          // 这里可以返回一个自定义的离线页面
          console.log('网络请求失败:', event.request.url);
        });
      })
  );
});
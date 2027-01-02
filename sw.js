// Sotota copy2 service worker v148
// একবার online-এ load হলেই page + library cache হয়ে যায়;
// পরে নেট না থাকলেও Master Admin খুলবে, গেট স্ক্যানার চলবে।
const C = 'sotota-v148';
const PRECACHE = [
  './',
  './index.html',
  './style.css?v=148',
  './config.js?v=148',
  './script.js?v=148',
  './manifest.json',
  './logo.png',
  './logo-transparent.png',
  './sign-principal.png',
  './profile.jpg',
  './SolaimanLipi.woff',
  'https://cdnjs.cloudflare.com/ajax/libs/PapaParse/5.4.1/papaparse.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  'https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js',
  'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&display=swap',
  'https://fonts.googleapis.com/css2?family=Great+Vibes&display=swap'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(C)
      .then(c => Promise.allSettled(PRECACHE.map(u => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))
      .then(() => clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return; // sync POST সরাসরি যাবে, cache হবে না
  const url = new URL(req.url);

  // Page navigation: আগে নেট, না পেলে cache করা index (অফলাইনে #master খুলবে)
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(r => { const cl = r.clone(); caches.open(C).then(c => c.put('./index.html', cl)); return r; })
        .catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
    );
    return;
  }

  // Google Sheet CSV: আগে নেট (নতুন তথ্য), না পেলে শেষ cache
  if (url.hostname === 'docs.google.com') {
    e.respondWith(
      fetch(req)
        .then(r => { const cl = r.clone(); caches.open(C).then(c => c.put(req, cl)); return r; })
        .catch(() => caches.match(req))
    );
    return;
  }

  // নিজের file + CDN library/font: cache থেকে সাথে সাথে, পেছনে update
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(r => {
        if (r && (r.ok || r.type === 'opaque')) {
          const cl = r.clone();
          caches.open(C).then(c => c.put(req, cl));
        }
        return r;
      }).catch(() => hit);
      return hit || net;
    })
  );
});

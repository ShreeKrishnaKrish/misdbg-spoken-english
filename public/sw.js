// MIS Spoken English service worker: shows a friendly offline screen for app pages.
// It never caches student data, videos, API calls or the admin panel.
const OFFLINE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MIS Spoken English</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;background:#F5F7FC;color:#18233D;text-align:center;padding:24px}
.c{max-width:320px}h1{font-size:22px;margin:16px 0 8px;color:#101A35}p{color:#75819A;font-size:14px;line-height:1.5}
button{margin-top:16px;min-height:48px;padding:0 24px;border:0;border-radius:16px;background:#3978F6;color:#fff;font-weight:700;font-size:16px}</style></head>
<body><div class="c"><svg width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="#3978F6" stroke-width="2" stroke-linecap="round"><path d="M2 8.8a15 15 0 0120 0M5 12.5a10 10 0 0114 0M8.5 16a5 5 0 017 0M12 19.5h.01"/><path d="M3 3l18 18" stroke="#E65362"/></svg>
<h1>You're offline</h1><p>Connect to the internet to practise and upload your videos.</p><button onclick="location.reload()">Try again</button></div></body></html>`

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', event => {
  const req = event.request
  const url = new URL(req.url)
  if (req.mode !== 'navigate' || url.origin !== location.origin) return
  if (url.pathname.startsWith('/admin') || url.pathname.startsWith('/api')) return
  event.respondWith(fetch(req).catch(() => new Response(OFFLINE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })))
})

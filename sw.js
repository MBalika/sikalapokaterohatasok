/* Alapozás – service worker. Ugyanez a fájl áll a nyitóoldal és minden tananyag-app gyökerében (/sw.js);
   forrása: MBalika/BME-Alapozas → _src/pwa/sw.js, telepítése: python3 _src/pwa/offline.py <repó mappája>.
   Elv: HÁLÓZAT AZ ELSŐ. Online mindig a friss változat jön (és közben a tároló is frissül),
   net nélkül a tárolóból szolgál ki. Így egy élesítés azonnal látszik, a tároló csak tartalék.
   A tároló neve állandó (a letöltött tananyag ne vesszen el): csak akkor változzon, ha a kulcsok formája változik. */
const CACHE = 'alapozas-v1';
const SHARED = 'https://bme-alapozas.vercel.app/alapozas-lablec.js';   // a közös lábléc és offline-kezelő
const NAV_WAIT = 8000;                                                  // ennyi ms után a tárolt oldal jön, ha a hálózat nem válaszol

self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });

self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  let url; try { url = new URL(req.url); } catch (err) { return; }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return;
  const same = url.origin === self.location.origin;
  if (!same) { if (url.origin + url.pathname === SHARED) e.respondWith(shared(req)); return; }   // más idegen címet a böngésző intéz
  if (url.pathname.startsWith('/_vercel/') || url.pathname === '/sw.js' || url.pathname === '/offline.json') return;
  e.respondWith(handle(req, url));
});

// a tároló kulcsa: a cím lekérdezés (?v=…) és horgony nélkül – egy fájlból egy példány marad
const keyOf = (url) => url.origin + url.pathname;

// net nélkül: a kért cím, majd a „tiszta” alakjai (…/x.html → …/x, …/x/index.html → …/x, …/x/ → …/x)
async function lookup(cache, url) {
  const p = url.pathname, c = [p];
  if (/\/index\.html$/.test(p)) c.push(p.replace(/index\.html$/, ''), p.replace(/\/index\.html$/, '') || '/');
  else if (/\.html$/.test(p)) c.push(p.replace(/\.html$/, ''));
  if (p.length > 1 && p.endsWith('/')) c.push(p.slice(0, -1), p + 'index.html');
  if (!/\.[a-z0-9]+$/i.test(p) && !p.endsWith('/')) c.push(p + '/');
  for (const x of c) { const hit = await cache.match(url.origin + x); if (hit) return hit; }
  return null;
}

async function store(cache, url, resp) { try { await cache.put(keyOf(url), resp); } catch (err) { /* betelt a tárhely: a tároló marad, ami volt */ } }

// részletkérés (hang, videó) kiszolgálása a tárolt teljes fájlból
async function partial(resp, range) {
  const buf = await resp.arrayBuffer(), size = buf.byteLength, m = /bytes=(\d*)-(\d*)/.exec(range || '');
  let a = 0, b = size - 1;
  if (m) { if (m[1] === '' && m[2] !== '') { a = Math.max(0, size - Number(m[2])); } else { a = Number(m[1] || 0); if (m[2] !== '') b = Math.min(size - 1, Number(m[2])); } }
  if (a > b || a >= size) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
  return new Response(buf.slice(a, b + 1), { status: 206, statusText: 'Partial Content', headers: { 'Content-Type': resp.headers.get('Content-Type') || 'application/octet-stream', 'Content-Range': 'bytes ' + a + '-' + b + '/' + size, 'Content-Length': String(b - a + 1), 'Accept-Ranges': 'bytes' } });
}

async function handle(req, url) {
  const cache = await caches.open(CACHE), range = req.headers.get('range'), nav = req.mode === 'navigate';
  const net = fetch(req);
  try {
    let resp;
    if (nav) {
      // lassú, akadozó hálózaton ne várjon a végtelenségig: ha van tárolt oldal, NAV_WAIT után az jön
      let timer; const late = new Promise((res) => { timer = setTimeout(() => res(null), NAV_WAIT); });
      resp = await Promise.race([net, late]); clearTimeout(timer);
      if (!resp) { const hit = await lookup(cache, url); if (hit) { net.catch(() => {}); return hit; } resp = await net; }
    } else resp = await net;
    if (resp && resp.status === 200 && resp.type === 'basic' && !resp.redirected && !range) store(cache, url, resp.clone());
    else if (resp && resp.status >= 500) { const hit = await lookup(cache, url); if (hit) return range ? partial(hit, range) : hit; }
    return resp;
  } catch (err) {
    const hit = await lookup(cache, url);
    if (hit) return range ? partial(hit, range) : hit;
    if (nav) return offlinePage();
    throw err;
  }
}

// a közös lábléc-szkript (más címről jön): CORS-kéréssel tárolható; ha az nem megy, marad az eredeti kérés
async function shared(req) {
  const cache = await caches.open(CACHE);
  try { const r = await fetch(SHARED, { mode: 'cors', credentials: 'omit', cache: 'no-cache' }); if (r.ok) { try { await cache.put(SHARED, r.clone()); } catch (e) {} return r; } } catch (err) { /* nincs net vagy nincs CORS-fejléc */ }
  try { return await fetch(req); } catch (err) { const hit = await cache.match(SHARED); if (hit) return hit; throw err; }
}

function offlinePage() {
  const html = '<!doctype html><html lang="hu"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Nincs kapcsolat</title>' +
    '<style>html{color-scheme:dark}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0c1015;color:#eeeae1;font:400 17px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}main{max-width:520px;padding:28px;text-align:center}h1{font-size:24px;margin:0 0 10px}p{margin:0 0 12px;color:#c4cad1}p.en{color:#8d949c;font-size:15px}button{margin-top:10px;font:700 15px/1 inherit;color:#1b1206;background:#e8952a;border:0;border-radius:999px;padding:13px 22px;cursor:pointer}</style>' +
    '<main><h1>Nincs internetkapcsolat</h1><p>Ez az oldal még nincs elmentve erre az eszközre. Ha újra van net, nyisd meg egyszer – utána kapcsolat nélkül is megnyílik.</p>' +
    '<p class="en" lang="en">No connection, and this page has not been saved on this device yet. Open it once when you are online – after that it also opens without a connection.</p>' +
    '<button onclick="location.reload()">Újra / Retry</button></main></html>';
  return new Response(html, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

/* Selective, atomic offline packs. APIs, shares and user content are never cached. */
const PREFIX = 'tbox-offline-v1-';
const MARKER = '/__toolbox_pack_complete__';
let downloading = false;
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  // An interrupted download from an earlier worker never becomes an installed pack.
  for (const name of await caches.keys()) if (name.startsWith(PREFIX)) {
    const cache = await caches.open(name); if (!await cache.match(MARKER)) await caches.delete(name);
  }
  await self.clients.claim();
})()));

async function installed() {
  const result = [];
  for (const name of await caches.keys()) {
    if (!name.startsWith(PREFIX)) continue;
    const cache = await caches.open(name); const marker = await cache.match(MARKER);
    if (marker) result.push({...await marker.json(), cacheName: name});
  }
  return result;
}

async function download(id, send) {
  if (downloading) throw Error('یک بسته در حال دریافت است؛ صبر کنید تا تمام شود');
  downloading = true;
  let name;
  try {
    const response = await fetch('/offline/catalog.json', {cache: 'no-store'});
    if (!response.ok) throw Error('دریافت فهرست بسته‌ها انجام نشد');
    const catalog = await response.json(); const pack = catalog.packs.find(p => p.id === id);
    if (!pack || !/^[a-z]+$/.test(pack.id) || !/^[a-f0-9]{16}$/.test(pack.version)) throw Error('بسته معتبر نیست');
    name = `${PREFIX}${pack.id}-${pack.version}`;
    const previous = await installed();
    if (previous.some(p => p.cacheName === name)) { send({done: true, pack: previous.find(p => p.cacheName === name)}); return; }
    const cache = await caches.open(name); const urls = [...new Set([...pack.assets, ...pack.pages, '/offline/catalog.json'])];
    let completed = 0, bytes = 0;
    // Sequential fetch bounds memory on phones. A marker commits only a complete pack.
    for (const path of urls) {
      const url = new URL(path, self.location.origin);
      if (url.origin !== self.location.origin || !['/static/', '/tool/'].some(p => url.pathname.startsWith(p)) && !['/', '/workspace/', '/offline/fallback/', '/offline/catalog.json', '/toolbox.webmanifest'].includes(url.pathname)) throw Error('نشانی نامعتبر در بسته');
      const asset = await fetch(url.href, {cache: 'reload', credentials: 'same-origin'});
      if (!asset.ok || asset.redirected || asset.type === 'opaque') throw Error(`دریافت ${path} کامل نشد`);
      bytes += (await asset.clone().arrayBuffer()).byteLength;
      await cache.put(url.href, asset); completed++;
      send({progress: true, completed, total: urls.length, bytes});
    }
    const saved = {id: pack.id, title: pack.title, version: pack.version, slugs: pack.slugs, count: pack.count, bytes, installedAt: new Date().toISOString()};
    await cache.put(MARKER, new Response(JSON.stringify(saved), {headers: {'Content-Type': 'application/json'}}));
    for (const old of previous.filter(p => p.id === id && p.cacheName !== name)) await caches.delete(old.cacheName);
    send({done: true, pack: saved});
  } catch (error) {
    if (name) { const cache = await caches.open(name); if (!await cache.match(MARKER)) await caches.delete(name); }
    throw error;
  } finally { downloading = false; }
}

self.addEventListener('message', event => {
  const port = event.ports[0]; if (!port) return;
  const send = value => port.postMessage(value);
  event.waitUntil((async () => {
    try {
      const {action, id} = event.data || {};
      if (action === 'list') send({done: true, packs: await installed()});
      else if (action === 'download') await download(id, send);
      else if (action === 'remove') {
        if (downloading) throw Error('دریافت بسته در حال انجام است؛ بعد از اتمام آن حذف کنید');
        for (const pack of (await installed()).filter(p => p.id === id)) await caches.delete(pack.cacheName);
        send({done: true});
      } else throw Error('درخواست ناشناخته');
    } catch (error) { send({error: error.message || 'عملیات آفلاین انجام نشد'}); }
  })());
});

async function cached(path, clientUrl = path) {
  const slug = new URL(clientUrl, self.location.origin).pathname.match(/^\/tool\/([^/]+)\/$/)?.[1];
  const packs = await installed();
  // Keep a tool's HTML and its transitive modules in the same downloaded pack,
  // even when a different pack has subsequently updated the shared shell.
  packs.sort((a, b) => Number(!!b.slugs?.includes(slug)) - Number(!!a.slugs?.includes(slug)) || new Date(b.installedAt) - new Date(a.installedAt));
  for (const pack of packs) {
    const cache = await caches.open(pack.cacheName); const response = await cache.match(path, {ignoreSearch: true});
    if (response) return response;
  }
}

self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/') || url.pathname === '/sw.js') return;
  if (request.mode !== 'navigate' && !url.pathname.startsWith('/static/') && !['/offline/catalog.json', '/toolbox.webmanifest'].includes(url.pathname)) return;
  event.respondWith((async () => {
    // Network first keeps online assets and HTML current; offline never caches responses on the fly.
    try { return await fetch(request); }
    catch {
      const client = request.mode !== 'navigate' && event.clientId && self.clients.get ? await self.clients.get(event.clientId) : null;
      const response = await cached(url.origin + url.pathname, client?.url || url.href);
      if (response) return response;
      if (request.mode === 'navigate') {
        const fallback = await cached(self.location.origin + '/offline/fallback/');
        if (fallback) return fallback;
        return new Response('<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><title>آفلاین</title><p>این صفحه برای آفلاین دریافت نشده است. به اینترنت وصل شوید و از میز من بسته دریافت کنید.</p><a href="/workspace/#offline">میز من</a></html>', {status: 503, headers: {'Content-Type': 'text/html; charset=utf-8'}});
      }
      return Response.error();
    }
  })());
});

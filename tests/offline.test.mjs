import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const origin = 'https://toolbox.test';
function harness() {
  const handlers = {}, stores = new Map(); let fail = false, missing = '', clientUrl = origin + '/';
  const normalize = value => new URL(typeof value === 'string' ? value : value.url, origin).href;
  const pack = {id: 'text', title: 'Text', version: '1234567890abcdef', slugs: ['word-count'], count: 1, assets: ['/static/a.js', '/static/b.js'], pages: ['/', '/tool/word-count/', '/offline/fallback/']};
  const caches = {
    keys: async () => [...stores.keys()], delete: async name => stores.delete(name),
    open: async name => { if (!stores.has(name)) stores.set(name, new Map()); const store = stores.get(name); return {
      put: async (url, response) => store.set(normalize(url), response.clone()),
      match: async (url, options = {}) => { let key = normalize(url); if (options.ignoreSearch) key = key.split('?')[0]; const value = store.get(key); return value?.clone(); },
    }; },
  };
  const fetch = async input => {
    const url = normalize(input); if (fail || missing && url.includes(missing)) throw Error('network failed');
    return url.endsWith('/offline/catalog.json') ? Response.json({packs: [pack]}) : new Response(url + ':' + pack.id);
  };
  const self = {location: {origin}, addEventListener: (name, action) => { handlers[name] = action; }, skipWaiting: async () => {}, clients: {claim: async () => {}, get: async () => ({url: clientUrl})}};
  vm.runInNewContext(fs.readFileSync(new URL('../static/js/sw.js', import.meta.url), 'utf8'), {self, caches, fetch, Response, URL, Set, Error});
  return {
    pack, stores, setOffline: value => { fail = value; }, failPath: value => { missing = value; }, setClient: value => { clientUrl = new URL(value, origin).href; },
    message: async (action, id) => { const messages = []; let pending; handlers.message({data: {action, id}, ports: [{postMessage: value => messages.push(value)}], waitUntil: p => { pending = p; }}); await pending; return messages; },
    request: async (path, method = 'GET', mode = 'navigate') => { let pending; handlers.fetch({clientId: 'test-client', request: {url: new URL(path, origin).href, method, mode}, respondWith: p => { pending = p; }}); return pending ? await pending : undefined; },
  };
}

test('offline packs commit only when every file is fetched, then serve versioned assets and tool pages', async () => {
  const h = harness(); const messages = await h.message('download', 'text');
  assert.equal(messages.at(-1).done, true); assert.ok(messages.some(x => x.progress));
  assert.equal((await h.message('list')).at(-1).packs.length, 1);
  h.setOffline(true);
  assert.match(await (await h.request('/tool/word-count/?run=local')).text(), /word-count/);
  assert.match(await (await h.request('/static/a.js?v=anything', 'GET', 'cors')).text(), /a.js/);
  assert.match(await (await h.request('/tool/not-downloaded/')).text(), /fallback/);
  assert.equal(await h.request('/api/shares/abc/'), undefined);
  assert.equal(await h.request('/api/history/'), undefined);
  assert.equal(await h.request('/tool/word-count/', 'POST'), undefined);
});

test('failed new pack is rolled back; failed update keeps the previously complete version', async () => {
  const h = harness(); h.failPath('b.js');
  assert.ok((await h.message('download', 'text')).at(-1).error);
  assert.equal(h.stores.size, 0);
  h.failPath(''); await h.message('download', 'text');
  h.pack.version = 'abcdef1234567890'; h.failPath('b.js');
  assert.ok((await h.message('download', 'text')).at(-1).error);
  const saved = (await h.message('list')).at(-1).packs;
  assert.equal(saved.length, 1); assert.equal(saved[0].version, '1234567890abcdef');
  h.setOffline(true); assert.match(await (await h.request('/static/b.js', 'GET', 'cors')).text(), /b.js/);
});

test('successful update retires old pack and removing a pack removes offline availability', async () => {
  const h = harness(); await h.message('download', 'text');
  h.pack.version = 'abcdef1234567890'; await h.message('download', 'text');
  assert.equal(h.stores.size, 1); assert.equal((await h.message('list')).at(-1).packs[0].version, h.pack.version);
  await h.message('remove', 'text'); assert.equal(h.stores.size, 0);
  h.setOffline(true); assert.equal((await h.request('/')).status, 503);
});

test('a tool uses its own pack dependencies when another pack has a newer shared shell', async () => {
  const h = harness(); await h.message('download', 'text');
  h.pack.id = 'calculate'; h.pack.version = 'abcdef1234567890'; h.pack.slugs = ['age-calculator']; h.pack.pages = ['/', '/tool/age-calculator/', '/offline/fallback/'];
  await h.message('download', 'calculate'); h.setOffline(true);
  h.setClient('/tool/word-count/'); assert.match(await (await h.request('/static/a.js', 'GET', 'cors')).text(), /:text$/);
  h.setClient('/tool/age-calculator/'); assert.match(await (await h.request('/static/a.js', 'GET', 'cors')).text(), /:calculate$/);
});

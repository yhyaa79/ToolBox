import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {needs, availableNeeds, findNeeds, toolsForNeed, searchWithNeeds} from '../static/js/core/needs.js';

const manifest = JSON.parse(fs.readFileSync(new URL('../static/js/tools/manifest.json', import.meta.url))).tools;

test('all need cards point to real, uniquely ordered tools', () => {
  const slugs = new Set(manifest.map(tool => tool.slug));
  assert.equal(new Set(needs.map(task => task.id)).size, needs.length);
  assert.ok(needs.length > 12);
  for (const task of needs) {
    assert.ok(task.tools.length, task.id);
    assert.equal(new Set(task.tools).size, task.tools.length);
    for (const slug of task.tools) assert.ok(slugs.has(slug), `${task.id}: ${slug}`);
  }
  assert.deepEqual(toolsForNeed(manifest, 'smaller-image').map(tool => tool.slug), ['compress', 'resize', 'any-to-webp', 'strip-metadata']);
  assert.deepEqual(toolsForNeed(manifest, 'not-a-need'), []);
});

test('need search understands goals, Persian variants and conversion direction', () => {
  for (const [query, id] of [
    ['کم کردن حجم عکس', 'smaller-image'], ['فشرده سازی تصویر', 'smaller-image'],
    ['عکس به PDF', 'photos-pdf'], ['PDF به عکس', 'pdf-images'],
    ['صدای فیلم رو جدا کنم', 'video-audio'], ['ورد', 'word-text'],
    ['تبدیل تاریخ', 'convert-date'], ['فشرده سازی ويدئو', 'smaller-video'],
  ]) assert.equal(findNeeds(manifest, query)[0]?.id, id, query);
  assert.deepEqual(findNeeds(manifest, 'zzqxxvvy'), []);
  assert.deepEqual(findNeeds(manifest, 'کم کردن حجم عکس').map(task => task.id), ['smaller-image']);
  assert.ok(findNeeds(manifest, 'عکس').length > 6);
});

test('tool search includes need aliases and preserves exact tool-name priority', () => {
  assert.equal(searchWithNeeds(manifest, 'کم کردن حجم عکس').found[0]?.slug, 'compress');
  assert.equal(searchWithNeeds(manifest, 'صدای ویدیو را جدا کنم').found[0]?.slug, 'mp4-to-mp3');
  assert.equal(searchWithNeeds(manifest, 'json-format').found[0]?.slug, 'json-format');
  const result = searchWithNeeds(manifest, 'عکس به PDF');
  assert.equal(result.tasks[0]?.id, 'photos-pdf');
  assert.equal(result.found[0]?.slug, 'images-to-pdf');
  assert.equal(new Set(result.found.map(tool => tool.slug)).size, result.found.length);
  assert.ok(!searchWithNeeds(manifest, 'کم کردن حجم عکس').found.some(tool => tool.category.startsWith('media_tools/')));
});

test('tasks with unavailable capabilities disappear instead of leading to missing tools', () => {
  assert.deepEqual(availableNeeds([]), []);
  const minimal = manifest.filter(tool => tool.slug === 'compress');
  assert.deepEqual(availableNeeds(minimal).map(task => task.id), ['smaller-image']);
  assert.deepEqual(toolsForNeed(minimal, 'smaller-image').map(tool => tool.slug), ['compress']);
});

test('retirement cleanup removes only the old program caches and worker', async () => {
  const unregistered = [], deleted = [];
  const registration = (id, url) => ({active: {scriptURL: url}, unregister: async () => { unregistered.push(id); }});
  const caches = {keys: async () => ['tbox-offline-v1-text-old', 'another-app-cache'], delete: async key => { deleted.push(key); }};
  const context = {
    navigator: {serviceWorker: {getRegistrations: async () => [registration('old', 'https://tools.test/sw.js'), registration('other', 'https://tools.test/other-worker.js')]}},
    window: {caches}, caches, URL, location: {origin: 'https://tools.test'},
  };
  vm.runInNewContext(fs.readFileSync(new URL('../static/js/core/site-cleanup.js', import.meta.url), 'utf8'), context);
  await new Promise(setImmediate);
  assert.deepEqual(unregistered, ['old']); assert.deepEqual(deleted, ['tbox-offline-v1-text-old']);
});

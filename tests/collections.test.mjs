import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { collectionSpecs } from '../static/js/core/collection-specs.js';
import { parseCollection, serializeCollection } from '../static/js/core/collection-input.js';
import dca from '../static/js/tools/calc/crypto/dca.js';

const manifest = JSON.parse(fs.readFileSync(new URL('../static/js/tools/manifest.json', import.meta.url))).tools;
for (const [slug, fields] of Object.entries(collectionSpecs)) {
  const meta = manifest.find(t => t.slug === slug);
  assert.ok(meta, slug);
  const module = await import('../static/' + meta.module);
  const tool = Array.isArray(module.default) ? module.default.find(t => t.slug === slug) : module.default;
  test('repeatable inputs preserve example computation: ' + slug, async () => {
    for (const example of tool.examples.filter(x => x.inputs && typeof x.inputs === 'object' && !x.test)) {
      const restored = {...example.inputs};
      for (const [name, config] of Object.entries(fields)) {
        assert.ok(tool.inputs.some(s => s.name === name), name);
        restored[name] = serializeCollection(parseCollection(restored[name], config), config);
      }
      assert.deepEqual(await tool.compute(restored), await tool.compute(example.inputs));
    }
  });
}

test('numeric rows retain zero, negative, decimal and Persian/Arabic digits', () => {
  const config = collectionSpecs['descriptive-statistics'].text;
  assert.equal(serializeCollection(['۰', '-۲٫۵', '٣', '1e-8'], config), '0 -2.5 3 1e-8');
  for (const invalid of ['', ' ', 'no', Infinity, NaN]) assert.throws(() => serializeCollection([invalid], config));
  assert.equal(serializeCollection([], config), '');
});
test('DCA rejects partial purchases, extra cells and numeric overflow', () => {
  assert.throws(() => dca.compute({buys:'100 2 50'}));
  assert.throws(() => dca.compute({buys:'100'}));
  assert.throws(() => dca.compute({buys:'1e308 1e308'}));
  assert.throws(() => dca.compute({buys:'0 2'}));
  assert.equal(dca.compute({buys:'۱۰۰ ۱۰\n٢٠٠ ٥'}).average_cost, 2000 / 15);
  const config = collectionSpecs['dca-calculator'].buys;
  assert.throws(() => serializeCollection([{price:'100',amount:''}], config));
});
test('nested rows retain booleans, dependencies and numeric score arrays', () => {
  const config = collectionSpecs['critical-path-schedule'].text;
  const data = [{id:'a',duration:0,deps:[]},{id:'b',duration:3,deps:['a']}];
  assert.deepEqual(JSON.parse(serializeCollection(parseCollection(JSON.stringify(data), config), config)), data);
  const boolean = collectionSpecs['eisenhower-sort'].text;
  const tasks = [{title:'کار',urgent:false,important:true}];
  assert.equal(serializeCollection(tasks,boolean),JSON.stringify(tasks));
  const matrix = collectionSpecs['matrix-addition'].text;
  assert.throws(() => serializeCollection([['1','']],matrix));
});
test('key/value editor splits only on the first delimiter', () => {
  const config = collectionSpecs['http-header-parser'].text;
  const raw = 'Location:https://example.com:8080/a\nX-Test:one:two';
  assert.equal(serializeCollection(parseCollection(raw,config),config),raw);
});
test('line entries preserve meaningful whitespace and malformed history is rejected', () => {
  const config = collectionSpecs['compare-line-sets'].text;
  assert.equal(serializeCollection(parseCollection(' a\nb \n',config),config),' a\nb \n');
  const json = collectionSpecs['critical-path-schedule'].text;
  for(const raw of ['{"id":"a"}','[null]','[{"id":"a"}]','[{"id":"a","duration":1,"deps":2}]']) {
    assert.throws(()=>parseCollection(raw,json));
  }
});

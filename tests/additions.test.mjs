import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import additions from '../static/js/tools/workbench/additions.js';
const manifest=JSON.parse(fs.readFileSync(new URL('../static/js/tools/manifest.json',import.meta.url))).tools;
const run=(slug,values)=>additions.find(t=>t.slug===slug).compute(values).result;

test('catalog contains exactly 500 unique tools and all modules exist',()=>{
 assert.equal(manifest.length,500);
 for(const key of ['id','slug'])assert.equal(new Set(manifest.map(t=>t[key])).size,500);
 for(const t of manifest)assert.ok(fs.existsSync(new URL('../static/'+t.module,import.meta.url)),t.slug);
 assert.equal(additions.length,130);
 for(const t of additions){
  const meta=manifest.find(m=>m.slug===t.slug);
  for(const key of ['id','title','description','category','categoryTitle','acceptsChain','producesChain'])assert.deepEqual(meta[key],t[key]);
 }
});
for(const tool of additions)test('working example: '+tool.slug,async()=>{
 const result=await tool.compute(tool.examples[0].inputs);
 assert.equal(typeof result.result,'string');
 assert.ok(tool.examples[0].validate(result));
 assert.throws(()=>tool.compute({}));
});
test('text transformations preserve indentation leftovers and Unicode',()=>{
 assert.equal(run('spaces-to-tabs',{text:'      a\n   b',size:4}),'\t  a\n   b');
 assert.equal(run('truncate-text',{text:'😀😀😀',limit:2}),'😀😀…');
 assert.equal(run('trim-lines',{text:'  a \r\n b  '}),'a\nb');
 assert.equal(run('remove-invisible-characters',{text:'می\u200cروم\u200b'}),'می\u200cروم');
 assert.throws(()=>run('tabs-to-spaces',{text:'a',size:1.5}));
});
test('JSON transforms preserve special keys safely and reject malformed structures',()=>{
 const r=JSON.parse(run('json-entries-object',{text:'[["__proto__",1],["a",2]]'}));
 assert.equal(r.__proto__,1);
 assert.equal({}.polluted,undefined);
 assert.deepEqual(JSON.parse(run('json-flatten',{text:'{"a/b":{"~":2}}'})),{'/a~1b/~0':2});
 assert.deepEqual(JSON.parse(run('transpose-json-matrix',{text:'[[1,2,3],[4,5,6]]'})),[[1,4],[2,5],[3,6]]);
 assert.throws(()=>run('transpose-json-matrix',{text:'[[1],[2,3]]'}));
 assert.throws(()=>run('json-entries-object',{text:'[["a",1],["a",2]]'}));
 assert.throws(()=>run('json-sort-keys',{text:'{bad}'}));
});
test('exact calculations, boundary cases and Persian numeric inputs',()=>{
 assert.equal(run('factorial-number',{value:'۵'}),'120');
 assert.equal(run('fraction-add',{a:1,b:2,c:1,d:3}),'5/6');
 assert.equal(run('fraction-simplify',{a:0,b:-3}),'0/1');
 assert.equal(run('seconds-to-clock',{seconds:90061}),'25:01:01');
 assert.equal(run('duration-sum',{text:'01:59:59\n00:00:01'}),'2:00:00');
 assert.throws(()=>run('duration-sum',{text:'00:60:00'}));
 assert.throws(()=>run('moving-average',{text:'1 2',size:3}));
 assert.throws(()=>run('min-max-normalize',{text:'2 2'}));
 assert.throws(()=>run('fraction-simplify',{a:1,b:0}));
 assert.throws(()=>run('linear-interpolation',{x1:1,x2:1,y1:2,y2:3,x:1}));
});
test('web generators escape user content and validate URLs and colors',()=>{
 assert.match(run('html-link-builder',{label:'<script>',url:'https://example.com'}),/&lt;script&gt;/);
 assert.throws(()=>run('html-link-builder',{label:'x',url:'javascript:alert(1)'}));
 assert.throws(()=>run('css-border',{width:1,style:'solid',color:'red;display:none'}));
 assert.match(run('svg-text-badge',{label:'</text><script>',bg:'#ffffff',fg:'#000000'}),/&lt;\/text&gt;&lt;script&gt;/);
 assert.equal(run('text-to-js-string',{text:'</script>'}),'"\\u003c/script>"');
});

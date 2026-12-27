import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {table,csv,instant} from '../static/js/tools/workbench/pro-shared.js';
const catalog=JSON.parse(fs.readFileSync(new URL('../static/js/tools/manifest.json',import.meta.url))).tools;
const tools=[];
for(const group of ['tables','developer','design','engineering','business','planning','analysis','writing']){
 const {default:entries}=await import('../static/js/tools/workbench/pro-'+group+'.js');
 assert.equal(entries.length,25);
 tools.push(...entries);
}
const tool=slug=>{const t=tools.find(t=>t.slug===slug);assert.ok(t,slug);return t;};
const run=(slug,data)=>tool(slug).compute(data).result;
const value=(slug,data)=>JSON.parse(run(slug,data));
const example=slug=>structuredClone(tool(slug).examples[0].inputs);

test('500 unique catalog entries with 200 new tools in eight categories',()=>{
 assert.equal(catalog.length,500);assert.equal(tools.length,200);
 assert.equal(new Set(tools.map(t=>t.category)).size,8);
 for(const k of ['id','slug'])assert.equal(new Set(catalog.map(t=>t[k])).size,500);
 for(const t of tools){
  const meta=catalog.find(m=>m.slug===t.slug);assert.ok(meta,t.slug);
  for(const key of ['id','slug','title','description','category','categoryTitle','tags','acceptsChain','producesChain'])assert.deepEqual(meta[key],t[key]);
 }
});
for(const t of tools){
 test('verified expected result: '+t.slug,async()=>{
  const e=t.examples[0];assert.notEqual(e.expected,undefined);
  const out=await t.compute(e.inputs);
  assert.equal(out.result,typeof e.expected==='string'?e.expected:JSON.stringify(e.expected,null,2));
  assert.ok(e.validate(out));
  for(const spec of t.inputs){
   const missing={...e.inputs};delete missing[spec.name];
   assert.throws(()=>t.compute(missing),spec.name+' is required');
   if(spec.type==='number')for(const bad of [NaN,Infinity,-Infinity,'wrong',spec.min-1,spec.max+1])assert.throws(()=>t.compute({...e.inputs,[spec.name]:bad}));
   if(spec.type==='select')assert.throws(()=>t.compute({...e.inputs,[spec.name]:'not-an-option'}));
  }
 });
}

test('CSV preserves quoted newlines, quotes, delimiters, and trailing empty fields',()=>{
 const rows=[['a','b','c'],['x,y','hello\nworld',''],['"quoted"','\r\n',' spaced ']];
 assert.deepEqual(table(csv(rows)),rows);
 assert.deepEqual(table('a,b\r\n1,2\r\n'),[['a','b'],['1','2']]);
 assert.deepEqual(table('a,b\n1,'),[['a','b'],['1','']]);
 for(const text of ['a,b\n1','a\n"open','a\n"x"junk','a\nx"'])assert.throws(()=>table(text));
 assert.throws(()=>run('csv-profile',{text:'a,a\n1,2'}));
 assert.throws(()=>run('csv-column-summary',{text:'a\nhello',key:'a'}));
 assert.throws(()=>run('csv-rename-column',{text:'a,b\n1,2',key:'a',name:'b'}));
 assert.throws(()=>run('csv-inner-join',{text:'id\n1',other:'id\n1\n1',key:'id'}));
 assert.equal(run('csv-safe-spreadsheet',{text:'value\n" =SUM(A1)"'}),'value\n\' =SUM(A1)');
 assert.equal(run('csv-to-html-table',{text:'x\n<script>'}).includes('<script>'),false);
});
test('IPv4 edge prefixes, masks, IPv6 round trips and SemVer ordering',()=>{
 assert.equal(value('ipv4-subnet-inspector',{ip:'255.255.255.255',prefix:32}).usable,1);
 assert.equal(value('ipv4-subnet-inspector',{ip:'10.0.0.1',prefix:31}).first,'10.0.0.0');
 assert.equal(value('ipv4-subnet-inspector',{ip:'10.0.0.1',prefix:0}).addresses,4294967296);
 assert.throws(()=>run('ipv4-mask-to-prefix',{mask:'255.0.255.0'}));
 assert.throws(()=>run('ipv4-integer',{ip:'256.1.1.1'}));
 assert.equal(run('ipv6-compress',{ip:'0:0:0:0:0:0:0:0'}),'::');
 for(const ip of ['::','::1','2001:db8::1','1:0:0:2:0:0:3:4','ffff:ffff:ffff:ffff:ffff:ffff:ffff:ffff']){
  const expanded=run('ipv6-expand',{ip});assert.equal(run('ipv6-expand',{ip:run('ipv6-compress',{ip:expanded})}),expanded);
 }
 for(const ip of ['1::2::3','1:2:3','gggg::','1:2:3:4:5:6:7:8::'])assert.throws(()=>run('ipv6-expand',{ip}));
 const versions=['1.0.0-alpha','1.0.0-alpha.1','1.0.0-alpha.beta','1.0.0-beta','1.0.0-beta.2','1.0.0-beta.11','1.0.0-rc.1','1.0.0'];
 for(let i=1;i<versions.length;i++)assert.equal(value('semver-compare',{a:versions[i-1],b:versions[i]}).comparison,-1);
 assert.equal(value('semver-compare',{a:'1.0.0+build1',b:'1.0.0+build2'}).comparison,0);
 assert.throws(()=>run('semver-bump',{version:'1.0.0-01',part:'patch'}));
 assert.throws(()=>run('hex-utf8-decode',{text:'ff'}));
 for(const text of ['سلام 😀','a\n\0b','é'])assert.equal(run('base64url-decode',{text:run('base64url-encode',{text})}),text);
});
test('design outputs validate colors, bounds and recover known HSL colors',()=>{
 for(const color of ['#ff0000','#00ff00','#0000ff','#ffffff','#000000','#336699']){
  const hsl=value('rgb-to-hsl',{color});
  assert.equal(run('hsl-to-hex',hsl),color);
 }
 assert.deepEqual(value('rgb-to-cmyk',{color:'#000000'}),{c:0,m:0,y:0,k:100});
 assert.throws(()=>run('palette-css-variables',{text:'#fff000',prefix:'a;}body{'}));
 assert.throws(()=>run('svg-dot-pattern',{spacing:2,radius:3,color:'#ffffff'}));
 assert.deepEqual(value('image-fit-geometry',{iw:800,ih:600,cw:400,ch:400,mode:'cover'}),{width:533.333333,height:400,offsetX:-66.666667,offsetY:0});
});
test('engineering guards and analytical circuit identities',()=>{
 assert.equal(value('resistors-parallel',{text:'10'}).ohms,10);
 assert.equal(value('resistors-parallel',{text:'10 20'}).ohms,6.666666667);
 assert.throws(()=>run('resistors-parallel',{text:'10 0'}));
 assert.throws(()=>run('led-series-resistor',{supply:1,forward:2,ma:10}));
 assert.throws(()=>run('solution-dilution',{c1:1,c2:2,v2:100}));
 assert.throws(()=>run('vector-dot-angle',{ax:0,ay:0,az:0,bx:1,by:0,bz:0}));
});
test('business handles empty revenue and rejects inconsistent counts',()=>{
 assert.equal(value('cash-runway',{cash:100,expense:20,revenue:20}).runwayMonths,null);
 assert.equal(value('ad-campaign-metrics',{spend:100,impressions:1000,clicks:0,conversions:0}).cpa,null);
 assert.throws(()=>run('customer-retention',{start:100,end:50,new:60}));
 assert.throws(()=>run('ad-campaign-metrics',{spend:100,impressions:100,clicks:101,conversions:2}));
 assert.throws(()=>run('target-sales-units',{price:10,variable:10,fixed:100,profit:20}));
 assert.throws(()=>run('invoice-line-total',{text:'[{"name":"x","quantity":-1,"price":2}]',discount:0,tax:0}));
});
test('calendar leap boundaries, year zero rejection, ISO week and intervals',()=>{
 assert.throws(()=>run('date-add-days',{date:'2023-02-29',days:1}));
 assert.throws(()=>run('date-add-days',{date:'0000-01-01',days:1}));
 assert.equal(run('date-add-months',{date:'2024-03-31',months:-1}),'2024-02-29');
 assert.equal(run('date-add-months',{date:'2023-01-31',months:1}),'2023-02-28');
 assert.deepEqual(value('iso-week-number',{date:'2024-12-30'}),{weekYear:2025,week:1});
 assert.equal(value('business-days-between',{start:'2024-01-01',end:'2024-01-01',weekend:'fri'}).businessDays,0);
 assert.equal(value('date-interval-overlap',{aStart:'2024-01-01',aEnd:'2024-01-02',bStart:'2024-01-02',bEnd:'2024-01-03'}).overlap,false);
 assert.throws(()=>instant('2024-02-30T00:00:00Z'));
 assert.throws(()=>instant('2024-01-01T24:00:00Z'));
 assert.throws(()=>instant('2024-01-01T00:00:00'));
 assert.equal(+instant('2024-01-01T03:30:00+03:30'),+instant('2024-01-01T00:00:00Z'));
 assert.throws(()=>run('critical-path-schedule',{text:'[{"id":"a","duration":1,"deps":["b"]},{"id":"b","duration":1,"deps":["a"]}]'}));
 assert.throws(()=>run('critical-path-schedule',{text:'[{"id":"a","duration":1,"deps":["missing"]}]'}));
});
test('matrix inverse identities, singular matrices, ranks and statistical edge cases',()=>{
 for(const matrix of [[[0,1],[1,0]],[[1,2],[3,4]],[[2,1,0],[0,2,1],[1,0,2]]]){
  const inverse=value('matrix-inverse',{text:JSON.stringify(matrix)});
  const product=value('matrix-multiplication',{text:JSON.stringify(matrix),other:JSON.stringify(inverse)});
  product.forEach((row,i)=>row.forEach((x,j)=>assert.ok(Math.abs(x-(i===j?1:0))<.00001)));
 }
 assert.throws(()=>run('matrix-inverse',{text:'[[1,2],[2,4]]'}));
 assert.throws(()=>run('matrix-multiplication',{text:'[[1,2]]',other:'[[1,2]]'}));
 assert.deepEqual(value('average-rank-values',{text:'2 2 2'}),[2,2,2]);
 assert.equal(value('gini-coefficient',{text:'1 1 1'}).gini,0);
 assert.throws(()=>run('sample-covariance',{text:'1',other:'2'}));
 assert.throws(()=>run('trapezoid-integration',{text:'1 0',other:'2 1'}));
});
test('subtitle boundaries, translation paths, Unicode, and safe literal templates',()=>{
 assert.throws(()=>run('srt-shift-timing',{...example('srt-shift-timing'),offset:-1001}));
 assert.throws(()=>run('srt-to-webvtt',{text:'1\n00:00:03,000 --> 00:00:01,000\ntext'}));
 assert.throws(()=>run('srt-to-webvtt',{text:'1\n00:60:00,000 --> 00:61:00,000\ntext'}));
 assert.equal(run('srt-extract-transcript',{text:'1\r\n00:00:00,000 --> 00:00:01,000\r\nسلام'}),'سلام');
 assert.deepEqual(value('translation-key-audit',{text:'{"a/b":{"~":"x"}}',other:'{}'}).missing,['/a~1b/~0']);
 assert.equal(value('translation-placeholder-audit',{text:'{x} {x}',other:'{x}'}).match,false);
 assert.deepEqual(value('grapheme-length-inspector',{text:'👨‍👩‍👧‍👦'}),{graphemes:1,codePoints:7,utf16Units:11});
 assert.deepEqual(value('batch-text-template',{text:'{{name}}',data:'[{"name":"<script>"}]'}),['<script>']);
 assert.throws(()=>run('batch-text-template',{text:'{{missing}}',data:'[{"name":"x"}]'}));
 assert.throws(()=>run('glossary-normalize-sort',{text:'a=1\na=2'}));
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {numeric, validRecord, resolveInputs} from '../static/js/core/personal-store.js';
import {encodeSnapshot, decodeSnapshot, MAX_FILES} from '../static/js/core/snapshot.js';

test('notebook numeric validation preserves localized numbers and rejects blanks', () => {
  assert.equal(numeric('۱٬۲۳۴٫۵'), 1234.5);
  assert.equal(numeric('٠'), 0);
  for (const value of ['', ' ', 'NaN', 'Infinity', '۱۲a']) assert.throws(() => numeric(value));
  assert.doesNotThrow(() => validRecord({id: 'n', kind: 'note', bookId: 'b', title: 'صفر', type: 'number', value: '۰'}));
  assert.throws(() => validRecord({id: 'n', kind: 'note', bookId: 'b', title: 'x', type: 'number', value: 'متن'}));
});

test('recipes prohibit forward references and executable settings', () => {
  const recipe = {id: 'r', kind: 'recipe', title: 'test', steps: [{slug: 'word-count', settings: {text: 'hello'}, bindings: {}}]};
  assert.doesNotThrow(() => validRecord(recipe));
  assert.throws(() => validRecord({...recipe, steps: [{...recipe.steps[0], bindings: {text: {step: 0, output: 'words'}}}]}));
  assert.throws(() => validRecord({...recipe, steps: [{...recipe.steps[0], settings: {text: {value: 'nested'}}}]}));
  assert.throws(() => validRecord(JSON.parse('{"id":"x","kind":"book","title":"x","__proto__":{}}')));
});

test('workflow bindings preserve named outputs, zero, false, files, and stop on missing outputs', () => {
  const tool = {inputs: [{name: 'amount', label: 'عدد', type: 'number', required: true, min: 0, max: 10}, {name: 'enabled', type: 'checkbox'}]};
  const step = {settings: {amount: '5', enabled: false}, bindings: {amount: {step: 0, output: 'total'}}};
  assert.deepEqual(resolveInputs(step, tool, [{total: '۰'}]), {amount: 0, enabled: false});
  assert.throws(() => resolveInputs(step, tool, [{other: 5}]));
  assert.throws(() => resolveInputs(step, tool, [{total: 11}]));
  const file = new File(['abc'], 'a.txt', {type: 'text/plain'});
  const fileTool = {inputs: [{name: 'file', label: 'فایل', type: 'file', required: true, multiple: true}]};
  const connected = {settings: {}, bindings: {file: {step: 0, output: 'file'}}};
  assert.deepEqual(resolveInputs(connected, fileTool, [{file}]).file, [file]);
  assert.throws(() => resolveInputs(connected, fileTool, [{file: 'not a file'}]));
});

test('exact snapshots preserve Unicode, primitive types, arrays and binary input/output files', async () => {
  const file = new File([new Uint8Array([0, 255, 7, 42])], 'نمونه.bin', {type: 'application/octet-stream', lastModified: 123});
  const inputs = {text: 'سلام 😀', zero: 0, checked: false, files: [file]};
  const outputs = {result: 'نتیجهٔ ثبت‌شده', file, data: [{x: null, y: 1.5}]};
  const encoded = await encodeSnapshot('example', inputs, outputs);
  const decoded = decodeSnapshot(JSON.parse(JSON.stringify(encoded)), 'example');
  assert.equal(decoded.inputs.text, inputs.text); assert.equal(decoded.inputs.zero, 0); assert.equal(decoded.inputs.checked, false);
  assert.equal(decoded.outputs.result, outputs.result); assert.deepEqual(decoded.outputs.data, outputs.data);
  assert.equal(decoded.outputs.file.name, file.name); assert.equal(decoded.outputs.file.lastModified, 123);
  assert.deepEqual(new Uint8Array(await decoded.outputs.file.arrayBuffer()), new Uint8Array(await file.arrayBuffer()));
  const blob = new Blob(['output'], {type: 'text/plain'});
  const restoredBlob = decodeSnapshot(await encodeSnapshot('example', {}, {file: blob}), 'example').outputs.file;
  assert.equal(restoredBlob instanceof File, false); assert.equal(restoredBlob.type, blob.type); assert.equal(await restoredBlob.text(), 'output');
  assert.throws(() => decodeSnapshot(encoded, 'another-tool'));
});

test('snapshot rejects oversized files, unsupported values, and prototype keys', async () => {
  await assert.rejects(encodeSnapshot('x', {}, {file: new Blob([new Uint8Array(MAX_FILES + 1)])}), /۸/);
  await assert.rejects(encodeSnapshot('x', {}, {x: Infinity}));
  await assert.rejects(encodeSnapshot('x', {}, {x: () => {}}));
  assert.throws(() => decodeSnapshot({version: 1, slug: 'x', inputs: {}, outputs: JSON.parse('{"__proto__":{}}')}, 'x'));
});

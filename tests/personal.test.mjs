import {test} from 'node:test';
import assert from 'node:assert/strict';
import {numeric, noteType, validRecord} from '../static/js/core/personal-store.js';
import {encodeSnapshot, decodeSnapshot, MAX_FILES} from '../static/js/core/snapshot.js';

test('notebook numeric validation preserves localized numbers and rejects blanks', () => {
  assert.equal(numeric('۱٬۲۳۴٫۵'), 1234.5);
  assert.equal(numeric('٠'), 0);
  for (const value of ['', ' ', 'NaN', 'Infinity', '۱۲a']) assert.throws(() => numeric(value));
  assert.doesNotThrow(() => validRecord({id: 'n', kind: 'note', bookId: 'b', title: 'صفر', type: 'number', value: '۰'}));
  assert.throws(() => validRecord({id: 'n', kind: 'note', bookId: 'b', title: 'x', type: 'number', value: 'متن'}));
});

test('notes infer localized numbers without treating text or CSV as a number', () => {
  for (const value of ['۰', '۱۲۳', '-۴٫۵', '1,234.50', '.5']) assert.equal(noteType(value), 'number', value);
  for (const value of ['', 'سلام', '1,2', '1\n2', 'Infinity']) assert.equal(noteType(value), 'text', value);
  assert.throws(() => validRecord(JSON.parse('{"id":"x","kind":"book","title":"x","__proto__":{}}')));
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

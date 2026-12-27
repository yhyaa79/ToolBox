import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('../static/js/core/result-scroll.js', import.meta.url), 'utf8');
const { resultScrollDelta } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);

test('results already in view leave the input and page position unchanged', () => {
  assert.equal(resultScrollDelta(300, 600, 800), 0);
  assert.equal(resultScrollDelta(300, 795, 800), 0);
  assert.equal(resultScrollDelta(300, 800, 800), 0);
});

test('overflow scrolls only far enough to leave a small gap below the result', () => {
  assert.equal(resultScrollDelta(650, 950, 800), 170);
  assert.equal(resultScrollDelta(500, 801, 800), 21);
});

test('oversized results start at the top without skipping their beginning', () => {
  assert.equal(resultScrollDelta(400, 1500, 800), 380);
  assert.equal(resultScrollDelta(10, 1200, 800), 0);
});

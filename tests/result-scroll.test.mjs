import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('../static/js/core/result-scroll.js', import.meta.url), 'utf8');
const { resultScrollDelta, needScrollTarget } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);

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

test('need results already in view never trigger a footer jump', () => {
  assert.equal(needScrollTarget(0, 180, 650, 800, 76), 0);
  assert.equal(needScrollTarget(140, 120, 775, 800, 76), 140);
});

test('need selection reveals only the bottom of the last tool', () => {
  assert.equal(needScrollTarget(0, 500, 1040, 800, 76), 260);
  assert.equal(needScrollTarget(200, 320, 900, 800, 76), 320);
  assert.equal(needScrollTarget(0, 200, 1600, 800, 76), 820);
});

test('need selection corrects scroll anchoring after the page shrinks', () => {
  assert.equal(needScrollTarget(900, -250, -50, 800, 76), 70);
  assert.equal(needScrollTarget(400, -20, 400, 800, 76), 20);
  assert.equal(needScrollTarget(0, 80, 600, 800, 76), 0);
  assert.equal(needScrollTarget(0, 500, 1040, 800, 76, 100), 100);
});

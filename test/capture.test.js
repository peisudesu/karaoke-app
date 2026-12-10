import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCapture } from '../src/capture.js';

const feed = (c, hz, from, to) => { for (let t = from; t < to; t += 10) c.push(hz, t); };

test('records only notes held for 400ms and ignores short jumps and noise', () => {
  const c = createCapture();
  feed(c, 220, 0, 300);
  assert.equal(c.highest(), null);
  feed(c, 220, 300, 500);
  assert.equal(c.highest(), 57);
  feed(c, 880, 500, 550);
  assert.equal(c.highest(), 57);
  feed(c, 392, 550, 1000);
  assert.equal(c.highest(), 67);
  assert.equal(c.lowest(), 57);
  feed(c, null, 1000, 1100);
  feed(c, 400, 1100, 1300);
  assert.equal(c.highest(), 67);
  c.reset();
  assert.equal(c.lowest(), null);
});

test('current() reports the held note and clears on silence', () => {
  const c = createCapture();
  feed(c, 440, 0, 500);
  assert.equal(c.current(), 69);
  c.push(null, 510);
  assert.equal(c.current(), null);
});

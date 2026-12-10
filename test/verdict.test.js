import { test } from 'node:test';
import assert from 'node:assert/strict';
import { verdictText, rangeText } from '../src/verdict.js';

test('verdict wording', () => {
  assert.equal(verdictText({ status: 'original', key: 0, octave: 0 }), '原曲キーでOK');
  assert.equal(verdictText({ status: 'shift', key: -2, octave: 0 }), 'キー −2 でOK');
  assert.equal(verdictText({ status: 'shift', key: 3, octave: 0 }), 'キー +3 でOK');
  assert.equal(verdictText({ status: 'shift', key: 2, octave: -12 }), '1オクターブ下・キー +2 でOK');
  assert.equal(verdictText({ status: 'shift', key: 0, octave: -12 }), '1オクターブ下・原曲キーでOK');
  assert.equal(verdictText({ status: 'shift', key: -1, octave: 12 }), '1オクターブ上・キー −1 でOK');
  assert.equal(verdictText({ status: 'hard', key: 0, octave: 0 }), '厳しい');
});

test('range wording', () => {
  assert.equal(rangeText({ low: 45, high: 67, falsettoHigh: 74 }), 'mid1A〜mid2G(裏声 hiD)');
  assert.equal(rangeText({ low: 45, high: 67, falsettoHigh: null }), 'mid1A〜mid2G');
});

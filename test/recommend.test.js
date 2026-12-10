import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recommend } from '../src/recommend.js';

const me = { low: 45, high: 67, falsettoHigh: 74 };
const song = o => ({ title: '', artist: '', falsettoHigh: null, source: '', ...o });
const all = ['20s', '40s', '60s'];
const a = song({ id: 'a', low: 48, high: 65, hype: 3, scenes: ['work'], gens: all });
const b = song({ id: 'b', low: 48, high: 65, hype: 3, scenes: ['friends'], gens: all });
const c = song({ id: 'c', low: 48, high: 69, hype: 3, scenes: ['work'], gens: all });
const d = song({ id: 'd', low: 40, high: 80, hype: 3, scenes: ['work'], gens: all });
const e = song({ id: 'e', low: 48, high: 65, hype: 1, scenes: ['work'], gens: all });
const f = song({ id: 'f', low: 48, high: 65, hype: 3, scenes: ['work'], gens: ['20s'] });

test('ranks by scene, key, hype and generational reach, never showing hard songs', () => {
  const ids = recommend(me, [b, c, d, e, f, a], 'work').map(r => r.song.id);
  assert.ok(!ids.includes('d'));
  assert.equal(ids[0], 'a');
  assert.ok(ids.indexOf('a') < ids.indexOf('b'));
  assert.ok(ids.indexOf('a') < ids.indexOf('c'));
  assert.ok(ids.indexOf('a') < ids.indexOf('e'));
  assert.ok(ids.indexOf('a') < ids.indexOf('f'));
});

test('returns empty list when nothing fits', () => {
  assert.deepEqual(recommend({ low: 60, high: 62, falsettoHigh: null }, [a, b, c], 'work'), []);
});

test('each result carries its verdict', () => {
  const r = recommend(me, [c], 'work')[0];
  assert.deepEqual(r.verdict, { status: 'shift', key: -2, octave: 0 });
});

test('friends favours songs young people know; work and family favour reach', () => {
  const young = song({ id: 'y', low: 48, high: 65, hype: 3, scenes: ['friends', 'work', 'family'], gens: ['10s', '20s', '30s'] });
  const old = song({ id: 'o', low: 48, high: 65, hype: 3, scenes: ['friends', 'work', 'family'], gens: ['30s', '40s', '50s', '60s'] });
  assert.equal(recommend(me, [old, young], 'friends')[0].song.id, 'y');
  assert.equal(recommend(me, [young, old], 'work')[0].song.id, 'o');
  assert.equal(recommend(me, [young, old], 'family')[0].song.id, 'o');
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judgeSong } from '../src/judge.js';

const me = { low: 45, high: 67, falsettoHigh: 74 };
const s = (low, high, f = null) => ({ id: 'x', title: '', artist: '', low, high, falsettoHigh: f, gens: [], hype: 2, scenes: [], source: '' });

test('fits at original key', () => assert.deepEqual(judgeSong(me, s(48, 65)), { status: 'original', key: 0, octave: 0 }));
test('needs key -2', () => assert.deepEqual(judgeSong(me, s(48, 69)), { status: 'shift', key: -2, octave: 0 }));
test('female song an octave down with key +2', () => assert.deepEqual(judgeSong(me, s(55, 76)), { status: 'shift', key: 2, octave: -12 }));
test('falsetto peak within falsetto range', () => assert.deepEqual(judgeSong(me, s(48, 65, 74)), { status: 'original', key: 0, octave: 0 }));
test('falsetto peak forces key down', () => assert.deepEqual(judgeSong(me, s(48, 65, 77)), { status: 'shift', key: -3, octave: 0 }));
test('too wide is hard', () => assert.deepEqual(judgeSong(me, s(40, 72)), { status: 'hard', key: 0, octave: 0 }));
test('unmeasured falsetto falls back to chest high', () =>
  assert.deepEqual(judgeSong({ low: 45, high: 67, falsettoHigh: null }, s(48, 65, 70)), { status: 'shift', key: -3, octave: 0 }));

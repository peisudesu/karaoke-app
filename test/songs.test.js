import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SONGS, SONGS_UPDATED } from '../src/songs.js';

test('song list is large enough and well-formed', () => {
  assert.ok(SONGS.length >= 120);
  assert.match(SONGS_UPDATED, /^\d{4}-\d{2}-\d{2}$/);
  const ids = new Set();
  for (const s of SONGS) {
    assert.ok(!ids.has(s.id), `duplicate id ${s.id}`); ids.add(s.id);
    assert.ok(s.title && s.artist);
    assert.ok(Number.isInteger(s.low) && Number.isInteger(s.high) && s.low < s.high, s.title);
    assert.ok(s.falsettoHigh === null || s.falsettoHigh > s.high);
    assert.ok(s.low >= 36 && s.high <= 84, s.title);
    assert.ok([1, 2, 3].includes(s.hype));
    assert.ok(s.scenes.length > 0 && s.scenes.every(x => ['work', 'friends', 'family'].includes(x)));
    assert.ok(s.gens.length > 0);
    assert.match(s.source, /^https?:\/\//);
  }
});

test('every scene has songs', () => {
  for (const sc of ['work', 'friends', 'family']) assert.ok(SONGS.filter(s => s.scenes.includes(sc)).length >= 30, sc);
});

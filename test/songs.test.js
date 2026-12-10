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

test('scenes discriminate and recent hits reach friends and work', async () => {
  const { recommend } = await import('../src/recommend.js');
  const recent = s => s.gens.includes('10s');
  assert.ok(SONGS.some(s => !s.scenes.includes('friends')), 'friends must not be universal');
  assert.ok(SONGS.filter(s => recent(s) && s.scenes.includes('friends')).length >= 40);
  assert.ok(SONGS.filter(s => recent(s) && s.scenes.includes('work')).length >= 10);
  for (const range of [{ low: 43, high: 67, falsettoHigh: null }, { low: 53, high: 72, falsettoHigh: null }]) {
    const top = sc => recommend(range, SONGS, sc).slice(0, 9).map(r => r.song.id);
    const friendsTop = recommend(range, SONGS, 'friends').slice(0, 9).map(r => r.song);
    assert.ok(friendsTop.filter(recent).length >= 3, 'friends top 9 has recent hits');
    assert.notDeepEqual(top('friends'), top('work'));
    assert.notDeepEqual(top('friends'), top('family'));
  }
});

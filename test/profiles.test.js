import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createProfileStore, validateRange } from '../src/profiles.js';

const memStorage = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test('saved profiles survive reopening and same name overwrites', () => {
  const ls = memStorage();
  const st = createProfileStore(ls);
  st.save('じゅんぺい', { low: 45, high: 67, falsettoHigh: 74 });
  assert.equal(createProfileStore(ls).list()[0].name, 'じゅんぺい');
  st.save('じゅんぺい', { low: 44, high: 67, falsettoHigh: null });
  assert.equal(st.list().length, 1);
  assert.equal(st.list()[0].range.low, 44);
  assert.equal(st.persistent, true);
});

test('remove deletes a profile', () => {
  const st = createProfileStore(memStorage());
  st.save('A', { low: 45, high: 67, falsettoHigh: null });
  st.remove('A');
  assert.equal(st.list().length, 0);
});

test('broken or missing storage keeps working in memory', () => {
  const broken = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
  const st2 = createProfileStore(broken);
  st2.save('A', { low: 45, high: 67, falsettoHigh: null });
  assert.equal(st2.list().length, 1);
  assert.equal(st2.persistent, false);
  assert.equal(createProfileStore(null).persistent, false);
});

test('validateRange messages', () => {
  assert.equal(validateRange({ low: 67, high: 60, falsettoHigh: null }), '最低音は最高音より低くしてください');
  assert.equal(validateRange({ low: 45, high: 67, falsettoHigh: 60 }), '裏声の最高音は地声の最高音以上にしてください');
  assert.equal(validateRange({ low: 45, high: 67, falsettoHigh: null }), null);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectPitch } from '../src/pitch.js';
import { freqToMidi } from '../src/notes.js';

const SR = 44100, N = 2048;
const sine = hz => Float32Array.from({ length: N }, (_, i) => 0.5 * Math.sin(2 * Math.PI * hz * i / SR));
const harmonic = hz => Float32Array.from({ length: N }, (_, i) => {
  const t = 2 * Math.PI * hz * i / SR;
  return 0.3 * (Math.sin(t) + 0.8 * Math.sin(2 * t) + 0.6 * Math.sin(3 * t));
});
const noise = (n, seed) => { let s = seed; return Float32Array.from({ length: n }, () => { s = (s * 1103515245 + 12345) % 2147483648; return (s / 2147483648 - 0.5); }); };

for (const hz of [98, 196, 330, 523, 880]) {
  test(`detects ${hz}Hz sine and harmonic tone without octave error`, () => {
    assert.ok(Math.abs(freqToMidi(detectPitch(sine(hz), SR)) - freqToMidi(hz)) < 0.3);
    assert.ok(Math.abs(freqToMidi(detectPitch(harmonic(hz), SR)) - freqToMidi(hz)) < 0.3);
  });
}

test('silence and white noise give null', () => {
  assert.equal(detectPitch(new Float32Array(N), SR), null);
  assert.equal(detectPitch(noise(N, 1), SR), null);
});

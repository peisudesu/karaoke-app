import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freqToMidi, midiToFreq, midiToName, NOTE_CHOICES } from '../src/notes.js';

test('midiToName uses karaoke notation boundaries', () => {
  assert.equal(midiToName(69), 'hiA');
  assert.equal(midiToName(72), 'hiC');
  assert.equal(midiToName(67), 'mid2G');
  assert.equal(midiToName(60), 'mid2C');
  assert.equal(midiToName(59), 'mid1B');
  assert.equal(midiToName(48), 'mid1C');
  assert.equal(midiToName(45), 'lowA');
  assert.equal(midiToName(43), 'lowG');
  assert.equal(midiToName(66), 'mid2F#');
  assert.equal(midiToName(81), 'hihiA');
});

test('frequency conversion', () => {
  assert.ok(Math.abs(freqToMidi(440) - 69) < 1e-9);
  assert.ok(Math.abs(midiToFreq(60) - 261.6256) < 1e-3);
});

test('NOTE_CHOICES spans MIDI 36..84', () => {
  assert.equal(NOTE_CHOICES[0].midi, 36);
  assert.equal(NOTE_CHOICES.at(-1).midi, 84);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freqToMidi, midiToFreq, midiToName, NOTE_CHOICES } from '../src/notes.js';

test('midiToName uses karaoke notation boundaries', () => {
  assert.equal(midiToName(69), 'hiA');
  assert.equal(midiToName(72), 'hiC');
  assert.equal(midiToName(67), 'mid2G');
  assert.equal(midiToName(60), 'mid2C');
  assert.equal(midiToName(59), 'mid2B');
  assert.equal(midiToName(57), 'mid2A');
  assert.equal(midiToName(56), 'mid1G#');
  assert.equal(midiToName(44), 'lowG#');
  assert.equal(midiToName(33), 'lowA');
  assert.equal(midiToName(32), 'lowlowG#');
  assert.equal(midiToName(48), 'mid1C');
  assert.equal(midiToName(45), 'mid1A');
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

test('nameToMidi inverts midiToName', async () => {
  const { nameToMidi } = await import('../src/notes.js');
  for (let m = 30; m <= 90; m++) assert.equal(nameToMidi(midiToName(m)), m);
  assert.equal(nameToMidi('hiA'), 69);
  assert.equal(nameToMidi('mid1A'), 45);
  assert.equal(nameToMidi('bogus'), null);
});

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export const freqToMidi = hz => 69 + 12 * Math.log2(hz / 440);
export const midiToFreq = midi => 440 * 2 ** ((midi - 69) / 12);

// Japanese karaoke notation: each named octave runs from A to G#
// (mid1A = A2, mid2A = A3, hiA = A4 = 440Hz).
function prefix(midi) {
  if (midi <= 32) return 'lowlow';
  if (midi <= 44) return 'low';
  if (midi <= 56) return 'mid1';
  if (midi <= 68) return 'mid2';
  if (midi <= 80) return 'hi';
  return 'hihi';
}

export const midiToName = midi => prefix(midi) + NAMES[((midi % 12) + 12) % 12];

export const NOTE_CHOICES = Array.from({ length: 84 - 36 + 1 }, (_, i) => ({ midi: 36 + i, name: midiToName(36 + i) }));

const BASE = { lowlow: 21, low: 33, mid1: 45, mid2: 57, hi: 69, hihi: 81 }; // MIDI of each octave's A
const FROM_A = ['A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#'];

export function nameToMidi(name) {
  const m = /^(lowlow|low|mid1|mid2|hihi|hi)([A-G]#?)$/.exec(name);
  if (!m) return null;
  const i = FROM_A.indexOf(m[2]);
  return i < 0 ? null : BASE[m[1]] + i;
}

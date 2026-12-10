const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export const freqToMidi = hz => 69 + 12 * Math.log2(hz / 440);
export const midiToFreq = midi => 440 * 2 ** ((midi - 69) / 12);

function prefix(midi) {
  if (midi <= 32) return 'lowlow';
  if (midi <= 47) return 'low';
  if (midi <= 59) return 'mid1';
  if (midi <= 68) return 'mid2';
  if (midi <= 80) return 'hi';
  return 'hihi';
}

export const midiToName = midi => prefix(midi) + NAMES[((midi % 12) + 12) % 12];

export const NOTE_CHOICES = Array.from({ length: 84 - 36 + 1 }, (_, i) => ({ midi: 36 + i, name: midiToName(36 + i) }));

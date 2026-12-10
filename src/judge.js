const MAX_KEY = 7;            // karaoke machines allow -7..+7
const OCTAVES = [0, -12, 12];

function fits(range, song, s) {
  const top = range.falsettoHigh ?? range.high;
  return song.low + s >= range.low
    && song.high + s <= range.high
    && (song.falsettoHigh == null || song.falsettoHigh + s <= top);
}

// Keys tried by size, negative first on ties: 0, -1, +1, -2, +2, ...
const KEYS = [0];
for (let k = 1; k <= MAX_KEY; k++) KEYS.push(-k, k);

export function judgeSong(range, song) {
  for (const octave of OCTAVES) {
    for (const key of KEYS) {
      if (fits(range, song, octave + key)) {
        return { status: octave === 0 && key === 0 ? 'original' : 'shift', key, octave };
      }
    }
  }
  return { status: 'hard', key: 0, octave: 0 };
}

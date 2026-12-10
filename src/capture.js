import { freqToMidi } from './notes.js';

// Records a note only after it has been held steadily, so short noises
// (other people singing, BGM) do not stretch the measured range.
export function createCapture({ holdMs = 400, toleranceCents = 50 } = {}) {
  let run = null;          // { mean, count, start }
  let low = null, high = null;

  const held = t => run && t - run.start >= holdMs;

  return {
    push(hz, tMs) {
      if (hz == null) { run = null; return; }
      const m = freqToMidi(hz);
      if (run && Math.abs(m - run.mean) * 100 <= toleranceCents) {
        run.mean += (m - run.mean) / ++run.count;
      } else {
        run = { mean: m, count: 1, start: tMs };
      }
      run.last = tMs;
      if (held(tMs)) {
        const note = Math.round(run.mean);
        low = low == null ? note : Math.min(low, note);
        high = high == null ? note : Math.max(high, note);
      }
    },
    lowest: () => low,
    highest: () => high,
    current: () => (run && held(run.last) ? Math.round(run.mean) : null),
    reset() { run = null; low = high = null; },
  };
}

import { midiToName } from './notes.js';

const signed = k => (k > 0 ? `+${k}` : `−${-k}`);

export function verdictText(v) {
  if (v.status === 'hard') return '厳しい';
  const oct = v.octave < 0 ? '1オクターブ下・' : v.octave > 0 ? '1オクターブ上・' : '';
  const key = v.key === 0 ? '原曲キーでOK' : `キー ${signed(v.key)} でOK`;
  return oct + key;
}

export function rangeText(r) {
  const base = `${midiToName(r.low)}〜${midiToName(r.high)}`;
  return r.falsettoHigh == null ? base : `${base}(裏声 ${midiToName(r.falsettoHigh)})`;
}

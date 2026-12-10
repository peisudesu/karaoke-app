import { judgeSong } from './judge.js';

// Weights: being right for the room matters most, then how much the song
// lifts the room, then how many generations know it, then how little the
// singer has to adjust the key.
function score(song, verdict, scene) {
  let s = 0;
  if (song.scenes.includes(scene)) s += 4;
  s += song.hype * 1.5;
  // Among friends, what the young crowd knows lifts the room; at work and
  // with family, a song every generation knows does.
  if (scene === 'friends') s += song.gens.includes('10s') && !song.gens.includes('50s') ? 2.5 : 0;
  else s += song.gens.length * 0.5;
  if (verdict.status === 'original') s += 1;
  s -= Math.abs(verdict.key) * 0.2;
  if (verdict.octave !== 0) s -= 0.5;
  return s;
}

export function recommend(range, songs, scene) {
  return songs
    .map(song => ({ song, verdict: judgeSong(range, song) }))
    .filter(r => r.verdict.status !== 'hard')
    .map(r => ({ ...r, s: score(r.song, r.verdict, scene) }))
    .sort((x, y) => y.s - x.s)
    .map(({ song, verdict }) => ({ song, verdict }));
}

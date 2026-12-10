import { NOTE_CHOICES, midiToName } from './notes.js';
import { detectPitch } from './pitch.js';
import { createCapture } from './capture.js';
import { recommend } from './recommend.js';
import { createProfileStore, validateRange } from './profiles.js';
import { verdictText, rangeText } from './verdict.js';
import { SONGS, SONGS_UPDATED } from './songs.js';

{
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let storage = null;
  try { storage = window.localStorage; } catch { storage = null; }
  const store = createProfileStore(storage);

  const state = { view: 'v-rec', who: null, scene: 'friends', page: 0 };

  function showVolatile() { $('volatile').hidden = store.persistent; }

  // ---------- tabs ----------
  function go(view) {
    state.view = view;
    for (const v of document.querySelectorAll('.view')) v.hidden = v.id !== view;
    for (const b of document.querySelectorAll('.tabs button')) {
      if (b.dataset.view === view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    }
    if (view !== 'v-measure') stopMic();
    if (view === 'v-rec') renderRec();
    if (view === 'v-members') renderMembers();
    window.scrollTo(0, 0);
  }
  for (const b of document.querySelectorAll('.tabs button')) b.addEventListener('click', () => go(b.dataset.view));

  // ---------- おすすめ ----------
  const SCENE_LABEL = { work: '職場', friends: '友だち', family: '家族' };
  const GEN_LABEL = { '10s': '10代', '20s': '20代', '30s': '30代', '40s': '40代', '50s': '50代', '60s': '60代' };

  function renderWho() {
    const people = store.list();
    if (!people.some(p => p.name === state.who)) state.who = people[0]?.name ?? null;
    $('who').innerHTML = people.map(p =>
      `<button type="button" role="radio" aria-checked="${p.name === state.who}" data-name="${esc(p.name)}">${esc(p.name)}</button>`).join('');
  }
  $('who').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    state.who = b.dataset.name; state.page = 0; renderRec();
  });
  $('scene').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    state.scene = b.dataset.scene; state.page = 0; renderRec();
  });
  $('more').addEventListener('click', () => { state.page++; renderRec(); });

  function renderRec() {
    renderWho();
    for (const b of $('scene').querySelectorAll('button')) b.setAttribute('aria-checked', String(b.dataset.scene === state.scene));
    const person = store.list().find(p => p.name === state.who);
    const cards = $('cards');
    $('more').hidden = true;
    if (!person) {
      cards.innerHTML = '<div class="empty">まだ誰も登録されていません。下の「測る」で音域を測ってください。</div>';
      return;
    }
    const list = recommend(person.range, SONGS, state.scene);
    if (!list.length) {
      cards.innerHTML = '<div class="empty">見つかりませんでした。キーを下げて裏声を使う曲も試せます。</div>';
      return;
    }
    const per = 3, pages = Math.ceil(list.length / per);
    const start = (state.page % pages) * per;
    cards.innerHTML = list.slice(start, start + per).map(({ song, verdict }) => `
      <article class="card">
        <p class="t">${esc(song.title)}</p>
        <p class="a">${esc(song.artist)}</p>
        <span class="v">${esc(verdictText(verdict))}</span>
        <div class="meta">盛り上がり ${'★'.repeat(song.hype)}${'☆'.repeat(3 - song.hype)} ・ ${song.gens.length >= 6 ? '全世代' : song.gens.map(g => GEN_LABEL[g]).join('・')} ・ 曲の音域 ${esc(midiToName(song.low))}〜${esc(midiToName(song.high))}</div>
      </article>`).join('');
    $('more').hidden = list.length <= per;
    $('more').textContent = `ほかの候補(${Math.min(state.page % pages + 1, pages)}/${pages})`;
  }

  // ---------- 測る ----------
  const HINTS = {
    low: '出せる一番低い声で「あー」と伸ばし、少しずつ下げていきます。同じ高さが0.4秒続くと記録されます。',
    high: '地声のまま、出せる一番高い声まで少しずつ上げていきます。',
    falsetto: '裏声で、出せる一番高い声まで上げます。裏声を使わないなら飛ばして保存できます。',
  };
  let step = 'low';
  let caps = { low: createCapture(), high: createCapture(), falsetto: createCapture() };
  let mic = null; // { ctx, stream, an, buf, raf }

  function rec() {
    return { low: caps.low.lowest(), high: caps.high.highest(), falsetto: caps.falsetto.highest() };
  }
  function renderMeasure() {
    for (const b of document.querySelectorAll('.steps button')) b.setAttribute('aria-selected', String(b.dataset.step === step));
    $('m-hint').textContent = HINTS[step];
    const r = rec();
    $('r-low').textContent = r.low == null ? '—' : midiToName(r.low);
    $('r-high').textContent = r.high == null ? '—' : midiToName(r.high);
    $('r-fal').textContent = r.falsetto == null ? '—' : midiToName(r.falsetto);
  }
  for (const b of document.querySelectorAll('.steps button')) b.addEventListener('click', () => { step = b.dataset.step; renderMeasure(); });

  let starting = false;
  async function startMic() {
    if (starting || mic) return;
    starting = true;
    $('m-err').textContent = '';
    // iOS: create and resume the AudioContext inside the tap, before any await.
    let ctx = null, stream = null;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const resumed = ctx.resume();
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      await resumed;
      const an = ctx.createAnalyser(); an.fftSize = 2048;
      ctx.createMediaStreamSource(stream).connect(an);
      mic = { ctx, stream, an, buf: new Float32Array(an.fftSize), raf: 0 };
      $('m-mic').textContent = 'マイク停止'; $('m-mic').classList.add('on');
      const loop = () => {
        if (!mic) return;
        mic.an.getFloatTimeDomainData(mic.buf);
        const hz = detectPitch(mic.buf, mic.ctx.sampleRate);
        const cap = caps[step];
        cap.push(hz, performance.now());
        const cur = cap.current();
        $('m-now').textContent = cur == null ? '—' : midiToName(cur);
        renderMeasure();
        mic.raf = requestAnimationFrame(loop);
      };
      loop();
    } catch (e) {
      if (stream) for (const t of stream.getTracks()) t.stop();
      if (ctx) ctx.close().catch(() => {});
      mic = null;
      $('m-err').innerHTML = 'マイクが使えませんでした。手入力で登録できます。 <button type="button" id="to-manual" class="linkish">手入力へ</button>';
      $('to-manual').addEventListener('click', () => { go('v-members'); $('manual').open = true; });
    } finally {
      starting = false;
    }
  }
  function stopMic() {
    if (!mic) return;
    cancelAnimationFrame(mic.raf);
    for (const t of mic.stream.getTracks()) t.stop();
    mic.ctx.close().catch(() => {});
    mic = null;
    $('m-mic').textContent = 'マイク開始'; $('m-mic').classList.remove('on');
    $('m-now').textContent = '—';
  }
  $('m-mic').addEventListener('click', () => (mic ? stopMic() : startMic()));
  $('m-redo').addEventListener('click', () => { caps[step].reset(); $('m-now').textContent = '—'; renderMeasure(); });

  $('m-save').addEventListener('click', () => {
    const name = $('m-name').value.trim();
    const r = rec();
    if (!name) { $('m-err').textContent = '名前を入れてください'; return; }
    if (r.low == null || r.high == null) { $('m-err').textContent = '①低い声と②高い声を測ってください'; return; }
    const range = { low: r.low, high: r.high, falsettoHigh: r.falsetto != null && r.falsetto > r.high ? r.falsetto : null };
    const err = validateRange(range);
    if (err) { $('m-err').textContent = err; return; }
    store.save(name, range); showVolatile();
    stopMic();
    caps = { low: createCapture(), high: createCapture(), falsetto: createCapture() };
    $('m-name').value = ''; step = 'low'; renderMeasure();
    state.who = name; state.page = 0; go('v-rec');
  });

  // ---------- メンバー ----------
  function renderMembers() {
    const people = store.list();
    $('members').innerHTML = people.length
      ? people.map(p => `<li><div class="grow"><div class="n">${esc(p.name)}</div><div class="r">${esc(rangeText(p.range))}</div></div><button type="button" data-del="${esc(p.name)}">削除</button></li>`).join('')
      : '<li class="r">まだ誰もいません。</li>';
  }
  $('members').addEventListener('click', e => {
    const b = e.target.closest('button[data-del]'); if (!b) return;
    store.remove(b.dataset.del); renderMembers();
  });

  const opts = (sel, withNone) =>
    (withNone ? '<option value="">なし</option>' : '') + NOTE_CHOICES.map(n => `<option value="${n.midi}"${n.midi === sel ? ' selected' : ''}>${n.name}</option>`).join('');
  $('f-low').innerHTML = opts(45);
  $('f-high').innerHTML = opts(67);
  $('f-fal').innerHTML = opts(null, true);
  $('f-save').addEventListener('click', () => {
    const name = $('f-name').value.trim();
    if (!name) { $('f-err').textContent = '名前を入れてください'; return; }
    const range = { low: +$('f-low').value, high: +$('f-high').value, falsettoHigh: $('f-fal').value === '' ? null : +$('f-fal').value };
    const err = validateRange(range);
    if (err) { $('f-err').textContent = err; return; }
    $('f-err').textContent = '';
    store.save(name, range); showVolatile();
    $('f-name').value = ''; renderMembers();
  });

  $('updated').textContent = SONGS_UPDATED;
  showVolatile();
  renderMeasure();
  go('v-rec');
}

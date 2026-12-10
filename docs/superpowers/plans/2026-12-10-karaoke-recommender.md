# カラオケおすすめアプリ 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** iPhoneのマイクで何人分かの音域を測り、厳選した約150曲の中から、その人が歌えてその場が盛り上がる曲を2〜3曲、キー設定つきで出すWebアプリを作る。

**Architecture:** ロジック(音名変換・音高検出・判定・おすすめ・保存)は `src/` の小さなESモジュールに分け、Node標準のテストランナーで確かめる。画面は `src/app.js` と `src/index.html`。`scripts/build.mjs` が全部を1つの `dist/index.html` にまとめ、それをClaudeのartifactとして公開する。

**Tech Stack:** 素のHTML/CSS/JavaScript(ESモジュール)、Web Audio API、`node --test`(Node 22)。外部ライブラリなし。

**Spec:** Notion「カラオケおすすめアプリ 設計書」 https://app.notion.com/p/43268b25c6bc81fdba12c8ee84002e8c

## Global Constraints

- 動作環境: iPhoneのSafari。画面は縦向き、片手で操作できる大きさ。
- 1つのHTMLとして動く。ネットに出ない(オフラインで動く)。
- 表示はすべて日本語。音名はカラオケで一般的な表記(例: mid2G, hiA)。
- おすすめは一度に2〜3曲を大きく表示。「ほかの候補」で次を出す。
- 判定は「原曲キーでOK」「キー±nでOK」「厳しい」の3つ。キーは±7の範囲(カラオケ機種の設定幅)。
- 測るのは 地声の最低音・地声の最高音・裏声の最高音 の3つ。人ごとに名前を付けて保存。
- 場面は「職場」「友だち」「家族」。
- 曲データはアプリ本体と別ファイル(`src/songs.js`)。1曲ごとに音域の出典を持つ。
- やらない: 採点、歌詞、伴奏、ランキングの自動取得。
- 失敗とみなす: 歌えない曲を自信ありげにすすめる。操作が多くて場が止まる。

## Review Focus

1. **部屋がうるさい(前の人の歌、BGM)** → 一瞬だけ拾った音は記録しない。同じ高さ(±50セント)が0.4秒続いたときだけ記録する。テストは Task 3。
2. **音高検出のオクターブ誤り**(倍音の強い声で半分や倍の周波数を拾う) → 倍音を含む合成音でも基音を返す。テストは Task 2。
3. **マイクが使えない**(許可を断った、artifact内で使えない) → エラーで止まらず、音名を選んで手入力できる。テストは Task 6(手入力の値の検証)。
4. **音域が狭くて歌える曲が1曲もない** → 「厳しい」曲で埋めず、「見つかりませんでした。キーを下げて裏声を使う曲も試せます」と出す。テストは Task 5。
5. **保存ができない**(プライベートブラウズなどでlocalStorageが例外を出す) → その場では使え、保存されない旨を表示。テストは Task 6。

---

## ファイル構成

| ファイル | 役割 |
|---|---|
| `src/notes.js` | MIDI番号 ⇄ 周波数 ⇄ カラオケ音名 |
| `src/pitch.js` | 音声データから音の高さ(Hz)を出す |
| `src/capture.js` | 安定した音だけを記録し、最低音・最高音を更新する |
| `src/judge.js` | 1曲を、ある人の音域で判定する |
| `src/recommend.js` | 場面と音域から曲を並べる |
| `src/profiles.js` | 人ごとの音域を保存・読み出し |
| `src/songs.js` | 曲リスト(データのみ) |
| `src/app.js`, `src/index.html`, `src/style.css` | 画面 |
| `scripts/build.mjs` | 1つの `dist/index.html` にまとめる |
| `spike/mic.html` | 試作(マイクで音名を出すだけ。捨てる) |
| `test/*.test.js` | テスト |

`package.json` は `{"type":"module","scripts":{"test":"node --test test/","build":"node scripts/build.mjs"}}` だけ。

---

### Task 1: 試作 — artifactの中でマイクが使えるか確かめる

設計書の注意点への答えを先に出す。ここで使えなければ、Task 8 の公開方法を「HTMLファイルを渡す」に切り替える(他のタスクは変わらない)。

**Files:**
- Create: `spike/mic.html`(1ファイル、自己完結。自己相関の簡易版をインラインで持つ)

- [ ] **Step 1:** 「マイク開始」ボタンで `navigator.mediaDevices.getUserMedia({audio:true})` を呼び、`AnalyserNode` で拾った音の周波数(Hz)を画面に大きく出すページを書く。失敗時は `err.name` を画面に出す。
- [ ] **Step 2:** artifactとして公開し、本人にiPhoneで開いて声を出してもらう。
- [ ] **Step 3:** 結果を記録する。「周波数が出た」→ artifact方式で進める。「NotAllowedError など」→ HTMLファイル方式に切り替え、設計書の実装メモを更新する。
- [ ] **Step 4: Commit** `git add spike && git commit -m "spike: mic pitch in artifact"`

---

### Task 2: 音名と音高検出

**Files:**
- Create: `src/notes.js`, `src/pitch.js`
- Test: `test/notes.test.js`, `test/pitch.test.js`

**Interfaces:**
- Produces:
  - `freqToMidi(hz: number): number`(小数のまま。丸めは呼び出し側)
  - `midiToFreq(midi: number): number`
  - `midiToName(midi: number): string`(カラオケ表記)
  - `NOTE_CHOICES: {midi:number, name:string}[]`(MIDI 36〜84、手入力の選択肢)
  - `detectPitch(buf: Float32Array, sampleRate: number): number | null`

音名のきまり(A4 = 440Hz = MIDI 69)。境界を表で固定する:

| MIDI | 表記の接頭 |
|---|---|
| 33〜47(A1〜B2) | `low`(43 = `lowG`, 45 = `lowA`, 47 = `lowB`) |
| 48〜59(C3〜B3) | `mid1`(48 = `mid1C`) |
| 60〜68(C4〜G#4) | `mid2`(67 = `mid2G`) |
| 69〜80(A4〜G#5) | `hi`(69 = `hiA`, 72 = `hiC`) |
| 81〜(A5〜) | `hihi`(81 = `hihiA`) |

32以下は `lowlow`。シャープは `#`(例 `mid2F#`)。

- [ ] **Step 1: 失敗するテストを書く**

```js
// test/notes.test.js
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
assert.ok(Math.abs(freqToMidi(440) - 69) < 1e-9);
assert.ok(Math.abs(midiToFreq(60) - 261.6256) < 1e-3);
assert.equal(NOTE_CHOICES[0].midi, 36);
assert.equal(NOTE_CHOICES.at(-1).midi, 84);

// test/pitch.test.js  (sr = 44100, 長さ 2048)
// sine(hz) と、harmonic(hz) = 基音 + 0.8*2倍音 + 0.6*3倍音 を作る関数をテスト内に書く
for (const hz of [98, 196, 330, 523, 880]) {
  const got = detectPitch(sine(hz), 44100);
  assert.ok(Math.abs(freqToMidi(got) - freqToMidi(hz)) < 0.3);   // 30セント以内
  const got2 = detectPitch(harmonic(hz), 44100);
  assert.ok(Math.abs(freqToMidi(got2) - freqToMidi(hz)) < 0.3);  // オクターブ誤りなし
}
assert.equal(detectPitch(new Float32Array(2048), 44100), null);       // 無音
assert.equal(detectPitch(noise(2048, /*seed*/1), 44100), null);       // 白色雑音
```

- [ ] **Step 2:** `npm test` → `detectPitch is not a function` 等で失敗することを確認
- [ ] **Step 3:** `notes.js` を実装。`detectPitch` は RMS < 0.01 なら `null`。正規化自己相関(McLeod のNSDF)で、ピークのうち最大値の0.9倍を超える最初のピークを採用し、放物線補間する。その明瞭度が 0.8 未満なら `null`。探索範囲は 70Hz〜1100Hz。
- [ ] **Step 4:** `npm test` → 全部通る
- [ ] **Step 5: Commit** `feat: note names and pitch detection`

---

### Task 3: 測定の記録(安定した音だけ拾う)

**Files:**
- Create: `src/capture.js`
- Test: `test/capture.test.js`

**Interfaces:**
- Consumes: `freqToMidi`
- Produces: `createCapture({holdMs = 400, toleranceCents = 50} = {})` が返すオブジェクト
  - `push(hz: number | null, tMs: number): void`
  - `lowest(): number | null`、`highest(): number | null`(整数MIDI、四捨五入)
  - `current(): number | null`(いま鳴っている安定音、画面表示用)
  - `reset(): void`

- [ ] **Step 1: 失敗するテストを書く**

```js
const c = createCapture();
// 10msごとに push する helper feed(c, hz, fromMs, toMs) をテスト内に書く
feed(c, 220, 0, 300);            // 300ms だけ → まだ記録しない
assert.equal(c.highest(), null);
feed(c, 220, 300, 500);          // 合計500ms → 記録 (A3 = 57)
assert.equal(c.highest(), 57);
feed(c, 880, 500, 550);          // 50ms の飛び(雑音) → 記録しない
assert.equal(c.highest(), 57);
feed(c, 392, 550, 1000);         // G4 = 67 を 450ms
assert.equal(c.highest(), 67);
assert.equal(c.lowest(), 57);
feed(c, null, 1000, 1100);       // 無音が入ると継続はリセット
feed(c, 400, 1100, 1300);        // 200ms では記録しない
assert.equal(c.highest(), 67);
c.reset();
assert.equal(c.lowest(), null);
```

- [ ] **Step 2:** 失敗を確認 → **Step 3:** 実装(直近の安定区間の開始時刻と基準音を持ち、±50セント外か `null` で区切る) → **Step 4:** 通ることを確認
- [ ] **Step 5: Commit** `feat: stable-note capture for range measurement`

---

### Task 4: 1曲の判定

**Files:**
- Create: `src/judge.js`
- Test: `test/judge.test.js`

**Interfaces:**
- Consumes: なし(MIDI番号だけ扱う)
- Produces:
  - 型 `Range = {low:number, high:number, falsettoHigh:number|null}`(MIDI整数。`falsettoHigh` が `null` なら `high` と同じ扱い)
  - 型 `Song = {id:string, title:string, artist:string, low:number, high:number, falsettoHigh:number|null, gens:string[], hype:1|2|3, scenes:('work'|'friends'|'family')[], source:string}`
    - `high` は曲の地声の最高音、`falsettoHigh` は曲の裏声の最高音(なければ `null`)
  - `judgeSong(range: Range, song: Song): {status:'original'|'shift'|'hard', key:number, octave:-12|0|12}`

判定のきまり: 曲を `octave + key` 半音ずらしたとき、
`song.low + s >= range.low` かつ `song.high + s <= range.high` かつ
(`song.falsettoHigh` があれば)`song.falsettoHigh + s <= (range.falsettoHigh ?? range.high)`。
`octave` は 0 → -12 → +12 の順に試し、その中で `|key|` が小さい方(同じなら負のキー)を選ぶ。`key` は -7〜+7。
`octave = 0` かつ `key = 0` → `original`、それ以外で成立 → `shift`、どれも不成立 → `hard`(key 0, octave 0)。

- [ ] **Step 1: 失敗するテストを書く**

```js
const me = {low: 45, high: 67, falsettoHigh: 74};   // lowA〜mid2G、裏声 hiD
const s = (low, high, f=null) => ({id:'x',title:'',artist:'',low,high,falsettoHigh:f,gens:[],hype:2,scenes:[],source:''});
assert.deepEqual(judgeSong(me, s(48, 65)),     {status:'original', key:0, octave:0});
assert.deepEqual(judgeSong(me, s(48, 69)),     {status:'shift', key:-2, octave:0});
assert.deepEqual(judgeSong(me, s(55, 76)),     {status:'shift', key:2, octave:-12});  // 女性曲を1オクターブ下・キー+2で
assert.deepEqual(judgeSong(me, s(48, 65, 74)), {status:'original', key:0, octave:0}); // サビ裏声OK
assert.deepEqual(judgeSong(me, s(48, 65, 77)), {status:'shift', key:-3, octave:0});
assert.deepEqual(judgeSong(me, s(40, 72)),     {status:'hard', key:0, octave:0});     // 幅が広すぎ
assert.deepEqual(judgeSong({low:45, high:67, falsettoHigh:null}, s(48, 65, 70)),
                 {status:'shift', key:-3, octave:0});                                  // 裏声未測定は地声で判定
```

- [ ] **Step 2〜4:** 失敗確認 → 実装 → 通る
- [ ] **Step 5: Commit** `feat: per-song range judgement with key and octave`

---

### Task 5: おすすめの並べ方

**Files:**
- Create: `src/recommend.js`
- Test: `test/recommend.test.js`

**Interfaces:**
- Consumes: `judgeSong`, `Range`, `Song`
- Produces: `recommend(range: Range, songs: Song[], scene: 'work'|'friends'|'family'): {song:Song, verdict:ReturnType<judgeSong>}[]`
  - `hard` は必ず除く。空配列もありうる(画面側で「見つかりませんでした」)。
  - 並び順は点数の高い順。点数の重みは実装者が決めてよいが、次のテストを満たすこと。

- [ ] **Step 1: 失敗するテストを書く**

```js
// me は Task 4 と同じ
const a = song({id:'a', low:48, high:65, hype:3, scenes:['work'],    gens:['20s','40s','60s']});
const b = song({id:'b', low:48, high:65, hype:3, scenes:['friends'], gens:['20s','40s','60s']});
const c = song({id:'c', low:48, high:69, hype:3, scenes:['work'],    gens:['20s','40s','60s']}); // shift
const d = song({id:'d', low:40, high:80, hype:3, scenes:['work'],    gens:['20s','40s','60s']}); // hard
const e = song({id:'e', low:48, high:65, hype:1, scenes:['work'],    gens:['20s','40s','60s']});
const f = song({id:'f', low:48, high:65, hype:3, scenes:['work'],    gens:['20s']});
const ids = recommend(me, [b,c,d,e,f,a], 'work').map(r => r.song.id);
assert.ok(!ids.includes('d'));                       // 歌えない曲は出さない
assert.equal(ids[0], 'a');                           // 場面一致・原曲キー・盛り上がり3・世代広い
assert.ok(ids.indexOf('a') < ids.indexOf('b'));      // 場面一致が上
assert.ok(ids.indexOf('a') < ids.indexOf('c'));      // 同条件なら原曲キーが上
assert.ok(ids.indexOf('a') < ids.indexOf('e'));      // 盛り上がり度が高い方が上
assert.ok(ids.indexOf('a') < ids.indexOf('f'));      // 通じる世代が広い方が上
assert.deepEqual(recommend({low:60, high:62, falsettoHigh:null}, [a,b,c], 'work'), []);
```

- [ ] **Step 2〜4:** 失敗確認 → 実装 → 通る
- [ ] **Step 5: Commit** `feat: scene-aware recommendation ranking`

---

### Task 6: 人ごとの保存

**Files:**
- Create: `src/profiles.js`
- Test: `test/profiles.test.js`

**Interfaces:**
- Produces: `createProfileStore(storage /* localStorage 互換 or null */)` が返すもの
  - `list(): {name:string, range:Range}[]`
  - `save(name: string, range: Range): void`(同名は上書き)
  - `remove(name: string): void`
  - `persistent: boolean`(保存できない環境なら `false`)
  - `validateRange(range): string | null` もexport(エラー文。手入力用: `low < high` でないと「最低音は最高音より低くしてください」、`falsettoHigh` が `high` 未満なら「裏声の最高音は地声の最高音以上にしてください」)
- 保存キーは `'karaoke-profiles-v1'`。`getItem`/`setItem` の例外はすべて握り、メモリ上で続ける。

- [ ] **Step 1: 失敗するテストを書く**

```js
const mem = new Map(); const ls = {getItem:k=>mem.get(k)??null, setItem:(k,v)=>mem.set(k,v)};
const st = createProfileStore(ls);
st.save('じゅんぺい', {low:45, high:67, falsettoHigh:74});
assert.equal(createProfileStore(ls).list()[0].name, 'じゅんぺい');   // 読み直しても残る
st.save('じゅんぺい', {low:44, high:67, falsettoHigh:null});
assert.equal(st.list().length, 1);
const broken = {getItem(){throw new Error('x')}, setItem(){throw new Error('x')}};
const st2 = createProfileStore(broken);
st2.save('A', {low:45, high:67, falsettoHigh:null});
assert.equal(st2.list().length, 1);
assert.equal(st2.persistent, false);
assert.equal(createProfileStore(null).persistent, false);
assert.equal(validateRange({low:67, high:60, falsettoHigh:null}), '最低音は最高音より低くしてください');
assert.equal(validateRange({low:45, high:67, falsettoHigh:60}), '裏声の最高音は地声の最高音以上にしてください');
assert.equal(validateRange({low:45, high:67, falsettoHigh:null}), null);
```

- [ ] **Step 2〜4:** 失敗確認 → 実装 → 通る
- [ ] **Step 5: Commit** `feat: per-person range profiles with safe storage`

---

### Task 7: 曲リスト(約150曲)

**Files:**
- Create: `src/songs.js`(`export const SONGS = [...]`, `export const SONGS_UPDATED = '2026-12-..'`)
- Test: `test/songs.test.js`

調べ方: Web検索で DAM・JOYSOUND の年間/月間ランキング、世代別の定番曲を集め、音域は公開されている音域データ(曲ごとのページ)で確かめる。**出典の確かめられない曲は入れない**(失敗条件「歌えない曲を自信ありげにすすめる」を避けるため)。

配分の目安: 最近2〜3年の流行り 約50、世代を超える定番 約70、合唱・手拍子で盛り上がる曲 約30。男性曲と女性曲を半々程度。

`gens` の値は `'10s','20s','30s','40s','50s','60s'`(その世代の多くが知っている、の意)。

- [ ] **Step 1: データ検査のテストを書く**

```js
assert.ok(SONGS.length >= 120);
const ids = new Set();
for (const s of SONGS) {
  assert.ok(!ids.has(s.id)); ids.add(s.id);
  assert.ok(s.title && s.artist);
  assert.ok(Number.isInteger(s.low) && Number.isInteger(s.high) && s.low < s.high);
  assert.ok(s.falsettoHigh === null || s.falsettoHigh > s.high);
  assert.ok(s.low >= 36 && s.high <= 84);
  assert.ok([1,2,3].includes(s.hype));
  assert.ok(s.scenes.length > 0 && s.scenes.every(x => ['work','friends','family'].includes(x)));
  assert.ok(s.gens.length > 0);
  assert.match(s.source, /^https?:\/\//);
}
```

- [ ] **Step 2:** 失敗を確認(ファイルなし)
- [ ] **Step 3:** 調査してデータを書く。進み具合が見えるよう、50曲ごとにコミットしてよい。
- [ ] **Step 4:** `npm test` → 通る。さらに無作為に10曲選び、出典ページの値と一致するか目で確かめる。
- [ ] **Step 5: Commit** `data: curated karaoke song list with sourced ranges`

---

### Task 8: 画面とまとめ・公開

**Files:**
- Create: `src/index.html`, `src/style.css`, `src/app.js`, `scripts/build.mjs`

**Interfaces:**
- Consumes: Task 2〜7 のすべて
- `build.mjs`: `src/index.html` の `<link rel="stylesheet" href="style.css">` と `<script type="module" src="app.js">` を、中身を埋め込んだ1つの `<style>` と `<script type="module">` に置き換え、`dist/index.html` に書く。import は依存順に連結し、`import`/`export` 文を取り除いて1つのスクリプトにする。

画面(3つ。下のタブで切替):

```
[ おすすめ ]                     [ 測る ]                    [ メンバー ]
 誰が歌う? (じゅんぺい▼)          名前 [______]               じゅんぺい lowA〜mid2G 裏hiD  [削除]
 場面 (職場)(友だち)(家族)         ①低い声  ②高い声  ③裏声     ゆか       ...
 ┌────────────────┐              いま: mid2E (大きく)         [+ 手入力で追加]
 │ 曲名 / 歌手      │              記録: lowA 〜 mid2G
 │ キー −2 で OK    │              [保存]
 └────────────────┘
 (2〜3枚) [ほかの候補]
```

- [ ] **Step 1:** 画面を作る。判定の表示文言は `original` →「原曲キーでOK」、`shift` →「キー −2 でOK」(オクターブ下なら「1オクターブ下・キー +2 でOK」)。おすすめ0件は「見つかりませんでした。キーを下げて裏声を使う曲も試せます」。マイク失敗時は「マイクが使えませんでした。手入力で登録できます」と手入力画面へ。`persistent === false` なら「この画面を閉じると記録は消えます」を表示。
- [ ] **Step 2:** `npm test && npm run build` → テストが通り、`dist/index.html` ができる。
- [ ] **Step 3:** Playwright(artifact-emulator スキル)でiPhone幅(390×844)のスクリーンショットを撮り、3画面が崩れていないこと、コンソールエラーがないことを確かめる。マイクは偽の入力デバイス(`--use-fake-device-for-media-stream`)で測る画面が動くことまで確かめる。
- [ ] **Step 4:** Task 1 の結果に従い、artifactとして公開する(またはHTMLファイルを渡す)。本人に実機で確かめてもらう。
- [ ] **Step 5: Commit** `feat: karaoke recommender UI and single-file build`

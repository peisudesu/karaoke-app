# カラオケ選曲

自分(と一緒に行った人)の音域をiPhoneのマイクで測り、流行りの曲や盛り上がる定番曲から、歌える曲をキー設定つきでおすすめするWebアプリです。

- 開く: https://peisudesu.github.io/karaoke-app/
- 曲の音域データ: [KeyTube](https://keytube.net/)
- 開発: `npm test`(テスト)、`npm run build`(`dist/index.html` を作る)
- 曲リストの更新: `data-work/raw.tsv` と `data-work/meta.txt` を編集して `node data-work/make-songs.mjs`

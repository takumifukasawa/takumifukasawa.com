---
name: sketch-publish
description: 制作中の sketch（lab/wip*）を公開する。本名への改名 → poster / 動画 → 検査 → main で pnpm lab:add → develop に戻す → 本番で確かめる → making の下書き、までを順に進める。発火例 - "この作品を公開したい", "<slug> を出して", "lab:add して", "wip を公開", "sketch を公開"。
---

# sketch-publish — wip を本名で公開する

正は `docs/spec/publish-pipeline.md`（定常フロー・撮影の約束・`lab:add`）と決定 0007（slug）・0009（ブランチ）。ここは順番と止まりどころ。

## 先に人間に決めてもらうこと

- **本名の slug**。`lab:add` を通した瞬間に URL として恒久化する（決定 0007）。候補は出してよいが決めるのは人間。
- **poster か動画か**。poster は撮影モード（`?capture` → `s` で PNG。`lab-preview` で開く）を人間が撮る。動画は `?capture&clean` を OBS などで録る（canvas 以外の作品は撮り方が作品ごとに違う。計画ファイルの「撮影」を見る）。ファイルのパスをもらう。
- タイトル（`--title`。省略すると `pnpm new` のときの値）。

## 手順

1. **計画の受け入れ条件を確かめる**: `docs/plans/active/<wip-slug>.md` の未チェックを人間に見せ、残したまま出してよいか聞く。
2. **改名する**（`develop` で）。`publish-pipeline.md` の「スラグは `wip`、出すときに本名を付ける」の手順のとおり。`sed` で `wip` を置き換える前に `grep -n wip` で置き換える箇所を確かめる（`wip-2` のように別の作品を指す `wip` が混ざりうる）。終わったら `pnpm lab:build <slug>`。
3. **develop に出す**: `site-push` の 1〜5（`harness check --full` を通し、push-gate を通して push）。
4. **main で `lab:add` する**:
   - `site-push` の 6 で `develop` を `main` に ff マージして `git checkout main`（**main に居たまま**にする。`lab:add` は main 以外では止まる）。
   - まず `pnpm lab:add <slug> --poster <png>`（または `--video <mp4>`）`--dry-run` を見せる。
   - 本番は **`--no-push` を付けて**回す（`lab:add` の中の push は push-gate の hook を通らないので、レビューを経ずに push されてしまう）。
   - 生成された `src/content/lab/<slug>.md`・`media/manifest.json`・`public/lab/<slug>/` を確かめ、`site-push` の 4〜5 と同じくレビュー → `--stamp` → `git push origin main`。
5. **develop を main に揃える**（`lab:add` のコミットは main にしか無い。忘れると次の ff マージが通らない）:
   ```bash
   git checkout -q develop && git merge --ff-only -q main
   ```
   ```bash
   git push origin develop
   ```
6. **本番で確かめる**: ビルドの後に `https://takumifukasawa.com/lab/<slug>/`（200、`<title>`・OGP が md のとおり）、トップと `/sitemap.xml` に `<slug>` が出ていること。実ブラウザ・実機での見た目は人間に頼む（WebGPU の作品は、ソフトウェア WebGL のブラウザと実 GPU のブラウザの 2 つで開いてもらう）。
7. **片付ける**: 計画を `docs/plans/completed/` へ `git mv` し、最後に公開日と URL を追記する。`docs/handoff.md` の該当項目を更新する。コミットと push は `site-push`。
8. **making**: やり取りを残すなら `making-extract` を続けて回す。

## 止まりどころ

- `lab:add` が `wip*` を拒否した → 2 の改名がまだ。
- `lab:add` が main 以外だと止まった → 4 のチェックアウトがまだ。
- R2 への put が失敗した → `.env` の R2 の鍵（`docs/setup.md`）。`lab:add` は同じ引数で回し直してよい（既にあるキーは飛ばす）。

# 0011: 文章は Obsidian の vault で書き、private の中継リポジトリ経由でビルド時に取り込む

- 日付: 2026-11-28
- 状態: 採用
- 関連: `../plans/active/diary-pipeline.md`（決定ログ・タスク・受け入れ条件の正）, `../plans/active/blog-migration.md`, `../spec/content-model.md`（`blog` / `diary`）, `../references/cloudflare-deploy-hooks.md`

## 背景

日記（daily）を載せたい。日記は private の vault（`obsidian-personal`）にあり、私的な日と混ざっている。
このリポジトリは public なので、日記の本文をコミットすると、後から非公開にしても履歴に残り続ける。
ブログ（はてなから移した 42 本）をリポジトリに置いたままだと、文章を書く場所が vault とリポジトリの 2 か所に分かれる。

## 採用案

- 日記・ブログ（今後は作品の作り方の文章も）は vault で書く。出すものにだけ `publish: true`（チェックボックスのプロパティ）を付ける。
  付け忘れは出ない側に倒れる。
- vault の GitHub Actions（1 時間おき + 手動）が、このリポジトリの `scripts/diary/sync.ts` で `publish: true` のものと参照画像だけを
  private の中継リポジトリ `site-contents-internal` に写す（画像のメタデータは写すときに消す）。変わったときだけ Deploy Hook でサイトを作り直す。
- サイトのビルドは中継リポジトリを読み取り専用のデプロイキーで取り、`.content/`（gitignore）に入れてから Astro に渡す。
  CI で取れなければビルドを止める（日記やブログが抜けたまま公開しない）。
- 日記は検索・クローラーに載せない（noindex、X-Robots-Tag、robots.txt で AI クローラーとアーカイブを断る、サイトマップに入れない）。
- `src/content/lab/*.md`（作品のページ情報）はこのリポジトリに残す。道具が作るデータで、作品のコードと一緒に動くため。

## 落選案と落選理由

- このリポジトリを private にする: 作品のコードを公開しておきたい。
- 公開する日記だけこのリポジトリに入れる: `false` に戻しても public の履歴に残る。
- Cloudflare のビルドが vault を直接読む: vault 全体（出さない日記・他のノート）がビルド環境に渡る。
- 手元の Mac でビルドして公開する: スマホで書いたものが自動で出ない。Workers Builds の自動ビルドと食い違う。
- vault の Actions がサイトをビルドして公開する: 公開の経路が 2 本になり、作品の push で日記の無いサイトに上書きされる。
- 中継を R2 の非公開バケットにする: 手間は同じで履歴が残らない。「跡を残さない」利点は vault の履歴に全部あるので実質無い。
- 鍵を fine-grained token にする: 期限が来るとビルドが止まり、作品の公開まで止まる。デプロイキーは期限が無く 1 リポジトリだけに効く。
- 画像のメタデータを Astro に任せる: Astro は元の画像を `dist/_astro/` にそのまま出す（`learnings.md` 2026-11-28）。

## 影響・やり直す条件

- サイトのビルドが vault 側の仕組みに依存する。中継リポジトリ・デプロイキー・Deploy Hook のどれかが壊れると、ビルドが止まる（本番は前の版のまま）。
- vault の Actions はこのリポジトリの `main` のスクリプトを使う。同期の出力を変える変更は、**先に `main` に出してから** vault の同期を回す。
- 中継リポジトリの中身はサイトで公開しているものと同じ。読み取り用の鍵が漏れても新たに出るものは無い。

# 文章の運用（日記・ブログ・作品の作り方の記事）

人間向けの手順書。文章はすべて Obsidian の vault で書き、このリポジトリには入れない（決定 0011）。
仕組みの正は `plans/active/diary-pipeline.md`（日記・ブログ）と `plans/active/lab-notes.md`（作品の作り方の記事）。

## どこに書くか

| 種類 | vault の置き場所 | frontmatter | サイトの URL |
|---|---|---|---|
| 日記 | `01_daily/YYYYMM/YYYYMMDD.md` | `publish` | `/diary/YYYYMMDD/`（検索に出さない） |
| ブログ | `11_blog/<id>/<id>.md`（画像は同じフォルダ） | `title`・`date`・`tags`・`description`・`publish` | `/blog/<id>/` |
| 作品の作り方（making） | `12_making/<slug>/<slug>.md`（slug は作品と同じ。画像は同じフォルダ） | `publish` だけ（タイトル・日付・タグ・poster は作品から） | `/blog/<slug>/` |

## 公開する

1. 公開したいノートの `publish` を `true` にする（Obsidian のチェックボックス）。`true` 以外（無い・`false`・打ち間違い）は出ない。
2. vault が GitHub に push されるのを待つ（Obsidian Git の自動バックアップ）。
3. Cloudflare の Worker `vault-sync-cron` が**毎時 17 分**に vault の Actions「publish site contents」を起こし、変わったときだけサイトを作り直す（1〜2 分）。
   Actions 自身の `schedule`（毎時 17 分）は GitHub に大半を落とされていた（2026-12-05 は 1 日 2〜3 回しか走らず、00:00 に公開した日記が 05:33 に出た）。そのため 2026-12-06 から Cloudflare の Cron Trigger で起こす（`workers/vault-sync-cron/`）。Actions 自身の `schedule` は予備として残す。
   17 分なのは、GitHub Actions の定時実行が毎時 0 分のような区切りでは混んで遅れたり飛ばされたりしやすいため、半端な分にした（と思われる。2026-11-28 に書いたときの理由は残っていない）。Worker も同じ分にそろえた。17 に意味は無い。

出ると Slack に、公開・更新・非公開にしたページの一覧（vault の Actions から。20 件を超えたら件数だけ）と、ビルドの成功・失敗（Cloudflare から）が届く（2026-12-05）。

公開まで最大 1 時間ちょっと（`vault-sync-cron` が動いていれば）。**急ぐとき**は、vault のリポジトリの Actions →「publish site contents」→ Run workflow
（または `gh workflow run "publish site contents" -R takumifukasawa/obsidian-personal`）。vault が push 済みであること。

## 非公開に戻す

- `publish` を `false` にする（またはプロパティを消す）。次の同期で、中継リポジトリからもサイトからも消える。
- ノートを消しても同じく消える。
- **一度出したものは跡が残りうる**: 中継リポジトリ（private）の git 履歴、検索エンジンのキャッシュ（ブログ・making は検索に出る。急いで消すなら Search Console の削除リクエスト）。
  日記は最初から noindex・AI クローラーとアーカイブを断っているので、検索には残りにくい。

## 書き方の注意（同期が変換するもの・止まるもの）

- `![[別のノート]]`（ノートの埋め込み）は**同期ごと止まる**（1 本のエラーで全部止まる。本番は前の版のまま）。中身を貼るか、文字のリンクにする。
- `[[リンク]]` はリンクではなく文字になる（vault の他のノートは公開されないため）。
- `%% コメント %%` は消える（公開されない）。
- `%%more%%` だけは消えずに残り、一覧（日記）と description（リンクのプレビュー）に使う冒頭の抜き出しがそこで止まる（末尾に `…`）。ネタバレを伏せたい日・記事に置く。ページ本体には何も出ない。先頭に置くと、日記の一覧は日付だけになる。1 行に単独で置くと、ページ上ではそこで段落が分かれる（文の途中に `観た。%%more%%キングギドラ…` と書けば段落は分かれない）。
  ページ本体のネタバレは隠さない（折りたたむ仕組みは作っていない。2026-12-01、該当が 1 行だけだったので見送り。何度か要る日が出たら、callout `> [!spoiler]-` を `<details>` にする案から考える）。
- 画像は `![[画像.png]]` でよい。写すときに位置情報・カメラ情報などのメタデータを消す。
- callout（`> [!info]` など）は引用になる。making の `> [!me]` / `> [!claude]` だけは吹き出しになる。
- 日記は先頭の `# YYYYMMDD` が消え、見出しは 2 段下がる。

## 作品の作り方（making）を書くとき

- **作品を先に公開する**（`pnpm lab:add`）。作品が無い slug の making を `publish: true` にすると、サイトのビルドが止まり、サイト全体のデプロイが止まる。
- やり取りは 1 発言ずつ callout で書く。

  ```markdown
  > [!me]
  > 自分の発言

  > [!claude]
  > Claude の返答（原文から抜粋）
  ```

- 選び方（計画の決定ログ）: 作品そのものに関わるやり取りだけ。自分の発言は内容を変えずに です・ます調、Claude は原文の抜粋（要約しない）、見出し・ラベルなど後付けは足さない。
- 素材はそのセッションのログ（`cleanupPeriodDays` を 3650 にしたので残る。`learnings.md` 2026-11-29）。公開するときに拾っておく。
- 1 作品に 0 本でもよい。

## 公開前に手元で見る

- `.env` に `OBSIDIAN_VAULT`（vault の場所）と `PUBLIC_MEDIA_BASE_URL` を書いておく（`.env.example`）。
- `pnpm dev` → http://localhost:4321 。出るのは `publish: true` のものだけ。
- making は `LAB_NOTES_DRAFTS=1 pnpm dev` で下書き（`publish: false`）も見られる。日記とブログの下書きは手元でも出ない。

## 出ないとき

- vault の Actions が赤い → ログの最後の行が原因（どのノートの何が悪いか書いてある）。
- Actions は通ったのに出ない → Cloudflare の Workers Builds のビルドログ。止まっていても本番は前の版のまま。

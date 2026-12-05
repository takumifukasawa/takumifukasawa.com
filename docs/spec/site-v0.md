# site v0 — 最初に公開するもの

- 状態: 合意済（2026-10-08）
- 関連: `../decisions/0001-overall-architecture.md`, `content-model.md`, `publish-pipeline.md`

## 目的

**sketch を止めないための最小のハブを公開する。** v0 の成功条件はサイトの完成度ではなく、
「この後 2 年、1 件公開するのに迷いと手戻りが無い」状態になっていること。

## フェーズ（順序が重要）

サイトのページより **`lab/` と公開フローを先に立てる**。ページが無くても sketch は X に投稿できるが、
sketch が無いサイトには載せるものが無い。順序を逆にすると「サイトを作り込む」ほうに時間が流れる。

| Phase | 範囲 | 完了の条件 |
|---|---|---|
| **P0** | `lab/` の雛形 + `pnpm new` / `pnpm lab:add` + R2 + `media.takumifukasawa.com` + Pages | sketch 001 が `takumifukasawa.com/lab/flow-field/` で動き、poster/mp4 が R2 から配信され、X に投稿できる |
| **P1** | サイト v0（この doc の範囲）。**2 ページだけ** | sketch 1〜10 件程度が載ったサイトが `takumifukasawa.com` で公開されている |
| **P1.5** | 記事まわりの残り（Shiki + KaTeX + RSS）。記事の置き場は `/blog/` に決まった（2026-11-27 ブログ、2026-11-29 作品の作り方の記事 `labNotes`。`content-model.md`） | **数式やコードの多い記事を書きたくなった時に作る** |
| **P2** | `/lab/` 索引の分離 / 日付密度グリッド / サイト内 embed（iframe のクリックロード）/ Works ページ / tag 一覧 / 動的 OGP | （別 spec） |
| **P3** | 英語対応 / AI による metadata 生成 / X 連携の自動化 | （別 spec） |

P0 は**サイトのページを `/` の 1 枚だけに留める**（残りは `lab/` と公開フローとデプロイ）。P0 の最中に sketch を 5〜10 件積んでから P1 に入る
（schema は実データ 5 件を通すまで必ず間違っているので、架空の 1 件で設計を固めない）。

**2026-10-11 に「P0 ではページを 1 枚も作らない」を緩めた。** 理由は 2 つ。ドメインが 404 を返す状態が
続くこと自体が落ち着かないのと、sketch を出すなら**同時に一覧が無いと出した意味が薄い**（X に動画を上げても
戻り先が無い）。緩めたのは枚数だけで、**作り込まない原則は変えていない**: `/` は暫定で、フォント・配色・
レイアウトは P1（1-1）で sketch 5〜10 件を見てから決める。落選案: 404 のまま P1 まで待つ（sketch を出した
瞬間に一覧が要るので、結局このタイミングで作ることになる）、静的な「準備中」HTML を `public/` に置く
（content collection に繋がらないので、sketch を出したときに作り直しになる）。

## P1 の範囲（作るページ）

| URL | 内容 |
|---|---|
| `/` | **全 sketch のグリッド。これが索引も詳細も兼ねる。** 年別セクション（`/#2026`）。カードは正方形固定 + `object-fit: cover`（縦横混在でも崩れない）。カードに出すのは `title` / `date` / `tags`。**クリックで実物を開く**（タブは行き先で決める。下記）。**P0 で暫定版を置いた**（`src/pages/index.astro`。グリッド・正方形カード・`draft` 除外・日付降順まで。年別セクションと下のフォールバック表は P1） |
| `/about/` | **事実だけ**（2026-10-15 に合意。自己紹介文は書かない）: 名前（日本語 / 英語）・所属（面白法人カヤック。会社のプロフィールへリンク）・職種（Frontend Engineer / Game Developer）・扱う技術（webgl / shader / unity / unreal engine）。受賞歴・展示・登壇は**いったん載せない**（枠はあり、配列に 1 行足せば節ごと出る。`src/pages/about.astro`）。PaleGL へのリンクは未定。Links はサイト共通のヘッダー（`src/layouts/Base.astro`）にあり、About もそこから入る。**メールは置かない**。note は後で足す予定 |
| `/404` | |

### カードのクリック先はフォールバックで決まる

詳細ページを作らない。全部「**原寸を開く**」という同じ挙動にするので、JS が要らない。

**どのタブで開くかは行き先から導出する**（2026-10-15 に「全部別タブ」から変更）: このサイトの作品（`/lab/<slug>/`）は**同じタブ**（作品ページに `_shell.js` の戻る導線があり、スマホでタブが増え続けない）。サイトの外に出るもの（`externalUrl`、動画・画像そのもの）は**別タブ**（行った先に戻る手段が無い）。作品ごとの欄は持たない。例外が要る作品が実際に出たら、そのとき frontmatter に足す。

| 条件 | 行き先 |
|---|---|
| `public/lab/<slug>/index.html` がある | `takumifukasawa.com/lab/<slug>/`（実物が動く。同じタブで開く。戻る導線は `_shell.js`） |
| 無く `externalUrl` がある | その URL（独立 repo の作品。決定 0003） |
| 上のどちらも無く `video` がある | `media.takumifukasawa.com/.../clip.mp4`（ブラウザのプレイヤー） |
| いずれも無い | `media.takumifukasawa.com/.../poster.webp` |

人に特定の作品を見せるリンクも `takumifukasawa.com/lab/...` になるので、**OGP は作品の `index.html` 雛形**に入れておく（自動で付く）。
サイト側の OGP は `/` と `/about/` だけで足りる（X には動画を直接アップロードする方針なので、サイトの URL を貼らない）。

### Cloudflare Workers の設定値（P0 で入れる）

**Pages ではなく Workers Static Assets を使う。** 2026-10-11 の時点で Cloudflare のダッシュボードに Pages の
新規作成の入口が無く、決定 0001 が逃げ道として用意していた「同じ `dist/` を Workers Static Assets へ移す」が
そのまま発動した。配信するものは変わらない（`astro build` の `dist/`）。

配信側の設定の正本は **リポジトリの `wrangler.jsonc`**（assets のディレクトリ・末尾スラッシュ・404 の扱い）。
ダッシュボードに入れるのは、リポジトリに書けないものだけ。

| 項目 | 値 |
|---|---|
| Project name | `takumifukasawa-com`（`wrangler.jsonc` の `name` と一致。**後から変えられない**） |
| Build command | `pnpm build` |
| Deploy command | `npx wrangler deploy` |
| Preview command | `npx wrangler versions upload`（`npx wrangler preview` は wrangler 4 に無い） |
| プレビューのビルド | **off**（2026-12-05、人間。`develop` のプレビュー URL は使っていない。`main` に出すたびにビルドと Slack の通知が 2 回ずつになっていた）。2026-12-05 の時点で、ダッシュボードは Settings → Builds が「Production」「Previews Base」の 2 つのタブに分かれた形（Worker Previews）になっており、「Previews Base」の「Builds for Preview branches」がオフ。上の Preview command は「Previews Base」側で `npx wrangler preview` になっている |
| Protect with Cloudflare Access | off（公開サイト） |
| Production branch | `main` |
| 環境変数 | `NODE_VERSION=24.21.0` / `PUBLIC_MEDIA_BASE_URL=https://media.takumifukasawa.com` |
| Custom domain | `takumifukasawa.com`（apex のみ。ダッシュボードで割り当てる。DNS レコードは Cloudflare が自動で作る） |
| Build watch paths（2026-11-29） | Include `*` / Exclude `docs/*, .harness/*, .claude/*, .agents/*, .codex/*, .githooks/*, .vscode/*, AGENTS.md, CLAUDE.md, lab-archives/*, workers/*`（`workers/*` は 2026-12-06。手で deploy する別の Worker なので） |

**Build watch paths の Exclude を変えたら、`scripts/lib/push-summary.ts` の `IGNORED` も同じにする**（push の通知が同じ一覧で docs だけのコミットを外している）。
**Build watch paths は「効かないものを外す」形にする**（2026-11-29）。docs やハーネスだけの push でビルドを回さないため。
落選案: ビルドに効くパスだけを Include に並べる（ディレクトリを足したときに入れ忘れると、出したつもりで出ない。外す形なら忘れても無駄なビルドが 1 回増えるだけ）。
Exclude に足してよいのは、`pnpm build`（`scripts/diary/fetch.ts`・`astro build`・`scripts/check-dist-images.ts`）が読まないパスだけ。
**ビルドが読むパスを Exclude のディレクトリに置いたら、ここと Cloudflare の設定を直す。**
Cloudflare の資料（https://developers.cloudflare.com/workers/ci-cd/builds/build-watch-paths/ 、2026-11-29 に読んだ）では、変更ファイル 0 件・3000 件以上・20 コミット以上の push は絞らずにビルドする。
PR / プレビューのビルドと Deploy Hook に効くかは資料に書かれていない。
**確かめた結果（2026-11-29）**: `docs/spec/site-v0.md` だけを変えたコミットを `develop` と `main` に push すると、`main` はビルドされず、`develop` はビルドされた。
`docs/*` は下の階層まで効く。`develop` のプレビュービルドには効かなかった（毎回走っていた。2026-12-05 に本番以外のブランチのビルドを止めた）。Deploy Hook は未確認。

**ビルドの結果を Slack に流す**（2026-12-05、人間）。Cloudflare の公式の仕組み（Workers Builds の Event Subscriptions → Queue → Worker）で、コードはこのリポジトリに無い。
雛形 `cloudflare/templates` の `workers-builds-notifications-template`（2026-11-18 の版）を、名前を変えて `workers_dev: false`・静的ページ無しにしてそのままデプロイした。

| もの | 名前・中身 |
|---|---|
| Queue | `builds-event-subscriptions`（無料プランの枠: 1 日 10,000 回。1 ビルドで 10 回前後） |
| Event Subscription | `takumifukasawa-com-builds`: ソース `workersBuilds.worker`・Worker `takumifukasawa-com`・イベント `build.succeeded,build.failed,build.canceled` |
| 通知の Worker | `build-notify`（Queue を読み、Slack に投稿する。開始のイベントは投稿しない）。secret `SLACK_WEBHOOK_URL` = 自分の Slack アプリの Incoming Webhook。`CLOUDFLARE_API_TOKEN` は入れていない（入れると成功時に workers.dev の URL、失敗時にエラーログが付く） |

| vault の同期の起こし役 | `vault-sync-cron`（`workers/vault-sync-cron/`。毎時 17 分に vault の「publish site contents」を workflow_dispatch で起こす。2026-12-06。理由は `docs/writing.md`）。secret `GITHUB_TOKEN` = fine-grained token（vault のリポジトリだけ・Actions: Read and write。名前 `vault-sync-cron`。期限なし（2026-12-06、人間）。漏れたら GitHub で revoke して作り直す）、`SLACK_WEBHOOK_URL` = 起こすのに失敗したときの投稿先（任意）。deploy は手で `npx wrangler deploy -c workers/vault-sync-cron/wrangler.jsonc` |

- 本番以外のブランチはビルドしない設定なので、通知は `main` のビルド（push と Deploy Hook）の分だけ。
- `main` への push では、GitHub Actions（`.github/workflows/notify-push.yml`・`scripts/notify/push-summary.ts`）が「何が変わったか」を同じチャンネルに流す: 追加・更新したページの URL（作品と、1 つのファイルで作るページ: トップ・about・privacy・ブログ一覧・日記一覧。記事・日記の型や `Base.astro` のように多くのページに効くファイルは URL を並べず、「多くのページ（共通の部分）」の 1 行だけ）と、コミットごとに 1 行（本文の `ja:` の行。無ければ件名。`docs/coding.md`）。docs・ハーネスだけのコミットは出さない（Build watch paths の Exclude と同じ一覧を持つ。**片方を変えたらもう片方も**）。secret はこのリポジトリの `SLACK_WEBHOOK_URL`。
- 日記・ブログ・making の同期では、vault の Actions が別に「公開・更新・非公開にしたページの一覧」を同じチャンネルに流す（`scripts/diary/changes.ts`。vault の secret `SLACK_WEBHOOK_URL`）。中身の変更だけを並べるので、デザインやコードの変更（`main` への push）は一覧にならない。
- 止めるとき: `wrangler queues subscription` で Subscription を消すか無効にする（Worker と Queue は残してよい）。
- Webhook の URL を入れ直すときは、ダッシュボードの `build-notify` → Settings → Variables and Secrets で。`!` 付きで `wrangler secret put` を実行すると、入力を待たずに空の値が入る（2026-12-05 に踏んだ）。

カスタムドメインを `wrangler.jsonc` の `routes` に書かないのは、CI の Workers Builds トークンに zone の
編集権が無く、deploy が落ちるため（理由は `wrangler.jsonc` のコメントにも書いてある）。

### 計測 — Google Analytics 4（2026-10-11 に Cloudflare Web Analytics から変更）

測定 ID `G-L3EDWSFJ82`。**秘密ではない**（HTML に出る）ので repo に直接書く。

入れる場所が 2 つあるのは、**性質の違う HTML が 2 種類ある**ため。

| | 実体 | 入れ方 |
|---|---|---|
| `/` | Astro が生成 | `src/pages/index.astro` の `<head>` に gtag スニペット |
| `/lab/<slug>/` | 作品のビルド成果物（コミット済み。再ビルドしないと変わらない） | **`public/_shell.js` から読み込む**（決定 0004 の追記） |

作品側を `_shell.js` に載せるのは、**再ビルド無しで全作品に行き渡る**から。発火条件（`?clean` でも計測する等）は
決定 0004 の表が正。**測定 ID は 2 か所に書いてある**ので、変えるときは両方直す（互いにコメントで参照している）。

Cloudflare Web Analytics から変えた理由は、見たい数字（流入元・リアルタイム・イベント）が GA の方が揃っていること。
**代わりに払うもの**: GA は Cookie を使うので、EU からのアクセスを気にするなら同意バナーが要る側に倒れる。
`googletagmanager.com` への third-party リクエストも作品ページごとに 1 本増える。落選案: Cloudflare Web Analytics の
まま（Cookie なし・1 行で軽いが、流入元の粒度が粗い）、両方入れる（いつでも足せるので、必要になってからでよい）。

**確認済み（2026-10-11）**: 本番の `リアルタイム` にアクティブユーザー 1 が出た。ヒットは届いている。
なお開発機の Chrome は計測ブロッカーが入っていて `collect` が飛ばない（**自分の手元の数字は当てにならない**。
確認はブロッカーの無いブラウザか実機で行う）。計測ブロッカーを入れている閲覧者に届かないのは GA 共通の性質。

### プレビュー URL（実機確認に使う）

PR を出すと Workers Builds が **2 種類**の URL を払い出す（PR にコメントで貼られる）。どちらも
`X-Robots-Tag: noindex` が付くので、検索エンジンには拾われない。

| | 形 | 性質 |
|---|---|---|
| Branch Preview | `<branch>-takumifukasawa-com.<subdomain>.workers.dev` | **ブランチ名で安定。push するたび中身が入れ替わる** |
| Commit Preview | `<hash>-takumifukasawa-com.<subdomain>.workers.dev` | コミットごとに固有。その時点の中身が残る |

**スマホでの確認は Branch Preview を使う。** URL が変わらないので、一度開いておけば push するたびに
リロードするだけで済む（mkcert と `--https` を使う `pnpm dev:lab --https` の代わりに、LAN の外からでも見られる）。

本番の `takumifukasawa-com.<subdomain>.workers.dev` は `wrangler.jsonc` の `"workers_dev": false` で塞いである
（`takumifukasawa.com` と同じ中身を返す 2 つ目の URL を作らないため）。プレビューが道連れにならないよう、
`"preview_urls": true` を同時に明示している。**片方だけ消すと実機確認の手段を失う。**

**`pnpm build` は作品をビルドしない**（Astro だけ。作品は `public/lab/` に成果物が入っている。決定 0001）。
Worker スクリプトも置かない（assets だけの Worker）。全リクエストに Worker を通すのは決定 0004 が退けた形。

### P1 に入れる機能（ページ以外）

- sitemap.xml
- ~~Cloudflare Web Analytics~~ → **Google Analytics 4**（`G-L3EDWSFJ82`）。**2026-10-11 に P0 で入れた**（下記）
- ~~OGP~~ → **`/` の分は 2026-10-15 に P0 で入れた**（`astro.config.ts` の `site` + 最新 sketch の `poster` を `og:image` に使う。`src/pages/index.astro`）。**poster が無ければ `og:image` を出さない**（出せる画像が無いので `twitter:card` は `summary` に落ちる）。既定の OGP 画像は作らない — poster は録画の後にしか存在せず、既定画像は「公開 0 件の間だけ効いて 1 件目で死ぬ」2 枚目の絵になる。`/about/` の分は P1（ページ自体がまだ無い）
- 作品ページの導線（`public/_shell.js`）の見た目を決める。P0 の間は左上のテキストリンク 1 つ（決定 0004）

### P1 で作らないもの（意図的に削ったもの）

| 削ったもの | 理由 | 行き先 |
|---|---|---|
| **sketch の詳細ページ**（`/lab/<slug>/`） | 直リンクで足りる。紹介文を書く義務を作らない。失うのは sketch 単位の OGP と検索流入だが、前者は X に動画直上げなので実害なし、後者は**500 件の薄いページ量産は SEO 的にも不利**（thin content）なので妥当 | P2。**`/lab/<slug>/` は作品そのものが使っているので、同じ URL に置くには決定 0004 の (B)（作品を iframe で包む）へ乗り換える**。乗り換えは `git mv` で済み、共有済みの URL は壊れない |
| `/lab/` の索引ページ | `/` が索引を兼ねれば足りる | P2 |
| 日付密度グリッド | sketch 10 件で出すと空白だらけで逆効果。50 件くらい溜まってから意味が出る | P2 |
| Shiki / KaTeX / RSS | 記事ページ自体は `/blog/` で先に入った。ハイライトと数式は、それが要る記事を書くときに足す | P1.5 |
| Works の一覧・詳細ページ | 代表作が出来てから。今あるのは PaleGL だけで、`/about` からリンクすれば足りる | P2 |
| サイト内 embed（iframe） | 実物へは原寸を開くリンクにする（決定 0001）。P2 の形は three.js examples / atlab.io と同じ: **直接開けば作品だけ**（+ `_shell.js` のリンク）、**一覧から開けばハブの中に iframe で出す**。作品も URL も変わらないので P1 の成果物は壊れない（`_shell.js` は iframe の中では出ない。決定 0004）。**カメラ・センサー系の作品**は iframe の中で動かない恐れがある（iOS Safari。決定 0004）。P2 では (1) 同一オリジン + `allow` 属性で実機確認し、(2) 動かなければ `lab:build` がソースの `getUserMedia` / `DeviceMotionEvent` / `DeviceOrientationEvent` を検出して build-meta に書き、ハブはその作品だけ iframe ではなくページ遷移で開く（導出できるので frontmatter に持たない）。直接開く URL は常に動く | P2 |

## 受け入れ条件

- [ ] `harness check` が pass（`astro check`、`astro build`、`media keys resolve`、`tag normalization`、`lab build in sync`、`no large files`）
      ※ `src/data/tech.ts`（技術タグの正規名と alias）は**空から作らず、P0 で積んだ sketch 5〜10 件で実際に使った語**を初期値にする
- [ ] Cloudflare Pages で `main` への push から自動 deploy され、PR はプレビュー URL が出る
- [ ] sketch が 500 件ある状態を**ダミーデータで検証済み**: ビルド 60 秒以内、`/` の初期転送 1.5 MB 以内
- [ ] サイトは **iframe を 1 つも生成しない**（実物へは原寸を開くリンク。決定 0001）
      2026-11-27 の例外: **ブログの記事では、読む人がボタンを押してから読み込む iframe（CodePen / YouTube）だけ許す。** 開いただけでは外部に何も読み込まない（`plans/active/blog-migration.md` の決定ログ）
- [ ] 各ページに OGP（`og:title` / `og:description` / `og:image` 絶対URL / `twitter:card: summary_large_image`）が入る
- [ ] 全ページで `<img>` / `<video>` に `width` / `height` が入り、CLS が 0.1 未満
- [ ] 縦向き（1080×1920）の sketch を混ぜても `/` のグリッドが崩れない（カードは正方形 + `object-fit: cover`）
- [ ] JS を無効にしても `/` の sketch 索引（poster・テキスト・リンク）が読める
- [ ] sitemap.xml が生成される
- [ ] `takumifukasawa.com/lab/` は `/` に 301 リダイレクトする（`public/_redirects`。URL を削った人がトップに辿れる）
- [ ] `draft: true` にして push するとそのカードがサイトから消える（kill switch。1 分以内に反映）

### 500 件のダミー検証について

これは v0 で**必ずやる**。後回しにすると「破綻しない設計」が検証されないまま 300 件積む。
`scripts/gen-dummy-lab.ts` で `src/content/lab/` に 500 件生成し、**ビルド時間と `/` の初期転送量**を測って捨てる（コミットしない）。
Lighthouse までは測らない — iframe を外し画像を R2 に出したので、破綻しうる要素はこの 2 つに絞られている。
計測値は `../learnings.md` に残す。

## 範囲外（P1 でやらないと明記するもの）

- **サイト内 embed（iframe）**。実物へは原寸を開くリンクにする（決定 0001。移行は URL を変えずリンクを差し替えるだけ）
- Works 一覧 / 詳細ページ、Major Work の専用ページ
- tag / tech でのフィルタ・検索 UI（件数が 100 を超えてから。それまでは `/` の年別セクションで足りる）
- 動的 OGP 画像生成（`poster` をそのまま `og:image` に使う）
- masonry レイアウト（高さがばらつくタイル）。正方形グリッドで足りるうえ、500 件での挙動が読めない
- ダークモード以外のテーマ切り替え、凝った transition、カスタムカーソル等の演出
- i18n（下記の「準備だけする」を参照）
- CMS・管理画面（frontmatter を手で書く + scaffold script で足りる）
- コメント・いいね等の動的機能

## 将来の英語対応（P1 では構造だけ）

- URL を `/...`（日本語）で始め、**後から `/en/...` を足せる形**にする（Astro の i18n で `prefixDefaultLocale: false`）。P1 で i18n 設定は入れない。
- sketch の本文を書かない（`content-model.md`）ので、英語化が必要になるのは `title` / `description` / 記事の本文だけ。この構造を崩さないことが最大の i18n 対策。
- ~~`/about` は P1 の時点から英語の段落を 1 つ併記する~~ → 2026-10-15 に `/about/` を**事実だけ**にしたので段落そのものが無い。英語は名前の英語表記と、もともと英語の語（職種・技術名）で足りている。自己紹介文を書くことにしたら、そのとき ja/en を考える

## 未確定事項

- （解決済 2026-10-08）作品も同じドメインに置き、URL は `takumifukasawa.com/lab/<slug>/`。決定 0001 を参照
- フォント・配色・レイアウトの方向性（作品が主役なので低彩度・余白重視を想定）→ P1 着手時に決める
  - 本文の幅だけ先に決めた（2026-11-29）: 日記の 1 日とブログの記事（making 含む）は `max-width: 40em`（全角約 40 字、文庫本の 1 行に近い）。2026-12-05 から**サイト全体を幅 60rem の 1 列にして中央に置く**（人間。`Base.astro` の `body`）: ヘッダー・本文・フッター・トップの作品グリッドが同じ幅で左端がそろう。記事・日記の本文もこの幅（40em から広げた。人間「狭すぎる」）。落選案: 本文の列だけを中央に置き、ページごとに幅を変える（中身の短いページが枠の中で左に寄って見え、ページを移ると位置が跳ねる。ヘッダーとずれる）。デザインは後でまるごと変える前提の暫定
  - favicon は**まだ置かない**（2026-12-06、人間）。文字・記号の候補（`t`、`tf`、`匠`、`深`、カーソル、3×3 の点など 15 種）を 16/32/180px で並べたが、どれも決め手が無かった（`t` は Tumblr に似る）。無くてもタブに既定のアイコンが出るだけで困らない。作るなら、作品の 1 フレームから取るか、favicon を 1 つの小さな作品として作る（その場合、形を決める核は人間が書く）
  - フォントだけ先に決めた（2026-10-15）: **M PLUS 1 Code**（Google Fonts。日本語入りの等幅。日本語のタイトルを英字と同じ書体で出すため）。Google Fonts の分割配信に任せ、自前のサブセット化はしない。P1 で変えてよい

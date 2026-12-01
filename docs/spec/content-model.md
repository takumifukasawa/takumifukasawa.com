# content model — Content Collections の schema（唯一の正）

- 状態: 合意済（2026-10-08）
- 関連: `../decisions/0001-overall-architecture.md`

sketch / Works / Notes / blog の frontmatter はここが唯一の正。実装は `src/content.config.ts`（Astro 5 の置き場）で、この doc と 1:1 に対応させる。
**schema を変えたら、この doc を同じ commit で直す。**

## 目的

- 実行できる作品・映像・静止画を 1 つの collection に共存させる。種類ごとに collection を分けず、見せ方のフィールドも持たない（「あるものを出す」だけ）。
- sketch の frontmatter を「書くのに 30 秒で済む量」に抑える。必須は 5 項目（`date` / `title` / `medium` / `poster` / `tags`）で、**人間が書くのは `title` だけ**。残りは script が埋める。
- 制作方針（毎作品 1 つは自分で直接触るコアを持つ）は schema に**持たない**。毎回書く義務にすると続かないので、ルールは `AGENTS.md`（AI との分担）に置く。

## Astro 5 の collection 定義

Astro 5 ではローカルファイルの collection も **`loader` が必須**。schema だけでは動かない。

```ts
// src/content.config.ts
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const lab = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/lab' }),
  schema: /* 下記 */,
});
```

## 共通: メディア参照

メディアは R2 の **key 文字列**で参照する。URL を frontmatter に書かない（決定 0001）。

```ts
// key は media/manifest.json のキー。例: "lab/flow-field/poster.webp"
const mediaKey = z.string().regex(/^[a-z0-9][a-z0-9/_.-]*$/);
```

解決は `src/lib/media.ts` の `resolveMedia(key) => { url, width, height, bytes, durationSec? }` に閉じる。
`url` は `import.meta.env.PUBLIC_MEDIA_BASE_URL`（例: `https://media.takumifukasawa.com`）+ key。

## lab

```ts
const lab = z.object({
  // --- 必須 5 項目。人間が書くのは title だけ（残りは script が初期値を入れる） ---
  date: z.coerce.date(),                 // 制作日。並び順の第一キー
  title: z.string(),
  medium: z.enum(['runtime', 'video', 'image']), // 媒体の種別。明示的に持つ
  poster: mediaKey,                      // グリッドのサムネ。常に必須
  tags: z.array(z.string()).min(1),      // 技術と意図を混ぜた 1 本のタグ列

  // --- 任意 5 項目 ---
  description: z.string().optional(),    // 空のまま運用してよい。長さ制限は付けない
  video: mediaKey.optional(),            // mp4
  externalUrl: z.string().url().optional(), // 独立 repo の作品だけ。通常は使わない（下記）
  repo: z.string().url().optional(),     // 導出しない。`lab/` 配下に無いもの（独立 repo のもの）や repo が無いものがある
  draft: z.boolean().default(false),     // 何らかの理由で落としたい時のため。works と同じ扱い
});
```

`medium` は script が初期値を入れる（`--video` だけなら `video`、`lab` repo に `index.html` があれば `runtime`）。
**導出に頼らず明示フィールドとして持つ**ので、推測が違う場合（WebGL で作ったが live は公開せず録画だけ出した等）に直せる。

### 持たないフィールドと、その代わり

v0 で意図的に落としたもの。判断基準は「**後から足せるか**」で、すべて通る。

| 持たないもの | 代わり |
|---|---|
| `embedUrl` | **導出する。** 同じ repo なので `public/lab/<slug>/index.html` の有無で判定でき、URL は `/lab/<slug>/` で決まる。さらに `z.string().url()` は相対パスを拒否するので、絶対 URL を書くしかなくなり「ホスト名を frontmatter に書かない」（決定 0001）と矛盾していた。独立 repo の作品（決定 0003）だけ `externalUrl` で上書きする |
| `videoWebm` | **mp4 だけ。** H.264 は全ブラウザ・全モバイルで再生でき、webm を併せ持つとエンコード時間・アップロード・R2 容量が 2 倍になる。長尺の動画作品は YouTube 等に置く可能性があるので、その時に考える |
| `x`（投稿 URL） | 持たない。投稿は `lab:add` の**後**なので script が埋められず、md を再編集する摩擦になる |
| `note`（作り方の記事への参照） | **持たない。slug で導出する**（2026-11-29）。作り方の記事（`labNotes`）は sketch と同じ slug なので、「この sketch に記事があるか」は記事の有無で分かる。両方向にリンクを持つと必ず片方が腐る |
| `featured` | 持たない。10 件の時点では全部見えるので無意味。50 件を超えてから足す |
| `no`（連番） | **連番そのものを持たない**（決定 0007）。並び順は `date`、一意性は slug 自身 |
| `core`（自分が書いた部分） | 毎回 1 文書く義務にすると続かない。ルールは `AGENTS.md`（AI との分担）に書く |

### 表示は「あるものを出す」だけ

```
グリッド（/）  poster を正方形にトリミングして並べる（object-fit: cover）
               カードに title / date / tags
クリック先     public/lab/<slug>/index.html があれば /lab/<slug>/（実物が動く）
               externalUrl があればそこ（独立 repo の作品）
               無ければ video の mp4（ブラウザのプレイヤー）
               無ければ poster の画像
```

全部「**原寸を開く**」という同じ挙動なので、JS が要らない（決定 0001）。（どのタブで開くかは行き先で決める。`site-v0.md` の「カードのクリック先」）

### 「重さ」のカテゴリは持たない

重い技術検証と軽いスケッチを分けるフィールド（`depth` のようなもの）は持たない。
**作り方の記事（`labNotes`）を書いたかどうかが「重め」の実質的な指標**で、自己申告の `depth: heavy` より客観的。
2 年後に「technical study を何件やったか」を数えるのも、`labNotes` の件数を数えれば済む。

力を入れたものが埋もれる心配は**構造ではなく表示で解く**（50 件を超えたら `featured` を足す、代表作は `works` に出す）。
箱もカテゴリも増やさない（決定 0003）。

### 設計の意図（変えるときに読む）
- **タグは 1 本（`tags`）にまとめる。** 技術（`threejs` / `glsl` / `webgpu`）と意図（`density` / `silence` / `erosion`）を分けない。2 本あると**書くたびに「これは技術か意図か」を考えることになり**、しかも境界が曖昧なものが必ず出る（`feedback` はどちらか）。1 本なら考えない。「`webgpu` が何件あるか」は 1 本でも数えられ、技術タグだけの一覧が欲しければ `src/data/tech.ts`（技術タグの正規名リスト）と交差を取れば導出できる。
- **検査は「既知語の表記ゆれ」だけ。未知語は自由に通す。** `three.js` / `ThreeJS` → `threejs` のような alias に引っかかったら落とす。語彙そのものをゲートにすると、新しい語を書くたびに語彙ファイルを編集することになり、**一番摩擦が嫌な軸に摩擦を置く**ことになる。
- **`core`（自分が直接書いた部分）は frontmatter に持たない。** 「毎 sketch 1 つは自分で触る」ルールを毎回 1 文書く義務の形にすると続かない。ルールは `AGENTS.md`（AI との分担）に書き、守れているかは自分の感覚で判断する。
- **`description` は任意で、空のまま運用してよい。** 用意だけしておき、書きたい作品にだけ書く。長さ制限は付けない（カードでは CSS で行数を切り、`og:description` は先頭を使う）。
- **連番（`no`）は持たない。frontmatter にも slug にも。** 並び順は `date` desc だけで決まり、一意性は slug 自身（= ディレクトリ名）が持つ。番号はそのどちらも担っていなかった（決定 0007）。
- **frontmatter に何を持つかは 2 段で判断する。** (1) 導出できるもの → **持たない**（後からいつでも計算できる。`embedUrl` は `public/lab/<slug>/index.html` の有無から、表示は項目の有無から）。(2) 導出できず、後から遡って埋めるのが高いもの → **最初から持つ**（`medium` / `tags` / `description` がこれ。500 件溜まってからでは埋められない）。(3) 導出できず、今も後も要らないもの → 持たない。
  二重に持ったものは必ずいつかズレるので (1) は徹底する。一方 (2) を「先回りしない」と言って省くと、取り返しがつかなくなる。
- **本文（Markdown 本体）は原則空。** sketch に本文を書き始めると 1 件あたりのコストが上がり、英語対応時の翻訳量も跳ねる。作り方は vault の `12_making/<slug>/` に書き、slug で繋ぐ（`labNotes`）。
- **「技術の性格」を軸に混ぜない。** 当初 `kind` に `technical`（実装解説が主役）を入れていたが、これは媒体でも見せ方でもなく中身の性格だった。これは作り方の記事（`labNotes`）があるかで判定できる（= technical study）。軸は `medium`（媒体）と `tags`（技術と意図）の 2 つ。

## works

sketch の superset。`src/content/works/<slug>.mdx`。本文（concept / process / technology）を MDX で書く。

**`works` には `kind` を残す。** `installation`（URL も動画も無い実物）や `library`（PaleGL のようなコード資産）は項目の有無から導出できず、
かつ 4〜6 件しかないのでフィールド 1 つのコストが無視できる。`lab` と判断が違うのは件数と導出可能性の差であって、不統一ではない。

```ts
const works = z.object({
  title: z.string(),
  year: z.number().int(),
  date: z.coerce.date(),                 // 公開日（並び順）
  description: z.string(),               // works は必須。一覧と OGP で使う
  role: z.array(z.string()).default([]),  // 'concept' | 'programming' | 'graphics' | 'sound' | ...
  kind: z.enum(['interactive', 'video', 'installation', 'library']),
  poster: mediaKey,
  gallery: z.array(mediaKey).default([]),
  video: mediaKey.optional(),
  externalUrl: z.string().url().optional(),
  repo: z.string().url().optional(),
  tags: z.array(z.string()).min(1),
  credits: z.array(z.object({ role: z.string(), name: z.string(), url: z.string().url().optional() })).default([]),
  relatedLab: z.array(z.string()).default([]),  // lab の slug。「この作品はこの sketch から来た」を示す
  featured: z.boolean().default(false),
  draft: z.boolean().default(false),
});
```

`kind: 'library'` は PaleGL のような技術資産を Works として置く枠（低レイヤーの技術力を示す資産として残す、という方針のため）。

## blog（2026-11-27）

はてなブログの移行（`../plans/active/blog-migration.md`）で入れた。**仮の schema**: 移した 42 本を並べてから、
daily の短文や sketch との関係を決めるときに見直す（計画のタスク 4）。日記は混ぜない、作り方の記事は一覧だけで混ぜる、と 2026-11-29 に決めた（`labNotes`）。

```ts
const blog = z.object({
  title: z.string(),
  date: z.coerce.date(),
  tags: z.array(z.string()).default([]),   // はてなのカテゴリをそのまま。lab の tags の正規化（tech.ts）はまだ掛けない
  description: z.string().optional(),      // はてなの EXCERPT。無ければ title を meta description に使う
  draft: z.boolean().default(false),
});
```

- 一覧は `/blog/`（20 件ずつ。2 ページ目からは `/blog/page/<n>/`。`/blog/<n>/` にしないのは記事の id と区別するため）。
- id は `src/content/blog/` からのパス。はてなの BASENAME をそのまま使うので、日付 URL だった 7 本は
  `2021/06/19/133849` のように `/` を含む。ページは `/blog/<id>/` で、はてなの `/entry/<id>` から規則だけで移せる。
- **2026-11-28 から本文はこのリポジトリに無い**: Obsidian の vault の `11_blog/<id>/<id の最後の部分>.md`（画像は同じフォルダ）で書き、
  日記と同じ仕組みでビルドの前に `.content/blog/` に入る（`../plans/active/diary-pipeline.md`）。vault 側は `publish: true` の記事だけが出る。
  移した時点の 42 本は、切り替えの前後でページの HTML が同じ（画像のハッシュを除く）ことを確かめた。
- 本文の画像は記事の隣（`.content/blog/<id>/`）。Astro の画像最適化に通す。写すときにメタデータを消す。
- **meta description と og:image は本文から導出する**（`src/lib/blog.ts`）。description は `description` があればそれ、無ければ本文の冒頭 120 字（`<!-- more -->` があればその手前まで。vault では `%%more%%` と書く。2026-12-01、ネタバレを一覧とプレビューに出さないため）。
  og:image は本文の最初の画像を 1200px 幅の JPEG にしたもの（画像の無い記事は付けない）。frontmatter には持たない。
- 移行元の URL（はてな）は持たない。`/entry/<id>` から導出できる。対応表は `src/data/hatena-redirects.json`（`scripts/hatena/import.ts` が書く）。

## diary（2026-11-28）

日記。**本文はこのリポジトリに無い**: Obsidian の vault（private）で `publish: true` を付けた日だけが、ビルドの前に
`scripts/diary/fetch.ts` で `.content/daily/`（gitignore）に入る（`../plans/active/diary-pipeline.md`）。

```ts
const diary = z.object({
  date: z.coerce.date(),   // ファイル名 YYYYMMDD から scripts/lib/diary.ts が書く。vault 側は持たない
});
```

- id はファイル名の `YYYYMMDD`。一覧は `/diary/`（30 日ずつ。2 ページ目からは `/diary/page/<n>/`。日付と本文の冒頭）、1 日ずつのページは `/diary/<YYYYMMDD>/`（前後の日へのリンク付き）。どれも noindex（2026-11-28 にユーザーの希望で 1 日ずつのページを作った）。
- vault の frontmatter（`publish`）は写さない。公開するかは写す前に決まっている。
- 本文の先頭の `# YYYYMMDD` は消し、本文中の見出しは 2 段下げる（ページの h1・h2 の下に入るように）。
- 画像は本文の隣（`.content/daily/<id>/`）。写すときにメタデータ（GPS・カメラ・撮影日時）を消す。
- **検索とクローラーに載せない**: noindex（`Base.astro` の `noindex`）、`public/_headers` の X-Robots-Tag、robots.txt で AI の
  クローラーとアーカイブだけを断る、サイトマップに入れない。検査 `diary not indexed` が見る。

## labNotes（2026-11-29。作品の作り方の記事）

sketch ごとに 0 本か 1 本。計画は `../plans/active/lab-notes.md`（決定ログ・落選案の正）。**本文はこのリポジトリに無い**: vault の
`12_making/<slug>/<slug>.md`（画像は同じフォルダ）で書き、`publish: true` のものだけがビルドの前に `.content/making/` に入る（ブログと同じ経路）。

```ts
const labNotes = z.object({});   // 持つものが無い。vault 側の frontmatter も `publish` だけ
```

- id はフォルダ名で、**sketch の slug と同じ**。対応する公開済みの sketch が無い・ブログ記事の id とぶつかる・`page` / `making` を使う、のどれかでビルドが止まる。
- **タイトル・日付・タグ・poster は sketch から導出する**（日付は作品の公開日）。記事側には持たない。
- ページは `/blog/<slug>/`（ブログ記事と同じ階層。ナビは `Blog`）。冒頭に作品の poster（作品へのリンク）、`Open`（作品）、`Source`（`repo`）。og:image は poster。
- `/blog/` の一覧にブログ記事と日付順で混ざる。サムネイルは poster で、タイトルの下に `making · <tags>`。サイトマップにも入る。トップの作品のカードに `making` のリンクが付く。
- 本文は Claude とのやり取りを**チャット**で見せる。vault では callout `> [!me]` / `> [!claude]` で 1 発言ずつ書き、ビルドで吹き出しの HTML になる（`scripts/lib/obsidian.ts` の `chatToHtml`）。それ以外の Markdown も書ける。
  載せるやり取りの選び方（作品そのものに関わるものだけ、後付けの見出し・ラベルは足さない、Claude は原文の抜粋）は計画の決定ログ。
- 下書き（`publish: false`）は `LAB_NOTES_DRAFTS=1` のときだけ手元の `pnpm dev` / `pnpm build` に入る。Workers Builds と中継リポジトリには入らない。

## ファイル形式と執筆環境

| collection | 拡張子 | 理由 |
|---|---|---|
| `lab` | `.md` | 本文は原則空（frontmatter 中心）。MDX のビルドコストを 500 件分払う意味がない |
| `labNotes` | `.md` | vault で書く素の Markdown。デモを埋めたくなったら、そのとき考える（`.mdx` は vault から写す仕組みと合わない） |
| `blog` | `.md` | はてなから移した記事は HTML から変換した素の Markdown。デモを埋めたい記事が出たら `.mdx` を足す |
| `works` | `.mdx` | concept / process / technology を作り込む。件数が少ないのでコストは無視できる |

記事（blog / labNotes）と Works の執筆のために入れるもの（いずれも設定数行）。**必要になったときに入れる**（`site-v0.md` の P1.5）。

- **Shiki**（Astro 標準）— コードブロックのハイライト。GLSL / WGSL / HLSL も対応言語
- **remark-math + rehype-katex** — `$$` の数式。レイマーチ・ノイズ・座標変換を書くので必須
- **rehype-slug + rehype-autolink-headings** — 日本語見出しの ID と見出しリンク。目次は Astro の `headings` から生成

本文中の静止画は `src/assets/` に置き Astro の画像最適化に通す（決定 0001 の例外）。動画は R2。

## 受け入れ条件

- [ ] `astro check` が通る（`astro sync` の生成型を含む）
- [ ] `video` がある sketch は `<video autoplay muted loop playsinline>` で再生され、無いものは `poster` 画像が出る
- [ ] `public/lab/<slug>/index.html` がある sketch は `/lab/<slug>/` へのリンクが出る（同じタブ）（v0 では iframe を生成しない）
- [ ] frontmatter に `embedUrl` を持たない（存在から導出する）
- [ ] frontmatter の全 mediaKey が `media/manifest.json` に存在することを検査する（`harness check` の `media keys resolve`、ネットワークに触らない）
- [ ] `tags` に既知語の表記ゆれ（`three.js` / `ThreeJS` など）が無いことを検査する（`harness check` の `tag normalization`）。**未知語は通す**
- [ ] `draft: true` は本番ビルドに出ない / `pnpm dev` では見える（`lab` / `works`）。`labNotes` は `publish: false` が本番に出ず、`LAB_NOTES_DRAFTS=1` の手元のビルドでだけ見える

## 範囲外（v0 でやらない）

- 多言語フィールド（`title_en` など）。→ 追加は後方互換で可能。`site-v0.md` の「将来の英語対応」参照
- `series` / `collection`（複数 sketch をまとめる概念）。必要になってから足す
- 作品ごとのレイアウト指定を frontmatter に持たせること（決定 0001 落選案 B の移行性を壊す）

## 未確定事項

（なし。決まり次第ここに書き、本文へ移して消す）

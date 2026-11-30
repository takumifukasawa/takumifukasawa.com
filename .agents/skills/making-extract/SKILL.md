---
name: making-extract
description: 公開する作品（lab/<slug>）の制作セッションのログ（Claude Code の jsonl）から、作品に関わるやり取りを抜き出して、vault の 12_making/<slug>/<slug>.md に作り方の記事（making）の下書きを作る。発火例 - "making を作って", "作り方の記事を書き出して", "セッションのログからやり取りを抜き出して", "<slug> の making"、sketch-publish の最後の段。
---

# making-extract — このリポジトリでの making の作り方

手順の本体は汎用スキル **`session-transcript-excerpt`**（セッションを探す → Markdown にする → 選ぶ → 引用と漏洩を確かめる）。このリポジトリでは次の決まりで使う。正は `docs/writing.md`（「作品の作り方（making）を書くとき」）と `docs/plans/active/lab-notes.md` の決定ログ。

| 項目 | このリポジトリでは |
|---|---|
| 前提 | **作品が先に公開されている**（`pnpm lab:add` 済み）。作品の無い slug の making を `publish: true` にすると、サイト全体のデプロイが止まる |
| ログ | `CLAUDE_CONFIG_DIR=~/.claude-personal`（このマシン）。探すパターンは `lab/<slug>` と、改名前の `lab/wip*` |
| 書き先 | `$OBSIDIAN_VAULT/12_making/<slug>/<slug>.md`（`.env`）。vault はリポジトリの外。Obsidian の自動バックアップがコミットするので、**vault で git の操作はしない** |
| frontmatter | `publish: false` だけ（タイトル・日付・タグ・poster は作品から出る）。`true` にするのは人間 |
| 書式 | 1 発言ずつ `> [!me]` / `> [!claude]` の callout（吹き出しになる）。見出し・ラベル・日時・前置きは足さない |
| 選び方 | 作品そのもの（見た目・仕組み・振る舞い）のやり取りだけ。作品について却下した提案は残す。自分の発言は内容を変えずに です・ます調（語尾と表記だけ。長いものは `…`）、Claude は原文の抜粋 |
| 漏洩 | 汎用スキルの検査に加えて、他プロジェクトの名前と、作品のコミットの `Claude-Session:` の URL |
| 見え方 | `LAB_NOTES_DRAFTS=1 pnpm dev` → `http://localhost:4321/blog/<slug>/` を人間に見てもらう |

1 作品に 0 本でもよい（全部自分で書いた作品など）。外した発言は、記事とは別に報告で 1 行ずつ挙げる。

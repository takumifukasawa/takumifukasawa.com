# decisions — 決定記録

1 決定 = 1 ファイル。`NNNN-kebab-title.md`。書き換えず、覆す時は新しい決定を足して旧決定に「superseded by NNNN」を書く。

| # | タイトル | 状態 | 日付 |
|---|---|---|---|
| [0001](0001-overall-architecture.md) | 全体構成 — 1 repo / 1 ドメイン / media は R2 | 採用 | 2026-10-08 |
| [0002](0002-naming-lab-sketch.md) | tier 1 の命名 — 場所は `lab`、1 件は `sketch` | 採用 | 2026-10-08 |
| [0003](0003-code-placement.md) | コードの置き場 — 既定は `lab` repo、独立 repo は条件つき昇格 | 採用 | 2026-10-08 |
| [0004](0004-lab-shell.md) | 作品ページからサイトへの導線 — 作品をそのまま配信し、`/_shell.js` を 1 行だけ埋め込む | 採用 | 2026-10-08 |
| [0005](0005-ai-division-of-labor.md) | AI にどこまで書かせるか — 「主題」だけ自分で書き、量は AI に支えさせる | 採用 | 2026-10-11 |
| [0006](0006-lab-archives.md) | 没にした sketch の置き場 — `lab/` と並列の `lab-archives/`。ビルドも配信もしない | 採用（番号の節は 0007 で廃止） | 2026-10-11 |
| [0007](0007-no-sketch-numbering.md) | sketch の識別子に連番を持たせない — `lab/<slug>/` | 採用 | 2026-10-11 |
| [0008](0008-artifact-check.md) | ビルド成果物をヘッドレスで開く検査を入れ、property mangling は既定で切る | 採用 | 2026-10-12 |
| [0009](0009-develop-branch.md) | `develop` で作り、`main` で出す | 採用 | 2026-10-13 |
| [0010](0010-typecheck.md) | TypeScript の型検査を必須にする（`src/`・`scripts/`・`lab/`） | 採用 | 2026-10-17 |
| [0011](0011-writing-lives-in-the-vault.md) | 文章は Obsidian の vault で書き、private の中継リポジトリ経由でビルド時に取り込む | 採用 | 2026-11-28 |

## テンプレート

```markdown
# NNNN: タイトル

- 日付: YYYY-MM-DD
- 状態: 採用 / 廃止（superseded by NNNN）

## 背景
## 採用案
## 落選案と落選理由
## 影響・やり直す条件
```

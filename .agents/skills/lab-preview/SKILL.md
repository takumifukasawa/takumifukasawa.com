---
name: lab-preview
description: 制作中の sketch（lab/<slug>）の dev サーバーを空いているポートで起動し、手元のブラウザと iPhone 実機（Tailscale Serve の https）で開ける URL を渡す。止めるときは自分が起動したものだけ止める。発火例 - "local で確認したい", "tailscale の url ほしい", "実機で見たい", "iPhone で開きたい", "dev サーバー立てて", "プレビューを止めて"。
---

# lab-preview — このリポジトリでの dev:lab の出し方

手順の本体は汎用スキル **`tailscale-device-preview`**（空きポート → `--host` で起動 → Tailscale Serve の https → URL → 自分の起動したものだけ止める）。このリポジトリでは次の値で使う。

| 項目 | このリポジトリでは |
|---|---|
| 起動コマンド | `pnpm dev:lab <slug> --host --port <port>`（`strictPort` と `allowedHosts: ['.ts.net']` は `scripts/dev-lab.ts` に入っている） |
| ポート | 5175 から探す。**5173 / 5174 は別のプロジェクトが使っていることが多い**ので触らない |
| https | WebGPU の作品は必須（http の URL ではエラー文になる）。`serve --bg --https=8443 http://127.0.0.1:<port>` |
| サイト全体 | 作品ではなくサイトなら `pnpm dev`（4321）。making の下書きも見るなら `LAB_NOTES_DRAFTS=1 pnpm dev` |
| 撮影モード | `?capture`（`s` で PNG 保存）、UI を消すなら `?capture&clean` |
| 書き残すとき | docs には `<machine>.<tailnet>.ts.net` と書く。動かしたまま終えるときは、ポートと Serve のポートを `docs/handoff.md` に書く |

`tailscale-device-preview` が入っていない環境（別のマシン・Codex）では、上の起動コマンドと Serve の 2 行だけで足りる。止めるのは `serve --https=8443 off` と、自分が起動したバックグラウンドタスクだけ。

---
name: site-push
description: このリポジトリで commit → develop に push、頼まれたら main に ff マージして本番に出し、本番の URL で確かめるまでを決まった順で行う。発火例 - "commit,push", "コミットとかよろ", "push ok", "コミットして", "本番に出して", "main にマージして", "マージしてもらって ok"。commit / push は人間に頼まれたときだけ（頼まれていない段は行わない）。
---

# site-push — commit → develop → （頼まれたら）main → 本番で確かめる

ブランチの役割は決定 0009（`docs/decisions/0009-develop-branch.md`）。日々は `develop`、**`main` だけが配信される**。
頼まれた範囲で止める: 「commit」だけなら 2 まで、「push」なら 5 まで、「本番に」「マージして」なら 7 まで。

## 手順

1. **場所を確かめる**: `git branch --show-current` が `develop`。`git status --short` で、頼まれた変更以外（他のセッションの途中の作業など）が混ざっていないか見る。混ざっていれば何をコミットするか人間に聞く。
2. **コミットする**
   - `lab/<slug>/` を触ったなら、先に `pnpm lab:build <slug>`（コメントだけの変更でも。pre-commit の `lab build in sync` が求める）。更新される `lab/.build-meta/<slug>.json` と `public/lab/<slug>/` も一緒にステージする（入れ忘れても検査は通ってしまう）。
   - 件名は英語で `area: ...`（`site:` / `lab:` / `lab/<slug>:` / `docs:` / `docs(plan):` / `docs(spec):` / `harness:`。`git log --format=%s -15` で合わせる）。
   - 本番に出るコミットは、本文に `ja: ` の 1 行（件名と同じ中身の日本語。専門用語は原語のまま、言い換えない）を足す。`main` への push で Slack に流れる（`docs/coding.md` のコミットメッセージ）。
   - 本文の最後は `Co-Authored-By:` の行だけ。**`Claude-Session:` の行・claude.ai のリンクは入れない**（push-gate が止める）。
   - zsh でファイルを回すループは `bash -c` で包む。
3. **検査（push する場合）**: `bash .harness/bin/harness check --full`。落ちたらエラー文の修復手順に従って直し、2 に戻る。検査を弱めない。
4. **push する前のレビュー**: push していない範囲を見る。
   ```bash
   git log --branches --not --remotes --format='%h %an <%ae>%n%B---'
   git diff origin/develop develop | grep -nEi 'claude\.ai|/Users/|@gmail|token|secret|\.ts\.net|[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}'
   ```
   秘密情報・個人情報・機械識別子（Tailscale のマシン名・IP、端末名など）が出たら直し、push していないコミットを書き換えて 3 に戻る。範囲が広い・公開前などで不安なら `leak-audit` スキルを使う。
5. **印を付けてから push する**（**別々のコマンドで**。同じコマンドだと hook が止める）:
   ```bash
   bash .harness/scripts/push-gate.sh --stamp
   ```
   ```bash
   git push origin develop
   ```
6. **main に出す（頼まれたときだけ）**:
   ```bash
   git fetch -q origin && git merge-base --is-ancestor origin/main develop && echo ff-ok
   ```
   `ff-ok` が出なければ止めて人間に報告する（main に develop に無いコミットがある。`lab:add` を main で回した後に develop へ戻し忘れた、など）。出たら:
   ```bash
   git checkout -q main && git merge --ff-only -q develop && git checkout -q develop
   ```
   ```bash
   git push origin main
   ```
   最後に `git branch --show-current` が `develop` に戻っていることを確かめる。
7. **本番で確かめる**: Workers Builds のビルドは数分かかる。**docs・ハーネスだけの push では main のビルドは走らない**（Build watch paths。`docs/spec/site-v0.md`）ので、その場合は確かめずに「ビルド対象外」と報告する。対象なら、変えたものが出ているページを `curl -s https://takumifukasawa.com/<path>` して、変更に含まれる文字列を grep する。まだ古ければ数分おいて 1〜2 回だけ見直し、それでも古ければ Cloudflare のビルドログを見るよう人間に伝える。

## 報告

コミットのハッシュと件名、`harness check --full` の結果行、push 先、本番での確認結果（確かめた URL と、何が出ていたか）。飛ばした段があれば明言する。

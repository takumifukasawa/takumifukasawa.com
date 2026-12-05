# .harness/checks.sh — このプロジェクトの検査一覧（seed: プロジェクトが編集する。harness update は触らない）
#
# 書式:  check [fast] "<表示名>" "<コマンド>"
#   fast を付けた検査は pre-commit（harness check --fast）でも走る。数秒で終わるものだけに付ける。
#
# 原則:
# - 各コマンドの失敗出力には「どう直すか」「どの doc を読むか」を含める。
# - 検査は「回避手段」も見る。テスト 0 件で green、除外リストへの追記、フラグ ON 設定の追加 など、
#   通すための抜け道を同じ検査で塞ぐ。エージェントの自己申告ではなく実行結果で判定するのが目的。
# - 機械で判定しきれない項目は自動 pass にせず「要確認」として人間に回す（例: 共有テーブルの変更、画面側のフラグ漏れ）。

# --- 例（SmartHR の 12 項目から。プロジェクトに合わせて書き換える） ---
# check fast "lint"                 "npm run lint"
# check fast "typecheck"            "npm run typecheck"
# check      "tests green (>0)"     "out=\$(npm test -- --json 2>&1); n=\$(echo \"\$out\" | jq .numTotalTests); [ \"\$n\" -gt 0 ] || { echo 'テストが 0 件。0 件で green は不合格。受け入れ条件をテストに落とす。'; exit 1; }"
# check      "flag OFF = baseline"  "bash scripts/check-flag-off-behavior.sh"        # フラグ ON 設定の追加も検知
# check      "changed files in scope" "bash scripts/check-allowed-paths.sh .harness/allowed-paths.txt"  # 許可パスの定義は 1 ファイルだけ
# check      "no new dep violations" "bash scripts/check-dependency-direction.sh"      # 除外リストへの追記も検知。docs/architecture.md の不変条件
# check      "TDD trace in commits"  "bash scripts/check-tdd-trace.sh"                 # test → impl の順にコミットがあるか
# check      "NEEDS HUMAN: shared tables" "git diff --name-only origin/main | grep -q '^db/schema' && { echo '要確認: 共有テーブルの変更あり。人間がレビュー。'; exit 1; } || true"

check fast "docs index exists" "test -f docs/README.md || { echo 'docs/README.md が無い。docs の索引。agent-harness の docs-template/README.md から作る。'; exit 1; }"
check      "doctor: FAIL 0"    "bash .harness/bin/harness doctor || { echo 'doctor が FAIL を報告した。上の FAIL 行の「→」に従って直す。'; exit 1; }"

# --- P0（docs/plans/active/site-and-lab.md 0-10。不変条件の一覧は docs/architecture.md） ---
# src/ の grep 検査と astro check / astro build はページを作る P1（1-5）で足す。
# FORCE_COLOR=0: node --test colours its summary whenever FORCE_COLOR is set in the environment, even into
# $(...), and the grep below then reads 0 tests and fails with a misleading message (docs/learnings.md).
check fast "tests green (>0)"   "out=\$(FORCE_COLOR=0 node --test 'scripts/**/*.test.ts' 'workers/**/*.test.ts' 2>&1); s=\$?; echo \"\$out\" | grep -E '^ℹ (tests|fail) '; n=\$(echo \"\$out\" | sed -n 's/^ℹ tests //p'); [ \"\${n:-0}\" -gt 0 ] || { echo 'テストが 0 件。0 件で green は不合格。scripts/**/*.test.ts か workers/**/*.test.ts（node:test）に足す。'; exit 1; }; [ \$s -eq 0 ] || { echo \"\$out\" | grep -A8 '✖' | head -60; echo '失敗したテストを直す（pnpm test で再現）。'; exit 1; }"
# Prettier (.prettierrc.json). Published sketches are in .prettierignore: formatting them would change their source hash.
check fast related "pnpm -s prettier --check --ignore-unknown" "format clean" "pnpm -s prettier --check . >/dev/null 2>&1 || { pnpm -s prettier --list-different .; echo '上のファイルが Prettier の書式と違う。pnpm format で直す（VS Code なら保存で直る。.vscode/settings.json）。公開済みの作品を直すと lab build in sync が落ちるので、.prettierignore に入っているか確かめる。'; exit 1; }"
check fast "lab build in sync"  "node scripts/check.ts lab-build-in-sync"
check fast "lab shell embedded" "node scripts/check.ts lab-shell-embedded"
check fast "no large files"     "node scripts/check.ts no-large-files"
check fast "lab head in sync"   "node scripts/check.ts lab-head-in-sync"
check fast "media keys resolve" "node scripts/check.ts media-keys-resolve"
check fast "diary not indexed"  "node scripts/check.ts diary-not-indexed"
# 日記（private）が公開リポジトリに入っていないこと。取り込み先 .content/ は .gitignore にある（docs/plans/active/diary-pipeline.md）。
check fast "no diary committed"  "f=\$(git ls-files .content; git diff --cached --name-only -- .content); [ -z \"\$f\" ] || { echo \"\$f\"; echo '日記の取り込み先 .content/ のファイルが git に入っている。git rm -r --cached .content で外し、.gitignore に .content/ があるか確かめる。push 済みなら履歴から消す必要がある（人間に相談）。'; exit 1; }"
# fast にしない: astro check は 10 秒ほどかかる。src/ だけでなく scripts/ と lab/ の .ts も見る（tsconfig.json、決定 0010）。
check on "src/ lab/ scripts/ astro.config.ts tsconfig.json package.json pnpm-lock.yaml" "types pass"         "pnpm -s typecheck || { echo '型エラーがある。上の file:line を直す（pnpm typecheck で再現）。TypeScript 7 は astro check が未対応なので 6 のまま（決定 0010）。'; exit 1; }"
# fast にしない: Chrome を起動するので数秒かかる。だが公開前には必ず通す（これだけが成果物そのものを動かす検査）。
check on "lab/ public/ scripts/ package.json pnpm-lock.yaml" "artifacts run"      "node scripts/check-artifacts.ts"

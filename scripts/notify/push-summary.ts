// node scripts/notify/push-summary.ts <before> <after>
//
// Prints the Slack message (JSON for an incoming webhook) for a push to main, or nothing when the push changed
// only what the build ignores. Run by .github/workflows/notify-push.yml. See scripts/lib/push-summary.ts.
import { execFileSync } from 'node:child_process';
import { pushSummary, type Commit } from '../lib/push-summary.ts';

const [before, after] = process.argv.slice(2);
if (!before || !after) {
  console.error('usage: node scripts/notify/push-summary.ts <before> <after>');
  process.exit(2);
}
const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' });
// A new branch (before is all zeros) has no range; take the last commit alone.
const range = /^0+$/.test(before) ? [`${after}~1..${after}`] : [`${before}..${after}`];
const shas = git('rev-list', '--reverse', '--no-merges', ...range)
  .split('\n')
  .filter(Boolean);
const commits: Commit[] = shas.map((sha) => ({
  subject: git('log', '-1', '--format=%s', sha).trim(),
  body: git('log', '-1', '--format=%b', sha),
  files: git('diff-tree', '--no-commit-id', '--name-status', '--no-renames', '-r', '--root', sha)
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [status, path] = line.split('\t');
      return { status: status!, path: path! };
    }),
}));
const text = pushSummary(commits);
if (text) console.log(JSON.stringify({ text }));

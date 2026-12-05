// node scripts/diary/changes.ts <relay>
//
// Prints the Slack message (JSON for an incoming webhook) listing the pages that the staged changes in the relay
// repo publish, update or take down. Prints nothing when no page changed. Run by the vault's GitHub Action after
// `git add -A` (scripts/diary/vault-workflow.yml). See scripts/lib/changes.ts.
import { execFileSync } from 'node:child_process';
import { changedPages, slackText } from '../lib/changes.ts';

const [relay] = process.argv.slice(2);
if (!relay) {
  console.error('usage: node scripts/diary/changes.ts <relay>');
  process.exit(2);
}
const diff = execFileSync('git', ['diff', '--cached', '--name-status', '--no-renames'], { cwd: relay, encoding: 'utf8' });
const changes = changedPages(diff);
if (changes.length > 0) console.log(JSON.stringify({ text: slackText(changes) }));

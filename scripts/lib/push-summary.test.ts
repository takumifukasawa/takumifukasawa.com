// scripts/lib/push-summary.ts: the Slack message for a push to main.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { changedPages, commitLine, pushSummary, type Commit } from './push-summary.ts';

const commit = (subject: string, body: string, ...paths: [string, string][]): Commit => ({
  subject,
  body,
  files: paths.map(([status, path]) => ({ status, path })),
});

describe('commitLine', () => {
  test('the ja: line when there is one, the subject otherwise', () => {
    assert.equal(commitLine(commit('site: x', 'detail\n\nja: site: 中央に寄せる\n\nCo-Authored-By: y')), 'site: 中央に寄せる');
    assert.equal(commitLine(commit('site: x', 'no line here')), 'site: x');
  });
});

describe('changedPages', () => {
  test('a page made by its own files is listed; a file shared by many pages is not', () => {
    const urls = changedPages([
      commit('a', '', ['M', 'src/pages/about.astro'], ['M', 'src/components/PostList.astro'], ['M', 'src/pages/blog/page/[page].astro']),
      commit('b', '', ['M', 'src/layouts/Base.astro'], ['M', 'src/pages/blog/[...slug].astro'], ['M', 'src/lib/blog.ts']),
      commit('c', '', ['M', 'src/content/lab/voxel-rain.md']),
    ]).map((p) => p.url);
    assert.deepEqual(urls, [
      'https://takumifukasawa.com/about/',
      'https://takumifukasawa.com/blog/',
      'https://takumifukasawa.com/lab/voxel-rain/',
    ]);
  });
});

describe('pushSummary', () => {
  test('sketches first (added / updated), then one line per commit', () => {
    const text = pushSummary([
      commit(
        'lab: add tight-text',
        'ja: lab: tight-text を追加',
        ['A', 'public/lab/tight-text/index.html'],
        ['A', 'lab/tight-text/main.ts'],
      ),
      commit('lab/voxel-rain: fix', '', ['M', 'public/lab/voxel-rain/assets/x.js']),
      commit('site: y', 'ja: site: 一覧の余白を詰める', ['M', 'src/pages/index.astro']),
    ]);
    assert.equal(
      text,
      [
        'main: 3commit',
        '更新  https://takumifukasawa.com/',
        '追加  https://takumifukasawa.com/lab/tight-text/',
        '更新  https://takumifukasawa.com/lab/voxel-rain/',
        '- lab: tight-text を追加',
        '- lab/voxel-rain: fix',
        '- site: 一覧の余白を詰める',
      ].join('\n'),
    );
  });

  test('commits that touch only what the build ignores are left out; nothing else -> no message', () => {
    const docs = commit('docs: handoff', '', ['M', 'docs/handoff.md'], ['M', 'AGENTS.md'], ['A', 'workers/vault-sync-cron/index.ts']);
    assert.equal(pushSummary([docs]), undefined);
    assert.equal(pushSummary([docs, commit('site: z', '', ['M', 'package.json'])]), 'main: 1commit\n- site: z');
  });

  test('a shared file changed: one line says many pages changed', () => {
    assert.equal(
      pushSummary([commit('site: w', '', ['M', 'src/layouts/Base.astro'], ['M', 'src/pages/about.astro'])]),
      'main: 1commit\n更新  https://takumifukasawa.com/about/\n更新  多くのページ（共通の部分）\n- site: w',
    );
  });
});

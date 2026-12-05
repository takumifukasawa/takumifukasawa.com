// scripts/lib/changes.ts: the pages a sync changed, for the Slack message.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { changedPages, slackText } from './changes.ts';

describe('changedPages', () => {
  test('maps the relay files to their pages; an image only updates its page', () => {
    const diff = [
      'A\tdaily/20261205.md',
      'M\tdaily/20261115.md',
      'D\tdaily/20261101.md',
      'D\tdaily/20261101/photo.jpg',
      'A\tdaily/20261124/new.jpg',
      'M\tblog/2021/06/19/133849.md',
      'A\tmaking/rain.md',
      'A\tmaking/rain/shot.png',
      'M\tREADME.md',
    ].join('\n');
    assert.deepEqual(changedPages(diff), [
      { kind: 'updated', url: 'https://takumifukasawa.com/blog/2021/06/19/133849/' },
      { kind: 'added', url: 'https://takumifukasawa.com/blog/rain/' },
      { kind: 'removed', url: 'https://takumifukasawa.com/diary/20261101/' },
      { kind: 'updated', url: 'https://takumifukasawa.com/diary/20261115/' },
      { kind: 'updated', url: 'https://takumifukasawa.com/diary/20261124/' },
      { kind: 'added', url: 'https://takumifukasawa.com/diary/20261205/' },
    ]);
  });

  test('nothing for an empty diff', () => assert.deepEqual(changedPages(''), []));
});

describe('slackText', () => {
  test('one line per page, a count past 20', () => {
    const many = Array.from({ length: 23 }, (_, i) => ({ kind: 'updated' as const, url: `https://x/${i}` }));
    const text = slackText(many).split('\n');
    assert.equal(text[0], 'site contents: 23 件');
    assert.equal(text.length, 1 + 20 + 1);
    assert.equal(text.at(-1), 'ほか 3 件');
    assert.equal(slackText([{ kind: 'added', url: 'https://x/a' }]), 'site contents: 1 件\n公開  https://x/a');
  });
});

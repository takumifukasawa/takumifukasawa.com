// Which pages a sync of the site contents changed, from the relay repo's staged diff (`git diff --cached
// --name-status --no-renames`), as a short Slack message. Only the contents (diary days, blog posts, making notes)
// are listed: a change to the site's code ships by a push to main and is notified with its commit instead
// (docs/spec/site-v0.md, Slack notification of builds), so a redesign never turns into a list of every page.

const SITE = 'https://takumifukasawa.com';
// Past this many pages the message ends with a count instead (a vault-wide change, e.g. a converter fix).
const MAX_LINES = 20;

export type Change = { kind: 'added' | 'updated' | 'removed'; url: string };

// `daily/20261115.md`, `daily/20261115/photo.jpg`, `blog/2021/06/19/133849.md`, `making/rain.md` -> the page's
// path, or undefined for anything else in the relay (README, ...).
const pagePath = (file: string): { path: string; isPage: boolean } | undefined => {
  const m = file.match(/^(daily|blog|making)\/(.+)$/);
  if (!m) return undefined;
  const [, section, rest] = m as unknown as [string, string, string];
  const isPage = rest.endsWith('.md');
  // An image sits in a folder named after its page: <section>/<id>/<image>.
  const id = isPage ? rest.slice(0, -3) : rest.slice(0, rest.lastIndexOf('/'));
  if (!id) return undefined;
  return { path: section === 'daily' ? `/diary/${id}/` : `/blog/${id}/`, isPage };
};

export const changedPages = (nameStatus: string): Change[] => {
  const pages = new Map<string, Change['kind']>();
  for (const line of nameStatus.split('\n')) {
    const [status, file] = line.split('\t');
    if (!status || !file) continue;
    const page = pagePath(file);
    if (!page) continue;
    // The page's own file decides added / removed; an image alone only updates the page.
    const kind: Change['kind'] = !page.isPage ? 'updated' : status === 'A' ? 'added' : status === 'D' ? 'removed' : 'updated';
    if (page.isPage || !pages.has(page.path)) pages.set(page.path, kind);
  }
  return [...pages].sort(([a], [b]) => a.localeCompare(b)).map(([path, kind]) => ({ kind, url: `${SITE}${path}` }));
};

const LABEL: Record<Change['kind'], string> = { added: '公開', updated: '更新', removed: '非公開' };

export const slackText = (changes: Change[]): string => {
  const lines = changes.slice(0, MAX_LINES).map((c) => `${LABEL[c.kind]}  ${c.url}`);
  if (changes.length > MAX_LINES) lines.push(`ほか ${changes.length - MAX_LINES} 件`);
  return [`site contents: ${changes.length} 件`, ...lines].join('\n');
};

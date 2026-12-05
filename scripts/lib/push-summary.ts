// What a push to main changed, as a short Slack message (docs/spec/site-v0.md, Slack notification of builds):
// the pages it added or updated (sketches and the pages made by one file), and one line per commit. A commit is told by the `ja:` line of its body when
// it has one (docs/coding.md, commit messages), its subject otherwise. A redesign is one commit line, not a list
// of every page. Commits that touch only what the build ignores (docs, the harness; Build watch paths) are left
// out, and a push of nothing else posts nothing.

const SITE = 'https://takumifukasawa.com';

// The Build watch paths' Exclude list (docs/spec/site-v0.md). Keep the two in step.
const IGNORED = [
  /^docs\//,
  /^\.harness\//,
  /^\.claude\//,
  /^\.agents\//,
  /^\.codex\//,
  /^\.githooks\//,
  /^\.vscode\//,
  /^AGENTS\.md$/,
  /^CLAUDE\.md$/,
  /^lab-archives\//,
  /^workers\//,
];

export type Commit = { subject: string; body: string; files: { status: string; path: string }[] };

const shipped = (path: string) => !IGNORED.some((re) => re.test(path));

export const commitLine = (c: Commit): string => c.body.match(/^ja:\s*(.+)$/m)?.[1]?.trim() || c.subject;

// The files that make up one page, and that page. A file that makes many pages (the layout, the article and diary
// day templates, src/lib/, ...) is not here: its change is told by its commit line alone, so a redesign never turns
// into a list of every page.
const ONE_PAGE: [RegExp, string][] = [
  [/^src\/pages\/index\.astro$/, '/'],
  [/^src\/pages\/about\.astro$/, '/about/'],
  [/^src\/pages\/privacy\.astro$/, '/privacy/'],
  [/^src\/pages\/blog\/(index|page\/\[page\])\.astro$|^src\/components\/PostList\.astro$/, '/blog/'],
  [/^src\/pages\/diary\/(index|page\/\[page\])\.astro$|^src\/components\/DiaryList\.astro$/, '/diary/'],
];

// The site's own code that is neither a sketch nor a page of its own: the layout, the templates of articles and
// diary days, src/lib/, the build config. (lab/ is a sketch's source, shipped as public/lab/; scripts/ and tests
// run only at build time.)
const sharedSiteFile = (path: string): boolean =>
  (/^src\//.test(path) || /^public\/(?!lab\/)/.test(path) || /^astro\.config\.ts$/.test(path)) &&
  !/^src\/content\/lab\//.test(path) &&
  !ONE_PAGE.some(([re]) => re.test(path));

export type PageChange = { url: string; added: boolean };

// The pages a push changed: a sketch (public/lab/<slug>/ is what it ships as, its index.html appearing means it is
// new; src/content/lab/<slug>.md is its card), or a page made by one file of its own (ONE_PAGE).
export const changedPages = (commits: Commit[]): PageChange[] => {
  const found = new Map<string, boolean>();
  const mark = (path: string, added: boolean) => found.set(path, (found.get(path) ?? false) || added);
  for (const { files } of commits)
    for (const { status, path } of files) {
      const sketch = path.match(/^public\/lab\/([^/]+)\//) ?? path.match(/^src\/content\/lab\/([^/.]+)\./);
      if (sketch) {
        mark(`/lab/${sketch[1]}/`, status === 'A' && path === `public/lab/${sketch[1]}/index.html`);
        continue;
      }
      const page = ONE_PAGE.find(([re]) => re.test(path));
      if (page) mark(page[1], status === 'A' && path.startsWith('src/pages/'));
    }
  return [...found].sort(([a], [b]) => a.localeCompare(b)).map(([path, added]) => ({ url: `${SITE}${path}`, added }));
};

export const pushSummary = (commits: Commit[]): string | undefined => {
  const relevant = commits.filter((c) => c.files.some((f) => shipped(f.path)));
  if (relevant.length === 0) return undefined;
  const lines = [`main: ${relevant.length}commit`];
  for (const p of changedPages(relevant)) lines.push(`${p.added ? '追加' : '更新'}  ${p.url}`);
  // A file shared by many pages changed too: say so, or the list above reads as the only pages that changed.
  if (relevant.some((c) => c.files.some((f) => sharedSiteFile(f.path)))) lines.push('更新  多くのページ（共通の部分）');
  for (const c of relevant) lines.push(`- ${commitLine(c)}`);
  return lines.join('\n');
};

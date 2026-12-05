// Starts the vault's "publish site contents" workflow every hour (docs/writing.md, docs/spec/site-v0.md).
//
// Why this exists: GitHub dropped most of that workflow's own `schedule` runs. On 2026-12-05 it ran 2–3 times a day
// instead of 24, so a diary published at 00:00 went out at 05:33. A Cloudflare Cron Trigger is not dropped like that,
// and a workflow_dispatch it sends is never skipped. The workflow's own schedule stays as a fallback.
//
// Deployed by hand (`npx wrangler deploy -c workers/vault-sync-cron/wrangler.jsonc`), not by the site's Workers
// Builds: workers/ is in the site's Build watch paths Exclude list.
//
// Secrets (dashboard: vault-sync-cron > Settings > Variables and Secrets, entered by the human):
//   GITHUB_TOKEN       fine-grained token "vault-sync-cron": only the vault repo, Actions: Read and write, no expiry.
//                      If it is revoked, every hour fails, and the failure is posted to Slack below.
//   SLACK_WEBHOOK_URL  optional: where a failed dispatch is posted (the same webhook as the build notifications).

export interface Env {
  GITHUB_TOKEN: string;
  SLACK_WEBHOOK_URL?: string;
  REPO: string;
  WORKFLOW: string;
  REF: string;
}

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

export async function dispatch(env: Env, fetchFn: Fetch = fetch): Promise<void> {
  const url = `https://api.github.com/repos/${env.REPO}/actions/workflows/${env.WORKFLOW}/dispatches`;
  const res = await fetchFn(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'vault-sync-cron',
    },
    body: JSON.stringify({ ref: env.REF }),
  });
  if (res.status === 204) return;
  const message = `vault-sync-cron: workflow_dispatch failed: ${res.status} ${(await res.text()).slice(0, 300)}`;
  if (env.SLACK_WEBHOOK_URL) {
    await fetchFn(env.SLACK_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: message }),
    });
  }
  throw new Error(message);
}

export default {
  async scheduled(_event: unknown, env: Env): Promise<void> {
    await dispatch(env);
  },
};

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dispatch, type Env } from './index.ts';

const env: Env = { GITHUB_TOKEN: 't', REPO: 'o/r', WORKFLOW: 'w.yml', REF: 'main', SLACK_WEBHOOK_URL: 'https://slack.test/hook' };

const recorder = (status: number) => {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchFn = async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(status === 204 || url.startsWith('https://slack') ? null : 'Bad credentials', {
      status: url.startsWith('https://slack') ? 200 : status,
    });
  };
  return { calls, fetchFn };
};

test('dispatches the workflow on the ref, with the token', async () => {
  const { calls, fetchFn } = recorder(204);
  await dispatch(env, fetchFn);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.github.com/repos/o/r/actions/workflows/w.yml/dispatches');
  assert.equal((calls[0].init.headers as Record<string, string>).Authorization, 'Bearer t');
  assert.deepEqual(JSON.parse(calls[0].init.body as string), { ref: 'main' });
});

test('a failed dispatch is posted to Slack and thrown', async () => {
  const { calls, fetchFn } = recorder(401);
  await assert.rejects(dispatch(env, fetchFn), /401 Bad credentials/);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].url, 'https://slack.test/hook');
  assert.match(JSON.parse(calls[1].init.body as string).text, /workflow_dispatch failed: 401/);
});

test('without a Slack webhook a failure is only thrown', async () => {
  const { calls, fetchFn } = recorder(404);
  await assert.rejects(dispatch({ ...env, SLACK_WEBHOOK_URL: undefined }, fetchFn), /404/);
  assert.equal(calls.length, 1);
});

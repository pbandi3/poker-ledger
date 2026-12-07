import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keepAlive } from '../scripts/keep-alive.mjs';

const reply = (status, body = '') => ({ ok: status >= 200 && status < 300, status, text: async () => body });

test('keepAlive reads, then writes the heartbeat row', async () => {
  const calls = [];
  const fetchFn = async (url, opts = {}) => {
    calls.push({ url, method: opts.method ?? 'GET', body: opts.body });
    return reply(opts.method === 'POST' ? 201 : 200);
  };
  const out = await keepAlive({ url: 'https://x.supabase.co', key: 'k', fetchFn, now: new Date('2026-12-07T14:00:00Z') });
  assert.deepEqual(out, { read: 200, write: 201 });
  assert.match(calls[0].url, /\/rest\/v1\/games\?/);
  assert.equal(calls[1].method, 'POST');
  assert.match(calls[1].url, /\/rest\/v1\/heartbeat$/);
  assert.deepEqual(JSON.parse(calls[1].body), { id: 1, beat_at: '2026-12-07T14:00:00.000Z' });
});

test('keepAlive fails clearly when the project is paused', async () => {
  await assert.rejects(
    keepAlive({ url: 'u', key: 'k', fetchFn: async () => reply(521) }),
    /paused/
  );
});

test('keepAlive points at the SQL file when the heartbeat table is missing', async () => {
  const fetchFn = async (url, opts = {}) => (opts.method === 'POST' ? reply(404, 'no table') : reply(200));
  await assert.rejects(keepAlive({ url: 'u', key: 'k', fetchFn }), /heartbeat\.sql/);
});

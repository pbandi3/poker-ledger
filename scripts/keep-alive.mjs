// Daily keep-alive for the Supabase free tier: one read (the site's own query)
// and one write (a single heartbeat row). Exits non-zero on any failure so the
// workflow run fails and GitHub emails you.
import { readFile } from 'node:fs/promises';
import { readSupabaseConfig } from '../src/backup.js';

export async function keepAlive({ url, key, fetchFn = fetch, now = new Date() }) {
  const headers = { apikey: key, authorization: `Bearer ${key}` };

  const read = await fetchFn(`${url}/rest/v1/games?select=id&limit=1`, { headers });
  if (!read.ok) throw new Error(`Read failed: HTTP ${read.status}. Is the project paused? Restore it from the dashboard.`);

  const write = await fetchFn(`${url}/rest/v1/heartbeat`, {
    method: 'POST',
    headers: { ...headers, 'content-type': 'application/json', prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ id: 1, beat_at: now.toISOString() }),
  });
  if (!write.ok) {
    const hint = write.status === 404 ? ' Run supabase/heartbeat.sql in the Supabase SQL Editor.' : '';
    throw new Error(`Heartbeat write failed: HTTP ${write.status}.${hint} ${await write.text()}`);
  }
  return { read: read.status, write: write.status };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { url, key } = readSupabaseConfig(await readFile(new URL('../src/supabaseClient.js', import.meta.url), 'utf8'));
  try {
    console.log('Supabase responded OK', await keepAlive({ url, key }));
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}

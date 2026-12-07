-- Keep-alive heartbeat. Run once in the Supabase SQL Editor (safe to re-run).
--
-- Supabase paused this project even though a daily read succeeded, so the
-- keep-alive workflow now also WRITES one row a day. It holds nothing private:
-- a single row with the time of the last ping.

create table if not exists heartbeat (
  id int primary key default 1 check (id = 1),
  beat_at timestamptz not null default now()
);

alter table heartbeat enable row level security;

drop policy if exists "heartbeat_select_anon" on heartbeat;
drop policy if exists "heartbeat_insert_anon" on heartbeat;
drop policy if exists "heartbeat_update_anon" on heartbeat;
create policy "heartbeat_select_anon" on heartbeat for select to anon using (true);
create policy "heartbeat_insert_anon" on heartbeat for insert to anon with check (id = 1);
create policy "heartbeat_update_anon" on heartbeat for update to anon using (id = 1) with check (id = 1);

-- No delete, like every other table.
grant select, insert, update on public.heartbeat to anon;

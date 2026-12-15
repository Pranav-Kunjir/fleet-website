-- ============================================================================
-- Fleet Pune · Event CMS, ticket tiers & event photo storage
--
-- Run in the Supabase dashboard → SQL Editor. Idempotent: safe to re-run, never
-- drops data. Requires `private.is_admin()` from the admins migration and the
-- existing `public.events` table.
--
-- What it does:
--   1. Aligns public.events / public.ticket_tiers defaults with what the CMS
--      sends (id + created_at defaults, reserved_count default 0, etc.).
--   2. Enables RLS on both tables: admins can create/read/update/delete;
--      published events (and their ticket tiers) are publicly readable.
--   3. Marks the event_page_photos bucket public and lets admins upload into it
--      through supabase.storage (no service key needed in the browser).
-- ============================================================================

-- 1. Column defaults the CMS relies on ------------------------------------
do $$
begin
  if to_regclass('public.events') is not null then
    execute 'alter table public.events add column if not exists event_location_name text';
    execute 'alter table public.events add column if not exists event_map_url text';
    execute 'alter table public.events add column if not exists event_photos jsonb default ''[]''::jsonb';
    execute 'alter table public.events alter column id set default gen_random_uuid()';
    execute 'alter table public.events alter column created_at set default now()';
    execute 'alter table public.events alter column event_end_time drop not null';
    execute 'alter table public.events alter column event_status set default ''published''';
  end if;
end $$;

create table if not exists public.ticket_tiers (
  id                 uuid        primary key default gen_random_uuid(),
  event_id           uuid        not null references public.events (id) on delete cascade,
  ticket_name        text        not null,
  ticket_description text,
  ticket_cap         integer     not null check (ticket_cap >= 0),
  ticket_price       integer     not null default 0 check (ticket_price >= 0),
  reserved_count     integer     not null default 0 check (reserved_count >= 0),
  created_at         timestamptz not null default now()
);

alter table public.ticket_tiers alter column id set default gen_random_uuid();
alter table public.ticket_tiers alter column ticket_price set default 0;
alter table public.ticket_tiers alter column reserved_count set default 0;
alter table public.ticket_tiers alter column created_at set default now();
alter table public.ticket_tiers alter column ticket_description drop not null;

create index if not exists ticket_tiers_event_id_idx
  on public.ticket_tiers (event_id);

-- Event slugs are public URLs, so keep them unique (case-insensitive).
do $$
begin
  if to_regclass('public.events') is not null
     and not exists (
       select 1 from pg_indexes
       where schemaname = 'public' and indexname = 'events_event_slug_unique'
     )
     and not exists (
       select 1 from public.events
       group by lower(event_slug)
       having count(*) > 1
     ) then
    execute 'create unique index events_event_slug_unique on public.events (lower(event_slug))';
  end if;
end $$;

-- 2. Row Level Security -----------------------------------------------------
alter table public.events enable row level security;
alter table public.ticket_tiers enable row level security;

-- events: published rows are public; admins manage everything.
drop policy if exists "events_public_read_published" on public.events;
create policy "events_public_read_published"
  on public.events
  for select
  to anon, authenticated
  using (event_status = 'published');

drop policy if exists "events_admin_read_all" on public.events;
create policy "events_admin_read_all"
  on public.events
  for select
  to authenticated
  using ((select private.is_admin()));

drop policy if exists "events_admin_insert" on public.events;
create policy "events_admin_insert"
  on public.events
  for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "events_admin_update" on public.events;
create policy "events_admin_update"
  on public.events
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "events_admin_delete" on public.events;
create policy "events_admin_delete"
  on public.events
  for delete
  to authenticated
  using ((select private.is_admin()));

-- ticket_tiers: tiers of published events are public; admins manage everything.
drop policy if exists "ticket_tiers_public_read_published" on public.ticket_tiers;
create policy "ticket_tiers_public_read_published"
  on public.ticket_tiers
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.events e
      where e.id = ticket_tiers.event_id
        and e.event_status = 'published'
    )
  );

drop policy if exists "ticket_tiers_admin_read_all" on public.ticket_tiers;
create policy "ticket_tiers_admin_read_all"
  on public.ticket_tiers
  for select
  to authenticated
  using ((select private.is_admin()));

drop policy if exists "ticket_tiers_admin_insert" on public.ticket_tiers;
create policy "ticket_tiers_admin_insert"
  on public.ticket_tiers
  for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "ticket_tiers_admin_update" on public.ticket_tiers;
create policy "ticket_tiers_admin_update"
  on public.ticket_tiers
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "ticket_tiers_admin_delete" on public.ticket_tiers;
create policy "ticket_tiers_admin_delete"
  on public.ticket_tiers
  for delete
  to authenticated
  using ((select private.is_admin()));

-- Privileges: RLS filters rows, GRANTs decide whether the table is reachable.
revoke insert, update, delete on table public.events from anon;
revoke insert, update, delete on table public.ticket_tiers from anon;
grant select on table public.events to anon, authenticated;
grant insert, update, delete on table public.events to authenticated;
grant select on table public.ticket_tiers to anon, authenticated;
grant insert, update, delete on table public.ticket_tiers to authenticated;

-- 3. Storage bucket + object policies --------------------------------------
insert into storage.buckets (id, name, public)
values ('event_page_photos', 'event_page_photos', true)
on conflict (id) do update set public = true;

drop policy if exists "event_page_photos_public_read" on storage.objects;
create policy "event_page_photos_public_read"
  on storage.objects
  for select
  to public
  using (bucket_id = 'event_page_photos');

drop policy if exists "event_page_photos_admin_insert" on storage.objects;
create policy "event_page_photos_admin_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'event_page_photos'
    and (select private.is_admin())
  );

drop policy if exists "event_page_photos_admin_update" on storage.objects;
create policy "event_page_photos_admin_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'event_page_photos'
    and (select private.is_admin())
  )
  with check (
    bucket_id = 'event_page_photos'
    and (select private.is_admin())
  );

drop policy if exists "event_page_photos_admin_delete" on storage.objects;
create policy "event_page_photos_admin_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'event_page_photos'
    and (select private.is_admin())
  );

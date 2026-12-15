-- ============================================================================
-- Fleet Pune · admin access allow-list
--
-- Run this in the Supabase dashboard → SQL Editor. It is idempotent: safe to
-- run again, and it will NOT delete the rows you already added.
--
-- Table shape the app reads:
--
--   public.admins (
--     id         uuid  primary key  → auth.users.id of the admin
--     email      text
--     created_at timestamptz
--   )
--
-- Access rule: a member is an admin if, and only if, their verified JWT `sub`
-- matches `public.admins.id`. RLS enforces that at the database level too.
-- ============================================================================

-- 1. Private schema for privileged helpers. Schemas other than `public` are not
--    exposed through the Data API, so nothing here is callable from the browser.
create schema if not exists private;

-- 2. Reconcile the table with the shape the app reads.
--
-- Fresh project   → creates the table.
-- Existing table  → renames legacy spellings in place (keeps every row, the
--                   primary key and the foreign key to auth.users).
do $$
begin
  if to_regclass('public.admins') is null then
    create table public.admins (
      id         uuid        primary key references auth.users (id) on delete cascade,
      email      text        not null,
      created_at timestamptz not null default now()
    );
  else
    -- "Email" → email
    if exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'admins' and column_name = 'Email'
    ) and not exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'admins' and column_name = 'email'
    ) then
      alter table public.admins rename column "Email" to email;
    end if;

    -- user_id → id (only if an earlier run of this script used that name)
    if exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'admins' and column_name = 'user_id'
    ) and not exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'admins' and column_name = 'id'
    ) then
      alter table public.admins rename column user_id to id;
    end if;

    if not exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'admins' and column_name = 'created_at'
    ) then
      alter table public.admins add column created_at timestamptz not null default now();
    end if;
  end if;
end $$;

-- Fail loudly rather than silently locking everyone out of the dashboard.
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'admins' and column_name = 'id'
  ) then
    raise exception 'public.admins has no id column — check the table by hand.';
  end if;
end $$;

-- 3. Primary key and foreign key to auth.users (both survive a column rename, so
--    these only fire on a table that never had them).
do $$
begin
  if not exists (
    select 1
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public' and t.relname = 'admins' and c.contype = 'p'
  ) then
    alter table public.admins add constraint admins_pkey primary key (id);
  end if;

  if not exists (
    select 1
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public' and t.relname = 'admins'
      and c.contype = 'f' and c.confrelid = 'auth.users'::regclass
  ) then
    alter table public.admins
      add constraint admins_id_fkey
      foreign key (id) references auth.users (id) on delete cascade;
  end if;
end $$;

comment on table public.admins is
  'Allow-list of members with admin access to the Fleet dashboard. Managed manually via SQL only.';

comment on column public.admins.id is
  'auth.users.id of the admin. Deleting the user removes the admin row.';
comment on column public.admins.email is
  'Email snapshot for readability. Keep in sync if a user changes their email.';

-- One admin row per email address, case-insensitive.
create unique index if not exists admins_email_lower_key
  on public.admins (lower(email));

-- 4. Row Level Security: on for every table in the exposed `public` schema.
alter table public.admins enable row level security;

-- 5. Helper used by RLS policies. SECURITY DEFINER is required here: querying
--    public.admins from a policy *on* public.admins would otherwise recurse into
--    that same policy ("infinite recursion detected in policy").
--    It only answers "is the caller an admin?", never leaks rows, and it lives
--    in the non-exposed `private` schema so it is not an API endpoint.
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admins a
    where a.id = (select auth.uid())
  );
$$;

revoke all on function private.is_admin() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

-- 6. Read policy. Admins may read the whole directory so the dashboard can list
--    the team. The "Admins can view own record" policy you created
--    (auth.uid() = id) keeps working and is simply redundant next to this one.
drop policy if exists "Admins can read the admin directory" on public.admins;
create policy "Admins can read the admin directory"
  on public.admins
  for select
  to authenticated
  using ((select private.is_admin()));

-- No INSERT / UPDATE / DELETE policies on purpose: writes stay manual, so a
-- compromised admin session still cannot add another admin.

-- 7. Privileges. RLS filters rows, GRANTs decide whether the table is reachable
--    at all. `anon` gets nothing; signed-in members get read-only access that
--    the policy then narrows to admins.
revoke all on table public.admins from anon;
revoke insert, update, delete on table public.admins from authenticated;
grant select on table public.admins to authenticated;


-- ============================================================================
-- Admin management cheat-sheet (SQL editor only)
-- ============================================================================
--
-- Add someone (they must have signed up at /login first):
--
--   insert into public.admins (id, email)
--   select u.id, u.email
--   from auth.users u
--   where u.email = 'someone@example.com'
--   on conflict (id) do nothing;
--
-- Confirm the row landed:
--
--   select id, email, created_at from public.admins;
--
-- Remove someone:
--
--   delete from public.admins where email = 'someone@example.com';
--
-- ============================================================================

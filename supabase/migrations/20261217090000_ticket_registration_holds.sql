-- ============================================================================
-- Fleet Pune · ticket registration holds & Razorpay checkout support
--
-- Run in the Supabase dashboard → SQL Editor. Idempotent: safe to re-run and
-- never drops data. Requires the existing public.registration table, the
-- `private.is_admin()` helper and the public.events / public.ticket_tiers tables.
--
-- What this adds:
--   1. Locks public.registration down: RLS on, no direct privileges for anon or
--      authenticated, FKs to events + ticket_tiers, helpful indexes.
--   2. public.reserve_ticket(...) — atomic seat hold. Locks the event and ticket
--      tier rows, expires stale pending holds, checks capacity, and inserts a
--      registration row (`pending` with a 10-minute hold for paid tiers,
--      `confirmed` immediately for free tiers). Two people racing for the last
--      seat are serialised, so only one gets it.
--   3. public.release_ticket_hold(registration_id) — cancel an unpaid hold early.
--   4. public.get_event_availability(event_id) — live spots-left per tier,
--      counting confirmed seats + unexpired pending holds.
--
-- Registration statuses used by the app:
--   pending   → seat held, payment not verified yet (hold_expires_at in future)
--   confirmed → paid (verified by /api/verify-payment) or free ticket
--   expired   → hold lapsed without payment (ignored by capacity checks)
--   cancelled → buyer dismissed checkout / released the hold
-- ============================================================================

-- 1. Table guards ------------------------------------------------------------
create table if not exists public.registration (
  id                  uuid        primary key default gen_random_uuid(),
  created_at          timestamptz default now(),
  event_id            uuid,
  ticket_id           uuid,
  attendee_name       text,
  attendee_email      text,
  attendee_number     text,
  status              text        default 'pending'::text,
  hold_expires_at     timestamptz,
  razorpay_order_id   text,
  razorpay_payment_id text,
  qr_token            uuid        default gen_random_uuid(),
  checked_in_at       timestamptz
);

alter table public.registration alter column id set default gen_random_uuid();
alter table public.registration alter column created_at set default now();
alter table public.registration alter column status set default 'pending'::text;
alter table public.registration alter column qr_token set default gen_random_uuid();

-- Foreign keys connecting a registration to its event + ticket tier.
do $$
begin
  if not exists (
    select 1
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public' and t.relname = 'registration'
      and c.contype = 'f' and c.confrelid = 'public.events'::regclass
  ) then
    alter table public.registration
      add constraint registration_event_id_fkey
      foreign key (event_id) references public.events (id) on delete cascade;
  end if;

  if not exists (
    select 1
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public' and t.relname = 'registration'
      and c.contype = 'f' and c.confrelid = 'public.ticket_tiers'::regclass
  ) then
    alter table public.registration
      add constraint registration_ticket_id_fkey
      foreign key (ticket_id) references public.ticket_tiers (id) on delete cascade;
  end if;
end $$;

create index if not exists registration_ticket_status_idx
  on public.registration (ticket_id, status, hold_expires_at);
create index if not exists registration_event_status_idx
  on public.registration (event_id, status, hold_expires_at);
create index if not exists registration_order_idx
  on public.registration (razorpay_order_id);

-- 2. Lock the table down -----------------------------------------------------
-- All reads/writes go through the SECURITY DEFINER functions below (public
-- checkout) or through the server-only secret key used by /api/* (payments).
alter table public.registration enable row level security;
revoke all on table public.registration from anon, authenticated;

-- 3. Atomic seat hold --------------------------------------------------------
create or replace function public.reserve_ticket(
  p_event_id uuid,
  p_ticket_id uuid,
  p_attendee_name text,
  p_attendee_email text,
  p_attendee_number text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event record;
  v_tier record;
  v_name text;
  v_email text;
  v_number text;
  v_now timestamptz := now();
  v_ends_at timestamptz;
  v_taken integer;
  v_event_taken integer;
  v_status text;
  v_hold_expires_at timestamptz;
  v_registration_id uuid;
  v_qr_token uuid;
begin
  v_name := btrim(coalesce(p_attendee_name, ''));
  v_email := lower(btrim(coalesce(p_attendee_email, '')));
  v_number := btrim(coalesce(p_attendee_number, ''));

  if length(v_name) < 2 or length(v_name) > 120 then
    raise exception 'INVALID_NAME';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 254 then
    raise exception 'INVALID_EMAIL';
  end if;
  if v_number !~ '^[0-9+()\-\s]+$'
     or length(regexp_replace(v_number, '[^0-9]', '', 'g')) not between 7 and 15 then
    raise exception 'INVALID_NUMBER';
  end if;

  -- Lock order is always event → ticket tier so concurrent buyers queue cleanly.
  select id, event_name, event_slug, event_status, event_cap,
         event_date, event_start_time, event_end_time
    into v_event
    from public.events
   where id = p_event_id
     for update;

  if not found then
    raise exception 'EVENT_NOT_FOUND';
  end if;

  if v_event.event_status is distinct from 'published' then
    raise exception 'EVENT_NOT_ON_SALE';
  end if;

  if v_event.event_date is not null then
    v_ends_at := (v_event.event_date
      + coalesce(v_event.event_end_time, v_event.event_start_time, time '23:59:59'))
      at time zone 'Asia/Kolkata';
    if v_ends_at <= v_now then
      raise exception 'EVENT_ENDED';
    end if;
  end if;

  select id, ticket_name, ticket_price, ticket_cap
    into v_tier
    from public.ticket_tiers
   where id = p_ticket_id
     and event_id = p_event_id
     for update;

  if not found then
    raise exception 'TICKET_NOT_FOUND';
  end if;

  -- Free seats held by people who never completed payment.
  update public.registration
     set status = 'expired'
   where ticket_id = p_ticket_id
     and status = 'pending'
     and hold_expires_at is not null
     and hold_expires_at <= v_now;

  select count(*)
    into v_taken
    from public.registration r
   where r.ticket_id = p_ticket_id
     and (
       r.status in ('confirmed', 'paid')
       or (r.status = 'pending' and r.hold_expires_at is not null and r.hold_expires_at > v_now)
     );

  if v_taken >= coalesce(v_tier.ticket_cap, 0) then
    raise exception 'TICKET_SOLD_OUT';
  end if;

  -- Overall event capacity (event_cap <= 0 / null means "no overall limit").
  if coalesce(v_event.event_cap, 0) > 0 then
    select count(*)
      into v_event_taken
      from public.registration r
     where r.event_id = p_event_id
       and (
         r.status in ('confirmed', 'paid')
         or (r.status = 'pending' and r.hold_expires_at is not null and r.hold_expires_at > v_now)
       );

    if v_event_taken >= v_event.event_cap then
      raise exception 'EVENT_FULL';
    end if;
  end if;

  if coalesce(v_tier.ticket_price, 0) <= 0 then
    v_status := 'confirmed';
    v_hold_expires_at := null;
  else
    v_status := 'pending';
    v_hold_expires_at := v_now + interval '10 minutes';
  end if;

  insert into public.registration (
    event_id, ticket_id, attendee_name, attendee_email, attendee_number,
    status, hold_expires_at
  )
  values (
    p_event_id, p_ticket_id, v_name, v_email, v_number,
    v_status, v_hold_expires_at
  )
  returning id, qr_token into v_registration_id, v_qr_token;

  return jsonb_build_object(
    'registration_id', v_registration_id,
    'status', v_status,
    'requires_payment', (v_status = 'pending'),
    'amount', case
      when v_status = 'pending' then round(v_tier.ticket_price * 100)::integer
      else 0
    end,
    'currency', 'INR',
    'hold_expires_at', v_hold_expires_at,
    'ticket_name', v_tier.ticket_name,
    'event_name', v_event.event_name,
    'event_slug', v_event.event_slug,
    'qr_token', v_qr_token
  );
end;
$$;

revoke all on function public.reserve_ticket(uuid, uuid, text, text, text) from public;
grant execute on function public.reserve_ticket(uuid, uuid, text, text, text) to anon, authenticated;

-- 4. Release an unpaid hold early -------------------------------------------
create or replace function public.release_ticket_hold(p_registration_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_updated integer;
begin
  update public.registration
     set status = 'cancelled'
   where id = p_registration_id
     and status = 'pending';

  get diagnostics v_updated = row_count;
  return v_updated > 0;
end;
$$;

revoke all on function public.release_ticket_hold(uuid) from public;
grant execute on function public.release_ticket_hold(uuid) to anon, authenticated;

-- 5. Live availability per tier ---------------------------------------------
create or replace function public.get_event_availability(p_event_id uuid)
returns table (ticket_id uuid, spots_left integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    t.id as ticket_id,
    greatest(
      0,
      coalesce(t.ticket_cap, 0) - coalesce(taken.active_count, 0)
    )::integer as spots_left
  from public.ticket_tiers t
  left join (
    select
      r.ticket_id as ticket_id,
      count(*)::integer as active_count
    from public.registration r
    where r.status in ('confirmed', 'paid')
       or (r.status = 'pending' and r.hold_expires_at is not null and r.hold_expires_at > now())
    group by r.ticket_id
  ) taken on taken.ticket_id = t.id
  where t.event_id = p_event_id;
$$;

revoke all on function public.get_event_availability(uuid) from public;
grant execute on function public.get_event_availability(uuid) to anon, authenticated;

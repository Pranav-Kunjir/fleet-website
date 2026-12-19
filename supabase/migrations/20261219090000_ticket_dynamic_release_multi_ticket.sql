-- ============================================================================
-- Fleet Pune — dynamic ticket release + multi-ticket orders
--
-- Run in the Supabase dashboard → SQL Editor. Idempotent: safe to re-run and
-- never drops existing ticket/registration data.
--
-- What this adds:
--   1. events.ticket_release_mode
--        'dynamic'  (default) → show one visible tier at a time, in release
--                                order; the next tier appears only when the
--                                current one has zero seats left.
--        'standard'           → show every visible tier at once.
--   2. ticket_tiers.is_visible, max_per_order, release_order
--   3. registration.quantity (existing rows = 1)
--   4. reserve_ticket(..., p_quantity) with tier visibility, dynamic-release,
--      tier-capacity, max-per-order and event-capacity checks. Includes a
--      legacy 5-argument wrapper for older clients.
--   5. get_event_availability / get_public_event_page updated to sum quantity
--      and expose visibility/max/order/release metadata.
-- ============================================================================

-- 1. Schema ------------------------------------------------------------------
alter table public.events
  add column if not exists ticket_release_mode text not null default 'dynamic';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'events_ticket_release_mode_check'
      and conrelid = 'public.events'::regclass
  ) then
    alter table public.events
      add constraint events_ticket_release_mode_check
      check (ticket_release_mode in ('dynamic', 'standard'));
  end if;
end $$;

alter table public.ticket_tiers
  add column if not exists is_visible boolean not null default true;
alter table public.ticket_tiers
  add column if not exists max_per_order integer not null default 5;
alter table public.ticket_tiers
  add column if not exists release_order integer not null default 0;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'ticket_tiers_max_per_order_check'
      and conrelid = 'public.ticket_tiers'::regclass
  ) then
    alter table public.ticket_tiers
      add constraint ticket_tiers_max_per_order_check
      check (max_per_order >= 1);
  end if;
end $$;

alter table public.registration
  add column if not exists quantity integer not null default 1;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'registration_quantity_check'
      and conrelid = 'public.registration'::regclass
  ) then
    alter table public.registration
      add constraint registration_quantity_check
      check (quantity >= 1);
  end if;
end $$;

create index if not exists ticket_tiers_event_release_idx
  on public.ticket_tiers (event_id, release_order);

-- Backfill release order for events whose tiers have never been ordered
-- (price ascending, then creation order, matching the previous public order).
with ranked as (
  select
    id,
    (row_number() over (
      partition by event_id
      order by ticket_price asc, created_at asc, id asc
    ))::integer - 1 as rn
  from public.ticket_tiers
)
update public.ticket_tiers t
set release_order = ranked.rn
from ranked
where t.id = ranked.id
  and not exists (
    select 1
    from public.ticket_tiers t2
    where t2.event_id = t.event_id
      and t2.release_order <> 0
  );

-- Keep the default max-per-order sensible when an existing tier has fewer
-- seats than the default cap of 5.
update public.ticket_tiers
set max_per_order = greatest(1, least(ticket_cap, max_per_order))
where ticket_cap > 0
  and max_per_order > ticket_cap;

-- 2. Atomic reservation (quantity + visibility + dynamic release) -------------
drop function if exists public.reserve_ticket(uuid, uuid, text, text, text);

create or replace function public.reserve_ticket(
  p_event_id uuid,
  p_ticket_id uuid,
  p_attendee_name text,
  p_attendee_email text,
  p_attendee_number text,
  p_quantity integer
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
  v_qty integer;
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
  v_qty := coalesce(p_quantity, 1);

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
  if v_qty < 1 then
    raise exception 'INVALID_QUANTITY';
  end if;

  -- Lock order is always event → ticket tier so concurrent buyers queue cleanly.
  select id, event_name, event_slug, event_status, event_cap,
         event_date, event_start_time, event_end_time, ticket_release_mode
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

  select id, ticket_name, ticket_price, ticket_cap,
         is_visible, max_per_order, release_order, created_at
    into v_tier
    from public.ticket_tiers
   where id = p_ticket_id
     and event_id = p_event_id
     for update;

  if not found then
    raise exception 'TICKET_NOT_FOUND';
  end if;

  if not coalesce(v_tier.is_visible, true) then
    raise exception 'TICKET_NOT_AVAILABLE';
  end if;

  if v_qty > greatest(1, coalesce(v_tier.max_per_order, 1)) then
    raise exception 'INVALID_QUANTITY';
  end if;

  -- Free seats held by people who never completed payment (whole event).
  update public.registration
     set status = 'expired'
   where event_id = p_event_id
     and status = 'pending'
     and hold_expires_at is not null
     and hold_expires_at <= v_now;

  -- Dynamic release: earlier visible tiers in release order must have zero
  -- remaining seats before this tier can be purchased.
  if v_event.ticket_release_mode = 'dynamic' then
    if exists (
      select 1
      from public.ticket_tiers t
      where t.event_id = p_event_id
        and t.is_visible
        and t.id <> p_ticket_id
        and (t.release_order, t.ticket_price, t.created_at, t.id)
            < (v_tier.release_order, v_tier.ticket_price, v_tier.created_at, v_tier.id)
        and (
          greatest(
            0,
            coalesce(t.ticket_cap, 0) - coalesce((
              select sum(r.quantity)::integer
              from public.registration r
              where r.ticket_id = t.id
                and (
                  r.status in ('confirmed', 'paid')
                  or (
                    r.status = 'pending'
                    and r.hold_expires_at is not null
                    and r.hold_expires_at > v_now
                  )
                )
            ), 0)
          )
        ) > 0
    ) then
      raise exception 'TIER_NOT_RELEASED';
    end if;
  end if;

  select coalesce(sum(r.quantity), 0)::integer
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
  if v_taken + v_qty > coalesce(v_tier.ticket_cap, 0) then
    raise exception 'INSUFFICIENT_TICKETS';
  end if;

  -- Overall event capacity (event_cap <= 0 / null means "no overall limit").
  if coalesce(v_event.event_cap, 0) > 0 then
    select coalesce(sum(r.quantity), 0)::integer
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
    if v_event_taken + v_qty > v_event.event_cap then
      raise exception 'INSUFFICIENT_TICKETS';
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
    status, hold_expires_at, quantity
  )
  values (
    p_event_id, p_ticket_id, v_name, v_email, v_number,
    v_status, v_hold_expires_at, v_qty
  )
  returning id, qr_token into v_registration_id, v_qr_token;

  return jsonb_build_object(
    'registration_id', v_registration_id,
    'status', v_status,
    'requires_payment', (v_status = 'pending'),
    'quantity', v_qty,
    'amount', case
      when v_status = 'pending' then round(v_tier.ticket_price * v_qty * 100)::integer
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

revoke all on function public.reserve_ticket(uuid, uuid, text, text, text, integer) from public;
grant execute on function public.reserve_ticket(uuid, uuid, text, text, text, integer) to anon, authenticated;

-- Backward-compatible 5-argument overload (quantity = 1) for older clients.
create or replace function public.reserve_ticket(
  p_event_id uuid,
  p_ticket_id uuid,
  p_attendee_name text,
  p_attendee_email text,
  p_attendee_number text
)
returns jsonb
language sql
security definer
set search_path = ''
as $$
  select public.reserve_ticket(
    p_event_id,
    p_ticket_id,
    p_attendee_name,
    p_attendee_email,
    p_attendee_number,
    1
  );
$$;

revoke all on function public.reserve_ticket(uuid, uuid, text, text, text) from public;
grant execute on function public.reserve_ticket(uuid, uuid, text, text, text) to anon, authenticated;

-- 3. Live availability per tier (sums ticket quantities) ----------------------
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
      coalesce(sum(r.quantity), 0)::integer as active_count
    from public.registration r
    where r.status in ('confirmed', 'paid')
       or (r.status = 'pending' and r.hold_expires_at is not null and r.hold_expires_at > now())
    group by r.ticket_id
  ) taken on taken.ticket_id = t.id
  where t.event_id = p_event_id;
$$;

revoke all on function public.get_event_availability(uuid) from public;
grant execute on function public.get_event_availability(uuid) to anon, authenticated;

-- 4. Single-round-trip public event page (visible tiers + live spots) ---------
create or replace function public.get_public_event_page(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'event',
    jsonb_build_object(
      'id', e.id,
      'event_name', e.event_name,
      'event_slug', e.event_slug,
      'event_sport', e.event_sport,
      'event_description', e.event_description,
      'event_date', e.event_date,
      'event_start_time', e.event_start_time,
      'event_end_time', e.event_end_time,
      'event_location_name', e.event_location_name,
      'event_map_url', e.event_map_url,
      'event_drive', e.event_drive,
      'event_cap', e.event_cap,
      'event_status', e.event_status,
      'event_photos', e.event_photos,
      'ticket_release_mode', e.ticket_release_mode,
      'created_at', e.created_at
    ),
    'tiers',
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', t.id,
            'event_id', t.event_id,
            'ticket_name', t.ticket_name,
            'ticket_description', t.ticket_description,
            'ticket_cap', t.ticket_cap,
            'ticket_price', t.ticket_price,
            'reserved_count', t.reserved_count,
            'is_visible', t.is_visible,
            'max_per_order', t.max_per_order,
            'release_order', t.release_order,
            'created_at', t.created_at,
            'spots_left', greatest(
              0,
              coalesce(t.ticket_cap, 0) - coalesce(taken.active_count, 0)
            )
          )
          order by t.release_order asc, t.ticket_price asc, t.created_at asc, t.id asc
        )
        from public.ticket_tiers t
        left join (
          select
            r.ticket_id,
            coalesce(sum(r.quantity), 0)::integer as active_count
          from public.registration r
          where r.status in ('confirmed', 'paid')
             or (
               r.status = 'pending'
               and r.hold_expires_at is not null
               and r.hold_expires_at > now()
             )
          group by r.ticket_id
        ) taken on taken.ticket_id = t.id
        where t.event_id = e.id
          and t.is_visible = true
      ),
      '[]'::jsonb
    )
  )
  from public.events e
  where e.event_slug = p_slug
    and e.event_status in ('published', 'sold_out', 'completed')
  limit 1;
$$;

revoke all on function public.get_public_event_page(text) from public;
grant execute on function public.get_public_event_page(text) to anon, authenticated;

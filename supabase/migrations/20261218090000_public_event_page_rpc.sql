-- ============================================================================
-- Fleet Pune · single-call public event page
--
-- Run in the Supabase dashboard → SQL Editor. Idempotent (create or replace).
--
-- The event page used to need 2 sequential PostgREST round trips:
--   1) events + embedded ticket_tiers
--   2) rpc get_event_availability
-- This function returns everything the public page needs in ONE jsonb payload:
-- the published-family event row, its ticket tiers sorted by price, and each
-- tier's live spots_left (confirmed/paid seats + unexpired pending holds).
--
-- SECURITY DEFINER is used only to count rows in public.registration (which
-- anon cannot read); the function itself returns ONLY events whose status is
-- public (published / sold_out / completed) and only the public columns.
-- Drafts are not reachable through it.
-- ============================================================================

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
            'created_at', t.created_at,
            'spots_left', greatest(
              0,
              coalesce(t.ticket_cap, 0) - coalesce(taken.active_count, 0)
            )
          )
          order by t.ticket_price asc, t.created_at asc
        )
        from public.ticket_tiers t
        left join (
          select
            r.ticket_id,
            count(*)::integer as active_count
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

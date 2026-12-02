begin;

create table if not exists site_private.profile_notification_receipts (
  owner_id uuid not null references auth.users (id) on delete cascade,
  event_key text not null,
  seen_through timestamptz not null,
  primary key (owner_id, event_key)
);
alter table site_private.profile_notification_receipts enable row level security;
revoke all on site_private.profile_notification_receipts from public, anon, authenticated;

create index if not exists direct_messages_recipient_notifications
  on site_private.direct_messages (recipient_id, sent_at desc);

create or replace function site_private.profile_notification_events(viewer uuid)
returns table (event_key text, kind text, event_at timestamptz, peer uuid, unread boolean)
language sql stable set search_path = ''
as $$
  with cutoff as (select statement_timestamp() - interval '90 days' as since),
  messages as (
    select distinct on (m.sender_id) m.sender_id, m.sent_at, m.read_at
    from site_private.direct_messages m, cutoff c
    where m.recipient_id = viewer and m.sent_at >= c.since
    order by m.sender_id, m.id desc
  ), items as (
    select 'message'::text as kind, m.sender_id as peer, m.sent_at as event_at, m.read_at is null as unread
    from messages m
    union all
    select r.kind, r.actor_id, r.created_at, true
    from site_private.profile_reactions r, cutoff c
    where r.profile_id = viewer and r.created_at >= c.since
    union all
    select case when f.accepted then 'friend_accepted' else 'friend_request' end,
      case when f.profile_low = viewer then f.profile_high else f.profile_low end, f.changed_at, true
    from site_private.profile_friendships f, cutoff c
    where viewer in (f.profile_low, f.profile_high) and f.changed_at >= c.since
      and ((f.accepted and f.requester_id = viewer) or (not f.accepted and f.requester_id <> viewer))
  ), keyed as (
    select i.*, i.kind || ':' || i.peer::text as key from items i
    where not site_private.social_pair_blocked(viewer, i.peer)
  )
  select i.key, i.kind, i.event_at, i.peer,
    i.unread and i.event_at > coalesce(r.seen_through, '-infinity'::timestamptz)
      and i.event_at > coalesce(a.seen_through, '-infinity'::timestamptz)
  from keyed i
  left join site_private.profile_notification_receipts r on r.owner_id = viewer and r.event_key = i.key
  left join site_private.profile_notification_receipts a on a.owner_id = viewer and a.event_key = 'all'
$$;
revoke all on function site_private.profile_notification_events(uuid) from public, anon, authenticated;

create or replace function public.list_profile_notifications(
  only_unread boolean default false, before_at timestamptz default null, before_key text default null
)
returns jsonb language sql stable security definer set search_path = ''
as $$
  with viewer as (select auth.uid() as id),
  events as (select e.* from viewer v cross join lateral site_private.profile_notification_events(v.id) e),
  page as (
    select e.* from events e
    where (not coalesce(only_unread, false) or e.unread)
      and (before_at is null or (e.event_at, e.event_key) < (before_at, coalesce(before_key, '')))
    order by e.event_at desc, e.event_key desc limit 25
  ), rows as (
    select e.event_key, e.kind, e.event_at, e.unread,
      case when e.kind = 'message' then e.peer end as conversation,
      nullif(p.display_name, '') as display_name, p.handle
    from page e
    left join public.account_profiles p on p.user_id = e.peer and p.is_public
  )
  select jsonb_build_object(
    'checked_at', statement_timestamp(),
    'unread', (select count(*) from events where unread),
    'items', coalesce((select jsonb_agg(to_jsonb(r) order by r.event_at desc, r.event_key desc) from rows r), '[]'::jsonb),
    'news_seen', coalesce((select jsonb_agg(s.event_key) from site_private.profile_notification_receipts s
      where s.owner_id = v.id and s.event_key like 'news:%'), '[]'::jsonb)
  ) from viewer v where v.id is not null
$$;

create or replace function public.mark_profile_notifications_seen(
  seen_at timestamptz, seen_event text default null, seen_news text[] default '{}', mark_all boolean default false
)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
  latest timestamptz := least(seen_at, statement_timestamp());
begin
  if viewer is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  if seen_at is null or not isfinite(seen_at) or coalesce(cardinality(seen_news), 0) > 24
    or (coalesce(mark_all, false) and seen_event is not null) then
    raise exception 'Invalid notification receipt' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(20261205, hashtext(viewer::text));
  if mark_all then
    insert into site_private.profile_notification_receipts as r (owner_id, event_key, seen_through)
    values (viewer, 'all', latest)
    on conflict (owner_id, event_key) do update set seen_through = greatest(r.seen_through, excluded.seen_through);
  elsif seen_event is not null then
    insert into site_private.profile_notification_receipts as r (owner_id, event_key, seen_through)
    select viewer, e.event_key, latest
    from site_private.profile_notification_events(viewer) e where e.event_key = seen_event
    on conflict (owner_id, event_key) do update set seen_through = greatest(r.seen_through, excluded.seen_through);
  end if;
  insert into site_private.profile_notification_receipts as r (owner_id, event_key, seen_through)
  select viewer, n.key, statement_timestamp()
  from (select distinct key from unnest(seen_news) as u(key) where key ~ '^news:[0-9a-f]{24}$') n
  on conflict (owner_id, event_key) do update set seen_through = excluded.seen_through;
  delete from site_private.profile_notification_receipts r where r.owner_id = viewer and (
    (r.event_key not like 'news:%' and r.event_key <> 'all' and r.seen_through < statement_timestamp() - interval '90 days')
    or r.event_key in (select n.event_key from site_private.profile_notification_receipts n
      where n.owner_id = viewer and n.event_key like 'news:%' order by n.seen_through desc, n.event_key offset 48)
  );
end;
$$;

revoke all on function public.list_profile_notifications(boolean, timestamptz, text),
  public.mark_profile_notifications_seen(timestamptz, text, text[], boolean) from public, anon, authenticated;
grant execute on function public.list_profile_notifications(boolean, timestamptz, text),
  public.mark_profile_notifications_seen(timestamptz, text, text[], boolean) to authenticated;

commit;

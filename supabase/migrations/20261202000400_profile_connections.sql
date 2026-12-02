begin;

create table if not exists site_private.profile_reactions (
  actor_id uuid not null references auth.users (id) on delete cascade,
  profile_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('follow', 'like')),
  created_at timestamptz not null default clock_timestamp(),
  primary key (actor_id, profile_id, kind),
  check (actor_id <> profile_id)
);
create index if not exists profile_reactions_received on site_private.profile_reactions (profile_id, kind);

create table if not exists site_private.profile_friendships (
  profile_low uuid not null references auth.users (id) on delete cascade,
  profile_high uuid not null references auth.users (id) on delete cascade,
  requester_id uuid not null references auth.users (id) on delete cascade,
  accepted boolean not null default false,
  changed_at timestamptz not null default clock_timestamp(),
  primary key (profile_low, profile_high),
  check (profile_low < profile_high and requester_id in (profile_low, profile_high))
);
create index if not exists profile_friendships_high on site_private.profile_friendships (profile_high);
create index if not exists profile_friendships_pending on site_private.profile_friendships (requester_id) where not accepted;

create table if not exists site_private.profile_views (
  profile_id uuid not null references auth.users (id) on delete cascade,
  viewer_id uuid not null references auth.users (id) on delete cascade,
  last_seen_on date not null,
  total bigint not null check (total > 0),
  primary key (profile_id, viewer_id),
  check (profile_id <> viewer_id)
);

alter table site_private.profile_reactions enable row level security;
alter table site_private.profile_friendships enable row level security;
alter table site_private.profile_views enable row level security;
revoke all on site_private.profile_reactions, site_private.profile_friendships, site_private.profile_views
  from public, anon, authenticated;

create or replace function site_private.public_social_profile(profile_handle text)
returns uuid language sql stable set search_path = ''
as $$
  select p.user_id from public.account_profiles p
  left join site_private.creator_account c on c.user_id = p.user_id
  where p.is_public and (p.handle = profile_handle or (profile_handle = '@creator' and c.user_id is not null))
$$;
revoke all on function site_private.public_social_profile(text) from public, anon, authenticated;

create or replace function site_private.social_pair_blocked(actor uuid, peer uuid)
returns boolean language sql stable set search_path = ''
as $$
  select exists (
    select 1 from site_private.message_blocks b
    where (b.owner_id, b.peer_id) in ((actor, peer), (peer, actor))
  )
$$;
revoke all on function site_private.social_pair_blocked(uuid, uuid) from public, anon, authenticated;

create or replace function public.read_profile_social(profile_handle text default null)
returns jsonb language sql stable security definer set search_path = ''
as $$
  with actor as (select auth.uid() as id),
  subject as (
    select case when profile_handle is null then a.id else site_private.public_social_profile(profile_handle) end as id,
      a.id as viewer
    from actor a
  )
  select jsonb_build_object(
    'followers', (select count(*) from site_private.profile_reactions r where r.profile_id = s.id and r.kind = 'follow'),
    'likes', (select count(*) from site_private.profile_reactions r where r.profile_id = s.id and r.kind = 'like'),
    'friends', (select count(*) from site_private.profile_friendships f
      where f.accepted and (f.profile_low = s.id or f.profile_high = s.id)),
    'views', (select coalesce(sum(v.total), 0) from site_private.profile_views v where v.profile_id = s.id),
    'owner', s.viewer is not distinct from s.id,
    'can_interact', s.viewer is not null and s.viewer <> s.id and not site_private.social_pair_blocked(s.viewer, s.id),
    'can_request', exists (select 1 from public.account_profiles p where p.user_id = s.viewer and p.is_public),
    'following', exists (select 1 from site_private.profile_reactions r
      where r.actor_id = s.viewer and r.profile_id = s.id and r.kind = 'follow'),
    'liked', exists (select 1 from site_private.profile_reactions r
      where r.actor_id = s.viewer and r.profile_id = s.id and r.kind = 'like'),
    'friend_status', coalesce(case when f.accepted then 'friends'
      when f.requester_id = s.viewer then 'outgoing' when f.requester_id = s.id then 'incoming' end, 'none'),
    'incoming', case when s.viewer = s.id then (
      select count(*) from site_private.profile_friendships pending
      where not pending.accepted and pending.requester_id <> s.id
        and (pending.profile_low = s.id or pending.profile_high = s.id)
    ) else 0 end
  )
  from subject s
  left join site_private.profile_friendships f
    on f.profile_low = least(s.viewer, s.id) and f.profile_high = greatest(s.viewer, s.id)
  where s.id is not null
$$;
revoke all on function public.read_profile_social(text) from public, anon, authenticated;
grant execute on function public.read_profile_social(text) to anon, authenticated;

create or replace function public.record_profile_view(profile_handle text)
returns void language sql security definer set search_path = ''
as $$
  insert into site_private.profile_views (profile_id, viewer_id, last_seen_on, total)
  select t.profile_id, t.viewer, (clock_timestamp() at time zone 'UTC')::date, 1
  from (select site_private.public_social_profile(profile_handle) as profile_id, auth.uid() as viewer) t
  where t.profile_id is not null and t.viewer is not null and t.profile_id <> t.viewer
  on conflict (profile_id, viewer_id) do update
    set last_seen_on = excluded.last_seen_on, total = profile_views.total + 1
    where profile_views.last_seen_on < excluded.last_seen_on
$$;
revoke all on function public.record_profile_view(text) from public, anon, authenticated;
grant execute on function public.record_profile_view(text) to authenticated;

create or replace function public.update_profile_social(profile_handle text, social_peer uuid, action text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  peer uuid;
  low_id uuid;
  high_id uuid;
begin
  if actor is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  if action is null or action not in ('follow','unfollow','like','unlike','request','cancel','accept','decline','remove')
    or (profile_handle is null) = (social_peer is null)
    or (social_peer is not null and action not in ('unfollow','cancel','accept','decline','remove'))
  then raise exception 'Invalid profile action' using errcode = '22023'; end if;

  peer := coalesce(social_peer, site_private.public_social_profile(profile_handle));
  if peer is null or peer = actor then raise exception 'Profile unavailable' using errcode = '42501'; end if;
  low_id := least(actor, peer);
  high_id := greatest(actor, peer);
  if action = 'request' then perform pg_advisory_xact_lock(20261204, hashtext(actor::text)); end if;
  perform pg_advisory_xact_lock(20261203, hashtext(low_id::text || high_id::text));

  if action in ('follow','like','request','accept') and
    (site_private.social_pair_blocked(actor, peer)
      or not exists (select 1 from public.account_profiles p where p.user_id = peer and p.is_public))
  then raise exception 'Profile unavailable' using errcode = '42501'; end if;
  if action in ('request','accept') and
    not exists (select 1 from public.account_profiles p where p.user_id = actor and p.is_public)
  then raise exception 'Public profile required' using errcode = '42501'; end if;

  case action
    when 'follow', 'like' then
      insert into site_private.profile_reactions (actor_id, profile_id, kind)
      values (actor, peer, action) on conflict do nothing;
    when 'unfollow', 'unlike' then
      delete from site_private.profile_reactions r
      where r.actor_id = actor and r.profile_id = peer and r.kind = substr(action, 3);
    when 'request' then
      if not exists (select 1 from site_private.profile_friendships f where f.profile_low = low_id and f.profile_high = high_id) then
        if (select count(*) from site_private.profile_friendships f where f.requester_id = actor and not f.accepted) >= 30
        then raise exception 'Too many active requests' using errcode = '54000'; end if;
        insert into site_private.profile_friendships (profile_low, profile_high, requester_id)
        values (low_id, high_id, actor);
      end if;
    when 'accept' then
      update site_private.profile_friendships f set accepted = true, changed_at = clock_timestamp()
      where f.profile_low = low_id and f.profile_high = high_id and not f.accepted and f.requester_id = peer;
    when 'cancel', 'decline', 'remove' then
      delete from site_private.profile_friendships f where f.profile_low = low_id and f.profile_high = high_id
        and ((action = 'remove' and f.accepted) or (not f.accepted and
          ((action = 'cancel' and f.requester_id = actor) or (action = 'decline' and f.requester_id = peer))));
  end case;
  if profile_handle is not null then return public.read_profile_social(profile_handle); end if;
  return null;
end;
$$;
revoke all on function public.update_profile_social(text, uuid, text) from public, anon, authenticated;
grant execute on function public.update_profile_social(text, uuid, text) to authenticated;

create or replace function public.list_profile_connections(connection_kind text default 'friends', page_offset integer default 0)
returns table (peer uuid, handle text, display_name text, avatar text, is_creator boolean)
language sql stable security definer set search_path = ''
as $$
  with actor as (select auth.uid() as id),
  connections as (
    select case when f.profile_low = a.id then f.profile_high else f.profile_low end as peer, f.changed_at
    from site_private.profile_friendships f, actor a
    where (f.profile_low = a.id or f.profile_high = a.id)
      and ((connection_kind = 'friends' and f.accepted) or (not f.accepted and
        ((connection_kind = 'incoming' and f.requester_id <> a.id) or
         (connection_kind = 'outgoing' and f.requester_id = a.id))))
    union all
    select case when r.actor_id = a.id then r.profile_id else r.actor_id end, r.created_at
    from site_private.profile_reactions r, actor a
    where r.kind = 'follow' and
      ((connection_kind = 'following' and r.actor_id = a.id) or (connection_kind = 'followers' and r.profile_id = a.id))
  ),
  matched as (
    select c.peer, c.changed_at from connections c
    order by c.changed_at desc, c.peer
    limit 21 offset least(greatest(coalesce(page_offset, 0), 0), 10000)
  )
  select m.peer, p.handle, p.display_name, site_private.read_profile_art(p.user_id)->>'avatar', c.user_id is not null
  from matched m
  left join public.account_profiles p on p.user_id = m.peer and p.is_public
  left join site_private.creator_account c on c.user_id = p.user_id
  order by m.changed_at desc, m.peer
$$;
revoke all on function public.list_profile_connections(text, integer) from public, anon, authenticated;
grant execute on function public.list_profile_connections(text, integer) to authenticated;

commit;

-- Only process the initial confirmation of a new registration. A signup
-- preference is never an identity, role or source of public profile text.
create or replace function site_private.new_viewer_card()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  alias_id text;
begin
  if new.email_confirmed_at is null or new.is_anonymous or new.deleted_at is not null
     or (tg_op = 'UPDATE' and old.email_confirmed_at is not null)
     or (new.raw_user_meta_data->'community_profile') is distinct from 'true'::jsonb then
    return new;
  end if;
  for attempt in 1..3 loop
    alias_id := left(replace(gen_random_uuid()::text, '-', ''), 12);
    insert into public.account_profiles(user_id, handle, display_name, is_public, show_in_directory, allow_messages)
    values (new.id, 'viewer_' || alias_id, 'Viewer ' || upper(left(alias_id, 5)), true, true, true)
    on conflict do nothing;
    exit when found or exists (select from public.account_profiles where user_id = new.id);
  end loop;
  return new;
exception when others then
  -- A profile problem must never lock a viewer out of their account.
  raise warning 'Viewer card setup failed (%)', sqlstate;
  return new;
end;
$$;
revoke all on function site_private.new_viewer_card() from public, anon, authenticated;
create trigger ha_new_viewer_card after insert or update of email_confirmed_at on auth.users
  for each row execute function site_private.new_viewer_card();

-- The public endpoints are invokers. Their callees are in an unexposed
-- schema with only two narrow authenticated entry points.
create schema community_private;
revoke all on schema community_private from public, anon, authenticated;
grant usage on schema community_private to authenticated;

create table site_private.community_entries (
  id bigint generated always as identity primary key,
  author uuid not null references auth.users(id) on delete cascade,
  parent_id bigint references site_private.community_entries(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1200 and body ~ '[^[:space:]]'),
  spoiler boolean not null default false,
  nonce uuid not null,
  created_at timestamptz not null default clock_timestamp(),
  unique (author, nonce)
);
create index community_parent on site_private.community_entries(parent_id, id desc);
create index community_author on site_private.community_entries(author, id desc);
create table site_private.community_hearts (
  post_id bigint not null references site_private.community_entries(id) on delete cascade,
  actor uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default clock_timestamp(),
  primary key (post_id, actor)
);
create index community_by_actor on site_private.community_hearts(actor, created_at desc);
alter table site_private.community_entries enable row level security;
alter table site_private.community_hearts enable row level security;
revoke all on site_private.community_entries, site_private.community_hearts from public, anon, authenticated;

create function site_private.in_community(member_id uuid)
returns boolean language sql stable set search_path = ''
as $$
  select exists (select from public.account_profiles p
    where p.user_id = member_id and p.is_public and p.show_in_directory)
$$;
revoke all on function site_private.in_community(uuid) from public, anon, authenticated;

create function community_private.feed(scope text, thread_id bigint, before_id bigint, by_handle text)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
  host_id uuid;
  moderator boolean;
begin
  if viewer is null then raise insufficient_privilege; end if;
  if scope is null or scope not in ('all','following','mine','author') then raise invalid_parameter_value; end if;
  moderator := exists(select from site_private.creator_account where user_id = viewer);
  if thread_id is not null then
    select author into host_id from site_private.community_entries
      where id = thread_id and parent_id is null;
    if host_id is null or not site_private.in_community(host_id)
        or site_private.social_pair_blocked(viewer,host_id) then return null; end if;
  end if;
  return (
    with matches as materialized (
      select e.*, p.handle, p.display_name, c.user_id is not null as is_creator
      from site_private.community_entries e
      join public.account_profiles p on p.user_id = e.author
      left join site_private.creator_account c on c.user_id = e.author
      where (before_id is null or e.id < before_id)
        and case
          when thread_id is not null then (e.id = thread_id and before_id is null or e.parent_id = thread_id)
            and not site_private.social_pair_blocked(host_id,e.author)
          when scope = 'mine' then e.author = viewer
          when scope = 'author' then e.parent_id is null and p.handle = by_handle
          when scope = 'following' then e.parent_id is null and exists (
            select from site_private.profile_reactions r
            where r.actor_id = viewer and r.profile_id = e.author and r.kind = 'follow')
          else e.parent_id is null end
        and ((scope = 'mine' and thread_id is null and e.author = viewer) or (p.is_public and p.show_in_directory))
        and not site_private.social_pair_blocked(viewer,e.author)
      order by (e.id = thread_id) desc, e.id desc limit 17
    ), page as (select * from matches order by (id = thread_id) desc, id desc limit 16),
    entries as (
      select e.id as sort_id, jsonb_build_object(
        'id', e.id::text, 'parent', e.parent_id::text, 'body', e.body, 'spoiler', e.spoiler,
        'created_at', e.created_at, 'handle', e.handle, 'display_name', e.display_name,
        'avatar',site_private.read_profile_art(e.author)->>'avatar', 'is_creator',e.is_creator,
        'mine', e.author = viewer, 'can_delete', e.author = viewer or moderator or coalesce(host_id = viewer,false),
        'liked', exists(select from site_private.community_hearts h where h.post_id=e.id and h.actor=viewer),
        'likes', (select count(*) from site_private.community_hearts h where h.post_id=e.id
          and site_private.in_community(h.actor) and not site_private.social_pair_blocked(h.actor,viewer)
          and not site_private.social_pair_blocked(h.actor,e.author)),
        'replies', (select count(*) from site_private.community_entries r where r.parent_id=e.id
          and site_private.in_community(r.author) and not site_private.social_pair_blocked(r.author,viewer)
          and not site_private.social_pair_blocked(r.author,e.author))
      ) as entry from page e
    )
    select jsonb_build_object('items',coalesce(
      (select jsonb_agg(entry order by (sort_id = thread_id) desc,sort_id desc) from entries),'[]'::jsonb),
      'can_post',site_private.in_community(viewer), 'more',(select count(*)>16 from matches))
  );
end;
$$;

create function community_private.act(operation text,target_id bigint,content text,has_spoiler boolean,request_nonce uuid)
returns text language plpgsql security definer set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
  host_id uuid;
  entry_id bigint;
begin
  if viewer is null then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(20261220,hashtext(viewer::text));
  if operation = 'delete' then
    delete from site_private.community_entries e where e.id = target_id and (
      e.author = viewer or exists(select from site_private.creator_account where user_id = viewer)
      or exists(select from site_private.community_entries p where p.id = e.parent_id and p.author = viewer));
    if not found then raise insufficient_privilege; end if;
    return target_id::text;
  elsif operation = 'unlike' then
    delete from site_private.community_hearts where actor = viewer and post_id = target_id;
    return target_id::text;
  end if;
  if not site_private.in_community(viewer) then raise insufficient_privilege; end if;
  if operation in ('reply','like') then
    select author into host_id from site_private.community_entries where id=target_id and parent_id is null for key share;
    if host_id is null or not site_private.in_community(host_id)
      or site_private.social_pair_blocked(host_id,viewer) then raise insufficient_privilege; end if;
  elsif operation is distinct from 'post' or target_id is not null then
    raise invalid_parameter_value;
  end if;
  if operation = 'like' then
    if viewer = host_id then raise invalid_parameter_value; end if;
    if (select count(*) from site_private.community_hearts where actor=viewer
        and created_at > now() - interval '1 minute') >= 40 then raise sqlstate 'P0429'; end if;
    insert into site_private.community_hearts (post_id,actor) values (target_id,viewer) on conflict do nothing;
    return target_id::text;
  end if;
  if request_nonce is null or content is null or char_length(content)>1200 or content !~ '[^[:space:]]' then
    raise invalid_parameter_value;
  end if;
  select id into entry_id from site_private.community_entries where author=viewer and nonce=request_nonce;
  if found then return entry_id::text; end if;
  if (select count(*) from site_private.community_entries where author=viewer
      and created_at > now() - interval '1 minute') >= 8 then raise sqlstate 'P0429'; end if;
  insert into site_private.community_entries(author,parent_id,body,spoiler,nonce)
  values(viewer,target_id,btrim(content),coalesce(has_spoiler,false),request_nonce) returning id into entry_id;
  return entry_id::text;
end;
$$;

create function public.community_feed(scope text default 'all', thread_id bigint default null,
  before_id bigint default null, by_handle text default null)
returns jsonb language sql stable security invoker set search_path = ''
as $$ select community_private.feed(scope,thread_id,before_id,by_handle) $$;

create function public.community_action(operation text,target_id bigint default null,content text default null,
  has_spoiler boolean default false,request_nonce uuid default null)
returns text language sql security invoker set search_path = ''
as $$ select community_private.act(operation,target_id,content,has_spoiler,request_nonce) $$;

revoke all on function community_private.feed(text,bigint,bigint,text), community_private.act(text,bigint,text,boolean,uuid),
  public.community_feed(text,bigint,bigint,text), public.community_action(text,bigint,text,boolean,uuid) from public, anon;
grant execute on function community_private.feed(text,bigint,bigint,text), community_private.act(text,bigint,text,boolean,uuid),
  public.community_feed(text,bigint,bigint,text), public.community_action(text,bigint,text,boolean,uuid) to authenticated;

-- Keep the existing RPCs, receipts and Android device grants.
create or replace function public.search_public_profiles(query_text text default '', page_offset integer default 0)
returns table (handle text, display_name text, bio text, avatar text, profile_theme text,
  is_creator boolean, allow_messages boolean)
language sql stable security definer set search_path = ''
as $$
  with search as (
    select replace(lower(btrim(regexp_replace(left(coalesce(query_text, ''), 80),
      '[[:space:]]+', ' ', 'g'))), 'ё', 'е') as term
  ),
  terms as (
    select term, left(term, 1) = '@' as handle_only, ltrim(term, '@') as nickname
    from search
  ),
  matches as (
    select p.user_id, p.handle, p.display_name, p.bio, p.profile_theme, p.allow_messages, p.directory_listed_at,
      case
        when p.handle = q.nickname then 0
        when n.name = q.term then 1
        when strpos(p.handle, q.nickname) = 1 then 2
        when strpos(n.name, q.term) = 1 then 3
        else 4
      end as rank
    from public.account_profiles p
    cross join terms q
    cross join lateral (
      select replace(lower(btrim(regexp_replace(p.display_name, '[[:space:]]+', ' ', 'g'))), 'ё', 'е') as name
    ) n
    where p.is_public and p.show_in_directory
      and (auth.uid() is null or not site_private.social_pair_blocked(auth.uid(),p.user_id))
      and (q.term = '' or (not q.handle_only and n.name = q.term) or
        (char_length(q.nickname) >= 2 and
          (strpos(p.handle, q.nickname) > 0 or (not q.handle_only and strpos(n.name, q.term) > 0))))
    order by rank, p.directory_listed_at desc, p.handle
    limit 25 offset greatest(coalesce(page_offset, 0), 0)
  )
  select m.handle, m.display_name, m.bio, site_private.read_profile_art(m.user_id)->>'avatar', m.profile_theme,
    c.user_id is not null, m.allow_messages and m.user_id is distinct from auth.uid()
  from matches m
  left join site_private.creator_account c on c.user_id = m.user_id
  order by m.rank, m.directory_listed_at desc, m.handle
$$;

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
  ), activity as (
    select 'reply'::text as kind, r.author as peer, max(r.created_at) as event_at, p.id
    from site_private.community_entries p join site_private.community_entries r on r.parent_id=p.id
    where p.author=viewer and r.author<>viewer and r.created_at >= (select since from cutoff)
    group by r.author,p.id
    union all
    select 'post_like', h.actor, h.created_at, p.id from site_private.community_entries p
    join site_private.community_hearts h on h.post_id=p.id
    where p.author=viewer and h.created_at >= (select since from cutoff)
  ), keyed as (
    select i.*, i.kind || ':' || i.peer::text as key from items i
    where not site_private.social_pair_blocked(viewer, i.peer)
    union all
    select e.kind,e.peer,e.event_at,true,e.kind || ':' || e.id::text || ':' || e.peer::text
    from activity e where site_private.in_community(viewer) and site_private.in_community(e.peer)
      and not site_private.social_pair_blocked(viewer,e.peer)
  )
  select i.key, i.kind, i.event_at, i.peer,
    i.unread and i.event_at > coalesce(r.seen_through, '-infinity'::timestamptz)
      and i.event_at > coalesce(a.seen_through, '-infinity'::timestamptz)
  from keyed i
  left join site_private.profile_notification_receipts r on r.owner_id = viewer and r.event_key = i.key
  left join site_private.profile_notification_receipts a on a.owner_id = viewer and a.event_key = 'all'
$$;

create or replace function public.poll_android_notifications(device_token text, since_at timestamptz default null)
returns jsonb language sql stable security definer set search_path = ''
as $$
  with device as (
    select d.owner_id, d.registered_at
    from site_private.android_notification_devices d
    where device_token ~ '^[0-9a-f]{64}$' and d.token_hash = sha256(convert_to(device_token, 'UTF8'))
      and d.expires_at > statement_timestamp()
  ), recent as (
    select encode(sha256(convert_to(e.event_key, 'UTF8')), 'hex') as event_key,
      e.kind, e.event_at, case when e.kind = 'message' then e.peer end as conversation,
      case when e.kind in ('post_like','reply') then split_part(e.event_key, ':', 2) end as post_id
    from device d cross join lateral site_private.profile_notification_events(d.owner_id) e
    where e.unread and e.event_at >= greatest(d.registered_at,
      least(since_at, statement_timestamp()) - interval '3 minutes')
    order by e.event_at desc, e.event_key desc limit 64
  )
  select jsonb_build_object('checked_at', statement_timestamp(),
    'events', coalesce((select jsonb_agg(to_jsonb(r) order by r.event_at desc, r.event_key desc) from recent r), '[]'::jsonb),
    'news_seen', coalesce((select jsonb_agg(r.event_key) from site_private.profile_notification_receipts r
      where r.owner_id = d.owner_id and r.event_key like 'news:%'), '[]'::jsonb))
  from device d
$$;

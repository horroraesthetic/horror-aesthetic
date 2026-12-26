-- Only members may read a room. Membership and read positions stay private.
create table site_private.film_clubs (
  id text primary key default gen_random_uuid()::text,
  founder uuid references auth.users on delete cascade,
  title text not null check (char_length(title) between 3 and 48),
  topic text not null default '' check (char_length(topic)<=160),
  cover smallint not null check (cover between 0 and 5),
  created_at timestamptz not null default clock_timestamp(),
  creation_id uuid,
  archived boolean not null default false,
  unique(founder,creation_id)
);
insert into site_private.film_clubs(id,title,cover) values
  ('kaidan','J-Horror',0),('tapes','Found footage',1),('slasher','Slashers',2),
  ('folklore','Folk horror',3),('mind','Psychological horror',4),('midnight','Midnight screenings',5);

create table site_private.club_members (
  club_id text references site_private.film_clubs on delete cascade,
  member_id uuid references auth.users on delete cascade,
  last_seen bigint not null default 0,
  primary key(club_id,member_id)
);
create index club_members_by_viewer on site_private.club_members(member_id,club_id);

create table site_private.club_messages (
  id bigint generated always as identity primary key,
  club_id text not null references site_private.film_clubs on delete cascade,
  author uuid not null references auth.users on delete cascade,
  body text not null check (char_length(body) between 1 and 1200 and body ~ '[^[:space:]]'),
  spoiler boolean not null default false,
  film_id text check(film_id ~ '^[a-z0-9_-]{1,120}$'),
  nonce uuid not null,
  created_at timestamptz not null default clock_timestamp(),
  unique(author,nonce)
);
create index club_messages_page on site_private.club_messages(club_id,id desc);
create index club_messages_rate on site_private.club_messages(author,created_at desc);

create table site_private.club_likes (
  message_id bigint references site_private.club_messages on delete cascade,
  actor uuid references auth.users on delete cascade,
  primary key(message_id,actor)
);
create index club_likes_by_actor on site_private.club_likes(actor);

alter table site_private.film_clubs enable row level security;
alter table site_private.club_members enable row level security;
alter table site_private.club_messages enable row level security;
alter table site_private.club_likes enable row level security;
revoke all on site_private.film_clubs,site_private.club_members,site_private.club_messages,site_private.club_likes
  from public,anon,authenticated;

create function site_private.club_visible(viewer uuid, founder uuid)
returns boolean language sql stable set search_path='' as $$
  select founder is null or (site_private.in_community(founder) and not site_private.social_pair_blocked(viewer,founder))
$$;
revoke all on function site_private.club_visible(uuid,uuid) from public,anon,authenticated;

create function community_private.film_clubs(op text, room text, payload jsonb)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
  viewer uuid:=auth.uid();
  eligible boolean;
  moderator boolean;
  joined boolean;
  target site_private.film_clubs;
  msg_id bigint;
  who uuid;
  token uuid;
  page_before bigint;
begin
  if viewer is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false) then raise insufficient_privilege; end if;
  eligible:=site_private.in_community(viewer);
  moderator:=exists(select from site_private.creator_account where user_id=viewer);

  if op='create' then
    if not eligible then raise insufficient_privilege; end if;
    token:=(payload->>'nonce')::uuid;
    if token is null or coalesce(btrim(payload->>'title'),'') !~ '[^[:space:]]' then raise invalid_parameter_value; end if;
    perform pg_advisory_xact_lock(2601,hashtext(viewer::text));
    select * into target from site_private.film_clubs where founder=viewer and creation_id=token;
    if not found then
      if (select count(*) from site_private.film_clubs where founder=viewer
          and (not archived or created_at>now()-interval '24 hours'))>=3 then raise sqlstate 'P0429'; end if;
      insert into site_private.film_clubs(founder,creation_id,title,topic,cover)
        values(viewer,token,btrim(payload->>'title'),btrim(coalesce(payload->>'topic','')),(payload->>'cover')::smallint)
        returning * into target;
      insert into site_private.club_members(club_id,member_id) values(target.id,viewer);
    end if;
    return jsonb_build_object('id',target.id);
  end if;

  if op in ('list','unread') then
    return (
      with visible as (
        select c.*, m.last_seen from site_private.film_clubs c
        left join site_private.club_members m on m.club_id=c.id and m.member_id=viewer and eligible
        where not c.archived and site_private.club_visible(viewer,c.founder)
          and (op='list' or m.member_id is not null)
      ), entries as (
        select id, title,topic,cover,created_at,founder is null as official,last_seen is not null as joined,
          case when op='list' then (select count(*) from site_private.club_members m where m.club_id=c.id
            and site_private.in_community(m.member_id) and not site_private.social_pair_blocked(viewer,m.member_id)) end as members,
          case when last_seen is not null then (select count(*) from (
            select 1 from site_private.club_messages x where x.club_id=c.id and x.id>c.last_seen and x.author<>viewer
              and site_private.club_visible(viewer,x.author) limit 100) q) else 0 end as unread
        from visible c
      )
      select case when op='unread' then to_jsonb(coalesce(sum(unread),0))
        else jsonb_build_object('eligible',eligible,'items',coalesce(jsonb_agg(entries
          order by entries.joined desc, unread desc,official desc,case when official then cover end,created_at desc),'[]'::jsonb)) end
      from entries
    );
  end if;

  if op in ('read','seen') then
    select * into target from site_private.film_clubs where id=room;
  else
    select * into target from site_private.film_clubs where id=room for update;
  end if;
  if target.id is null or target.archived then return null; end if;
  if op='leave' then
    delete from site_private.club_members where club_id=room and member_id=viewer;
    return 'true'::jsonb;
  end if;
  if op='archive' then
    if target.founder is null or (viewer<>target.founder and not moderator) then raise insufficient_privilege; end if;
    update site_private.film_clubs set archived=true where id=room;
    return 'true'::jsonb;
  end if;
  if not site_private.club_visible(viewer,target.founder) then return null; end if;
  if op='join' then
    if not eligible then raise insufficient_privilege; end if;
    insert into site_private.club_members(club_id,member_id,last_seen)
      values(room,viewer,coalesce((select max(id) from site_private.club_messages where club_id=room),0))
      on conflict do nothing;
  end if;
  joined:=eligible and exists(select from site_private.club_members where club_id=room and member_id=viewer);
  if op not in ('read','join') and not joined then raise insufficient_privilege; end if;
  if op='send' then
    token:=(payload->>'nonce')::uuid;
    perform pg_advisory_xact_lock(2602,hashtext(viewer::text));
    if not exists(select from site_private.club_messages where author=viewer and nonce=token) then
      if (select count(*) from site_private.club_messages where author=viewer and created_at>now()-interval '1 minute')>=30
        then raise sqlstate 'P0429'; end if;
      insert into site_private.club_messages(club_id,author,body,spoiler,film_id,nonce)
        values(room,viewer,btrim(payload->>'body'),coalesce((payload->>'spoiler')::boolean,false),payload->>'film_id',token);
    end if;
  elsif op in ('delete','like','unlike','seen') then
    msg_id:=(payload->>'id')::bigint;
    select author into who from site_private.club_messages where id=msg_id and club_id=room;
    if who is null or not site_private.club_visible(viewer,who) then raise invalid_parameter_value; end if;
    if op='seen' then
      update site_private.club_members set last_seen=greatest(last_seen,msg_id) where club_id=room and member_id=viewer;
      return 'true'::jsonb;
    elsif op='delete' then
      if viewer<>who and viewer is distinct from target.founder and not moderator then raise insufficient_privilege; end if;
      delete from site_private.club_messages where id=msg_id;
    elsif op='like' then
      insert into site_private.club_likes values(msg_id,viewer) on conflict do nothing;
    else delete from site_private.club_likes where message_id=msg_id and actor=viewer;
    end if;
  elsif op is null or op not in ('read','join') then raise invalid_parameter_value;
  end if;

  page_before:=(payload->>'before')::bigint;
  return (
    with recent as materialized (
      select x.*,p.handle,p.display_name from site_private.club_messages x
      join public.account_profiles p on p.user_id=x.author and p.is_public and p.show_in_directory
      where joined and x.club_id=room and (page_before is null or x.id<page_before)
        and not site_private.social_pair_blocked(viewer,x.author)
      order by x.id desc limit 31
    ), page as (select * from recent order by id desc limit 30)
    select jsonb_build_object(
      'id',room,'title',target.title,'topic',target.topic,'cover',target.cover,'official',target.founder is null,
      'can_archive',target.founder is not null and (viewer=target.founder or moderator),
      'eligible',eligible,'joined',joined,'more',(select count(*)>30 from recent),
      'members',(select count(*) from site_private.club_members m where m.club_id=room
        and site_private.club_visible(viewer,m.member_id)),
      'messages',coalesce((select jsonb_agg(jsonb_build_object(
        'id',x.id::text,'handle',x.handle,'display_name',x.display_name,'avatar',site_private.read_profile_art(x.author)->>'avatar','body',x.body,'spoiler',x.spoiler,
        'film_id',x.film_id,'created_at',x.created_at,'mine',viewer=x.author,
        'creator',exists(select from site_private.creator_account where user_id=x.author),
        'can_delete',viewer=x.author or moderator or coalesce(viewer=target.founder,false),
        'liked',exists(select from site_private.club_likes where message_id=x.id and actor=viewer),
        'likes',(select count(*) from site_private.club_likes where message_id=x.id and site_private.club_visible(viewer,actor)
          and not site_private.social_pair_blocked(actor,x.author))
      ) order by x.id) from page x),'[]'::jsonb))
  );
end;
$$;
create function public.film_clubs(op text, room text default null, payload jsonb default '{}')
returns jsonb language sql security invoker set search_path=''
as $$ select community_private.film_clubs(op,room,payload) $$;
revoke all on function community_private.film_clubs(text,text,jsonb), public.film_clubs(text,text,jsonb) from public,anon;
grant execute on function community_private.film_clubs(text,text,jsonb), public.film_clubs(text,text,jsonb) to authenticated;

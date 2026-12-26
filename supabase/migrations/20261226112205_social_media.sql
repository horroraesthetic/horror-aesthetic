-- Small, compressed attachments. The parent and its attachment commit together.
create table site_private.social_media (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  nonce uuid not null,
  post_id bigint unique references site_private.community_entries on delete cascade,
  message_id bigint unique references site_private.direct_messages on delete cascade,
  kind text not null check (kind in ('story','photo','voice')),
  caption text not null default '' check (char_length(caption)<=160),
  mime text not null,
  content bytea not null check (octet_length(content) between 16 and 131072),
  preview bytea check (octet_length(preview) between 16 and 6144),
  created_at timestamptz not null default now(),
  unique(owner_id,nonce),
  check ((kind='story')=(preview is not null) and (kind='photo')=(post_id is not null)
    and (kind='voice')=(message_id is not null))
);
create unique index social_story_owner on site_private.social_media(owner_id) where kind='story';
create index social_story_expiry on site_private.social_media(created_at) where kind='story';
create table site_private.social_presence (
  member uuid primary key references auth.users on delete cascade,
  active_at timestamptz not null default now()
);
alter table site_private.social_presence enable row level security;
alter table site_private.social_media enable row level security;
revoke all on site_private.social_presence,site_private.social_media from public,anon,authenticated;

create function community_private.social(op text, args jsonb)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
  viewer uuid:=auth.uid();
  eligible boolean;
  target site_private.social_media;
  token uuid;
  attachment bytea;
  thumbnail bytea;
  media_type text:=args->>'mime';
  parent bigint;
  receipt jsonb;
  fresh timestamptz:=now()-interval '24 hours';
begin
  if viewer is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false)
    or not exists(select from auth.users where id=viewer and deleted_at is null) then raise insufficient_privilege; end if;
  eligible:=site_private.in_community(viewer);
  if op in ('presence','pulse') then
    if op='presence' then
      if (args->>'enabled')::boolean and eligible then
        insert into site_private.social_presence(member) values(viewer)
          on conflict (member) do update set active_at=now();
      else delete from site_private.social_presence where member=viewer;
      end if;
    elsif eligible then
      update site_private.social_presence set active_at=now() where member=viewer
        and active_at<now()-interval '25 seconds';
    end if;
    return jsonb_build_object('enabled',eligible and exists(select from site_private.social_presence where member=viewer),
      'online',coalesce((select jsonb_agg(p.handle) from site_private.social_presence s
        join public.account_profiles p on p.user_id=s.member
        where s.active_at>now()-interval '90 seconds' and p.is_public and p.show_in_directory
          and not site_private.social_pair_blocked(viewer,s.member)
          and p.handle in (select jsonb_array_elements_text(args->'handles') limit 100)), '[]'::jsonb));
  elsif op='stories' then
    return coalesce((select jsonb_agg(q) from (
      select m.id,p.handle,p.display_name,m.owner_id=viewer as mine,
        m.owner_id=viewer or exists(select from site_private.creator_account where user_id=viewer) as can_delete,
        encode(m.preview,'base64') as thumb, m.created_at + interval '24 hours' as expires
      from site_private.social_media m join public.account_profiles p on p.user_id=m.owner_id
      where m.kind='story' and m.created_at>fresh and (m.owner_id=viewer or
        (p.is_public and p.show_in_directory and not site_private.social_pair_blocked(viewer,m.owner_id)))
      order by (m.owner_id=viewer) desc,m.created_at desc limit 40
    ) q),'[]'::jsonb);
  elsif op='remove_story' then
    delete from site_private.social_media where id=(args->>'id')::uuid and kind='story'
      and (owner_id=viewer or exists(select from site_private.creator_account where user_id=viewer));
    if not found then raise insufficient_privilege; end if;
    return 'true'::jsonb;
  elsif op='get' then
    case args->>'kind'
      when 'story' then select * into target from site_private.social_media where id=(args->>'id')::uuid and kind='story' and created_at>fresh;
      when 'photo' then select * into target from site_private.social_media where post_id=(args->>'id')::bigint;
      when 'voice' then select m.* into target from site_private.social_media m
        join site_private.direct_messages d on d.id=m.message_id where d.id=(args->>'id')::bigint
          and viewer in (d.sender_id,d.recipient_id) and not site_private.social_pair_blocked(d.sender_id,d.recipient_id);
      else raise invalid_parameter_value;
    end case;
    if target.id is null or (target.kind<>'voice' and target.owner_id<>viewer and
      (not site_private.in_community(target.owner_id) or site_private.social_pair_blocked(viewer,target.owner_id)))
      then return null; end if;
    return jsonb_build_object('mime',target.mime,'data',encode(target.content,'base64'),'caption',target.caption);
  end if;
  if op is null or op not in ('story','photo','voice') then raise invalid_parameter_value; end if;
  if op<>'voice' and not eligible then raise insufficient_privilege; end if;
  token:=(args->>'nonce')::uuid;
  if token is null or media_type is null or coalesce(length(args->>'data'),0) not between 20 and 175000 then raise invalid_parameter_value; end if;
  attachment:=decode(args->>'data','base64');
  if op='voice' then
    if not ((media_type='audio/webm' and left(encode(attachment,'hex'),8)='1a45dfa3') or
        (media_type='audio/mp4' and substring(attachment from 5 for 4)='ftyp'::bytea)) then raise invalid_parameter_value; end if;
  else
    if media_type<>'image/jpeg' or left(encode(attachment,'hex'),6)<>'ffd8ff' then raise invalid_parameter_value; end if;
    if op='story' then
      if coalesce(length(args->>'thumb'),0) not between 20 and 8192 then raise invalid_parameter_value; end if;
      thumbnail:=decode(args->>'thumb','base64');
      if left(encode(thumbnail,'hex'),6)<>'ffd8ff' then raise invalid_parameter_value; end if;
    end if;
  end if;
  -- Serialize the byte budget, clean up expired stories, then reuse existing posting checks.
  perform pg_advisory_xact_lock(2612,2601);
  delete from site_private.social_media where kind='story' and created_at<=fresh;
  select * into target from site_private.social_media where owner_id=viewer and nonce=token;
  if found then
    if target.kind<>op then raise invalid_parameter_value; end if;
    if op='voice' then return (select jsonb_build_object('id',id,'peer',recipient_id) from site_private.direct_messages where id=target.message_id); end if;
    return to_jsonb(target.id);
  end if;
  if op='story' then delete from site_private.social_media where kind='story' and owner_id=viewer; end if;
  if (select coalesce(sum(octet_length(content)+coalesce(octet_length(preview),0)),0)>=167600000 or
          coalesce(sum(octet_length(content)) filter(where owner_id=viewer),0)>=8257536
      from site_private.social_media) then raise sqlstate 'P0429'; end if;
  if op='voice' then
    perform pg_advisory_xact_lock(20261202,hashtext(viewer::text));
    if exists(select from site_private.direct_messages where sender_id=viewer and client_nonce=token) then raise invalid_parameter_value; end if;
    receipt:=public.send_profile_message(args->>'handle',(args->>'peer')::uuid,'🎙 Voice',token);
    parent:=(receipt->>'id')::bigint;
    if not exists(select from site_private.direct_messages where id=parent and body='🎙 Voice') then raise invalid_parameter_value; end if;
  elsif op='photo' then
    perform pg_advisory_xact_lock(20261220,hashtext(viewer::text));
    if exists(select from site_private.community_entries where author=viewer and nonce=token) then raise invalid_parameter_value; end if;
    if args->>'film' is null then
      parent:=community_private.act('post',null,args->>'body',(args->>'spoiler')::boolean,token)::bigint;
    else
      parent:=community_private.post_film(args->>'film',args->>'body',(args->>'spoiler')::boolean,token)::bigint;
    end if;
  end if;
  insert into site_private.social_media(owner_id,nonce,kind,post_id,message_id,mime,content,preview,caption)
    values(viewer,token,op,case when op='photo' then parent end,case when op='voice' then parent end,
      media_type,attachment,thumbnail,case when op='story' then coalesce(args->>'caption','') else '' end)
    returning * into target;
  return coalesce(receipt,to_jsonb(target.id));
end;
$$;
create function public.social_media(op text,args jsonb default '{}')
returns jsonb language sql security invoker set search_path=''
as $$ select community_private.social(op,args) $$;
revoke all on function community_private.social(text,jsonb),public.social_media(text,jsonb) from public,anon;
grant execute on function community_private.social(text,jsonb),public.social_media(text,jsonb) to authenticated;

-- Keep chronological feeds intact. Rank up to 80 recent visible posts for the optional Picks tab.
create or replace function community_private.select_feed(scope text, thread_id bigint, before_id bigint, by_handle text, film_key text)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
  host_id uuid;
  moderator boolean;
begin
  if viewer is null then raise insufficient_privilege; end if;
  if scope is null or scope not in ('all','following','mine','author','picks') then raise invalid_parameter_value; end if;
  if film_key is not null and (film_key !~ '^[a-z0-9_-]{1,120}$' or thread_id is not null or scope <> 'all') then
    raise invalid_parameter_value;
  end if;
  if scope='picks' and (thread_id is not null or before_id is not null) then raise invalid_parameter_value; end if;
  moderator := exists(select from site_private.creator_account where user_id = viewer);
  if thread_id is not null then
    select author into host_id from site_private.community_entries
      where id = thread_id and parent_id is null;
    if host_id is null or not site_private.in_community(host_id)
        or site_private.social_pair_blocked(viewer,host_id) then return null; end if;
  end if;
  return (
    with matches as materialized (
      select e.*, p.handle, p.display_name, p.allow_messages, c.user_id is not null as is_creator
      from site_private.community_entries e
      join public.account_profiles p on p.user_id = e.author
      left join site_private.creator_account c on c.user_id = e.author
      where (film_key is null or (e.film_id = film_key and e.parent_id is null))
        and (before_id is null or e.id < before_id)
        and case
          when thread_id is not null then (e.id = thread_id and before_id is null or e.parent_id = thread_id)
            and not site_private.social_pair_blocked(host_id,e.author)
          when scope = 'picks' then e.parent_id is null and e.author<>viewer
          when scope = 'mine' then e.author = viewer
          when scope = 'author' then e.parent_id is null and p.handle = by_handle
          when scope = 'following' then e.parent_id is null and exists (
            select from site_private.profile_reactions r
            where r.actor_id = viewer and r.profile_id = e.author and r.kind = 'follow')
          else e.parent_id is null end
        and ((scope = 'mine' and thread_id is null and e.author = viewer) or (p.is_public and p.show_in_directory))
        and not site_private.social_pair_blocked(viewer,e.author)
      order by (e.id = thread_id) desc, e.id desc limit (case when scope='picks' then 80 else 17 end)
    ), ranked as (
      select m.*,case when scope='picks' then
        6*exists(select from site_private.profile_friendships f where f.accepted and
          (f.profile_low,f.profile_high)=(least(viewer,m.author),greatest(viewer,m.author)))::int
        +4*exists(select from site_private.profile_reactions r where r.actor_id=viewer and r.profile_id=m.author and r.kind='follow')::int
        +3*exists(select from site_private.community_hearts h join site_private.community_entries x on x.id=h.post_id
          where h.actor=viewer and (x.author=m.author or x.film_id=m.film_id)
            and site_private.in_community(x.author) and not site_private.social_pair_blocked(viewer,x.author))::int
        +greatest(0,5-extract(epoch from now()-m.created_at)/86400)
        -2*exists(select from site_private.community_hearts h where h.post_id=m.id and h.actor=viewer)::int
        else 0 end as score from matches m
    ), page as (select * from ranked order by (id = thread_id) desc,score desc,id desc limit 16),
    entries as (
      select e.id as sort_id,e.score,jsonb_build_object(
        'photo',exists(select from site_private.social_media m where m.post_id=e.id),
        'id', e.id::text, 'parent', e.parent_id::text, 'film_id', e.film_id, 'body', e.body, 'spoiler', e.spoiler,
        'created_at', e.created_at, 'handle', e.handle, 'display_name', e.display_name,
        'avatar',site_private.read_profile_art(e.author)->>'avatar', 'is_creator',e.is_creator,
        'allow_messages', e.allow_messages and e.author <> viewer and site_private.in_community(viewer),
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
      (select jsonb_agg(entry order by (sort_id = thread_id) desc,score desc,sort_id desc) from entries),'[]'::jsonb),
      'can_post',site_private.in_community(viewer), 'more',scope<>'picks' and (select count(*)>16 from matches))
  );
end;
$$;

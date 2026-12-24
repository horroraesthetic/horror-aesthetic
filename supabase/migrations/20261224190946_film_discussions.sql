-- Keep existing posts, threads, reactions and device notifications intact.
alter table site_private.community_entries add column film_id text
  check (film_id is null or (parent_id is null and film_id ~ '^[a-z0-9_-]{1,120}$'));
create index community_film_posts on site_private.community_entries(film_id, id desc)
  where film_id is not null and parent_id is null;

-- All feeds share one visibility check, applied before pagination.
create function community_private.select_feed(scope text, thread_id bigint, before_id bigint, by_handle text, film_key text)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
  host_id uuid;
  moderator boolean;
begin
  if viewer is null then raise insufficient_privilege; end if;
  if scope is null or scope not in ('all','following','mine','author') then raise invalid_parameter_value; end if;
  if film_key is not null and (film_key !~ '^[a-z0-9_-]{1,120}$' or thread_id is not null or scope <> 'all') then
    raise invalid_parameter_value;
  end if;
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
      (select jsonb_agg(entry order by (sort_id = thread_id) desc,sort_id desc) from entries),'[]'::jsonb),
      'can_post',site_private.in_community(viewer), 'more',(select count(*)>16 from matches))
  );
end;
$$;

create or replace function community_private.feed(scope text, thread_id bigint, before_id bigint, by_handle text)
returns jsonb language sql stable security invoker set search_path = ''
as $$ select community_private.select_feed(scope,thread_id,before_id,by_handle,null) $$;

create function public.community_film_feed(film_key text, before_id bigint default null)
returns jsonb language sql stable security invoker set search_path = ''
as $$ select community_private.select_feed('all',null,before_id,null,film_key) $$;

-- Reuse the normal posting path for membership, validation and rate limits.
-- A retry cannot re-tag a previous post or convert a reply into a film post.
create function community_private.post_film(film_key text, content text, has_spoiler boolean, request_nonce uuid)
returns text language plpgsql security definer set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
  entry_id bigint;
  prior_film text;
begin
  if viewer is null or not site_private.in_community(viewer) then raise insufficient_privilege; end if;
  if film_key is null or film_key !~ '^[a-z0-9_-]{1,120}$' then raise invalid_parameter_value; end if;
  perform pg_advisory_xact_lock(20261220,hashtext(viewer::text));
  select id,film_id into entry_id,prior_film from site_private.community_entries
    where author=viewer and nonce=request_nonce;
  if found then
    if prior_film is distinct from film_key then raise invalid_parameter_value; end if;
    return entry_id::text;
  end if;
  entry_id := community_private.act('post',null,content,has_spoiler,request_nonce)::bigint;
  update site_private.community_entries set film_id=film_key where id=entry_id;
  return entry_id::text;
end;
$$;

create function public.community_film_post(film_key text, content text, has_spoiler boolean, request_nonce uuid)
returns text language sql security invoker set search_path = ''
as $$ select community_private.post_film(film_key,content,has_spoiler,request_nonce) $$;

revoke all on function community_private.select_feed(text,bigint,bigint,text,text),
  community_private.post_film(text,text,boolean,uuid),public.community_film_feed(text,bigint),
  public.community_film_post(text,text,boolean,uuid) from public, anon;
grant execute on function community_private.select_feed(text,bigint,bigint,text,text),
  community_private.post_film(text,text,boolean,uuid),public.community_film_feed(text,bigint),
  public.community_film_post(text,text,boolean,uuid) to authenticated;

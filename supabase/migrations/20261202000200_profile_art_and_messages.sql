begin;

alter table public.account_profiles
  add column if not exists bio text not null default '' check (char_length(bio) <= 300),
  add column if not exists profile_theme text not null default 'crimson'
    check (profile_theme in ('crimson', 'kairo', 'ash')),
  add column if not exists allow_messages boolean not null default false;

-- Each account has exactly two replaceable images. The directory is a stable identifier.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-art', 'profile-art', false, 524288, array['image/webp', 'image/jpeg'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function site_private.profile_art_directory(profile_owner uuid)
returns text language sql immutable strict set search_path = ''
as $$ select md5(profile_owner::text) $$;

create index if not exists account_profiles_art_directory
  on public.account_profiles (site_private.profile_art_directory(user_id)) where is_public;

create or replace function site_private.is_owned_profile_art(object_name text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select object_name in (
    site_private.profile_art_directory(auth.uid()) || '/avatar',
    site_private.profile_art_directory(auth.uid()) || '/cover'
  )
$$;

create or replace function site_private.is_public_profile_art(object_name text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select split_part(object_name, '/', 2) in ('avatar', 'cover')
    and array_length(string_to_array(object_name, '/'), 1) = 2
    and exists (
      select 1 from public.account_profiles p
      where p.is_public and site_private.profile_art_directory(p.user_id) = split_part(object_name, '/', 1)
    )
$$;

revoke all on function site_private.profile_art_directory(uuid),
  site_private.is_owned_profile_art(text), site_private.is_public_profile_art(text)
  from public, anon, authenticated;
grant execute on function site_private.is_owned_profile_art(text),
  site_private.is_public_profile_art(text) to anon, authenticated;

drop policy if exists "Read profile art" on storage.objects;
create policy "Read profile art" on storage.objects for select to anon, authenticated
  using (bucket_id = 'profile-art' and
    (coalesce(site_private.is_owned_profile_art(name), false) or site_private.is_public_profile_art(name)));
drop policy if exists "Upload own profile art" on storage.objects;
create policy "Upload own profile art" on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-art' and site_private.is_owned_profile_art(name));
drop policy if exists "Replace own profile art" on storage.objects;
create policy "Replace own profile art" on storage.objects for update to authenticated
  using (bucket_id = 'profile-art' and site_private.is_owned_profile_art(name))
  with check (bucket_id = 'profile-art' and site_private.is_owned_profile_art(name));
drop policy if exists "Delete own profile art" on storage.objects;
create policy "Delete own profile art" on storage.objects for delete to authenticated
  using (bucket_id = 'profile-art' and site_private.is_owned_profile_art(name));

create or replace function site_private.read_profile_art(profile_owner uuid)
returns jsonb language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'directory', site_private.profile_art_directory(profile_owner),
    'avatar', max(o.name) filter (where o.name like '%/avatar'),
    'cover', max(o.name) filter (where o.name like '%/cover')
  )
  from storage.objects o
  where o.bucket_id = 'profile-art' and o.name in (
    site_private.profile_art_directory(profile_owner) || '/avatar',
    site_private.profile_art_directory(profile_owner) || '/cover'
  )
$$;
revoke all on function site_private.read_profile_art(uuid) from public, anon, authenticated;

create or replace function public.read_my_profile_art()
returns jsonb language sql stable security definer set search_path = ''
as $$ select site_private.read_profile_art(auth.uid()) $$;
revoke all on function public.read_my_profile_art() from public, anon, authenticated;
grant execute on function public.read_my_profile_art() to authenticated;

create or replace function public.read_public_profile(profile_handle text)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'handle', p.handle, 'display_name', p.display_name,
    'favorites', p.favorites, 'reviews', p.reviews, 'lists', p.lists,
    'is_creator', c.user_id is not null,
    'bio', p.bio, 'profile_theme', p.profile_theme, 'art', site_private.read_profile_art(p.user_id) - 'directory',
    'allow_messages', p.allow_messages and p.user_id is distinct from auth.uid()
  )
  from public.account_profiles p
  left join site_private.creator_account c on c.user_id = p.user_id
  where p.is_public
    and ((profile_handle = '@creator' and c.user_id is not null) or p.handle = profile_handle);
$$;
revoke all on function public.read_public_profile(text) from public, anon, authenticated;
grant execute on function public.read_public_profile(text) to anon, authenticated;

create table if not exists site_private.direct_messages (
  id bigint generated always as identity primary key,
  sender_id uuid not null references auth.users (id) on delete cascade,
  recipient_id uuid not null references auth.users (id) on delete cascade,
  client_nonce uuid not null,
  body text not null check (char_length(body) between 1 and 2000 and body ~ '[^[:space:]]'),
  sent_at timestamptz not null default clock_timestamp(),
  read_at timestamptz,
  check (sender_id <> recipient_id),
  unique (sender_id, client_nonce)
);
alter table site_private.direct_messages enable row level security;
revoke all on site_private.direct_messages from public, anon, authenticated;

create index if not exists direct_messages_from on site_private.direct_messages (sender_id, recipient_id, id desc);
create index if not exists direct_messages_to on site_private.direct_messages (recipient_id, sender_id, id desc);
create index if not exists direct_messages_rate on site_private.direct_messages (sender_id, sent_at desc);

create table if not exists site_private.message_blocks (
  owner_id uuid not null references auth.users (id) on delete cascade,
  peer_id uuid not null references auth.users (id) on delete cascade,
  primary key (owner_id, peer_id),
  check (owner_id <> peer_id)
);
alter table site_private.message_blocks enable row level security;
revoke all on site_private.message_blocks from public, anon, authenticated;

create or replace function public.send_profile_message(
  recipient_handle text, conversation_peer uuid, message_body text, request_nonce uuid
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  peer uuid := conversation_peer;
  existing site_private.direct_messages%rowtype;
  sent site_private.direct_messages%rowtype;
begin
  if actor is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  if request_nonce is null or message_body is null
    or char_length(message_body) not between 1 and 2000 or message_body !~ '[^[:space:]]'
    or (recipient_handle is null) = (conversation_peer is null)
  then raise exception 'Invalid message' using errcode = '22023'; end if;

  -- Serialize retries and the rolling per-sender limit, then serialize sends with blocks for this pair.
  perform pg_advisory_xact_lock(20261202, hashtext(actor::text));
  select * into existing from site_private.direct_messages
    where sender_id = actor and client_nonce = request_nonce;
  if found then
    return jsonb_build_object('peer', existing.recipient_id, 'id', existing.id);
  end if;

  if peer is null then
    select p.user_id into peer from public.account_profiles p where p.is_public and p.handle = recipient_handle;
  end if;
  if peer is null or peer = actor then
    raise exception 'Conversation unavailable' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(20261203, hashtext(least(actor, peer)::text || greatest(actor, peer)::text));

  if exists (select 1 from site_private.message_blocks b where
    (b.owner_id, b.peer_id) in ((actor, peer), (peer, actor))) then
    raise exception 'Conversation unavailable' using errcode = '42501';
  end if;
  if not exists (select 1 from site_private.direct_messages m where
    (m.sender_id, m.recipient_id) in ((actor, peer), (peer, actor))) then
    if recipient_handle is null
      or not exists (select 1 from public.account_profiles p where p.user_id = actor and p.is_public)
      or not exists (select 1 from public.account_profiles p
        where p.user_id = peer and p.handle = recipient_handle and p.is_public and p.allow_messages)
    then raise exception 'Conversation unavailable' using errcode = '42501'; end if;
  end if;
  if (select count(*) from site_private.direct_messages
    where sender_id = actor and sent_at > clock_timestamp() - interval '1 minute') >= 15
  then raise exception 'Message rate limit' using errcode = '54000'; end if;

  insert into site_private.direct_messages (sender_id, recipient_id, body, client_nonce)
    values (actor, peer, btrim(message_body), request_nonce)
    returning * into sent;
  return jsonb_build_object('peer', sent.recipient_id, 'id', sent.id);
end;
$$;

create or replace function public.list_profile_threads(page_offset integer default 0)
returns table (peer uuid, display_name text, handle text, last_body text, last_at timestamptz,
  unread bigint, blocked boolean)
language sql stable security definer set search_path = ''
as $$
  with actor as (select auth.uid() as id),
  history as (
    select m.id, m.recipient_id as peer, m.body, m.sent_at, false as unread
    from site_private.direct_messages m, actor a where m.sender_id = a.id
    union all
    select m.id, m.sender_id, m.body, m.sent_at, m.read_at is null
    from site_private.direct_messages m, actor a where m.recipient_id = a.id
  ),
  threads as (
    select distinct on (h.peer) h.id, h.peer, h.body, h.sent_at,
      count(*) filter (where h.unread) over (partition by h.peer) as unread
    from history h order by h.peer, h.id desc
  )
  select t.peer, case when p.is_public then nullif(p.display_name, '') end,
    case when p.is_public then p.handle end, t.body, t.sent_at,
    t.unread, exists (select 1 from site_private.message_blocks b where b.owner_id = a.id and b.peer_id = t.peer)
  from threads t cross join actor a left join public.account_profiles p on p.user_id = t.peer
  order by t.id desc limit 31 offset greatest(page_offset, 0)
$$;

create or replace function public.read_profile_thread(conversation_peer uuid, before_id bigint default null)
returns table (id bigint, mine boolean, body text, sent_at timestamptz, read boolean)
language sql stable security definer set search_path = ''
as $$
  with actor as (select auth.uid() as id)
  select m.id, m.sender_id = a.id, m.body, m.sent_at, m.read_at is not null
  from site_private.direct_messages m, actor a
  where (m.sender_id, m.recipient_id) in ((a.id, conversation_peer), (conversation_peer, a.id))
    and (before_id is null or m.id < before_id)
  order by m.id desc limit 41
$$;

create or replace function public.mark_profile_thread_read(conversation_peer uuid, through_id bigint)
returns void language sql security definer set search_path = ''
as $$
  update site_private.direct_messages set read_at = clock_timestamp()
  where recipient_id = auth.uid() and sender_id = conversation_peer
    and id <= through_id and read_at is null
$$;

create or replace function public.set_profile_message_block(conversation_peer uuid, block_peer boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
begin
  if actor is null or conversation_peer is null or block_peer is null or not exists (
    select 1 from site_private.direct_messages m where
      (m.sender_id, m.recipient_id) in ((actor, conversation_peer), (conversation_peer, actor))
  ) then raise exception 'Conversation unavailable' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(20261203, hashtext(least(actor, conversation_peer)::text || greatest(actor, conversation_peer)::text));
  if block_peer then
    insert into site_private.message_blocks (owner_id, peer_id) values (actor, conversation_peer)
      on conflict do nothing;
  else
    delete from site_private.message_blocks where owner_id = actor and peer_id = conversation_peer;
  end if;
end;
$$;

revoke all on function public.send_profile_message(text, uuid, text, uuid),
  public.list_profile_threads(integer), public.read_profile_thread(uuid, bigint),
  public.mark_profile_thread_read(uuid, bigint), public.set_profile_message_block(uuid, boolean)
  from public, anon, authenticated;
grant execute on function public.send_profile_message(text, uuid, text, uuid),
  public.list_profile_threads(integer), public.read_profile_thread(uuid, bigint),
  public.mark_profile_thread_read(uuid, bigint), public.set_profile_message_block(uuid, boolean)
  to authenticated;

commit;

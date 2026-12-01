create table public.account_sync (
  user_id uuid primary key references auth.users (id) on delete cascade,
  revision bigint not null check (revision > 0),
  snapshot jsonb not null,
  updated_at timestamptz not null default now(),
  constraint account_sync_shape check (
    jsonb_typeof(snapshot) = 'object'
    and snapshot ? 'diary' and jsonb_typeof(snapshot->'diary') = 'object'
    and snapshot ? 'lists' and jsonb_typeof(snapshot->'lists') = 'array'
    and octet_length(snapshot::text) <= 2000000
  )
);

alter table public.account_sync enable row level security;
revoke all on public.account_sync from anon, authenticated;
grant select on public.account_sync to authenticated;

create policy "Read own synchronized diary and lists" on public.account_sync
  for select to authenticated using ((select auth.uid()) = user_id);

create function public.save_account_snapshot(expected_revision bigint, next_snapshot jsonb)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
  saved_revision bigint;
begin
  if owner_id is null then
    raise exception 'Sign in required' using errcode = '42501';
  end if;
  if expected_revision = 0 then
    insert into public.account_sync (user_id, revision, snapshot)
    values (owner_id, 1, next_snapshot)
    on conflict (user_id) do nothing
    returning revision into saved_revision;
  else
    update public.account_sync
    set revision = revision + 1, snapshot = next_snapshot, updated_at = now()
    where user_id = owner_id and revision = expected_revision
    returning revision into saved_revision;
  end if;
  return saved_revision;
end;
$$;

revoke all on function public.save_account_snapshot(bigint, jsonb) from public, anon, authenticated;
grant execute on function public.save_account_snapshot(bigint, jsonb) to authenticated;

create table public.account_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  handle text unique check (handle ~ '^[a-z0-9_]{3,24}$'),
  display_name text not null default '' check (char_length(display_name) <= 60),
  is_public boolean not null default false,
  favorites jsonb not null default '[]' check (
    jsonb_typeof(favorites) = 'array' and jsonb_array_length(favorites) <= 4
    and octet_length(favorites::text) <= 700
  ),
  reviews jsonb not null default '[]' check (
    jsonb_typeof(reviews) = 'array' and jsonb_array_length(reviews) <= 3
    and octet_length(reviews::text) <= 24000
  ),
  lists jsonb not null default '[]' check (
    jsonb_typeof(lists) = 'array' and jsonb_array_length(lists) <= 3
    and octet_length(lists::text) <= 400000
  ),
  check (not is_public or (handle is not null and length(trim(display_name)) > 0))
);

alter table public.account_profiles enable row level security;
revoke all on public.account_profiles from anon, authenticated;
grant select, insert, update on public.account_profiles to authenticated;

create policy "Read own profile settings" on public.account_profiles
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Create own profile settings" on public.account_profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Edit own profile settings" on public.account_profiles
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create function public.read_public_profile(profile_handle text)
returns jsonb
language sql stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'handle', p.handle, 'display_name', p.display_name,
    'favorites', p.favorites, 'reviews', p.reviews, 'lists', p.lists
  )
  from public.account_profiles p
  where p.is_public and p.handle = profile_handle;
$$;

revoke all on function public.read_public_profile(text) from public, anon, authenticated;
grant execute on function public.read_public_profile(text) to anon, authenticated;

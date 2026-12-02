begin;

alter table public.account_profiles
  add column if not exists show_in_directory boolean not null default false,
  add column if not exists directory_listed_at timestamptz;

-- Profile updates also maintain the existing artwork expression index.
grant execute on function site_private.profile_art_directory(uuid) to authenticated;

create or replace function site_private.track_profile_directory()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if not new.is_public or not new.show_in_directory then
    new.show_in_directory := false;
    new.directory_listed_at := null;
  elsif tg_op = 'UPDATE' and old.is_public and old.show_in_directory then
    new.directory_listed_at := old.directory_listed_at;
  else
    new.directory_listed_at := clock_timestamp();
  end if;
  return new;
end;
$$;
revoke all on function site_private.track_profile_directory() from public, anon, authenticated;

drop trigger if exists track_profile_directory on public.account_profiles;
create trigger track_profile_directory
  before insert or update on public.account_profiles
  for each row execute function site_private.track_profile_directory();

create index if not exists account_profiles_directory_recent
  on public.account_profiles (directory_listed_at desc, handle)
  where is_public and show_in_directory;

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
      and (q.term = '' or (not q.handle_only and n.name = q.term) or
        (char_length(q.nickname) >= 2 and
          (strpos(p.handle, q.nickname) > 0 or (not q.handle_only and strpos(n.name, q.term) > 0))))
    order by rank, p.directory_listed_at desc, p.handle
    limit 25 offset least(greatest(coalesce(page_offset, 0), 0), 10000)
  )
  select m.handle, m.display_name, m.bio, site_private.read_profile_art(m.user_id)->>'avatar', m.profile_theme,
    c.user_id is not null, m.allow_messages and m.user_id is distinct from auth.uid()
  from matches m
  left join site_private.creator_account c on c.user_id = m.user_id
  order by m.rank, m.directory_listed_at desc, m.handle
$$;

revoke all on function public.search_public_profiles(text, integer) from public, anon, authenticated;
grant execute on function public.search_public_profiles(text, integer) to anon, authenticated;

commit;

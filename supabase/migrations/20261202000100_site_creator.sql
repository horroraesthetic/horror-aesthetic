begin;

create schema if not exists site_private;
revoke all on schema site_private from public, anon, authenticated;

create table if not exists site_private.creator_account (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null references auth.users (id) on delete cascade
);
alter table site_private.creator_account enable row level security;
revoke all on site_private.creator_account from public, anon, authenticated;

-- Bind the verified project account once. The reserved lookup then follows its user ID.
insert into site_private.creator_account (user_id)
select p.user_id
from public.account_profiles p
join auth.users u on u.id = p.user_id
where p.handle = 'horroraesthetic'
  and u.email_confirmed_at is not null
  and md5(lower(u.email)) = '6b7b92572cbd325e28fa0ad0d64ef447'
on conflict (singleton) do nothing;

do $$
begin
  if not exists (select 1 from site_private.creator_account) then
    raise exception 'The verified HORROR AESTHETIC account was not found.';
  end if;
end;
$$;

create or replace function public.read_public_profile(profile_handle text)
returns jsonb
language sql stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'handle', p.handle, 'display_name', p.display_name,
    'favorites', p.favorites, 'reviews', p.reviews, 'lists', p.lists,
    'is_creator', c.user_id is not null
  )
  from public.account_profiles p
  left join site_private.creator_account c on c.user_id = p.user_id
  where p.is_public
    and ((profile_handle = '@creator' and c.user_id is not null) or p.handle = profile_handle);
$$;

revoke all on function public.read_public_profile(text) from public, anon, authenticated;
grant execute on function public.read_public_profile(text) to anon, authenticated;

commit;

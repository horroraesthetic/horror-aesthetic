begin;

create table if not exists site_private.android_notification_devices (
  token_hash bytea primary key,
  owner_id uuid not null references auth.users (id) on delete cascade,
  session_id uuid not null references auth.sessions (id) on delete cascade,
  registered_at timestamptz not null,
  expires_at timestamptz not null
);
create index if not exists android_notification_devices_owner on site_private.android_notification_devices (owner_id);
alter table site_private.android_notification_devices enable row level security;
revoke all on site_private.android_notification_devices from public, anon, authenticated;

create or replace function public.register_android_notifications(device_token text)
returns timestamptz language plpgsql security definer set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
  auth_session uuid := nullif(auth.jwt()->>'session_id', '')::uuid;
  token_digest bytea := sha256(convert_to(device_token, 'UTF8'));
  registered timestamptz := statement_timestamp();
  expires timestamptz := registered + interval '90 days';
begin
  if viewer is null or not exists (select 1 from auth.sessions s where s.id = auth_session and s.user_id = viewer) then
    raise exception 'Sign in required' using errcode = '42501';
  end if;
  if device_token is null or device_token !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid notification token' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(20261206, hashtext(viewer::text));
  delete from site_private.android_notification_devices d where d.owner_id = viewer and d.expires_at <= registered;
  if (select count(*) from site_private.android_notification_devices d where d.owner_id = viewer and d.token_hash <> token_digest) >= 16 then
    raise exception 'Too many paired devices' using errcode = '54000';
  end if;
  insert into site_private.android_notification_devices as d (token_hash, owner_id, session_id, registered_at, expires_at)
    values (token_digest, viewer, auth_session, registered, expires)
    on conflict (token_hash) do update set expires_at = excluded.expires_at
      where d.owner_id = viewer and d.session_id = auth_session;
  if not found then raise exception 'Device token unavailable' using errcode = '42501'; end if;
  return expires;
end;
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
      e.kind, e.event_at, case when e.kind = 'message' then e.peer end as conversation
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

create or replace function public.revoke_android_notifications(device_token text)
returns void language sql security definer set search_path = ''
as $$
  delete from site_private.android_notification_devices d
  where device_token ~ '^[0-9a-f]{64}$' and d.token_hash = sha256(convert_to(device_token, 'UTF8'))
$$;

revoke all on function public.register_android_notifications(text),
  public.poll_android_notifications(text, timestamptz), public.revoke_android_notifications(text)
  from public, anon, authenticated;
grant execute on function public.register_android_notifications(text) to authenticated;
grant execute on function public.poll_android_notifications(text, timestamptz),
  public.revoke_android_notifications(text) to anon, authenticated;

commit;

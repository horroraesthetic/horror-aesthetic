-- Only on an isolated local database with the project migrations applied.
begin;
do $$
declare
  device text:=encode(sha256(convert_to(gen_random_uuid()::text,'UTF8')),'hex'); device_session uuid:=gen_random_uuid();
  a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); c uuid:=gen_random_uuid();
  consent jsonb := '{"community_profile":true, "handle":"impersonator"}';
  post bigint; reply bigint; result jsonb; nonce uuid:=gen_random_uuid();
begin
  insert into auth.users(id,raw_user_meta_data,email_confirmed_at) values
    (a,consent,null),(b,consent,now()),(c,'{"community_profile":false}',now());
  assert not exists(select from public.account_profiles where user_id in (a,c));
  update auth.users set email_confirmed_at=now() where id=a;
  assert (select count(*)=2 from public.account_profiles where user_id in (a,b)
    and handle like 'viewer_%' and allow_messages and show_in_directory and is_public);
  assert not has_function_privilege('anon','public.community_feed(text,bigint,bigint,text)','execute');
  assert not has_table_privilege('authenticated','site_private.community_entries','select');
  perform set_config('request.jwt.claim.sub',a::text,true);
  set local role authenticated;
  post:=public.community_action('post',null,'First',true,nonce)::bigint;
  assert public.community_action('post',null,'First',true,nonce)=post::text;
  assert public.community_feed()->'items'->0->>'id'=post::text;
  perform set_config('request.jwt.claim.sub',b::text,true);
  assert jsonb_array_length(public.community_feed('following')->'items')=0;
  perform public.community_action('like',post);
  reply:=public.community_action('reply',post,'Second',false,gen_random_uuid())::bigint;
  begin
    perform public.community_action('delete',post);
    raise exception 'Another user deleted a post';
  exception when insufficient_privilege then null; end;
  begin
    perform public.community_action('reply',reply,'Nested',false,gen_random_uuid());
    raise exception 'Nested reply accepted';
  exception when insufficient_privilege then null; end;
  reset role;
  insert into site_private.profile_reactions(actor_id,profile_id,kind) values(b,a,'follow');
  assert public.community_feed('following')->'items'->0->>'id'=post::text;
  perform set_config('request.jwt.claim.sub',a::text,true);
  result:=public.community_feed('all',post);
  assert jsonb_array_length(result->'items')=2;
  assert result->'items'->0->>'likes'='1' and result->'items'->0->>'replies'='1';
  assert result->'items'->1->>'id'=reply::text;
  assert (select count(*)=2 from site_private.profile_notification_events(a) where kind in ('post_like','reply'));
  -- Make both events older than this statement so the receipt timestamp covers them.
  update site_private.community_entries set created_at=statement_timestamp()-interval '1 second' where id=reply;
  update site_private.community_hearts set created_at=statement_timestamp()-interval '2 seconds' where post_id=post;
  insert into auth.sessions(id,user_id) values(device_session,a);
  insert into site_private.android_notification_devices(token_hash,owner_id,session_id,registered_at,expires_at)
    values(sha256(convert_to(device,'UTF8')),a,device_session,statement_timestamp()-interval '1 minute',now()+interval '1 day');
  set local role authenticated;
  assert (select count(*)=2 from jsonb_array_elements(public.poll_android_notifications(device)->'events') x
    where x->>'post_id'=post::text and x->>'kind' in ('reply','post_like'));
  result:=public.list_profile_notifications(true);
  assert exists(select from jsonb_array_elements(result->'items') x
    where x->>'event_key' = 'reply:' || post || ':' || b);
  perform public.mark_profile_notifications_seen(statement_timestamp(),'reply:' || post || ':' || b);
  assert (public.list_profile_notifications(true)->>'unread')::integer=(result->>'unread')::integer-1;
  assert exists(select from jsonb_array_elements(public.list_profile_notifications(true)->'items') x
    where x->>'event_key' = 'post_like:' || post || ':' || b);
  reset role;
  insert into site_private.message_blocks(owner_id,peer_id) values(a,b);
  assert jsonb_array_length(public.community_feed('all',post)->'items')=1;
  assert not exists(select from site_private.profile_notification_events(a));
  perform set_config('request.jwt.claim.sub',b::text,true);
  assert public.community_feed('all',post) is null;
  begin
    perform public.community_action('reply',post,'Blocked',false,gen_random_uuid());
    raise exception 'Blocked reply accepted';
  exception when insufficient_privilege then null; end;
  delete from site_private.message_blocks where owner_id=a;
  update public.account_profiles set show_in_directory=false where user_id=a;
  assert public.community_feed('all',post) is null;
  assert not exists(select from public.search_public_profiles('',0) where handle=(select handle from public.account_profiles where user_id=a));
  perform set_config('request.jwt.claim.sub',a::text,true);
  assert public.community_feed('mine')->'items'->0->>'id'=post::text;
  perform public.community_action('delete',post);
  assert not exists(select from site_private.community_entries where id in (post,reply));
  assert not exists(select from site_private.community_hearts where post_id=post);
end;
$$;
rollback;

-- Only for isolated test databases.
begin;
do $$
declare
  a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); c uuid:=gen_random_uuid();
  consent jsonb:='{"community_profile":true}';
  picture text:=encode(decode('ffd8ff'||repeat('00',22),'hex'),'base64');
  payload jsonb:=jsonb_build_object('nonce',gen_random_uuid(),'mime','image/jpeg','data',picture,'thumb',picture,'caption','Night');
  story jsonb; post jsonb; msg jsonb; handle_b text;
begin
  insert into auth.users(id,raw_user_meta_data,email_confirmed_at) values(a,consent,now()),(b,consent,now()),(c,consent,now());
  select handle into handle_b from public.account_profiles where user_id=b;
  assert not has_function_privilege('anon','public.social_media(text,jsonb)','execute');
  assert not has_table_privilege('authenticated','site_private.social_media','select');
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',a::text,true);
  assert public.social_media('pulse')->>'enabled'='false';
  assert public.social_media('presence','{"enabled":true}')->>'enabled'='true';
  story:=jsonb_build_object('kind','story','id',public.social_media('story',payload));
  assert public.social_media('story',payload)=story->'id';
  payload:=payload||jsonb_build_object('nonce',gen_random_uuid(),'body','One night','film','ringu','spoiler',true);
  perform public.social_media('photo',payload);
  perform public.social_media('photo',payload);
  post:=jsonb_build_object('kind','photo','id',public.community_feed()->'items'->0->'id');
  payload:=jsonb_build_object('nonce',gen_random_uuid(),'handle',handle_b,'mime','audio/webm',
    'data',encode(decode('1a45dfa3'||repeat('00',20),'hex'),'base64'));
  msg:=jsonb_build_object('kind','voice','id',public.social_media('voice',payload)->'id');
  assert public.social_media('voice',payload)->'id'=msg->'id';
  reset role;
  insert into site_private.profile_reactions(actor_id,profile_id,kind) values(b,a,'follow');
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',c::text,true);
  perform public.community_action('post',null,'Another post',false,gen_random_uuid());
  assert public.social_media('get',msg) is null;
  perform set_config('request.jwt.claim.sub',b::text,true);
  assert public.social_media('get',msg)->>'mime'='audio/webm';
  assert public.community_feed('all')->'items'->0->>'body'='Another post';
  assert public.community_feed('picks')->'items'->0->>'photo'='true';
  assert public.social_media('get',post)->>'data'=picture;
  assert public.social_media('get',story)->>'caption'='Night';
  begin
    perform public.social_media('remove_story',story);
    raise exception 'Deleted story by another viewer';
  exception when insufficient_privilege then null;end;
  perform public.set_profile_message_block(a,true);
  assert public.social_media('get',msg) is null;
  assert public.social_media('get',story) is null;
  assert public.social_media('get',post) is null;
  assert public.social_media('stories')='[]';
  perform set_config('request.jwt.claim.sub',a::text,true);
  perform public.community_action('delete',(post->>'id')::bigint);
  assert public.social_media('get',post) is null;
  reset role;
  update site_private.social_media set created_at=now()-interval '25 hours' where owner_id=a;
  set local role authenticated;
  assert public.social_media('get',story) is null;
end
$$;
rollback;

-- Isolated test databases only.
begin;
do $$
declare
  a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); c uuid:=gen_random_uuid();
  consent jsonb:='{"community_profile":true}';
  room text; state jsonb; msg jsonb; id jsonb;
begin
  insert into auth.users(id,raw_user_meta_data,email_confirmed_at)
    values(a,consent,now()),(b,consent,now()),(c,'{}',now());
  assert not has_function_privilege('anon','public.film_clubs(text,text,jsonb)','execute');
  assert not has_table_privilege('authenticated','site_private.club_messages','select');
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',c::text,true);
  begin
    perform public.film_clubs('join','kaidan');
    raise exception 'unlisted viewer joined';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',a::text,true);
  assert jsonb_array_length(public.film_clubs('list')->'items')>=6;
  room:=public.film_clubs('create',null,jsonb_build_object('title','My films','cover',2,'nonce',gen_random_uuid()))->>'id';
  msg:=jsonb_build_object('body','A twist','film_id','ringu','spoiler',true,'nonce',gen_random_uuid());
  state:=public.film_clubs('send',room,msg);
  assert state->'messages'->0->>'film_id'='ringu';
  assert public.film_clubs('send',room,msg)=state;
  id:=jsonb_build_object('id',state->'messages'->0->>'id');
  perform set_config('request.jwt.claim.sub',b::text,true);
  assert public.film_clubs('read',room)->'messages'='[]'::jsonb;
  begin
    perform public.film_clubs('send',room,msg);
    raise exception 'non-member sent message';
  exception when insufficient_privilege then null; end;
  state:=public.film_clubs('join',room);
  assert state->'messages'->0->>'spoiler'='true' and state->>'members'='2';
  assert public.film_clubs('like',room,id)->'messages'->0->>'likes'='1';
  begin
    perform public.film_clubs('delete',room,id);
    raise exception 'deleted another member message';
  exception when insufficient_privilege then null; end;
  begin
    perform public.film_clubs('archive',room);
    raise exception 'archived another member club';
  exception when insufficient_privilege then null; end;
  perform public.film_clubs('send',room,jsonb_build_object('body','A reply','nonce',gen_random_uuid()));
  perform set_config('request.jwt.claim.sub',a::text,true);
  assert public.film_clubs('unread')='1'::jsonb;
  assert public.film_clubs('list')->'items'->0->>'unread'='1';
  state:=public.film_clubs('read',room);
  id:=jsonb_build_object('id',state->'messages'->1->>'id');
  perform public.film_clubs('seen',room,id);
  assert public.film_clubs('unread')='0'::jsonb;
  reset role;
  insert into site_private.message_blocks(owner_id,peer_id) values(b,a);
  assert jsonb_array_length(public.film_clubs('read',room)->'messages')=1;
  perform set_config('request.jwt.claim.sub',b::text,true);
  assert public.film_clubs('read',room) is null;
  delete from site_private.message_blocks where owner_id=b;
  perform public.film_clubs('leave',room);
  assert public.film_clubs('read',room)->'messages'='[]'::jsonb;
  perform set_config('request.jwt.claim.sub',a::text,true);
  assert jsonb_array_length(public.film_clubs('delete',room,id)->'messages')=1;
  perform public.film_clubs('archive',room);
  assert public.film_clubs('read',room) is null;
end;
$$;
rollback;

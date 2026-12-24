-- Run only against an isolated test database with all migrations installed.
begin;
do $$
declare
  a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); nonce uuid:=gen_random_uuid();
  consent jsonb := '{"community_profile":true}';
  post bigint; reply bigint; result jsonb;
begin
  insert into auth.users(id,raw_user_meta_data,email_confirmed_at)
    values(a,consent,now()),(b,consent,now());
  assert not has_function_privilege('anon','public.community_film_feed(text,bigint)','execute');
  assert not has_function_privilege('anon','public.community_film_post(text,text,boolean,uuid)','execute');
  perform set_config('request.jwt.claim.sub',a::text,true);
  set local role authenticated;
  post:=public.community_film_post('ringu','The tape',true,nonce)::bigint;
  assert public.community_film_post('ringu','The tape',true,nonce)=post::text;
  begin
    perform public.community_film_post('juon','Wrong film',true,nonce);
    raise exception 'Changed an attachment';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.community_film_post('../','Bad key',false,gen_random_uuid());
    raise exception 'Accepted bad key';
  exception when invalid_parameter_value then null; end;
  assert public.community_feed()->'items'->0->>'film_id'='ringu';
  assert public.community_feed()->'items'->0->>'allow_messages'='false';
  perform public.community_action('post',null,'Unrelated',false,gen_random_uuid());
  perform set_config('request.jwt.claim.sub',b::text,true);
  reply:=public.community_action('reply',post,'Seven days',false,gen_random_uuid())::bigint;
  perform public.community_action('like',post);
  result:=public.community_film_feed('ringu');
  assert jsonb_array_length(result->'items')=1;
  assert result->'items'->0->>'likes'='1' and result->'items'->0->>'replies'='1';
  assert result->'items'->0->>'spoiler'='true';
  assert jsonb_array_length(public.community_film_feed('ringu',post)->'items')=0;
  assert jsonb_array_length(public.community_film_feed('juon')->'items')=0;
  assert public.community_feed('all',post)->'items'->0->>'film_id'='ringu';
  reset role;
  assert result->'items'->0->>'allow_messages'='true';
  update public.account_profiles set allow_messages=false where user_id=a;
  assert public.community_film_feed('ringu')->'items'->0->>'allow_messages'='false';
  insert into site_private.message_blocks(owner_id,peer_id) values(b,a);
  assert jsonb_array_length(public.community_film_feed('ringu')->'items')=0;
  delete from site_private.message_blocks where owner_id=b;
  update public.account_profiles set show_in_directory=false where user_id=a;
  assert jsonb_array_length(public.community_film_feed('ringu')->'items')=0;
  perform set_config('request.jwt.claim.sub',a::text,true);
  begin
    perform public.community_film_post('ringu','Hidden',false,gen_random_uuid());
    raise exception 'Published from a hidden profile';
  exception when insufficient_privilege then null; end;
  perform public.community_action('delete',post);
  assert not exists(select from site_private.community_entries where id in (post,reply));
end;
$$;
rollback;

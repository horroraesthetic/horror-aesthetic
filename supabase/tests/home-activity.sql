-- Only for an isolated test database.
begin;
do $$
declare
  a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); c uuid:=gen_random_uuid();
  consent jsonb := '{"community_profile":true}';
  post bigint; result jsonb;
begin
  insert into auth.users(id,raw_user_meta_data,email_confirmed_at)
    values(a,consent,now()),(b,consent,now()),(c,consent,now());
  assert not has_function_privilege('anon','public.home_activity()','execute');
  assert not has_function_privilege('anon','community_private.home_activity()','execute');
  begin
    perform public.home_activity();
    raise exception 'Missing session accepted';
  exception when insufficient_privilege then null; end;
  insert into site_private.profile_friendships(profile_low,profile_high,requester_id,accepted)
    values(least(a,b),greatest(a,b),a,true),(least(a,c),greatest(a,c),c,false);
  insert into site_private.community_entries(author,film_id,body,nonce,spoiler)
    values(b,'ringu','Hidden twist',gen_random_uuid(),true) returning id into post;
  insert into site_private.viewer_film_reviews(author_id,film_id,body,published_at)
    values(b,'ringu','A review',now()),(c,'ringu','Old review',now()-interval '8 days');
  perform set_config('request.jwt.claim.sub',a::text,true);
  set local role authenticated;
  result:=public.home_activity();
  assert jsonb_array_length(result->'friends')=2;
  assert result::text not like '%Hidden twist%' and result::text not like '%Old review%';
  assert result::text like '%A review%' and result->'weekly'='[]'::jsonb;
  reset role;
  insert into site_private.community_entries(author,parent_id,body,nonce)
    values(c,post,'A reply',gen_random_uuid()),(c,post,'Another reply',gen_random_uuid());
  assert public.home_activity()->'weekly'='[{"film_id":"ringu","viewers":2}]'::jsonb;
  insert into site_private.message_blocks(owner_id,peer_id) values(c,b);
  assert public.home_activity()->'weekly'='[]'::jsonb;
  delete from site_private.message_blocks where owner_id=c;
  insert into site_private.message_blocks(owner_id,peer_id) values(b,a);
  assert public.home_activity()='{"friends":[],"weekly":[]}'::jsonb;
  delete from site_private.message_blocks where owner_id=b;
  update public.account_profiles set show_in_directory=false where user_id=b;
  assert public.home_activity()='{"friends":[],"weekly":[]}'::jsonb;
end;
$$;
rollback;

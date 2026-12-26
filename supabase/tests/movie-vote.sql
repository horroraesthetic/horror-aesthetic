-- Isolated database only. Never run fixtures against a live project.
begin;
do $$
declare
  a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); n uuid:=gen_random_uuid();
  k uuid; res jsonb; winner text;
begin
  insert into auth.users(id) values(a),(b);
  assert not has_function_privilege('anon','public.movie_vote(text,uuid,text[],text,uuid)','execute');
  assert not has_table_privilege('authenticated','site_private.movie_ballots','select');
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',a::text,true);
  begin
    perform public.movie_vote('create',null,array['x','x'],null,n);
    raise exception 'duplicates';
  exception when invalid_parameter_value then null; end;
  res:=public.movie_vote('create',null,array['ringu','shutter','juon'],null,n);
  k:=(res->>'id')::uuid;
  assert (res->>'host')::boolean and (res->>'total')::int=0;
  assert public.movie_vote('create',null,array['ringu','shutter','juon'],null,n)=res;
  begin
    perform public.movie_vote('finish',k);
    raise exception 'no votes';
  exception when invalid_parameter_value then null; end;
  perform public.movie_vote('cast',k,null,'ringu');
  res:=public.movie_vote('cast',k,null,'juon');
  assert res->>'mine'='juon' and res->>'total'='1';
  perform set_config('request.jwt.claim.sub',b::text,true);
  res:=public.movie_vote('read',k);
  assert res->>'mine' is null and res->>'counts' is null and res->>'host'='false';
  begin
    perform public.movie_vote('cast',k,null,'unknown');
    raise exception 'unknown pick';
  exception when invalid_parameter_value then null; end;
  perform public.movie_vote('cast',k,null,'shutter');
  begin
    perform public.movie_vote('finish',k);
    raise exception 'non-owner closed room';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',a::text,true);
  res:=public.movie_vote('finish',k);
  winner:=res->>'winner';
  assert winner in ('juon','shutter') and res->'counts'='{"juon":1,"shutter":1}'::jsonb;
  assert public.movie_vote('cast',k,null,'ringu')=res and public.movie_vote('finish',k)=res;
  reset role;
  insert into site_private.message_blocks(owner_id,peer_id) values(a,b);
  perform set_config('request.jwt.claim.sub',b::text,true);
  assert public.movie_vote('read',k) is null;
  perform set_config('request.jwt.claim.sub',a::text,true);
  update site_private.movie_polls set created_at=now()-interval '25 hours' where id=k;
  assert public.movie_vote('read',k) is null;
end;
$$;
rollback;

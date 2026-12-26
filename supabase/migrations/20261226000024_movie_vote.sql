-- An invitation is an opaque room ID. Raw ballots are never exposed to API clients.
create table site_private.movie_polls (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  nonce uuid not null,
  created_at timestamptz not null default now(),
  films text[] not null check (cardinality(films) between 2 and 5),
  winner text check (winner = any(films)),
  unique(owner_id, nonce)
);
create index movie_polls_time on site_private.movie_polls(created_at);
create table site_private.movie_ballots (
  poll_id uuid references site_private.movie_polls on delete cascade,
  voter_id uuid references auth.users on delete cascade,
  film text not null,
  primary key(poll_id,voter_id)
);
create index movie_ballots_voter on site_private.movie_ballots(voter_id);
alter table site_private.movie_polls enable row level security;
alter table site_private.movie_ballots enable row level security;
revoke all on site_private.movie_polls,site_private.movie_ballots from public,anon,authenticated;

create function community_private.movie_vote(op text, room uuid, choices text[], pick text, request_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
  uid uuid := auth.uid();
  poll site_private.movie_polls;
  cutoff timestamptz := now()-interval '24 hours';
begin
  if uid is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false) then raise insufficient_privilege; end if;
  if op = 'create' then
    if request_id is null or choices is null or array_ndims(choices)<>1 or cardinality(choices) not between 2 and 5
      or (select count(distinct k) from unnest(choices) k where k ~ '^[a-z0-9_-]{1,120}$')<>cardinality(choices)
      then raise invalid_parameter_value; end if;
    perform pg_advisory_xact_lock(12626,hashtext(uid::text));
    select * into poll from site_private.movie_polls where owner_id=uid and nonce=request_id;
    if found then
      if poll.films<>choices or poll.created_at<=cutoff then raise invalid_parameter_value; end if;
    else
      if (select count(*) from site_private.movie_polls where owner_id=uid and created_at>cutoff)>=20 then
        raise exception 'poll_limit'; end if;
      delete from site_private.movie_polls where id in (
        select id from site_private.movie_polls where created_at<=cutoff
        order by created_at limit 50 for update skip locked);
      insert into site_private.movie_polls(owner_id,nonce,films) values(uid,request_id,choices) returning * into poll;
    end if;
  elsif op in ('read','cast','finish') then
    if op='read' then
      select * into poll from site_private.movie_polls where id=room;
    else
      -- A ballot and finishing the same room must never race.
      select * into poll from site_private.movie_polls where id=room for update;
    end if;
    if poll.id is null or poll.created_at<=cutoff or site_private.social_pair_blocked(uid,poll.owner_id) then return null; end if;
    if op='cast' and poll.winner is null then
      if pick is null or not (pick=any(poll.films)) then raise invalid_parameter_value; end if;
      insert into site_private.movie_ballots(poll_id,voter_id,film) values(room,uid,pick)
        on conflict (poll_id,voter_id) do update set film=excluded.film;
    elsif op='finish' and poll.winner is null then
      if uid<>poll.owner_id then raise insufficient_privilege; end if;
      select film into poll.winner from site_private.movie_ballots where poll_id=room
        group by film order by count(*) desc, random() limit 1;
      if poll.winner is null then raise invalid_parameter_value; end if;
      update site_private.movie_polls set winner=poll.winner where id=room;
    end if;
  else raise invalid_parameter_value;
  end if;
  return (
    with totals as (select film,count(*) as votes,bool_or(voter_id=uid) as mine
      from site_private.movie_ballots where poll_id=poll.id group by film)
    select jsonb_build_object('id',poll.id,'films',poll.films,'host',uid=poll.owner_id,
      'expires',poll.created_at+interval '24 hours','winner',poll.winner,
      'total',coalesce(sum(votes),0),'mine',max(film) filter (where mine),
      'counts',case when poll.winner is not null then jsonb_object_agg(film,votes) end)
    from totals
  );
end;
$$;

create function public.movie_vote(op text, room uuid default null, choices text[] default null,
  pick text default null, request_id uuid default null)
returns jsonb language sql security invoker set search_path=''
as $$ select community_private.movie_vote(op,room,choices,pick,request_id) $$;
revoke all on function community_private.movie_vote(text,uuid,text[],text,uuid),
  public.movie_vote(text,uuid,text[],text,uuid) from public,anon;
grant execute on function community_private.movie_vote(text,uuid,text[],text,uuid),
  public.movie_vote(text,uuid,text[],text,uuid) to authenticated;

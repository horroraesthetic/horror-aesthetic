begin;

create table if not exists site_private.viewer_film_reviews (
  id bigint generated always as identity primary key,
  author_id uuid not null references auth.users (id) on delete cascade,
  film_id text not null check (film_id ~ '^[a-z0-9_-]{1,120}$'),
  body text not null check (char_length(body) between 1 and 4000 and body ~ '[^[:space:]]'),
  stars smallint check (stars between 1 and 10),
  spoiler boolean not null default false,
  published_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp(),
  unique (author_id, film_id)
);
create index if not exists viewer_film_reviews_film on site_private.viewer_film_reviews (film_id, id desc);
create index if not exists viewer_film_reviews_author_time on site_private.viewer_film_reviews (author_id, published_at desc);
alter table site_private.viewer_film_reviews enable row level security;
revoke all on site_private.viewer_film_reviews from public, anon, authenticated;

create or replace function public.read_viewer_film_reviews(film_key text, before_id bigint default null)
returns jsonb language sql stable security definer set search_path = ''
as $$
  with viewer as (select auth.uid() as id),
  page as (
    select r.* from site_private.viewer_film_reviews r
    where r.film_id = film_key and (before_id is null or r.id < before_id)
    order by r.id desc limit 21
  ), items as (
    select r.id, r.body, r.stars, r.spoiler, r.published_at, r.updated_at,
      coalesce(r.author_id = v.id, false) as mine,
      p.handle, nullif(p.display_name, '') as display_name, c.user_id is not null as is_creator
    from page r cross join viewer v
    left join public.account_profiles p on p.user_id = r.author_id and p.is_public
    left join site_private.creator_account c on c.user_id = p.user_id
  )
  select jsonb_build_object(
    'items', coalesce((select jsonb_agg(to_jsonb(i) order by i.id desc) from items i), '[]'::jsonb),
    'own_review', (select jsonb_build_object('id',r.id,'body',r.body,'stars',r.stars,'spoiler',r.spoiler)
      from site_private.viewer_film_reviews r, viewer v where r.film_id = film_key and r.author_id = v.id)
  )
$$;

create or replace function public.save_viewer_film_review(film_key text, review_body text, review_stars smallint, has_spoiler boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
  writing text := btrim(review_body);
begin
  if viewer is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  if film_key is null or film_key !~ '^[a-z0-9_-]{1,120}$'
    or writing is null or writing !~ '[^[:space:]]' or char_length(writing) > 4000
    or (review_stars is not null and review_stars not between 1 and 10)
  then raise exception 'Invalid film review' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(20261230, hashtext(viewer::text));
  if not exists (select 1 from site_private.viewer_film_reviews r where r.film_id = film_key and r.author_id = viewer)
    and (select count(*) from site_private.viewer_film_reviews r where r.author_id = viewer
      and r.published_at >= statement_timestamp() - interval '1 minute') >= 8
  then raise exception 'Review rate limit' using errcode = '54000'; end if;
  insert into site_private.viewer_film_reviews (author_id, film_id, body, stars, spoiler)
  values (viewer, film_key, writing, review_stars, coalesce(has_spoiler, false))
  on conflict (author_id, film_id) do update set body = excluded.body, stars = excluded.stars,
    spoiler = excluded.spoiler, updated_at = clock_timestamp();
end;
$$;

create or replace function public.remove_viewer_film_review(film_key text)
returns void language plpgsql security definer set search_path = ''
as $$
declare viewer uuid := auth.uid();
begin
  if viewer is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(20261230, hashtext(viewer::text));
  delete from site_private.viewer_film_reviews r where r.film_id = film_key and r.author_id = viewer;
end;
$$;

revoke all on function public.read_viewer_film_reviews(text, bigint), public.save_viewer_film_review(text, text, smallint, boolean),
  public.remove_viewer_film_review(text) from public, anon, authenticated;
grant execute on function public.read_viewer_film_reviews(text, bigint) to anon, authenticated;
grant execute on function public.save_viewer_film_review(text, text, smallint, boolean),
  public.remove_viewer_film_review(text) to authenticated;

commit;

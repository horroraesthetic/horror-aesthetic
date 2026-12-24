-- Only public, listed profiles participate. Never inspect a diary or private messages.
create index community_entry_time on site_private.community_entries(created_at desc);
create index viewer_review_time on site_private.viewer_film_reviews(published_at desc);

create function community_private.home_activity()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
  since_at timestamptz := statement_timestamp() - interval '7 days';
begin
  if viewer is null then raise insufficient_privilege; end if;
  return (
    with friends as materialized (
      select p.user_id, p.display_name, p.handle
      from site_private.profile_friendships f
      join public.account_profiles p on p.user_id =
        case when f.profile_low = viewer then f.profile_high else f.profile_low end
      where f.accepted and viewer in (f.profile_low,f.profile_high)
        and p.is_public and p.show_in_directory
        and not site_private.social_pair_blocked(viewer,p.user_id)
    ), activity as (
      select 'post' as kind, e.id::text as id, e.film_id, e.created_at, f.handle, f.display_name,
        case when not e.spoiler then left(e.body,180) end as excerpt, e.spoiler
      from friends f join site_private.community_entries e on e.author=f.user_id
      where e.parent_id is null
      union all
      select 'review', r.id::text, r.film_id, r.published_at, f.handle, f.display_name,
        case when not r.spoiler then left(r.body,180) end, r.spoiler
      from friends f join site_private.viewer_film_reviews r on r.author_id=f.user_id
    ), latest as (
      select * from activity order by created_at desc, kind, id desc limit 6
    ), participation as (
      -- A reply belongs to the film of its root post, even when that post is older.
      select coalesce(e.film_id, root.film_id) as film_id, e.author as actor
      from site_private.community_entries e
      left join site_private.community_entries root on root.id=e.parent_id
      where e.created_at >= since_at and (e.film_id is not null or
        (root.film_id is not null and site_private.in_community(root.author)
          and not site_private.social_pair_blocked(viewer,root.author)
          and not site_private.social_pair_blocked(e.author,root.author)))
      union all
      select film_id, author_id from site_private.viewer_film_reviews where published_at >= since_at
    ), weekly as (
      select film_id, count(distinct actor) as viewers from participation
      where site_private.in_community(actor) and not site_private.social_pair_blocked(viewer,actor)
      group by film_id having count(distinct actor) >= 2
      order by viewers desc, film_id limit 12
    )
    select jsonb_build_object(
      'friends',coalesce((select jsonb_agg(latest order by created_at desc, kind, id desc) from latest),'[]'::jsonb),
      'weekly',coalesce((select jsonb_agg(weekly order by viewers desc, film_id) from weekly),'[]'::jsonb))
  );
end;
$$;

create function public.home_activity()
returns jsonb language sql stable security invoker set search_path = ''
as $$ select community_private.home_activity() $$;
revoke all on function community_private.home_activity(), public.home_activity() from public, anon;
grant execute on function community_private.home_activity(), public.home_activity() to authenticated;

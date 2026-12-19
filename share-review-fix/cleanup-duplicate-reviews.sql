-- OPTIONAL and DESTRUCTIVE: review/backup your data before running.
-- Keeps the newest review per authenticated user, professor, and normalized course code.
with ranked_reviews as (
  select
    id,
    row_number() over (
      partition by
        user_id,
        professor_id,
        regexp_replace(upper(course_code), '[[:space:]]+', '', 'g')
      order by
        created_at desc nulls last,
        id desc
    ) as duplicate_number
  from public.reviews
  where user_id is not null
)
delete from public.reviews
where id in (
  select id
  from ranked_reviews
  where duplicate_number > 1
);

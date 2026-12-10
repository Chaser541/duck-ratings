do $$
begin
  if exists (
    select 1
    from public.reviews
    where user_id is not null
    group by
      user_id,
      professor_id,
      regexp_replace(upper(course_code), '[[:space:]]+', '', 'g')
    having count(*) > 1
  ) then
    raise exception 'Duplicate reviews already exist for the same user, professor, and course. Resolve those rows before applying the one-review constraint.';
  end if;
end
$$;

create unique index if not exists reviews_one_per_user_professor_course
  on public.reviews (
    user_id,
    professor_id,
    (regexp_replace(upper(course_code), '[[:space:]]+', '', 'g'))
  )
  where user_id is not null;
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

grant select on table public.reviews to anon, authenticated;
grant insert, update on table public.reviews to authenticated;

do $$
declare
  review_id_sequence text;
begin
  review_id_sequence := pg_get_serial_sequence('public.reviews', 'id');

  if review_id_sequence is not null then
    execute format(
      'grant usage, select on sequence %s to authenticated',
      review_id_sequence
    );
  end if;
end
$$;

alter table public.reviews enable row level security;

drop policy if exists "Public can read reviews" on public.reviews;
create policy "Public can read reviews"
  on public.reviews
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Users can create own reviews" on public.reviews;
create policy "Users can create own reviews"
  on public.reviews
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can replace own reviews" on public.reviews;
create policy "Users can replace own reviews"
  on public.reviews
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
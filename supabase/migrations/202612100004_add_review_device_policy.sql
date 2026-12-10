alter table public.reviews
  add column if not exists device_policy text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'reviews_device_policy_valid'
      and conrelid = 'public.reviews'::regclass
  ) then
    alter table public.reviews
      add constraint reviews_device_policy_valid
      check (
        device_policy is null
        or device_policy in ('notebook_only', 'device_friendly')
      ) not valid;
  end if;
end
$$;

alter table public.reviews
  validate constraint reviews_device_policy_valid;
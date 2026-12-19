drop policy if exists "Users can replace own reviews" on public.reviews;

create policy "Users can replace own reviews"
  on public.reviews
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
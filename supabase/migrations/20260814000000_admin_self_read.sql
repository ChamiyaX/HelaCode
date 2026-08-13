-- Allow an authenticated user to read their own admin_users row (needed for login).
-- is_admin() is security definer; this policy is an extra safeguard.

drop policy if exists "admin_users_self_read" on public.admin_users;
create policy "admin_users_self_read" on public.admin_users
  for select to authenticated
  using (user_id = auth.uid());

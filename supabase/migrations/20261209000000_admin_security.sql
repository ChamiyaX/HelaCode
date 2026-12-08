-- Admin sign-in hardening
--  1. admin_login_attempts: persistent sign-in audit log + rate limiting that
--     survives restarts and is shared across server instances.
--  2. is_admin() now requires a two-factor (aal2) session once the admin has a
--     verified authenticator app. A stolen password alone can no longer read or
--     write admin data, even by calling the Supabase API directly.

create table if not exists public.admin_login_attempts (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('password', 'mfa')),
  success boolean not null,
  email text not null default '',
  ip text not null default '',
  user_agent text not null default '',
  reason text not null default ''
);

create index if not exists admin_login_attempts_created_idx
  on public.admin_login_attempts (created_at desc);
create index if not exists admin_login_attempts_ip_idx
  on public.admin_login_attempts (ip, created_at desc) where not success;
create index if not exists admin_login_attempts_email_idx
  on public.admin_login_attempts (email, created_at desc) where not success;

alter table public.admin_login_attempts enable row level security;

revoke all on table public.admin_login_attempts from anon, authenticated;
grant select on table public.admin_login_attempts to authenticated;

drop policy if exists "admin_login_attempts_admin_read" on public.admin_login_attempts;
create policy "admin_login_attempts_admin_read" on public.admin_login_attempts
  for select to authenticated
  using (public.is_admin());

-- Writes come only from the server (service role bypasses RLS).

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = auth.uid()
  )
  and (
    coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
    or not exists (
      select 1 from auth.mfa_factors
      where user_id = auth.uid() and status = 'verified'
    )
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

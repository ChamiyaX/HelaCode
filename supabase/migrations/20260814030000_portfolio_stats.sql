-- Portfolio stats for the public trust section. Editable from Admin.

create table if not exists public.portfolio_stats (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  label text not null default '',
  value text not null default '',
  suffix text not null default '',
  icon text not null default 'none',
  enabled boolean not null default true,
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);

drop trigger if exists portfolio_stats_updated_at on public.portfolio_stats;
create trigger portfolio_stats_updated_at before update on public.portfolio_stats
  for each row execute function public.set_updated_at();

alter table public.portfolio_stats enable row level security;

drop policy if exists "portfolio_stats_public_read" on public.portfolio_stats;
create policy "portfolio_stats_public_read" on public.portfolio_stats
  for select to anon, authenticated using (true);

drop policy if exists "portfolio_stats_admin_write" on public.portfolio_stats;
create policy "portfolio_stats_admin_write" on public.portfolio_stats
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant select on public.portfolio_stats to anon, authenticated;
grant insert, update, delete on public.portfolio_stats to authenticated;

alter table public.site_settings
  add column if not exists portfolio_stats jsonb not null default '[]'::jsonb;

insert into public.portfolio_stats (key, label, value, suffix, icon, enabled, sort_order)
values
  ('projects', 'Projects Delivered', '20', '+', 'folder', true, 1),
  ('experience', 'Experience', '2', '+ Years', 'calendar', true, 2),
  ('clients', 'Recurring Clients', '10', '+', 'users', true, 3),
  ('reviews', 'Reviews', '5.0', '★', 'star', true, 4)
on conflict (key) do nothing;

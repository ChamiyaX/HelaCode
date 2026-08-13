-- HelaCode CMS schema, RLS, and storage.
-- Apply in the Supabase SQL editor or via `supabase db push`.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);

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
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

drop policy if exists "admin_users_self_read" on public.admin_users;
create policy "admin_users_self_read" on public.admin_users
  for select to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Content tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  name text not null default '',
  role text not null default '',
  based_in text not null default '',
  portrait_url text not null default '',
  portrait_alt text not null default '',
  what_i_do text not null default '',
  care_about text not null default '',
  biography text not null default '',
  lead text not null default '',
  body text not null default '',
  personal text not null default '',
  skill_groups jsonb not null default '[]'::jsonb,
  technologies jsonb not null default '[]'::jsonb,
  experience jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  id uuid primary key default gen_random_uuid(),
  studio_email text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.social_links (
  id uuid primary key default gen_random_uuid(),
  platform text not null unique,
  url text not null default '',
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text not null default '',
  category text not null default 'Other',
  cover_url text not null default '',
  technologies jsonb not null default '[]'::jsonb,
  year int not null default extract(year from now()),
  live_url text,
  featured boolean not null default false,
  case_study boolean not null default true,
  published boolean not null default true,
  layout text not null default 'editorial',
  overview text not null default '',
  client text not null default '',
  industry text not null default '',
  problem text not null default '',
  solution text not null default '',
  design_approach text not null default '',
  features jsonb not null default '[]'::jsonb,
  results jsonb not null default '[]'::jsonb,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  src text not null,
  alt text not null default '',
  caption text,
  sort_order int not null default 0
);

create table if not exists public.demos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null default 'Other',
  excerpt text not null default '',
  concept text not null default '',
  preview_url text not null default '',
  features jsonb not null default '[]'::jsonb,
  technologies jsonb not null default '[]'::jsonb,
  included jsonb not null default '[]'::jsonb,
  customization jsonb not null default '[]'::jsonb,
  live_url text,
  starting_price numeric not null default 0,
  currency text not null default 'USD',
  featured boolean not null default false,
  published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.demo_images (
  id uuid primary key default gen_random_uuid(),
  demo_id uuid not null references public.demos (id) on delete cascade,
  src text not null,
  alt text not null default '',
  caption text,
  sort_order int not null default 0
);

create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  price numeric,
  currency text not null default 'USD',
  features jsonb not null default '[]'::jsonb,
  limitations jsonb not null default '[]'::jsonb,
  recommended boolean not null default false,
  cta_label text not null default 'Choose package',
  delivery_time text not null default '',
  revisions text not null default '',
  support text not null default '',
  ideal_for text not null default '',
  published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  what text not null default '',
  who text not null default '',
  gets text not null default '',
  why text not null default '',
  published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text not null default '',
  business text not null default '',
  website_type text not null default '',
  package text not null default '',
  demo text not null default '',
  project text,
  budget text not null default '',
  message text not null,
  status text not null default 'New' check (
    status in ('New', 'Contacted', 'In Progress', 'Completed', 'Archived')
  ),
  created_at timestamptz not null default now()
);

create index if not exists projects_published_idx on public.projects (published, featured);
create index if not exists demos_published_idx on public.demos (published, featured);
create index if not exists project_images_project_idx on public.project_images (project_id, sort_order);
create index if not exists demo_images_demo_idx on public.demo_images (demo_id, sort_order);
create index if not exists enquiries_created_idx on public.enquiries (created_at desc);

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists site_settings_updated_at on public.site_settings;
create trigger site_settings_updated_at before update on public.site_settings
for each row execute function public.set_updated_at();

drop trigger if exists social_links_updated_at on public.social_links;
create trigger social_links_updated_at before update on public.social_links
for each row execute function public.set_updated_at();

drop trigger if exists projects_updated_at on public.projects;
create trigger projects_updated_at before update on public.projects
for each row execute function public.set_updated_at();

drop trigger if exists demos_updated_at on public.demos;
create trigger demos_updated_at before update on public.demos
for each row execute function public.set_updated_at();

drop trigger if exists packages_updated_at on public.packages;
create trigger packages_updated_at before update on public.packages
for each row execute function public.set_updated_at();

drop trigger if exists services_updated_at on public.services;
create trigger services_updated_at before update on public.services
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- Public: read published content only.
-- Admin: full manage via is_admin().
-- Enquiries: no public read; inserts only via service role (API + rate limit).
-- ---------------------------------------------------------------------------

alter table public.admin_users enable row level security;
alter table public.profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.social_links enable row level security;
alter table public.projects enable row level security;
alter table public.project_images enable row level security;
alter table public.demos enable row level security;
alter table public.demo_images enable row level security;
alter table public.packages enable row level security;
alter table public.services enable row level security;
alter table public.enquiries enable row level security;

drop policy if exists "admin_users_admin_read" on public.admin_users;
create policy "admin_users_admin_read" on public.admin_users
  for select to authenticated using (public.is_admin());

drop policy if exists "profiles_public_read" on public.profiles;
create policy "profiles_public_read" on public.profiles
  for select to anon, authenticated using (true);

drop policy if exists "profiles_admin_write" on public.profiles;
create policy "profiles_admin_write" on public.profiles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "settings_public_read" on public.site_settings;
create policy "settings_public_read" on public.site_settings
  for select to anon, authenticated using (true);

drop policy if exists "settings_admin_write" on public.site_settings;
create policy "settings_admin_write" on public.site_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "social_public_read" on public.social_links;
create policy "social_public_read" on public.social_links
  for select to anon, authenticated using (true);

drop policy if exists "social_admin_write" on public.social_links;
create policy "social_admin_write" on public.social_links
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "projects_public_read" on public.projects;
create policy "projects_public_read" on public.projects
  for select to anon, authenticated using (published = true or public.is_admin());

drop policy if exists "projects_admin_write" on public.projects;
create policy "projects_admin_write" on public.projects
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "project_images_public_read" on public.project_images;
create policy "project_images_public_read" on public.project_images
  for select to anon, authenticated using (
    exists (
      select 1 from public.projects p
      where p.id = project_id and (p.published = true or public.is_admin())
    )
  );

drop policy if exists "project_images_admin_write" on public.project_images;
create policy "project_images_admin_write" on public.project_images
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "demos_public_read" on public.demos;
create policy "demos_public_read" on public.demos
  for select to anon, authenticated using (published = true or public.is_admin());

drop policy if exists "demos_admin_write" on public.demos;
create policy "demos_admin_write" on public.demos
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "demo_images_public_read" on public.demo_images;
create policy "demo_images_public_read" on public.demo_images
  for select to anon, authenticated using (
    exists (
      select 1 from public.demos d
      where d.id = demo_id and (d.published = true or public.is_admin())
    )
  );

drop policy if exists "demo_images_admin_write" on public.demo_images;
create policy "demo_images_admin_write" on public.demo_images
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "packages_public_read" on public.packages;
create policy "packages_public_read" on public.packages
  for select to anon, authenticated using (published = true or public.is_admin());

drop policy if exists "packages_admin_write" on public.packages;
create policy "packages_admin_write" on public.packages
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "services_public_read" on public.services;
create policy "services_public_read" on public.services
  for select to anon, authenticated using (published = true or public.is_admin());

drop policy if exists "services_admin_write" on public.services;
create policy "services_admin_write" on public.services
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "enquiries_admin_read" on public.enquiries;
create policy "enquiries_admin_read" on public.enquiries
  for select to authenticated using (public.is_admin());

drop policy if exists "enquiries_admin_update" on public.enquiries;
create policy "enquiries_admin_update" on public.enquiries
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- No insert/select for anon on enquiries. Public submissions go through /api/inquiry
-- (rate-limited, validated) using the service role.

-- ---------------------------------------------------------------------------
-- Storage
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

drop policy if exists "media_public_read" on storage.objects;
create policy "media_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'media');

drop policy if exists "media_admin_insert" on storage.objects;
create policy "media_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and public.is_admin());

drop policy if exists "media_admin_update" on storage.objects;
create policy "media_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and public.is_admin())
  with check (bucket_id = 'media' and public.is_admin());

drop policy if exists "media_admin_delete" on storage.objects;
create policy "media_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and public.is_admin());

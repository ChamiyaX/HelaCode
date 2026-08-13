-- Personal brand fields, project status, nullable demo pricing.

alter table public.profiles
  add column if not exists headline text not null default '',
  add column if not exists availability text not null default '',
  add column if not exists beyond_web_title text not null default 'Beyond the Web',
  add column if not exists beyond_web_lead text not null default '',
  add column if not exists beyond_web_items jsonb not null default '[]'::jsonb;

alter table public.projects
  add column if not exists status text not null default 'Completed',
  add column if not exists github_url text;

alter table public.demos
  alter column starting_price drop not null;

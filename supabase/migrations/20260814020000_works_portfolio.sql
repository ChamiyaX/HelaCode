-- Portfolio works: optional project URL. Cover may stay empty until a real image is uploaded.

alter table public.projects
  add column if not exists project_url text;

alter table public.projects
  alter column year drop not null;

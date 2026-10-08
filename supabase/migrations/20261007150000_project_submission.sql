-- Project submission: new_enquiry status + project_type on client jobs.

alter table public.client_projects
  add column if not exists project_type text not null default '';

do $$
declare
  status_name text;
begin
  select con.conname into status_name
  from pg_constraint con
  join pg_class rel on rel.oid = con.conrelid
  join pg_namespace nsp on nsp.oid = rel.relnamespace
  where nsp.nspname = 'public'
    and rel.relname = 'client_projects'
    and con.contype = 'c'
    and pg_get_constraintdef(con.oid) ilike '%status%onboarding%';
  if status_name is not null then
    execute format('alter table public.client_projects drop constraint %I', status_name);
  end if;
end $$;

alter table public.client_projects
  add constraint client_projects_status_check check (
    status in (
      'onboarding',
      'new_enquiry',
      'estimated',
      'quoted',
      'active',
      'review',
      'completed',
      'paused',
      'archived'
    )
  );

comment on column public.client_projects.project_type is
  'Questionnaire project_type value (business, ecommerce, …). Set on submit.';
comment on column public.client_projects.status is
  'Draft briefs use onboarding. Submitted briefs start as new_enquiry (NEW ENQUIRY).';

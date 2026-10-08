-- Admin project management: expanded statuses + internal activity log.

alter table public.client_projects
  add column if not exists current_milestone text not null default '';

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

-- Map legacy statuses before tightening the check.
update public.client_projects set status = 'requirements_review' where status = 'estimated';
update public.client_projects set status = 'quotation_sent' where status = 'quoted';
update public.client_projects set status = 'in_progress' where status = 'active';
update public.client_projects set status = 'client_review' where status = 'review';
update public.client_projects set status = 'on_hold' where status = 'paused';
update public.client_projects set status = 'cancelled' where status = 'archived';

alter table public.client_projects
  add constraint client_projects_status_check check (
    status in (
      'onboarding',
      'new_enquiry',
      'requirements_review',
      'quotation_sent',
      'quotation_accepted',
      'advance_payment_pending',
      'in_progress',
      'client_review',
      'final_payment_pending',
      'ready_for_launch',
      'live',
      'completed',
      'on_hold',
      'cancelled'
    )
  );

create table if not exists public.project_activity (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.client_projects (id) on delete cascade,
  actor text not null check (actor in ('admin', 'client', 'system')),
  action text not null,
  summary text not null,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint project_activity_action_not_blank check (length(btrim(action)) > 0),
  constraint project_activity_summary_not_blank check (length(btrim(summary)) > 0)
);

create index if not exists project_activity_project_idx
  on public.project_activity (project_id, created_at desc);

alter table public.project_activity enable row level security;

drop policy if exists "project_activity_admin_all" on public.project_activity;
create policy "project_activity_admin_all" on public.project_activity
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

revoke all on table public.project_activity from anon;
grant all on table public.project_activity to authenticated, service_role;

comment on column public.client_projects.current_milestone is
  'Title of the active journey milestone shown in admin and the client portal.';
comment on table public.project_activity is
  'Internal activity log for important project actions. Admin-only via RLS.';

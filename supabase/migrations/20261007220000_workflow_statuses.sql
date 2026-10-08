-- Expand client project statuses for the full HelaCode delivery workflow.
-- UI Design · Revisions · Final Approval; Requirements comes after Advance Payment in the journey UI.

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
      'quotation_sent',
      'quotation_accepted',
      'advance_payment_pending',
      'requirements_review',
      'ui_design',
      'in_progress',
      'client_review',
      'revisions',
      'final_approval',
      'final_payment_pending',
      'ready_for_launch',
      'live',
      'completed',
      'on_hold',
      'cancelled'
    )
  );

comment on column public.client_projects.status is
  'Delivery workflow status. Synced with portal milestones; payments never auto-mark paid.';

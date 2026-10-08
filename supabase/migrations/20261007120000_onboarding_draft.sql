-- Draft resume for the Start a Project brief, and questionnaire operators used by the engine.

alter table public.client_projects
  add column if not exists resume_token text,
  add column if not exists draft_step int not null default 1,
  add column if not exists submitted_at timestamptz;

create unique index if not exists client_projects_resume_token_idx
  on public.client_projects (resume_token)
  where resume_token is not null;

alter table public.client_projects
  drop constraint if exists client_projects_draft_step_range;

alter table public.client_projects
  add constraint client_projects_draft_step_range check (draft_step between 1 and 10);

do $$
declare
  cons text;
begin
  select c.conname into cons
  from pg_constraint c
  where c.conrelid = 'public.question_conditions'::regclass
    and c.contype = 'c'
    and pg_get_constraintdef(c.oid) ilike '%operator%';
  if cons is not null then
    execute format('alter table public.question_conditions drop constraint %I', cons);
  end if;
end $$;

alter table public.question_conditions
  drop constraint if exists question_conditions_operator_check;

alter table public.question_conditions
  add constraint question_conditions_operator_check
  check (operator in ('eq', 'neq', 'includes', 'gt', 'lt', 'in', 'not_in'));

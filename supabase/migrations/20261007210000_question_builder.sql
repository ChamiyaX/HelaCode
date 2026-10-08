-- Admin Question Builder: categories, active flag, expanded answer types.

alter table public.questions
  add column if not exists category text not null default 'General',
  add column if not exists placeholder text not null default '',
  add column if not exists active boolean not null default true,
  add column if not exists step int not null default 1;

update public.questions set active = published where active is distinct from published;

do $$
declare
  cons text;
begin
  select c.conname into cons
  from pg_constraint c
  where c.conrelid = 'public.questions'::regclass
    and c.contype = 'c'
    and pg_get_constraintdef(c.oid) ilike '%field_type%';
  if cons is not null then
    execute format('alter table public.questions drop constraint %I', cons);
  end if;
end $$;

alter table public.questions
  drop constraint if exists questions_field_type_check;

alter table public.questions
  add constraint questions_field_type_check check (
    field_type in (
      'text',
      'textarea',
      'number',
      'select',
      'multiselect',
      'boolean',
      'budget',
      'date',
      'file',
      'email',
      'tel'
    )
  );

alter table public.questions
  drop constraint if exists questions_step_range;

alter table public.questions
  add constraint questions_step_range check (step between 1 and 50);

alter table public.questions
  drop constraint if exists questions_category_not_blank;

alter table public.questions
  add constraint questions_category_not_blank check (length(btrim(category)) > 0);

create index if not exists questions_active_sort_idx
  on public.questions (active, sort_order, step);

create index if not exists questions_category_idx
  on public.questions (category, sort_order);

-- Keep published in sync for older readers.
create or replace function public.sync_question_published()
returns trigger
language plpgsql
as $$
begin
  new.published := new.active;
  return new;
end;
$$;

drop trigger if exists questions_sync_published on public.questions;
create trigger questions_sync_published
  before insert or update of active on public.questions
  for each row execute function public.sync_question_published();

comment on column public.questions.category is
  'Admin grouping label (e.g. Basic information, Project type).';
comment on column public.questions.active is
  'Inactive questions are hidden from the Start a Project questionnaire.';
comment on column public.questions.step is
  'Wizard section number. Display order within the section uses sort_order.';
comment on column public.questions.field_type is
  'text | textarea | number | select | multiselect | boolean | budget | date | file | email | tel';

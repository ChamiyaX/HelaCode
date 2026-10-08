-- HelaCode platform foundation.
-- Client jobs, questionnaire, pricing, quotations, payments, files, and messages.
--
-- public.projects stays the portfolio case-study table. Client jobs are
-- public.client_projects so the existing CMS is unchanged.
--
-- Client portal login is project reference + phone. No password column.
-- Anon and authenticated clients have no policies on these tables.
-- Portal reads go through server route handlers later, using the service role
-- only on the server, and only after reference and phone match one project.

create schema if not exists private;

revoke all on schema private from public, anon;
grant usage on schema private to postgres, service_role, authenticated;

-- ---------------------------------------------------------------------------
-- Reference counters (not exposed through the Data API)
-- ---------------------------------------------------------------------------

create table if not exists private.reference_counters (
  kind text not null check (kind in ('project', 'quotation', 'invoice')),
  year int not null check (year between 2020 and 2100),
  last_value int not null default 0 check (last_value >= 0),
  primary key (kind, year)
);

revoke all on table private.reference_counters from public, anon, authenticated;

create or replace function private.next_platform_reference(p_kind text)
returns text
language plpgsql
security definer
set search_path = private, public
as $$
declare
  yr int := extract(year from (now() at time zone 'Asia/Colombo'))::int;
  n int;
  prefix text;
begin
  if p_kind not in ('project', 'quotation', 'invoice') then
    raise exception 'invalid reference kind';
  end if;

  insert into private.reference_counters as counters (kind, year, last_value)
  values (p_kind, yr, 1)
  on conflict (kind, year)
  do update set last_value = counters.last_value + 1
  returning last_value into n;

  prefix := case p_kind
    when 'project' then 'HC-'
    when 'quotation' then 'HC-Q-'
    when 'invoice' then 'HC-INV-'
  end;

  return prefix || yr::text || '-' || lpad(n::text, 3, '0');
end;
$$;

revoke all on function private.next_platform_reference(text) from public, anon;
grant execute on function private.next_platform_reference(text) to postgres, service_role, authenticated;

create or replace function private.phone_digits(input text)
returns text
language sql
immutable
as $$
  select nullif(regexp_replace(coalesce(input, ''), '\D', '', 'g'), '');
$$;

revoke all on function private.phone_digits(text) from public, anon;
grant execute on function private.phone_digits(text) to postgres, service_role, authenticated;

-- ---------------------------------------------------------------------------
-- Clients
-- No password. Login is not a client-account password; it is the project phone.
-- ---------------------------------------------------------------------------

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null default '',
  phone text not null default '',
  phone_digits text,
  business text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint clients_name_not_blank check (length(btrim(name)) >= 2),
  constraint clients_phone_digits_len check (
    phone_digits is null or phone_digits ~ '^[0-9]{8,15}$'
  )
);

create table if not exists public.client_projects (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  client_id uuid not null references public.clients (id) on delete restrict,
  enquiry_id uuid references public.enquiries (id) on delete set null,
  project_name text not null,
  requirements text not null default '',
  phone text not null,
  phone_digits text not null,
  email text not null default '',
  status text not null default 'onboarding' check (
    status in (
      'onboarding',
      'estimated',
      'quoted',
      'active',
      'review',
      'completed',
      'paused',
      'archived'
    )
  ),
  progress int not null default 0 check (progress between 0 and 100),
  estimated_price numeric(12, 2) check (estimated_price is null or estimated_price >= 0),
  currency text not null default 'LKR' check (currency = 'LKR'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint client_projects_reference_format check (reference ~ '^HC-[0-9]{4}-[0-9]{3,}$'),
  constraint client_projects_name_not_blank check (length(btrim(project_name)) >= 2),
  constraint client_projects_phone_digits check (phone_digits ~ '^[0-9]{8,15}$')
);

create index if not exists client_projects_client_idx on public.client_projects (client_id);
create index if not exists client_projects_status_idx on public.client_projects (status);
create index if not exists client_projects_phone_digits_idx on public.client_projects (phone_digits);
create index if not exists client_projects_enquiry_idx on public.client_projects (enquiry_id);

comment on table public.client_projects is
  'Client delivery jobs. Login is reference + phone_digits. Not the public portfolio projects table.';

comment on column public.client_projects.phone_digits is
  'Digits-only copy of the onboarding phone. Compared with the portal login phone. Not a password.';

-- ---------------------------------------------------------------------------
-- Questionnaire
-- ---------------------------------------------------------------------------

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  label text not null,
  help text not null default '',
  field_type text not null check (
    field_type in ('text', 'textarea', 'select', 'multiselect', 'number', 'boolean')
  ),
  required boolean not null default false,
  sort_order int not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint questions_key_format check (key ~ '^[a-z0-9_]+$'),
  constraint questions_label_not_blank check (length(btrim(label)) > 0)
);

create table if not exists public.question_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions (id) on delete cascade,
  label text not null,
  value text not null,
  sort_order int not null default 0,
  unique (question_id, value),
  constraint question_options_label_not_blank check (length(btrim(label)) > 0),
  constraint question_options_value_not_blank check (length(btrim(value)) > 0)
);

create index if not exists question_options_question_idx on public.question_options (question_id, sort_order);

create table if not exists public.question_conditions (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions (id) on delete cascade,
  depends_on_question_id uuid not null references public.questions (id) on delete cascade,
  operator text not null check (operator in ('eq', 'neq', 'includes', 'gt', 'lt')),
  expected_value text not null,
  constraint question_conditions_not_self check (question_id <> depends_on_question_id)
);

create index if not exists question_conditions_question_idx on public.question_conditions (question_id);

create table if not exists public.project_answers (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.client_projects (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete restrict,
  value_text text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, question_id)
);

create index if not exists project_answers_project_idx on public.project_answers (project_id);

-- ---------------------------------------------------------------------------
-- Pricing, quotations, payments
-- ---------------------------------------------------------------------------

create table if not exists public.pricing_rules (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  question_id uuid references public.questions (id) on delete cascade,
  option_id uuid references public.question_options (id) on delete cascade,
  operator text not null default 'eq' check (operator in ('eq', 'neq', 'includes', 'gt', 'lt', 'always')),
  expected_value text not null default '',
  rule_kind text not null check (rule_kind in ('base', 'add')),
  amount numeric(12, 2) not null check (amount >= 0),
  currency text not null default 'LKR' check (currency = 'LKR'),
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pricing_rules_name_not_blank check (length(btrim(name)) > 0)
);

create index if not exists pricing_rules_active_idx on public.pricing_rules (active, sort_order);

create table if not exists public.quotations (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  project_id uuid not null references public.client_projects (id) on delete restrict,
  client_id uuid not null references public.clients (id) on delete restrict,
  version int not null default 1 check (version > 0),
  status text not null default 'draft' check (
    status in ('draft', 'sent', 'accepted', 'declined', 'expired')
  ),
  currency text not null default 'LKR' check (currency = 'LKR'),
  valid_until date,
  client_note text not null default '',
  internal_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, version),
  constraint quotations_number_format check (number ~ '^HC-Q-[0-9]{4}-[0-9]{3,}$')
);

create index if not exists quotations_project_idx on public.quotations (project_id);
create index if not exists quotations_client_idx on public.quotations (client_id);
create index if not exists quotations_status_idx on public.quotations (status);

comment on column public.quotations.internal_note is
  'Admin only. Portal queries must not select this column.';

create table if not exists public.quotation_items (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid not null references public.quotations (id) on delete cascade,
  label text not null,
  quantity numeric(10, 2) not null default 1 check (quantity > 0),
  unit_amount numeric(12, 2) not null check (unit_amount >= 0),
  sort_order int not null default 0,
  constraint quotation_items_label_not_blank check (length(btrim(label)) > 0)
);

create index if not exists quotation_items_quotation_idx on public.quotation_items (quotation_id, sort_order);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  project_id uuid not null references public.client_projects (id) on delete restrict,
  quotation_id uuid references public.quotations (id) on delete set null,
  amount numeric(12, 2) not null check (amount >= 0),
  currency text not null default 'LKR' check (currency = 'LKR'),
  status text not null default 'unpaid' check (
    status in ('unpaid', 'partial', 'paid', 'refunded')
  ),
  paid_at timestamptz,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payments_reference_format check (reference ~ '^HC-INV-[0-9]{4}-[0-9]{3,}$')
);

create index if not exists payments_project_idx on public.payments (project_id);
create index if not exists payments_quotation_idx on public.payments (quotation_id);
create index if not exists payments_status_idx on public.payments (status);

comment on column public.payments.note is
  'Admin note. Portal queries must not select this column.';

-- ---------------------------------------------------------------------------
-- Delivery
-- ---------------------------------------------------------------------------

create table if not exists public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.client_projects (id) on delete cascade,
  title text not null,
  description text not null default '',
  due_on date,
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'done')),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint project_milestones_title_not_blank check (length(btrim(title)) > 0)
);

create index if not exists project_milestones_project_idx on public.project_milestones (project_id, sort_order);

create table if not exists public.project_files (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.client_projects (id) on delete cascade,
  name text not null,
  storage_path text not null unique,
  mime_type text not null default '',
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  uploaded_by text not null check (uploaded_by in ('admin', 'client')),
  visibility text not null default 'client' check (visibility in ('client', 'admin')),
  created_at timestamptz not null default now(),
  constraint project_files_name_not_blank check (length(btrim(name)) > 0)
);

create index if not exists project_files_project_idx on public.project_files (project_id);

comment on column public.project_files.visibility is
  'admin = admin-only file. Portal queries must filter visibility = client.';

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.client_projects (id) on delete cascade,
  author_role text not null check (author_role in ('admin', 'client')),
  body text not null,
  created_at timestamptz not null default now(),
  constraint messages_body_not_blank check (length(btrim(body)) > 0)
);

create index if not exists messages_project_created_idx on public.messages (project_id, created_at);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  audience text not null check (audience in ('admin', 'client')),
  project_id uuid references public.client_projects (id) on delete cascade,
  client_id uuid references public.clients (id) on delete cascade,
  title text not null,
  body text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint notifications_title_not_blank check (length(btrim(title)) > 0),
  constraint notifications_client_audience check (
    audience <> 'client' or project_id is not null
  )
);

create index if not exists notifications_audience_idx on public.notifications (audience, created_at desc);
create index if not exists notifications_project_idx on public.notifications (project_id);

comment on table public.notifications is
  'audience = admin is never returned to the client portal.';

comment on table public.admin_users is
  'Existing owner accounts (Supabase Auth). Not used for client portal login. Clients have no rows here and no passwords.';

comment on table public.projects is
  'Public portfolio case studies. Client jobs live in client_projects.';

-- ---------------------------------------------------------------------------
-- Assign references and normalize phones
-- ---------------------------------------------------------------------------

create or replace function private.prepare_client()
returns trigger
language plpgsql
security definer
set search_path = private, public
as $$
begin
  new.phone_digits := private.phone_digits(new.phone);
  return new;
end;
$$;

create or replace function private.prepare_client_project()
returns trigger
language plpgsql
security definer
set search_path = private, public
as $$
begin
  if tg_op = 'UPDATE' and new.reference is distinct from old.reference then
    raise exception 'project reference cannot change';
  end if;

  if tg_op = 'INSERT' and nullif(btrim(new.reference), '') is null then
    new.reference := private.next_platform_reference('project');
  else
    new.reference := upper(btrim(new.reference));
  end if;

  if new.reference !~ '^HC-[0-9]{4}-[0-9]{3,}$' then
    raise exception 'invalid project reference';
  end if;

  new.phone_digits := private.phone_digits(new.phone);
  if new.phone_digits is null or new.phone_digits !~ '^[0-9]{8,15}$' then
    raise exception 'project phone is required';
  end if;

  return new;
end;
$$;

create or replace function private.prepare_quotation()
returns trigger
language plpgsql
security definer
set search_path = private, public
as $$
begin
  if tg_op = 'UPDATE' and new.number is distinct from old.number then
    raise exception 'quotation number cannot change';
  end if;

  if tg_op = 'INSERT' and nullif(btrim(new.number), '') is null then
    new.number := private.next_platform_reference('quotation');
  else
    new.number := upper(btrim(new.number));
  end if;

  if new.number !~ '^HC-Q-[0-9]{4}-[0-9]{3,}$' then
    raise exception 'invalid quotation number';
  end if;

  return new;
end;
$$;

create or replace function private.prepare_payment()
returns trigger
language plpgsql
security definer
set search_path = private, public
as $$
begin
  if tg_op = 'UPDATE' and new.reference is distinct from old.reference then
    raise exception 'payment reference cannot change';
  end if;

  if tg_op = 'INSERT' and nullif(btrim(new.reference), '') is null then
    new.reference := private.next_platform_reference('invoice');
  else
    new.reference := upper(btrim(new.reference));
  end if;

  if new.reference !~ '^HC-INV-[0-9]{4}-[0-9]{3,}$' then
    raise exception 'invalid payment reference';
  end if;

  return new;
end;
$$;

revoke all on function private.prepare_client() from public, anon;
revoke all on function private.prepare_client_project() from public, anon;
revoke all on function private.prepare_quotation() from public, anon;
revoke all on function private.prepare_payment() from public, anon;
grant execute on function private.prepare_client() to postgres, service_role, authenticated;
grant execute on function private.prepare_client_project() to postgres, service_role, authenticated;
grant execute on function private.prepare_quotation() to postgres, service_role, authenticated;
grant execute on function private.prepare_payment() to postgres, service_role, authenticated;

drop trigger if exists clients_prepare on public.clients;
create trigger clients_prepare
  before insert or update on public.clients
  for each row execute function private.prepare_client();

drop trigger if exists client_projects_prepare on public.client_projects;
create trigger client_projects_prepare
  before insert or update on public.client_projects
  for each row execute function private.prepare_client_project();

drop trigger if exists quotations_prepare on public.quotations;
create trigger quotations_prepare
  before insert or update on public.quotations
  for each row execute function private.prepare_quotation();

drop trigger if exists payments_prepare on public.payments;
create trigger payments_prepare
  before insert or update on public.payments
  for each row execute function private.prepare_payment();

drop trigger if exists clients_updated_at on public.clients;
create trigger clients_updated_at before update on public.clients
  for each row execute function public.set_updated_at();

drop trigger if exists client_projects_updated_at on public.client_projects;
create trigger client_projects_updated_at before update on public.client_projects
  for each row execute function public.set_updated_at();

drop trigger if exists questions_updated_at on public.questions;
create trigger questions_updated_at before update on public.questions
  for each row execute function public.set_updated_at();

drop trigger if exists project_answers_updated_at on public.project_answers;
create trigger project_answers_updated_at before update on public.project_answers
  for each row execute function public.set_updated_at();

drop trigger if exists pricing_rules_updated_at on public.pricing_rules;
create trigger pricing_rules_updated_at before update on public.pricing_rules
  for each row execute function public.set_updated_at();

drop trigger if exists quotations_updated_at on public.quotations;
create trigger quotations_updated_at before update on public.quotations
  for each row execute function public.set_updated_at();

drop trigger if exists payments_updated_at on public.payments;
create trigger payments_updated_at before update on public.payments
  for each row execute function public.set_updated_at();

drop trigger if exists project_milestones_updated_at on public.project_milestones;
create trigger project_milestones_updated_at before update on public.project_milestones
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- RLS: admin session only. No anon policies. No client policies.
-- ---------------------------------------------------------------------------

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'clients',
    'client_projects',
    'questions',
    'question_options',
    'question_conditions',
    'project_answers',
    'pricing_rules',
    'quotations',
    'quotation_items',
    'payments',
    'project_milestones',
    'project_files',
    'messages',
    'notifications'
  ]
  loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on table public.%I from anon, public', table_name);
    execute format(
      'grant select, insert, update, delete on table public.%I to authenticated, service_role',
      table_name
    );
    execute format('drop policy if exists %I on public.%I', table_name || '_admin_all', table_name);
    execute format(
      'create policy %I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())',
      table_name || '_admin_all',
      table_name
    );
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Private file bucket. No public read.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('project-files', 'project-files', false)
on conflict (id) do update set public = false;

drop policy if exists "project_files_storage_admin_insert" on storage.objects;
create policy "project_files_storage_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'project-files' and public.is_admin());

drop policy if exists "project_files_storage_admin_select" on storage.objects;
create policy "project_files_storage_admin_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'project-files' and public.is_admin());

drop policy if exists "project_files_storage_admin_update" on storage.objects;
create policy "project_files_storage_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'project-files' and public.is_admin())
  with check (bucket_id = 'project-files' and public.is_admin());

drop policy if exists "project_files_storage_admin_delete" on storage.objects;
create policy "project_files_storage_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'project-files' and public.is_admin());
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
-- Dynamic pricing engine: answer-key conditions, custom quotes, stable rule codes.
-- Apply after 20261007000000_platform_foundation.sql and 20261007120000_onboarding_draft.sql.

alter table public.pricing_rules
  add column if not exists code text,
  add column if not exists answer_key text not null default '',
  add column if not exists conditions jsonb not null default '[]'::jsonb,
  add column if not exists line_label text not null default '';

alter table public.pricing_rules
  alter column amount drop not null;

alter table public.pricing_rules
  drop constraint if exists pricing_rules_amount_check;

alter table public.pricing_rules
  add constraint pricing_rules_amount_check check (amount is null or amount >= 0);

do $$
declare
  kind_name text;
begin
  select con.conname into kind_name
  from pg_constraint con
  join pg_class rel on rel.oid = con.conrelid
  join pg_namespace nsp on nsp.oid = rel.relnamespace
  where nsp.nspname = 'public'
    and rel.relname = 'pricing_rules'
    and con.contype = 'c'
    and pg_get_constraintdef(con.oid) ilike '%rule_kind%';
  if kind_name is not null then
    execute format('alter table public.pricing_rules drop constraint %I', kind_name);
  end if;
end $$;

alter table public.pricing_rules
  add constraint pricing_rules_rule_kind_check check (rule_kind in ('base', 'add', 'custom'));

do $$
declare
  op_name text;
begin
  select con.conname into op_name
  from pg_constraint con
  join pg_class rel on rel.oid = con.conrelid
  join pg_namespace nsp on nsp.oid = rel.relnamespace
  where nsp.nspname = 'public'
    and rel.relname = 'pricing_rules'
    and con.contype = 'c'
    and pg_get_constraintdef(con.oid) ilike '%operator%';
  if op_name is not null then
    execute format('alter table public.pricing_rules drop constraint %I', op_name);
  end if;
end $$;

alter table public.pricing_rules
  add constraint pricing_rules_operator_check
  check (operator in ('eq', 'neq', 'includes', 'gt', 'lt', 'gte', 'lte', 'in', 'not_in', 'between', 'always'));

create unique index if not exists pricing_rules_code_uidx
  on public.pricing_rules (code)
  where code is not null and length(btrim(code)) > 0;

comment on column public.pricing_rules.code is
  'Stable seed key. Insert-only for defaults; admin edits amounts without changing code.';
comment on column public.pricing_rules.conditions is
  'JSON array of {key, op, value?, values?, min?, max?}. All conditions must match (AND).';
comment on column public.pricing_rules.line_label is
  'Label shown on the estimate line item. Falls back to name.';
comment on column public.pricing_rules.rule_kind is
  'base = project type foundation, add = surcharge, custom = marks estimate as custom quote.';

-- Seed defaults only when the table has no coded rules yet.
insert into public.pricing_rules (
  code, name, line_label, rule_kind, amount, currency, active, sort_order, answer_key, operator, expected_value, conditions
)
select * from (values
  (
    'base_business',
    'Business Website',
    'Business Website',
    'base',
    35000::numeric,
    'LKR',
    true,
    10,
    'project_type',
    'eq',
    'business',
    '[{"key":"project_type","op":"eq","value":"business"}]'::jsonb
  ),
  (
    'base_ecommerce',
    'E-commerce Website',
    'E-commerce Website',
    'base',
    60000::numeric,
    'LKR',
    true,
    20,
    'project_type',
    'eq',
    'ecommerce',
    '[{"key":"project_type","op":"eq","value":"ecommerce"}]'::jsonb
  ),
  (
    'base_portfolio',
    'Portfolio Website',
    'Portfolio Website',
    'base',
    30000::numeric,
    'LKR',
    true,
    30,
    'project_type',
    'eq',
    'portfolio',
    '[{"key":"project_type","op":"eq","value":"portfolio"}]'::jsonb
  ),
  (
    'base_booking',
    'Booking Website',
    'Booking Website',
    'base',
    40000::numeric,
    'LKR',
    true,
    40,
    'project_type',
    'eq',
    'booking',
    '[{"key":"project_type","op":"eq","value":"booking"}]'::jsonb
  ),
  (
    'base_landing',
    'Landing Page',
    'Landing Page',
    'base',
    20000::numeric,
    'LKR',
    true,
    50,
    'project_type',
    'eq',
    'landing',
    '[{"key":"project_type","op":"eq","value":"landing"}]'::jsonb
  ),
  (
    'base_webapp',
    'Web Application',
    'Web Application',
    'custom',
    null::numeric,
    'LKR',
    true,
    60,
    'project_type',
    'eq',
    'webapp',
    '[{"key":"project_type","op":"eq","value":"webapp"}]'::jsonb
  ),
  (
    'base_update',
    'Existing Website Update',
    'Existing Website Update',
    'custom',
    null::numeric,
    'LKR',
    true,
    70,
    'project_type',
    'eq',
    'update',
    '[{"key":"project_type","op":"eq","value":"update"}]'::jsonb
  ),
  (
    'base_unsure',
    'Not Sure Yet',
    'Scope to be confirmed',
    'custom',
    null::numeric,
    'LKR',
    true,
    80,
    'project_type',
    'eq',
    'unsure',
    '[{"key":"project_type","op":"eq","value":"unsure"}]'::jsonb
  ),
  (
    'pages_6_10',
    'Extra pages (6–10)',
    'Extra pages (6–10)',
    'add',
    9000::numeric,
    'LKR',
    true,
    110,
    'page_count',
    'eq',
    '6-10',
    '[{"key":"page_count","op":"eq","value":"6-10"}]'::jsonb
  ),
  (
    'pages_10_plus',
    'Extra pages (10+)',
    'Extra pages (10+)',
    'custom',
    null::numeric,
    'LKR',
    true,
    120,
    'page_count',
    'eq',
    '10+',
    '[{"key":"page_count","op":"eq","value":"10+"}]'::jsonb
  ),
  (
    'products_20_100',
    'Product catalogue (20–100)',
    'Product catalogue (20–100)',
    'add',
    5000::numeric,
    'LKR',
    true,
    210,
    'product_count',
    'eq',
    '20-100',
    '[{"key":"project_type","op":"eq","value":"ecommerce"},{"key":"product_count","op":"eq","value":"20-100"}]'::jsonb
  ),
  (
    'products_100_500',
    'Product catalogue (100–500)',
    'Product catalogue (100–500)',
    'add',
    15000::numeric,
    'LKR',
    true,
    220,
    'product_count',
    'eq',
    '100-500',
    '[{"key":"project_type","op":"eq","value":"ecommerce"},{"key":"product_count","op":"eq","value":"100-500"}]'::jsonb
  ),
  (
    'products_500_plus',
    'Product catalogue (500+)',
    'Product catalogue (500+)',
    'custom',
    null::numeric,
    'LKR',
    true,
    230,
    'product_count',
    'eq',
    '500+',
    '[{"key":"project_type","op":"eq","value":"ecommerce"},{"key":"product_count","op":"eq","value":"500+"}]'::jsonb
  ),
  (
    'booking_simple',
    'Simple booking',
    'Simple booking',
    'add',
    15000::numeric,
    'LKR',
    true,
    310,
    'booking_complexity',
    'eq',
    'simple',
    '[{"key":"project_type","op":"eq","value":"booking"},{"key":"booking_complexity","op":"eq","value":"simple"}]'::jsonb
  ),
  (
    'booking_advanced',
    'Advanced booking',
    'Advanced booking',
    'add',
    30000::numeric,
    'LKR',
    true,
    320,
    'booking_complexity',
    'eq',
    'advanced',
    '[{"key":"project_type","op":"eq","value":"booking"},{"key":"booking_complexity","op":"eq","value":"advanced"}]'::jsonb
  ),
  (
    'feature_admin_panel',
    'Admin panel',
    'Admin panel',
    'add',
    15000::numeric,
    'LKR',
    true,
    410,
    'features',
    'includes',
    'admin_panel',
    '[{"key":"features","op":"includes","value":"admin_panel"}]'::jsonb
  ),
  (
    'feature_booking_system',
    'Booking system',
    'Booking system',
    'add',
    20000::numeric,
    'LKR',
    true,
    420,
    'features',
    'includes',
    'booking_system',
    '[{"key":"features","op":"includes","value":"booking_system"},{"key":"project_type","op":"not_in","values":["booking"]}]'::jsonb
  ),
  (
    'feature_payment_gateway',
    'Payment gateway',
    'Payment gateway',
    'add',
    10000::numeric,
    'LKR',
    true,
    430,
    'features',
    'includes',
    'payment_gateway',
    '[{"key":"features","op":"includes","value":"payment_gateway"}]'::jsonb
  ),
  (
    'feature_seo',
    'Advanced SEO',
    'Advanced SEO',
    'add',
    15000::numeric,
    'LKR',
    true,
    440,
    'features',
    'includes',
    'seo',
    '[{"key":"features","op":"includes","value":"seo"}]'::jsonb
  ),
  (
    'add_content_writing',
    'Content writing',
    'Content writing',
    'add',
    10000::numeric,
    'LKR',
    true,
    510,
    'need_copywriting',
    'eq',
    'yes',
    '[{"key":"need_copywriting","op":"eq","value":"yes"}]'::jsonb
  ),
  (
    'add_business_email',
    'Business email setup',
    'Business email setup',
    'add',
    5000::numeric,
    'LKR',
    true,
    520,
    'need_business_email',
    'eq',
    'yes',
    '[{"key":"need_business_email","op":"eq","value":"yes"}]'::jsonb
  ),
  (
    'extra_page_unit',
    'Extra page',
    'Extra page',
    'add',
    3000::numeric,
    'LKR',
    false,
    130,
    'page_count',
    'always',
    '',
    '[]'::jsonb
  )
) as seed(
  code, name, line_label, rule_kind, amount, currency, active, sort_order, answer_key, operator, expected_value, conditions
)
where not exists (
  select 1 from public.pricing_rules where code is not null limit 1
);
-- Admin pricing manager: category for grouping rules in the console.

alter table public.pricing_rules
  add column if not exists category text not null default 'other';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'pricing_rules_category_check'
  ) then
    alter table public.pricing_rules
      add constraint pricing_rules_category_check
      check (
        category in (
          'base',
          'feature',
          'product',
          'booking',
          'content',
          'hosting',
          'pages',
          'other'
        )
      );
  end if;
end $$;

create index if not exists pricing_rules_category_idx
  on public.pricing_rules (category, sort_order);

update public.pricing_rules
set category = case
  when code like 'base_%' then 'base'
  when code like 'feature_%' then 'feature'
  when code like 'products_%' then 'product'
  when code like 'booking_%' then 'booking'
  when code like 'add_content%' then 'content'
  when code like 'add_business_email%' then 'hosting'
  when code like 'pages_%' or code like 'extra_page%' then 'pages'
  when rule_kind = 'base' then 'base'
  else category
end
where category = 'other' or category is null;

comment on column public.pricing_rules.category is
  'Admin grouping: base, feature, product, booking, content, hosting, pages, other.';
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
-- Full quotation system: content fields, statuses, acceptance, change requests.

alter table public.quotations
  add column if not exists issued_on date not null default (timezone('Asia/Colombo', now()))::date,
  add column if not exists overview text not null default '',
  add column if not exists scope_of_work text not null default '',
  add column if not exists pages_text text not null default '',
  add column if not exists features_text text not null default '',
  add column if not exists discount_amount numeric(12, 2) not null default 0 check (discount_amount >= 0),
  add column if not exists discount_label text not null default '',
  add column if not exists advance_percent numeric(5, 2) not null default 50 check (advance_percent >= 0 and advance_percent <= 100),
  add column if not exists balance_percent numeric(5, 2) not null default 50 check (balance_percent >= 0 and balance_percent <= 100),
  add column if not exists timeline text not null default '',
  add column if not exists revision_policy text not null default '',
  add column if not exists client_responsibilities text not null default '',
  add column if not exists exclusions text not null default '',
  add column if not exists terms text not null default '',
  add column if not exists payment_terms text not null default '',
  add column if not exists viewed_at timestamptz,
  add column if not exists accepted_at timestamptz,
  add column if not exists rejected_at timestamptz,
  add column if not exists change_requested_at timestamptz,
  add column if not exists change_request_message text not null default '';

do $$
declare
  status_name text;
begin
  select con.conname into status_name
  from pg_constraint con
  join pg_class rel on rel.oid = con.conrelid
  join pg_namespace nsp on nsp.oid = rel.relnamespace
  where nsp.nspname = 'public'
    and rel.relname = 'quotations'
    and con.contype = 'c'
    and pg_get_constraintdef(con.oid) ilike '%status%draft%';
  if status_name is not null then
    execute format('alter table public.quotations drop constraint %I', status_name);
  end if;
end $$;

-- Map legacy declined → rejected
update public.quotations set status = 'rejected' where status = 'declined';

alter table public.quotations
  add constraint quotations_status_check check (
    status in (
      'draft',
      'sent',
      'viewed',
      'accepted',
      'change_requested',
      'expired',
      'rejected'
    )
  );

create table if not exists public.quotation_change_requests (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid not null references public.quotations (id) on delete cascade,
  project_id uuid not null references public.client_projects (id) on delete cascade,
  message text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint quotation_change_requests_message_not_blank check (length(btrim(message)) > 0)
);

create index if not exists quotation_change_requests_created_idx
  on public.quotation_change_requests (created_at desc);
create index if not exists quotation_change_requests_unread_idx
  on public.quotation_change_requests (read_at nulls first, created_at desc);

alter table public.quotation_change_requests enable row level security;

drop policy if exists "quotation_change_requests_admin_all" on public.quotation_change_requests;
create policy "quotation_change_requests_admin_all" on public.quotation_change_requests
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

revoke all on table public.quotation_change_requests from anon;
grant all on table public.quotation_change_requests to authenticated, service_role;

comment on column public.quotations.internal_note is
  'Admin only. Portal queries must not select this column.';
comment on table public.quotation_change_requests is
  'Client change requests against a quotation. Visible to admin; created by portal service role.';

-- Default payment / policy text for new rows (existing rows keep blanks until edited)
update public.quotations
set payment_terms = case
  when btrim(payment_terms) = '' then
    '50% advance payment to begin the project. 50% balance payment before final deployment / handover.'
  else payment_terms
end,
revision_policy = case
  when btrim(revision_policy) = '' then
    'The quotation includes a reasonable number of revision rounds as agreed in the scope. Major scope changes may require an updated quotation.'
  else revision_policy
end
where true;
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
-- Manual payment tracking: type, method, payment date, pending status.

alter table public.payments
  add column if not exists payment_type text not null default 'other',
  add column if not exists payment_method text not null default 'other',
  add column if not exists payment_date date;

-- unpaid → pending (client-facing label PENDING)
update public.payments set status = 'pending' where status = 'unpaid';

do $$
declare
  status_name text;
begin
  select con.conname into status_name
  from pg_constraint con
  join pg_class rel on rel.oid = con.conrelid
  join pg_namespace nsp on nsp.oid = rel.relnamespace
  where nsp.nspname = 'public'
    and rel.relname = 'payments'
    and con.contype = 'c'
    and pg_get_constraintdef(con.oid) ilike '%status%unpaid%';
  if status_name is not null then
    execute format('alter table public.payments drop constraint %I', status_name);
  end if;
end $$;

alter table public.payments
  drop constraint if exists payments_status_check;

alter table public.payments
  alter column status set default 'pending';

alter table public.payments
  add constraint payments_status_check check (
    status in ('pending', 'paid', 'partial', 'refunded')
  );

alter table public.payments
  drop constraint if exists payments_payment_type_check;

alter table public.payments
  add constraint payments_payment_type_check check (
    payment_type in ('advance', 'milestone', 'final', 'other')
  );

alter table public.payments
  drop constraint if exists payments_payment_method_check;

alter table public.payments
  add constraint payments_payment_method_check check (
    payment_method in ('bank_transfer', 'cash', 'card', 'other')
  );

-- Backfill payment_date from paid_at when missing.
update public.payments
set payment_date = (paid_at at time zone 'Asia/Colombo')::date
where payment_date is null and paid_at is not null;

create index if not exists payments_payment_date_idx on public.payments (payment_date desc nulls last);
create index if not exists payments_type_idx on public.payments (payment_type);

comment on column public.payments.payment_type is
  'advance | milestone | final | other. Manual recording only — no gateway.';
comment on column public.payments.payment_method is
  'bank_transfer | cash | card | other. Never store bank account credentials here.';
comment on column public.payments.payment_date is
  'Calendar date the payment was made or recorded. Separate from paid_at timestamp.';
comment on column public.payments.note is
  'Admin note only. Portal must not select this column. Do not store bank credentials.';
-- Project file management: categories for client and admin uploads.
-- Storage remains private bucket project-files. Access only via server routes.

alter table public.project_files
  add column if not exists category text not null default 'documents';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'project_files_category_check'
  ) then
    alter table public.project_files
      add constraint project_files_category_check check (
        category in (
          'logo',
          'images',
          'documents',
          'content',
          'reference',
          'design_preview',
          'development_preview',
          'final_deliverable',
          'invoice',
          'quotation_pdf'
        )
      );
  end if;
end $$;

create index if not exists project_files_category_idx on public.project_files (project_id, category);
create index if not exists project_files_visibility_idx on public.project_files (project_id, visibility);

-- Onboarding / older client uploads → reference when path looks like a brief field.
update public.project_files
set category = 'reference'
where uploaded_by = 'client'
  and category = 'documents'
  and storage_path ~ '/(brand_assets|content_files|reference)';

comment on column public.project_files.category is
  'Client: logo, images, documents, content, reference. Admin: design_preview, development_preview, documents, final_deliverable, invoice, quotation_pdf.';
comment on column public.project_files.storage_path is
  'Private object key in bucket project-files. Never expose as a public URL.';
comment on column public.project_files.visibility is
  'client = visible in portal for that project only. admin = admin-only.';
-- Project-specific messaging: kinds, sender label, attachments, read status.

alter table public.messages
  add column if not exists kind text not null default 'general',
  add column if not exists sender_name text not null default '',
  add column if not exists attachment_file_id uuid references public.project_files (id) on delete set null,
  add column if not exists read_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'messages_kind_check'
  ) then
    alter table public.messages
      add constraint messages_kind_check check (
        kind in ('question', 'feedback', 'requirements', 'revision', 'reply', 'general')
      );
  end if;
end $$;

create index if not exists messages_unread_admin_idx
  on public.messages (project_id, created_at desc)
  where author_role = 'client' and read_at is null;

create index if not exists messages_unread_client_idx
  on public.messages (project_id, created_at desc)
  where author_role = 'admin' and read_at is null;

create index if not exists messages_attachment_idx
  on public.messages (attachment_file_id)
  where attachment_file_id is not null;

comment on column public.messages.kind is
  'Client: question, feedback, requirements, revision. Admin reply: reply. Legacy/other: general.';
comment on column public.messages.sender_name is
  'Display name at send time (client name or HelaCode / admin label).';
comment on column public.messages.attachment_file_id is
  'Optional project_files row. Must belong to the same project_id.';
comment on column public.messages.read_at is
  'When the recipient read the message. Null = unread.';
comment on table public.messages is
  'One conversation thread per client_projects row. Isolated by project_id.';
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
-- Extend in-app notifications for event kinds, deep links, and future channel delivery.

alter table public.notifications
  add column if not exists kind text not null default 'general',
  add column if not exists href text not null default '',
  add column if not exists meta jsonb not null default '{}'::jsonb,
  add column if not exists channel_state jsonb not null default '{"in_app":"delivered"}'::jsonb;

create index if not exists notifications_unread_audience_idx
  on public.notifications (audience, created_at desc)
  where read_at is null;

create index if not exists notifications_kind_idx
  on public.notifications (kind, created_at desc);

create index if not exists notifications_client_project_idx
  on public.notifications (project_id, created_at desc)
  where audience = 'client';

comment on column public.notifications.kind is
  'Stable event key, e.g. project.submitted, quotation.accepted, message.new';
comment on column public.notifications.href is
  'In-app deep link for the recipient (admin or portal path).';
comment on column public.notifications.meta is
  'Structured context for UI and future email/WhatsApp/Telegram adapters.';
comment on column public.notifications.channel_state is
  'Delivery status per channel: in_app | email | whatsapp | telegram → pending|delivered|skipped|failed.';
-- Portal login access code (shown once at submit) + tighten private function grants.

alter table public.client_projects
  add column if not exists portal_access_code_hash text not null default '';

comment on column public.client_projects.portal_access_code_hash is
  'SHA-256 of portal access code shown once after submit. Empty until submitted.';

-- Reference / phone helpers are only used inside SECURITY DEFINER triggers.
-- Do not leave them callable by PostgREST roles if private schema is ever exposed.
revoke all on function private.next_platform_reference(text) from public, anon, authenticated;
grant execute on function private.next_platform_reference(text) to postgres, service_role;

revoke all on function private.phone_digits(text) from public, anon, authenticated;
grant execute on function private.phone_digits(text) to postgres, service_role;

-- prepare_* triggers must remain executable by authenticated admins (SECURITY DEFINER
-- still requires EXECUTE for the invoking role). Keep anon locked out.
revoke all on function private.prepare_client() from public, anon;
revoke all on function private.prepare_client_project() from public, anon;
revoke all on function private.prepare_quotation() from public, anon;
revoke all on function private.prepare_payment() from public, anon;
grant execute on function private.prepare_client() to postgres, service_role, authenticated;
grant execute on function private.prepare_client_project() to postgres, service_role, authenticated;
grant execute on function private.prepare_quotation() to postgres, service_role, authenticated;
grant execute on function private.prepare_payment() to postgres, service_role, authenticated;
-- Submitted projects must always have a portal access code hash (fail closed).

-- Legacy rows submitted before access codes: mark with a non-empty sentinel that
-- cannot match any real code (login will reject until an admin reissues a code).
update public.client_projects
set portal_access_code_hash = 'pending-reissue'
where submitted_at is not null
  and (portal_access_code_hash is null or btrim(portal_access_code_hash) = '');

alter table public.client_projects
  drop constraint if exists client_projects_submitted_requires_access_code;

alter table public.client_projects
  add constraint client_projects_submitted_requires_access_code
  check (
    submitted_at is null
    or (
      portal_access_code_hash is not null
      and length(btrim(portal_access_code_hash)) >= 32
    )
    or portal_access_code_hash = 'pending-reissue'
  );

comment on constraint client_projects_submitted_requires_access_code on public.client_projects is
  'Submitted projects must have a portal access code hash (or pending-reissue until admin reissues).';

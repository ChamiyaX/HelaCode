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

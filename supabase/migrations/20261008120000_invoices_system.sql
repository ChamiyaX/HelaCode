-- Final bills / invoices. Separate from quotations and from the payments ledger.
-- Invoice numbers share private.next_platform_reference('invoice') with payment
-- references so HC-INV-YYYY-NNN values are never reused.

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  invoice_type text not null check (invoice_type in ('project', 'custom')),
  project_id uuid references public.client_projects (id) on delete restrict,
  client_id uuid references public.clients (id) on delete restrict,
  status text not null default 'draft' check (
    status in ('draft', 'issued', 'partially_paid', 'paid', 'overdue', 'cancelled')
  ),
  client_name text not null default '',
  company_name text not null default '',
  phone text not null default '',
  email text not null default '',
  billing_address text not null default '',
  project_reference text not null default '',
  project_details text not null default '',
  invoice_date date not null default (timezone('Asia/Colombo', now()))::date,
  due_date date,
  notes text not null default '',
  payment_terms text not null default '',
  discount_amount numeric(12, 2) not null default 0 check (discount_amount >= 0),
  tax_enabled boolean not null default false,
  tax_rate numeric(5, 2) not null default 0 check (tax_rate >= 0 and tax_rate <= 100),
  currency text not null default 'LKR' check (currency = 'LKR'),
  issued_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint invoices_number_format check (number ~ '^HC-INV-[0-9]{4}-[0-9]{3,}$'),
  constraint invoices_project_required check (
    invoice_type = 'custom' or project_id is not null
  )
);

create index if not exists invoices_project_idx on public.invoices (project_id);
create index if not exists invoices_client_idx on public.invoices (client_id);
create index if not exists invoices_status_idx on public.invoices (status);
create index if not exists invoices_type_idx on public.invoices (invoice_type);

create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  label text not null,
  quantity numeric(10, 2) not null default 1 check (quantity > 0),
  unit_amount numeric(12, 2) not null check (unit_amount >= 0),
  sort_order int not null default 0,
  constraint invoice_items_label_not_blank check (length(btrim(label)) > 0)
);

create index if not exists invoice_items_invoice_idx on public.invoice_items (invoice_id, sort_order);

create table if not exists public.invoice_payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  payment_date date not null,
  payment_method text not null check (
    payment_method in ('bank_transfer', 'cash', 'card', 'online', 'other')
  ),
  payment_reference text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists invoice_payments_invoice_idx on public.invoice_payments (invoice_id, payment_date);

create table if not exists public.invoice_events (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  action text not null,
  summary text not null,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists invoice_events_invoice_idx on public.invoice_events (invoice_id, created_at desc);

create or replace function private.prepare_invoice()
returns trigger
language plpgsql
security definer
set search_path = private, public
as $$
begin
  if tg_op = 'UPDATE' and new.number is distinct from old.number then
    raise exception 'invoice number cannot change';
  end if;

  if tg_op = 'INSERT' and nullif(btrim(new.number), '') is null then
    new.number := private.next_platform_reference('invoice');
  else
    new.number := upper(btrim(new.number));
  end if;

  if new.number !~ '^HC-INV-[0-9]{4}-[0-9]{3,}$' then
    raise exception 'invalid invoice number';
  end if;

  return new;
end;
$$;

drop trigger if exists invoices_prepare on public.invoices;
create trigger invoices_prepare
  before insert or update of number on public.invoices
  for each row execute function private.prepare_invoice();

drop trigger if exists invoices_updated_at on public.invoices;
create trigger invoices_updated_at
  before update on public.invoices
  for each row execute function public.set_updated_at();

alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.invoice_payments enable row level security;
alter table public.invoice_events enable row level security;

revoke all on table public.invoices from anon, public;
revoke all on table public.invoice_items from anon, public;
revoke all on table public.invoice_payments from anon, public;
revoke all on table public.invoice_events from anon, public;

grant all on table public.invoices to authenticated, service_role;
grant all on table public.invoice_items to authenticated, service_role;
grant all on table public.invoice_payments to authenticated, service_role;
grant all on table public.invoice_events to authenticated, service_role;

drop policy if exists invoices_admin_all on public.invoices;
create policy invoices_admin_all on public.invoices
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists invoice_items_admin_all on public.invoice_items;
create policy invoice_items_admin_all on public.invoice_items
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists invoice_payments_admin_all on public.invoice_payments;
create policy invoice_payments_admin_all on public.invoice_payments
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists invoice_events_admin_all on public.invoice_events;
create policy invoice_events_admin_all on public.invoice_events
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

comment on table public.invoices is
  'Final bills. project invoices stay linked to a client project. custom invoices may be unlinked (admin only) or assigned to a client/project for the portal.';
comment on table public.invoice_events is
  'Audit history after an invoice is issued. Draft edits are not logged here.';

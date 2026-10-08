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

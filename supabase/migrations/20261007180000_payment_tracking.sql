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

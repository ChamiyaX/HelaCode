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

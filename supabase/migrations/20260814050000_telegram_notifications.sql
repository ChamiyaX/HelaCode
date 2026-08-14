-- Telegram enquiry notifications (Admin → Settings → Notifications)

alter table public.site_settings
  add column if not exists telegram_notifications jsonb not null default '{"enabled": true}'::jsonb;

alter table public.enquiries
  add column if not exists telegram_notification_sent boolean not null default false;

alter table public.enquiries
  add column if not exists telegram_notification_sent_at timestamptz;

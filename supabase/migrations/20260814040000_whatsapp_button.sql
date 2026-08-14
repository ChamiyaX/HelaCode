-- WhatsApp floating button settings (Admin → WhatsApp)

alter table public.site_settings
  add column if not exists whatsapp_button jsonb not null default '{}'::jsonb;

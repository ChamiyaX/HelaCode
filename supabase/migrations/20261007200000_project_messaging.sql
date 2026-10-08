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

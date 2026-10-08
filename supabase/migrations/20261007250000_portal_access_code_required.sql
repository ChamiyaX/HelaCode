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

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

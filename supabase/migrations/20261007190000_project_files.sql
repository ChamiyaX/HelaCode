-- Project file management: categories for client and admin uploads.
-- Storage remains private bucket project-files. Access only via server routes.

alter table public.project_files
  add column if not exists category text not null default 'documents';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'project_files_category_check'
  ) then
    alter table public.project_files
      add constraint project_files_category_check check (
        category in (
          'logo',
          'images',
          'documents',
          'content',
          'reference',
          'design_preview',
          'development_preview',
          'final_deliverable',
          'invoice',
          'quotation_pdf'
        )
      );
  end if;
end $$;

create index if not exists project_files_category_idx on public.project_files (project_id, category);
create index if not exists project_files_visibility_idx on public.project_files (project_id, visibility);

-- Onboarding / older client uploads → reference when path looks like a brief field.
update public.project_files
set category = 'reference'
where uploaded_by = 'client'
  and category = 'documents'
  and storage_path ~ '/(brand_assets|content_files|reference)';

comment on column public.project_files.category is
  'Client: logo, images, documents, content, reference. Admin: design_preview, development_preview, documents, final_deliverable, invoice, quotation_pdf.';
comment on column public.project_files.storage_path is
  'Private object key in bucket project-files. Never expose as a public URL.';
comment on column public.project_files.visibility is
  'client = visible in portal for that project only. admin = admin-only.';

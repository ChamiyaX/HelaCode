# HelaCode platform database

Client jobs, questionnaires, quotations, payments, files, and messages. The public website and the portfolio CMS are unchanged.

Apply `supabase/migrations/20261007000000_platform_foundation.sql` in the Supabase SQL editor after the earlier migrations. Do not add the `private` schema to the Supabase API exposed schemas.

## Two different “projects”

| Table | Purpose |
| --- | --- |
| `public.projects` | Public portfolio case studies. Already used by the website. |
| `public.client_projects` | Private client jobs. This is the platform project. |

A client job is not inserted into `public.projects`.

## Reference numbers

Assigned in `Asia/Colombo` year order. The counter lives in `private.reference_counters`, which the Data API cannot read.

| Record | Example | Column |
| --- | --- | --- |
| Client project | `HC-2026-001` | `client_projects.reference` |
| Quotation | `HC-Q-2026-001` | `quotations.number` |
| Payment | `HC-INV-2026-001` | `payments.reference` |

Leave the number empty on insert and the database fills the next value. After insert, the number cannot change. Numbers stay unique. After `999` the sequence continues as `1000` without reusing a value.

## Client login

There is no password column and no OTP.

The phone collected when the project is created is stored on that project. The portal login for that project is:

```text
submitted reference = client_projects.reference
AND
digits of submitted phone = client_projects.phone_digits
```

`phone_digits` is filled automatically from `phone` (digits only, 8–15 characters). Changing `phone` later changes the login phone. That update is admin-only.

Login is per project, not a shared client password. Two projects may use the same phone. Each still needs its own reference.

Portal auth is live at `/portal`. Login uses Project Reference + Phone Number only (no OTP, no password). The server looks up by reference, compares digits with `phone_digits` via `projectLoginMatches`, then sets an httpOnly signed cookie (`hc_portal`) bound to the project id, reference, and a phone fingerprint. Every protected request re-loads that one project and clears the cookie if anything no longer matches. Clients never receive project lists, admin notes, payment notes, or admin-only files. Logout is `POST /api/portal/logout`.

## Who can read what

Row Level Security is enabled on every platform table. The only policy is `is_admin()` for an authenticated owner session.

| Role | Platform tables | `admin_users` | `project-files` bucket |
| --- | --- | --- | --- |
| Visitor (`anon`) | No privileges | No | No |
| Signed-in non-admin | No rows | Own row only, from the existing policy | No |
| Admin | Full access | Read | Full access |
| Service role | Bypasses RLS. Server only. | Server only | Server only |

There is no client policy. A future portal must load one project on the server after `projectLoginMatches`, then select only the columns in `src/platform/schema.ts`.

Never select these for a client:

- `quotations.internal_note`
- `payments.note`
- `notifications` where `audience = 'admin'`
- `project_files` where `visibility = 'admin'`
- any `admin_users` column

`admin_users` is the existing owner table (Supabase Auth). Clients are not inserted there.

## Tables

```text
clients
  └── client_projects  (reference HC-YYYY-NNN, phone, status, progress, estimated_price)
        ├── project_answers ── questions ── question_options
        │                         └── question_conditions
        ├── quotations (HC-Q-YYYY-NNN) ── quotation_items
        ├── payments (HC-INV-YYYY-NNN)
        ├── project_milestones
        ├── project_activity
        ├── project_files
        ├── messages
        └── notifications

pricing_rules ── questions / question_options
```

`clients` holds the person or business. It has no password. `client_projects.client_id` points at it. Optional `enquiry_id` points at an existing website enquiry.

`questions` are the reusable questionnaire definition managed in Admin → Questions (apply `20261007210000_question_builder.sql`). Fields: `label`, `category`, `field_type` (text, textarea, number, select, multiselect, boolean, budget, date, file, email, tel), `options`, `required`, `sort_order`, `step`, `active`. Conditions on `question_conditions` control visibility (previous question + operator + value; all must match). Start a Project loads active questions from the database; the static catalog seeds only when the table is empty. Answers are one row per project and question in `project_answers`.

`pricing_rules` drive the Estimated Project Cost on `/start`. Each rule has a `rule_kind` of `base`, `add`, or `custom`, an optional `amount` (null for custom quotes), and JSON `conditions` matched against questionnaire answer keys. The pure evaluator is `src/lib/pricing/engine.ts`. Amounts are managed in Admin → Pricing Rules. `estimated_price` on the project is a stored estimate result, not a quotation.

Quotations (`HC-Q-YYYY-NNN`) are full commercial documents with scope, pricing items, advance/balance, timeline, and terms. Statuses: `draft`, `sent`, `viewed`, `accepted`, `change_requested`, `expired`, `rejected`. Clients accept or request changes in the portal; change requests are stored in `quotation_change_requests` for the admin dashboard. `internal_note` is admin-only. Apply `20261007160000_quotations_system.sql` after the earlier platform migrations.

Apply `supabase/migrations/20261007130000_pricing_engine.sql` after the platform foundation and onboarding draft migrations so the condition columns and seed rules exist. Then apply `20261007140000_pricing_categories.sql` for Admin → Pricing Rules categories (Base, Feature, Product, and so on).

`payments` are manual records (no online gateway). Status: `pending`, `partial`, `paid`, or `refunded` (labels PENDING / PARTIAL / PAID / REFUNDED). Type: `advance`, `milestone`, `final`, `other`. Method: `bank_transfer`, `cash`, `card`, `other`. `payment_date` is the calendar date; `note` is admin-only and must never store bank credentials. Portal shows Project Cost, Paid, Remaining, and Payment Status only — never account numbers. Apply `20261007180000_payment_tracking.sql` after the project management migration.

`project_milestones.status` is `pending`, `in_progress`, or `done`.

`messages` are one conversation thread per `client_projects` row (isolated by `project_id`).

- `author_role`: `admin` | `client` (sender type ADMIN / CLIENT)
- `sender_name`: display name at send time
- `kind`: client `question` | `feedback` | `requirements` | `revision`; admin `reply`; legacy `general`
- `body`: message text
- `attachment_file_id`: optional `project_files` id (same project)
- `read_at`: when the recipient read it (`null` = unread)
- Portal: `/api/portal/messages` (session project only). Admin inbox: `/admin/messages` with unread counts.

Apply `20261007200000_project_messaging.sql` after the project files migration.

`notifications.audience` is `admin` or `client`. A client notification must have a `project_id`.

## Files

Bucket `project-files` is private (`public = false`). There is no public read policy. `project_files.storage_path` is the object key, not a public URL.

File management (apply `20261007190000_project_files.sql`):

- Columns: `name`, `category`, `mime_type`, `size_bytes`, `uploaded_by` (`admin`|`client`), `visibility` (`client`|`admin`), `storage_path`, `project_id`, `created_at`.
- Client categories: `logo`, `images`, `documents`, `content`, `reference`.
- Admin categories: `design_preview`, `development_preview`, `documents`, `final_deliverable`, `invoice`, `quotation_pdf`.
- Portal **My Files** (`/api/portal/files`) lists and downloads only `visibility = client` rows for the signed-in project. Upload/download/delete never expose storage paths to the browser; the service role streams objects after session checks.
- Admin **Project Files** (`/admin/project-files`) can upload for any project, set visibility, download, and delete.

## Project status

Managed delivery statuses (admin list + portal journey):

`onboarding` (draft brief), `new_enquiry`, `requirements_review`, `quotation_sent`, `quotation_accepted`, `advance_payment_pending`, `in_progress`, `client_review`, `final_payment_pending`, `ready_for_launch`, `live`, `completed`, `on_hold`, `cancelled`.

Legacy values (`estimated`, `quoted`, `active`, `review`, `paused`, `archived`) are mapped in `20261007170000_project_management.sql`.

On submit: status becomes `new_enquiry`, progress is set to `0` (admin can raise it), `project_type` is stored from the questionnaire, `estimated_price` is stored from the pricing engine, and `submitted_at` is set. The reference (`HC-YYYY-NNN`) is assigned by the database trigger and does not change.

`progress` is an integer from 0 to 100. `current_milestone` is the active journey title shown in admin and the client portal.

`project_activity` is an internal admin-only log of important project actions (status changes, quotation accept, submission, and similar).

## Onboarding drafts

`client_projects.resume_token` is a private 64-character token for “Save progress”. It is not a password and it is not the project reference. `draft_step` is the step to reopen. `submitted_at` is set when the brief is sent. After that, the same token cannot change the brief.

The public brief is `/start`. Answers are stored in `project_answers`, linked to `questions` by key. The phone on the project is the future portal login phone.


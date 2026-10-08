/**
 * Expected permission matrix (enforced in SQL RLS + API).
 *
 * Public / anon:
 *   - SELECT published projects, demos, packages, services, profiles, social, settings
 *   - Cannot SELECT enquiries
 *   - Cannot INSERT/UPDATE/DELETE content
 *   - Cannot upload to storage
 *
 * Enquiry submit:
 *   - Only via POST /api/inquiry (honeypot, fill-time, IP rate limit)
 *   - Insert uses service role; anon has no insert policy
 *   - Telegram is an extra server-side notify after a successful insert
 *
 * Telegram:
 *   - Token and chat IDs from env only; never returned to the client
 *   - Public visitors cannot trigger arbitrary Telegram sends
 *   - Admin test: POST /api/admin/telegram (authenticated)
 *
 * Admin (auth.users row present in admin_users):
 *   - Full CRUD on content
 *   - Read/update enquiries
 *   - Full access to platform tables (clients, client_projects, quotations, payments, files, messages)
 *   - Storage upload/replace/delete on bucket `media`
 *   - Storage on private bucket `project-files`
 *
 * Client portal:
 *   - Does not use admin_users or a password
 *   - No anon or client RLS policy. Portal access is a later server route.
 *
 * Visitors who sign in but are not in admin_users:
 *   - Signed out on login attempt
 *   - Proxy blocks /admin
 */
export const permissionMatrix = {
  publicRead: ["projects", "demos", "packages", "services", "profiles", "social_links", "site_settings", "portfolio_stats"],
  adminOnly: [
    "enquiries",
    "admin_users",
    "clients",
    "client_projects",
    "questions",
    "question_options",
    "question_conditions",
    "project_answers",
    "pricing_rules",
    "quotations",
    "quotation_items",
    "quotation_change_requests",
    "invoices",
    "invoice_items",
    "invoice_payments",
    "invoice_events",
    "payments",
    "project_milestones",
    "project_activity",
    "project_files",
    "messages",
    "notifications",
  ],
  enquiryPath: "/api/inquiry",
} as const;

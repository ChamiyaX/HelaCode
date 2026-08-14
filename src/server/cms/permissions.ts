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
 *
 * Admin (auth.users row present in admin_users):
 *   - Full CRUD on content
 *   - Read/update enquiries
 *   - Storage upload/replace/delete on bucket `media`
 *
 * Visitors who sign in but are not in admin_users:
 *   - Signed out on login attempt
 *   - Proxy blocks /admin
 */
export const permissionMatrix = {
  publicRead: ["projects", "demos", "packages", "services", "profiles", "social_links", "site_settings", "portfolio_stats"],
  adminOnly: ["enquiries", "admin_users"],
  enquiryPath: "/api/inquiry",
} as const;

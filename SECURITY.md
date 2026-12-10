# HelaCode security

## Admin area

The admin console (`/admin`, `/api/admin`) is protected by four layers.

1. **Hidden entrance.** When `ADMIN_ENTRY_KEY` is set, every admin URL answers with the site's normal
   404 page to anyone without the entrance cookie. There is no visible login page and `robots.txt`
   does not mention `/admin`. Open `https://<domain>/admin/enter/<ADMIN_ENTRY_KEY>` once on each
   device you use. It sets a signed cookie for 30 days (renewed while you are signed in) and
   takes you to the sign-in page.
2. **Password sign-in** (Supabase Auth) for accounts listed in `public.admin_users`.
   - Failed attempts are limited per IP (20), per IP + account (5) and per account (30), each in
     15 minutes.
   - The limits are stored in `public.admin_login_attempts`, so they hold across server instances.
3. **Two-factor authentication** (authenticator app, TOTP). Turn it on in
   *Admin → Settings → Security*.
   - Once it is on, the session stays at `aal1` until the 6-digit code is verified.
   - The database function `is_admin()` refuses `aal1` sessions, so a stolen password cannot read
     admin data even through the Supabase API directly.
   - You need a current code to turn two-factor off.
4. **Signed session.** A signed `hc_admin_clock` cookie, bound to the signed-in user's id, is issued only
   after the password and two-factor steps pass.
   - You stay signed in until you sign out. The cookie is renewed while you use the admin, and lapses
     after 30 days unused.

Every sign-in attempt is logged. *Settings → Security* shows recent activity. If Telegram is
configured, every successful admin sign-in and every lockout also sends a Telegram alert.

### Setup checklist

1. Apply `supabase/migrations/20261209000000_admin_security.sql` in the Supabase SQL editor.
2. In Supabase → Authentication → Multi-Factor, make sure **TOTP** is enabled. It is on by default.
3. Set `ADMIN_SESSION_SECRET` (32+ chars) and `ADMIN_ENTRY_KEY` (16+ chars) in Vercel, then redeploy.
4. Open `/admin/enter/<ADMIN_ENTRY_KEY>`, sign in, then go to *Settings → Security* and turn on
   two-factor.
5. Bookmark the entrance link somewhere private, such as a password manager. Do not share it.

### If something is compromised

- **Entrance link leaked:** change `ADMIN_ENTRY_KEY` and redeploy. Every old entrance cookie stops
  working.
- **Password leaked:** change it in Supabase → Authentication → Users. With two-factor on, the
  password alone is not enough.
- **Lost phone:** in Supabase → Authentication → Users → the admin user, delete the MFA factor,
  then sign in and enrol again.
- **Rotate sessions:** change `ADMIN_SESSION_SECRET`. Every admin session and entrance cookie ends.

## Client portal

- Sign-in uses the project reference plus a 10-character random access code. The code is stored
  only as a SHA-256 hash.
- Sessions are HMAC-signed `hc_portal` cookies.
  - They last 1 hour.
  - They are bound to the project and its phone number.
  - They are re-checked against the database on every request.

## Reporting a vulnerability

Please contact the site owner privately through the contact page. Do not open a public issue.

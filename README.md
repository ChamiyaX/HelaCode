# HelaCode

> Personal brand and studio website for Chamidu Rathnayake — a full-stack web developer building modern websites, web applications, and digital products.

[Live site](https://hela-code-beta.vercel.app) · [GitHub](https://github.com/ChamiyaX/HelaCode)

HelaCode is a production Next.js application with a public marketing site and a private admin CMS. Content is stored in Supabase (PostgreSQL + Storage) with a local catalog fallback. New enquiries can notify Telegram, and the public site includes SEO, rate-limited contact handling, and WhatsApp CTAs.

## Overview

The public site presents work, services, packages, and contact. The admin console lets the owner manage projects, demos, packages, services, about content, enquiries, social links, WhatsApp, portfolio stats, and Telegram notifications without redeploying.

When Supabase is not configured, the app still renders from the in-repo catalog so local development and CI can run without secrets.

## Features

- Public pages: home, about, work (projects + demos), services, packages, contact
- Admin CMS: auth session, CRUD for portfolio content, media upload to Supabase Storage
- Enquiry intake with honeypot, minimum fill time, IP rate limiting, and optional Telegram alerts
- SEO: sitemap, robots, Open Graph, JSON-LD
- Responsive UI with Motion and a typed design system
- Singapore-region Vercel deployment (`sin1`)

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4, Motion, Lucide |
| Data | Supabase (Postgres, Auth, Storage) with catalog fallback |
| APIs | Next.js Route Handlers |
| Automation | Telegram Bot API for enquiry notifications |
| Hosting | Vercel |

## Architecture

```text
Browser
  ├── Public site  →  Supabase (anon) or local catalog
  └── Admin CMS    →  Session + service-role writes

Contact form
  → /api/inquiry (validate, rate-limit, store)
  → optional Telegram notification
  → optional inquiry webhook
```

- `src/app/(site)` — public pages
- `src/app/admin` — admin UI
- `src/app/api` — public inquiry API and admin APIs
- `src/server/cms` — CMS permissions, session, Telegram orchestration
- `src/lib` — site config, Supabase clients, SEO, rate limiting
- `supabase/migrations` — Postgres schema

## Live Demo

https://hela-code-beta.vercel.app

## Getting Started

### Prerequisites

- Node.js 20.9 or later (see `.nvmrc`)

### Installation

```bash
git clone https://github.com/ChamiyaX/HelaCode.git
cd HelaCode
npm install
cp .env.example .env.local
```

The site runs without Supabase using the local catalog. Add Supabase keys for CMS, uploads, and enquiry persistence.

### Environment Variables

```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
PORTAL_SESSION_SECRET=generate-a-long-random-string-32-chars-min
INQUIRY_WEBHOOK_URL=
INQUIRY_WEBHOOK_SECRET=
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
TELEGRAM_ADMIN_CHAT_ID=your_telegram_chat_id
```

Never commit `.env.local`. `SUPABASE_SERVICE_ROLE_KEY`, `PORTAL_SESSION_SECRET`, and `TELEGRAM_BOT_TOKEN` are server-only.

### Run

```bash
npm run dev
```

- Site: http://localhost:3000
- Admin: http://localhost:3000/admin/login

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript (`tsc --noEmit`) |
| `npm run verify:supabase` | Check Supabase env connectivity |

Apply SQL in `supabase/migrations` from the Supabase SQL editor (or CLI) before using the CMS against a live project.

## Project Structure

```text
HelaCode/
├── src/
│   ├── app/
│   │   ├── (site)/          # Public pages
│   │   ├── admin/           # CMS console + login
│   │   └── api/             # Inquiry + admin route handlers
│   ├── admin/               # Admin UI components
│   ├── components/          # Public UI
│   ├── lib/                 # Config, data, SEO, Supabase
│   ├── server/cms/          # Session, permissions, Telegram
│   └── types/
├── scripts/                 # Catalog seed + Supabase verify
├── supabase/migrations/
├── public/
├── .env.example
└── vercel.json
```

## CI

GitHub Actions runs lint, typecheck, and production build on push and pull requests to `main`.

## Future Improvements

- Automated tests for inquiry validation and CMS permissions
- Replace in-memory rate limiting with a shared store for multi-instance deploys
- Custom production domain (current public URL is the Vercel beta host)
- Fill remaining about/experience placeholders from the admin panel

## License

Proprietary. All rights reserved. This repository is the HelaCode studio website, not an open-source template.

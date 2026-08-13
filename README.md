# HelaCode

Premium personal brand and web development studio website.

Phase 01 is the architecture, design system, routing, and UI foundation. Page content comes later.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Motion
- Lucide icons

The official HelaCode logo lives at `public/brand/helacode-logo.png` and must not be redesigned or replaced.

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm run typecheck
npm run lint
npm run build
```

## Public routes

- `/`
- `/about`
- `/services`
- `/packages`
- `/portfolio`
- `/portfolio/[project]`
- `/demos`
- `/demos/[demo]`
- `/contact`

Admin is isolated at `/admin` and does not use the public marketing layout.

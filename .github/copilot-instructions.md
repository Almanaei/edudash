# Copilot Instructions for AI Agents

## Project Overview
- **Framework:** Next.js (App Router, TypeScript)
- **UI:** React, Tailwind CSS, Radix UI, Lucide icons
- **State:** Zustand, React hooks
- **i18n:** `react-i18next` with English/Arabic support (`src/lib/i18n.ts`, `src/lib/locales/`)
- **Database:** Prisma ORM (PostgreSQL/SQLite, see `prisma/schema.prisma`)
- **Auth:** NextAuth.js with Prisma adapter (`src/lib/auth.ts`)

## Key Structure
- `src/app/` — App routes, API endpoints, page layouts
- `src/components/` — UI and dashboard components (modular, by domain)
- `src/lib/` — Utilities, hooks, i18n, Prisma, store
- `src/lib/locales/` — Translation files (en/ar, per domain)
- `prisma/` — Prisma schema, seed script
- `tests/` — Playwright E2E, accessibility, and mobile/responsive tests

## Developer Workflows
- **Dev server:** `npm run dev` (Next.js, hot reload)
- **Build:** `npm run build`
- **Lint:** `npm run lint` or `npm run lint:fix`
- **Type check:** `npm run type-check`
- **Unit tests:** `npm run test` (Jest)
- **E2E tests:** `npm run test:e2e` (Playwright)
- **Accessibility tests:** `npm run test:a11y`
- **All checks:** `npm run test:all`
- **DB:** `npm run db:migrate`, `npm run db:seed`, `npm run db:studio`

## Patterns & Conventions
- **Components:** Co-located by domain, use `cn` from `lib/utils.ts` for class merging, prefer functional components.
- **i18n:** Use `useTranslation` or `useI18n` hook, all user-facing strings must be localized.
- **API:** Route handlers in `src/app/api/`, use Prisma for DB access, return JSON.
- **Auth:** Use NextAuth session, user roles/permissions in session object.
- **Testing:** E2E in `tests/e2e/`, accessibility in `tests/accessibility/`, mobile in `tests/mobile/`.
- **Styling:** Tailwind CSS, utility-first, use `clsx`/`twMerge` via `cn` util.
- **Data formatting:** Use `formatCurrency`, `formatDate`, `formatDateTime` from `lib/utils.ts`.

## Integration Points
- **External:** NextAuth, Prisma, Playwright, Jest, i18next, Radix UI, Lucide, Tailwind
- **Internal:** All cross-domain logic via `lib/` or API routes; avoid direct DB access outside API/lib.

## Examples
- See `src/components/dashboard/StatCards.tsx` for dashboard UI/data patterns.
- See `src/lib/auth.ts` for custom NextAuth logic.
- See `src/lib/i18n.ts` for i18n setup and resource structure.

---
For more, see `README.md` and `package.json` scripts. When in doubt, follow existing patterns and prefer modular, localized, and type-safe code.

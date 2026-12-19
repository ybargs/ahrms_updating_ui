# AHRMS protected pages — design (approved 2026-12-14)

## Intent
Finish the AHRMS app from the `ahrms-ui-redesign` ZIP: build the missing protected routes inside the
existing Next.js App Router / Better Auth / Drizzle + Postgres architecture, using
github.com/ybargs/ahrms_updating_ui as the source of truth for schema and synthetic seed data.
Staff (ADMIN, POLICE_OFFICER, SHELTER_STAFF, REVIEWER) must be able to scan and act on serious case
information in a warm, humane, editorial visual system.

## Goals
- Routes: `/dashboard`, `/incidents`, `/incidents/new`, `/incidents/[id]`, `/disputes`, `/offenders`,
  `/offense-types`, `/audit`, `/admin/users`, `/account`; refine `/sign-in`, `/forgot-password`, `/reset-password`.
- Reads only through `lib/data.ts`; writes only through `app/actions/*`; gating through
  `requireStaff(permission)` / `can()` / `nextStatuses()`.
- Role dashboards with counts from real records, pending work, recent activity, next actions.
- Searchable/filterable incident and dispute lists with badges, empty/loading/error states.
- Incident detail: report, timeline, offense type, location/date, offenders, animals + outcomes,
  evidence, related disputes, with authorized forms for status, evidence, animals, offenders, disputes.
- Responsive: desktop sidebar + top bar; compact mobile nav (existing Sheet). Keyboard + visible focus.

## Non-goals / anti-goals
- No new DB columns, roles or permissions. No mock-only screens. No weakening of server checks
  (UI hiding is cosmetic; actions re-check). No replacing Better Auth or Drizzle.
- No email provider integration (reset links stay logged in development, as today).

## Approaches considered
1. **Server Component pages + small client action forms (chosen).** Pages call `lib/data.ts`
   after `requireStaff`; client forms call existing server actions via `useTransition`/`useActionState`
   and show sonner toasts / inline errors. Matches existing code; one authority for authz.
2. Client pages fetching via new API routes + SWR — duplicates authorization, more surface. Rejected.
3. Mock data screens — explicitly ruled out by the requester.

## Decisions
- Filters live in URL search params (shareable, server-rendered). Search uses GET forms.
- Status control lists only `nextStatuses(role, status)`; note required for DISMISSED / reopen,
  mirroring action validation.
- `/account`: `updateOwnName` + Better Auth `changePassword` then `recordPasswordChanged`.
- `/admin/users`: `createStaff`, `updateStaff`, `resetStaffPassword` (ADMIN only via `requireStaff('manageUsers')`).
- `/offenders`: list/search via `listOffenders`; create via `createOffender` (manageOffenders only).
- Fix sign-in demo account list to real seeded emails.
- Visual: keep the existing cream/burgundy/terracotta/peach tokens; paw motif only in brand/auth/empty
  states, never on case details or review screens.

## Verification / infrastructure
- Vitest unit tests for pure helpers (permissions, view-model helpers, form validation).
- Integration tests against a local Postgres: add `scripts/schema.sql` (Postgres DDL mirroring
  `lib/db/schema.ts` and the repo's `sql/01_schema.sql` field-for-field) and Better Auth tables;
  load repo CSVs with existing `scripts/seed.mjs`.
- `next build`, typecheck, and a browser walkthrough of each route for each role.

## Left to the builder
Exact component composition, copy, spacing, and which existing UI primitives to use per control.

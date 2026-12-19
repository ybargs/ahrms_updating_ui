# AHRMS Protected Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (requester chose inline execution, no subagents). Steps use checkbox (`- [ ]`) syntax.

**Goal:** Build the missing protected routes of AHRMS on the existing data helpers, server actions and permission model.

**Architecture:** Async Server Component pages under `app/(app)/` call `requireStaff(permission?)` then `lib/data.ts`. Writes go through `app/actions/*` from small client components that show sonner toasts / inline errors and call `router.refresh()`. Pure view logic lives in `lib/view.ts` so it can be unit-tested.

**Tech Stack:** Next.js 16 App Router, React 19, Better Auth 1.7, Drizzle 0.45 + pg, Tailwind 4, shadcn/base-ui primitives, Vitest (new, dev only).

**Spec:** `docs/superpowers/specs/2026-12-14-ahrms-protected-pages-design.md`

## Global Constraints

- No new DB columns, roles or permissions; `lib/permissions.ts` stays the only authority (`can`, `nextStatuses`).
- Every page calls `requireStaff(<permission>)` with the same permission its actions use; hidden UI is never the only guard.
- Only ADMIN may reopen CLOSED (via `nextStatuses`); a note of ≥10 chars is required for DISMISSED and for reopening.
- Field limits follow the repo schema (`scripts/schema.sql`): location 100, species 60, animal name 100, source_link 500, caption 500, address 250.
- Shared pieces: `PageHeader`, `Panel`, `EmptyState`, `Pagination`, `StatCard`, `StatusBadge`, `DisputeBadge`, `RoleBadge`, `SeverityMeter`, `NativeSelect`, `components/ui/*`. No hand-written duplicates.
- Colour/spacing only through theme tokens in `app/globals.css`; paw motif only in brand, auth and empty states.
- Timestamps formatted with `lib/format.ts` (Asia/Manila).

## Review Focus

1. Non-numeric or unknown `/incidents/[id]` → `notFound()`, never a 500. (Task 6 test)
2. Junk query params (`?page=abc&status=FOO&type=-1`) → treated as defaults. (Task 2 test)
3. A role opening a page it may not use (police → `/audit`, shelter → `/admin/users`) → redirect to `/dashboard?denied=1` and the dashboard shows a notice. (Task 3/8 tests)
4. Stale status change (another user moved the case) → action returns an error, the UI shows it and refreshes. (Task 6 action test)
5. Location > 100 chars → field error, not a DB failure. (Task 5 test)

## UI checklist (finding-patterns)

New pages against "protected app page" — no existing members (0 of 0); reference is the shared kit in `components/ahrms/page.tsx` + `(app)/layout.tsx`, read 2026-12-14. Settled at level 7 (chosen) since nothing nearer exists.

- [ ] page holder — `(app)/layout.tsx` `<main id="main">` with gap-8; pages return a fragment of sections
- [ ] page title — `PageHeader` (h1, optional eyebrow + actions)
- [ ] sections — `Panel` (section + h2, rounded-2xl card)
- [ ] counts — `StatCard`, linked to the filtered list
- [ ] statuses — `StatusBadge` / `DisputeBadge`; severity — `SeverityMeter`; roles — `RoleBadge`
- [ ] tables — `components/ui/table`, collapsing to stacked cards below `md`
- [ ] selects — `NativeSelect`; inputs — `ui/input`, `ui/textarea`, `ui/label`
- [ ] form error — shared `FormError` / `FieldError` (moved from auth-forms into `components/ahrms/form-feedback.tsx`)
- [ ] success/failure of an action — `toast` from sonner + `router.refresh()`
- [ ] empty — `EmptyState`; loading — route `loading.tsx` with `Skeleton`; error — `(app)/error.tsx`
- [ ] not copied: the auth pages' full-bleed art and demo box

---

### Task 1: Test harness, permissions tests, pre-existing fixes

**Files:** Create `vitest.config.mts`, `tests/setup/db.ts` (globalSetup), `tests/helpers/session.ts`, `tests/unit/permissions.test.ts`, `tests/integration/users-actions.test.ts`. Modify `package.json` (scripts `test`, `test:unit`, `typecheck`; devDeps vitest), `app/actions/users.ts`, `components/ahrms/app-nav.tsx`.

**Interfaces:** Produces `asRole(role: Role | 'none')` in `tests/helpers/session.ts` that mocks `@/lib/session` (`getStaff`, `authorize`, `requireStaff`) to a seeded staff row: ADMIN=1, POLICE_OFFICER=3, SHELTER_STAFF=8, REVIEWER=13. `requireStaff` throws `REDIRECT:<url>` like Next's redirect. `next/cache` and `next/navigation` mocked in setup file (`redirect` throws `REDIRECT:<url>`, `notFound` throws `NOT_FOUND`).

- [ ] Test: `nextStatuses('ADMIN','CLOSED')` = `['UNDER_INVESTIGATION']`; `nextStatuses('POLICE_OFFICER','CLOSED')` = `[]`; `nextStatuses('SHELTER_STAFF','REPORTED')` = `[]`; `nextStatuses('POLICE_OFFICER','REPORTED')` = `['UNDER_INVESTIGATION','DISMISSED']`.
- [ ] Test (integration): as ADMIN, `createStaff({...})` returns ok and a `"user"` + credential `account` row exist; fails today (missing provisioning source).
- [ ] Fix `createUser(..., { method: 'admin' })` in `createStaff`; nav links `/profile` → `/account`.
- [ ] globalSetup: drop/recreate `ahrms_test` from `scripts/schema.sql` + `migrate-auth.mjs` + `seed.mjs` (env `TEST_DATABASE_URL`, `SEED_DIR`).
- [ ] Run `pnpm test` → PASS; commit.

### Task 2: View helpers (`lib/view.ts`)

**Produces:**
- `parseIncidentQuery(sp: Record<string,string|string[]|undefined>): Required<Pick<IncidentFilters,'q'|'status'|'type'|'sort'>> & { page: number }` — invalid status/type/sort → `''`; page → integer ≥1 else 1.
- `withQuery(path: string, current: Record<string,string>, patch: Record<string,string|number|null>): string` — drops empty values and resets `page` when any other key changes.
- `parseDisputeFilter(v): 'open'|'resolved'|'all'` (default `'open'`).
- `dashboardSections(role): Array<'investigationQueue'|'newReports'|'animals'|'disputes'|'staff'|'myReports'>` — ADMIN all; POLICE `['newReports','investigationQueue','disputes']`; SHELTER `['myReports','animals']`; REVIEWER `['disputes']` (+ audit link).
- `statusNoteRequired(from: string, to: string): boolean` — true when `to==='DISMISSED'` or `from==='CLOSED'`.
- `filterDisputes(rows: DisputeRow[], q: string): DisputeRow[]` — case-insensitive on incident no, offender name, reason.
- [ ] Tests for each with the junk inputs from Review Focus 2. Implement. PASS. Commit.

### Task 3: Shared form feedback + `/dashboard`

**Files:** Create `components/ahrms/form-feedback.tsx` (`FormError`, `FieldError({id,message})`), `components/ahrms/use-action.ts` (`useAction()` → `{pending, run(fn: () => Promise<ActionResult>, onOk?)}`: toasts message/error, refreshes router), `app/(app)/dashboard/page.tsx`. Modify `auth-forms.tsx` to import `FormError`.
- [ ] Render test (`tests/pages/dashboard.test.tsx`, renderToStaticMarkup of awaited page): REVIEWER sees "Open disputes" and no "Animals needing an update"; SHELTER sees "Animals needing an update"; counts equal seeded DB (`REPORTED` 8, `VERIFIED` 14); `?denied=1` shows "You don't have access to that page".
- [ ] Implement: greeting + role, StatCards from `getStatusCounts`/`getDisputeCounts`/`getStaffCounts`, sections per `dashboardSections`, `getRecentActivity`, next-action buttons per `can()`.
- [ ] PASS; commit.

### Task 4: `/incidents` list

**Files:** `app/(app)/incidents/page.tsx`, `app/(app)/incidents/loading.tsx`, `components/ahrms/incident-filters.tsx` (GET form: search, status, type, sort; Clear link).
- [ ] Render test: `?status=VERIFIED` → 12 rows (PAGE_SIZE) and "14 incidents"; `?q=zzzz` → EmptyState "No incidents match"; each row links `/incidents/<id>`; "Report incident" button only for roles with `createIncident`.
- [ ] Implement with `listIncidents(parseIncidentQuery(sp))`, `Pagination` via `withQuery`. PASS; commit.

### Task 5: `/incidents/new`

**Files:** `app/(app)/incidents/new/page.tsx` (`requireStaff('createIncident')`), `components/ahrms/incident-form.tsx` (`useActionState(createIncident)`; fields offenseTypeId, incidentDate (max=today Manila), location (maxLength 100), description, optional species/animalName). Modify `app/actions/incidents.ts`: location limit 100 with field error when longer.
- [ ] Tests: REVIEWER → `REDIRECT:/dashboard?denied=1`; action with 101-char location → `fieldErrors.location`; valid input as SHELTER → `REDIRECT:/incidents/<n>?created=1` and an audit `CREATE` row.
- [ ] Implement; PASS; commit.

### Task 6: `/incidents/[id]` detail and workflows

**Files:** `app/(app)/incidents/[id]/page.tsx`, `.../loading.tsx`, `.../not-found.tsx`; client components in `components/ahrms/incident/`: `status-control.tsx`, `animal-panel.tsx`, `evidence-panel.tsx`, `offender-panel.tsx`, `dispute-file-form.tsx`.
Layout: header (incident no, StatusBadge, offense + SeverityMeter, date, location, reporter) → two columns on `lg`: main (narrative, offenders, animals, evidence, disputes) / aside (status control, case facts, timeline from `timeline`).
- [ ] Tests: `/incidents/abc` and `/incidents/99999` → `NOT_FOUND`; CLOSED incident as ADMIN shows "Reopen" option, as POLICE shows none; SHELTER sees animal outcome control, not status control; REVIEWER sees no write controls. Action test: `updateIncidentStatus` with a stale `from` (status changed in between) returns error.
- [ ] Make the stale case explicit: action checks updated row count and returns `{ok:false,error:'This case changed while you were working. Refresh and try again.'}`.
- [ ] Implement; PASS; commit.

### Task 7: `/disputes`

**Files:** `app/(app)/disputes/page.tsx`, `components/ahrms/dispute-review.tsx` (Start review / decide with `DISPUTE_DECISIONS` + resolution ≥20 chars).
- [ ] Tests: default tab shows 6 open (3 Submitted + 3 Under Review); `?view=resolved` shows 8; `?q=` filters; review controls only for `reviewDispute`.
- [ ] Implement tabs as links, search GET form. PASS; commit.

### Task 8: `/offenders`, `/offense-types`, `/audit`

**Files:** `app/(app)/offenders/page.tsx` (+ `components/ahrms/offender-form.tsx` using `createOffender`; sex options M/F/O per schema — note action accepts M/F only, so offer M/F and "Not recorded"), `app/(app)/offense-types/page.tsx` (`getOffenseTypeUsage`, link to filtered incidents), `app/(app)/audit/page.tsx` (`requireStaff('viewAudit')`, filters action/entity/user, `describeDetails`).
- [ ] Tests: offenders search `?q=` narrows; form visible only with `manageOffenders`; offense types shows 8 rows; POLICE → `/audit` redirects denied; REVIEWER sees audit with 25 rows/page.
- [ ] Implement; PASS; commit.

### Task 9: `/admin/users` and `/account`

**Files:** `app/(app)/admin/users/page.tsx` (`requireStaff('manageUsers')`), `components/ahrms/staff-admin.tsx` (create dialog, edit role/org/active, reset password), `app/(app)/account/page.tsx`, `components/ahrms/account-forms.tsx` (name via `updateOwnName`; password via `authClient.changePassword({revokeOtherSessions:true})` then `recordPasswordChanged`).
- [ ] Tests: REVIEWER → `/admin/users` denied; ADMIN sees 14 accounts; account page shows role label + organization + `getStaffContribution` numbers; `updateOwnName('ab')` error.
- [ ] Implement; PASS; commit.

### Task 10: Auth pages and visual polish

**Modify:** `app/sign-in/page.tsx`, `components/ahrms/auth-forms.tsx` (demo list → `maria.villanueva@ahrms.test` Administrator, `ricardo.santos@ahrms.test` Police officer, `bea.lopez@ahrms.test` Shelter staff, `leticia.granado@ahrms.test` Reviewer), `components/ahrms/auth-shell.tsx`, `app/globals.css` (organic background shapes for auth only; focus rings visible on all interactive elements).
- [ ] Test: sign-in page markup lists the four seeded emails. PASS; commit.

### Task 11: Verification

- [ ] `pnpm typecheck` → 0 errors; `pnpm test` → all pass; `pnpm build` → success.
- [ ] `pnpm start` against local seeded DB; sign in as each role; visit every route at 1440, 820 and 390 px; exercise one write per role; check keyboard focus order on incident detail.

# AHRMS — Animal Harassment Records Management System

Next.js App Router app for police, shelter staff, reviewers and administrators. Better Auth handles sign-in;
Drizzle reads and writes the AHRMS tables in MySQL (XAMPP's MariaDB works too). The tables and synthetic data
are the group's own `sql/01_schema.sql` and `sql/02_seed_data.sql` in this repository.

See [docs/course-lessons.md](docs/course-lessons.md) for where each COMP 016 lesson
(HTML, CSS, Bootstrap, JavaScript, Apache/PHP/MySQL) is applied in the code.

## Configuration

Create `web/.env.local`:

```bash
DATABASE_URL=mysql://root:@localhost:3306/ahrms      # XAMPP default: user root, no password
BETTER_AUTH_SECRET=<32+ random characters>
BETTER_AUTH_URL=http://localhost:3000
```

No email provider is connected: password-reset links are only printed to the server log in development.

## Database setup (XAMPP / phpMyAdmin)

1. Start MySQL in the XAMPP Control Panel.
2. Import the `ahrms` database in phpMyAdmin as usual (`sql/01_schema.sql`, then `sql/02_seed_data.sql`).
3. From the `web/` folder, add the sign-in tables and a login for every staff member:

```bash
pnpm install
node --env-file=.env.local scripts/migrate-auth.mjs
LOGIN_PASSWORD='<choose-a-password>' node --env-file=.env.local scripts/create-logins.mjs
```

On Windows, set the password first and run the script without the prefix: in Command Prompt
`set LOGIN_PASSWORD=<choose-a-password>`, in PowerShell `$env:LOGIN_PASSWORD='<choose-a-password>'`.

`migrate-auth.mjs` adds four tables next to the group's nine: `user`, `session`, `account` and `verification`.
It does not change the group's tables. Re-importing `01_schema.sql` drops the whole `ahrms` database, so run both
scripts again afterwards. `create-logins.mjs` skips staff who already have a login and deactivated staff, so it is safe to
re-run after adding or reactivating people.

Everyone then signs in with their `users.email` and `LOGIN_PASSWORD`, for example
`maria.villanueva@ahrms.test` (administrator), `ricardo.santos@ahrms.test` (police officer),
`bea.lopez@ahrms.test` (shelter staff) and `leticia.granado@ahrms.test` (reviewer).

## Develop and test

```bash
pnpm dev
pnpm typecheck
pnpm test
```

`pnpm test` drops and rebuilds a separate `ahrms_test` database from `../sql/01_schema.sql` and
`../sql/02_seed_data.sql` (set `TEST_DATABASE_URL`, default `mysql://root:@127.0.0.1:3306/ahrms_test`).
It refuses any database whose name does not start with `ahrms_test`, so your `ahrms` data is never touched.
`next build` skips type errors (`next.config.mjs`), so run `pnpm typecheck` before shipping.

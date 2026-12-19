# How AHRMS applies the COMP 016 web development lessons

AHRMS is built with Next.js (React) on the XAMPP MySQL database. Each lesson's
concept is listed with where it lives in the code, so it can be shown in class.

## Lesson 2: HTML basics

- Document anatomy: `app/layout.tsx` renders `<html lang="en">`, `<head>` metadata
  and `<body>`. Every page sets its own `<title>` through `export const metadata`
  (for example `app/(app)/incidents/page.tsx`).
- Forms with `method`/`action`: `components/ahrms/incident-form.tsx` posts to a
  server action, the same role `action="process.php"` plays in PHP.
- Inputs by type: `type="email"`, `type="password"`, `type="radio"` (case status,
  dispute decision), `type="search"` (list filters).
- Links: relative links with `next/link` (`href="/incidents"`), and every icon
  that carries meaning has text or `aria-label`; decorative ones are `aria-hidden`.

## Lesson 3: Advanced HTML and HTML5

- Semantic layout: `app/(app)/layout.tsx` uses an `<aside>` sidebar holding the
  `<nav>` menu, a `<header>` top bar, `<main id="main">`, and a `<footer>`; the sign-in page uses `<aside>` and
  `<main>`. A "Skip to content" link jumps to `<main>`.
- `<section>` groups each page's results and counts, each with its own heading
  or label; pagination and dispute views are `<nav>` blocks.
- HTML5 inputs and validation: `type="date"` with `max` (no future incident or
  birth dates), `required`, `minLength`/`maxLength` matching the database column
  sizes, and `placeholder` hints. `<fieldset>`/`<legend>` group related fields.
- `<time datetime="…">` marks every timestamp; `<abbr>` explains AHRMS in the footer.
- HTML entities: `&apos;`, `&middot;` and `&amp;` in JSX text.

## Lesson 4: CSS

- External stylesheet: `app/globals.css` is the one stylesheet for every page.
- Theme variables (`--primary`, `--background`, …) are the cream, terracotta
  and burgundy colours, defined once and reused by class.
- Class selectors via Tailwind utility classes; the box model through padding
  (`p-5`), border (`border`) and margin/gap utilities.

## Lesson 5: Bootstrap

Bootstrap is not added: AHRMS already uses Tailwind CSS, another utility
framework, and loading both would make the two fight over the same element
styles. The same ideas are in place with Tailwind:

| Bootstrap | AHRMS (Tailwind) |
|---|---|
| `.container` | `mx-auto max-w-7xl px-4` in the app layout |
| `.row` / `.col-12 .col-md-6` | `grid gap-5 md:grid-cols-2` (stacks on phones, 2 columns from 768px) |
| Breakpoints sm/md/lg | `sm:` 640px, `md:` 768px, `lg:` 1024px prefixes |
| `.btn .btn-primary` | `<Button>` with `variant` (default, outline, destructive) |
| `.card` | `rounded-2xl border bg-card p-5` panels on every page |
| `.form-control` | `components/ui/input.tsx`, `textarea.tsx` |
| `.text-danger`, `.bg-success` | `text-destructive`, status badges in `components/ahrms/badges.tsx` |

## Lesson 6: JavaScript

- Event listeners on the DOM: `components/ahrms/use-unsaved-changes.ts` uses
  `addEventListener('input' | 'submit' | 'beforeunload')` to warn before leaving
  the Report incident form with unsent text.
- Live feedback on input events: `components/ahrms/counted-textarea.tsx` shows
  "123 / 2,000 characters · 5 more needed" as you type in narratives, dispute
  reasons and resolutions, and announces it to screen readers.
- Click events changing the DOM: `components/ahrms/password-input.tsx` switches
  a password field between `type="password"` and `type="text"`.
- Client-side validation before submit (password length and match in
  `account-forms.tsx`), always repeated on the server.
- `const`/`let`, functions, and data types throughout `lib/`.

## Lesson 7: Apache, PHP and MySQL

- MySQL: the app reads and writes the group's `ahrms` database imported into
  XAMPP phpMyAdmin (`lib/db/index.ts`, `lib/db/schema.ts`). CRUD maps to SQL
  `INSERT` (report incident), `SELECT` (lists), `UPDATE` (status change) and
  soft delete (deactivate account, keeping records).
- Server-side processing: Next.js server components and server actions do the
  job PHP does. They run on the server, check the user's role, query MySQL and
  send back finished HTML. As in the "view source test", no database query or
  permission check reaches the browser.
- Web server: `pnpm dev` / `pnpm start` serves the app on
  `http://localhost:3000`, the way Apache serves `htdocs` on `http://localhost/`.
  Apache is not needed; XAMPP's MySQL still is.

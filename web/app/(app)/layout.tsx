import { requireStaff } from '@/lib/session'
import { navFor } from '@/lib/nav'
import { initials, ROLE_LABEL } from '@/lib/format'
import { Sidebar, TopBar } from '@/components/ahrms/app-nav'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff()
  const items = navFor(staff.role)
  const me = {
    fullName: staff.fullName,
    roleLabel: ROLE_LABEL[staff.role] ?? staff.role,
    organization: staff.organizationName,
    initials: initials(staff.fullName),
  }
  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <Sidebar items={items} me={me} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar items={items} me={me} />
        <main id="main" className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-4 py-8 md:px-8">
          {children}
        </main>
        <footer className="border-t border-border px-4 py-5 md:px-8">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-1 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p>
              <abbr title="Animal Harassment Records Management System" className="no-underline">AHRMS</abbr> &middot; Every
              action you take here is recorded in the audit log.
            </p>
            <p>Times are Philippine Standard Time (UTC+8)</p>
          </div>
        </footer>
      </div>
    </div>
  )
}

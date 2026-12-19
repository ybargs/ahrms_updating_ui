import type { Metadata } from 'next'
import Link from 'next/link'
import { requireStaff } from '@/lib/session'
import { listStaff } from '@/lib/data'
import { formatDateTime, formatRelative, initials } from '@/lib/format'
import { PageHeader } from '@/components/ahrms/page'
import { RoleBadge } from '@/components/ahrms/badges'
import { Reveal } from '@/components/ahrms/incident/reveal'
import { buttonVariants } from '@/components/ui/button'
import { CreateStaffForm, EditStaffForm, ResetPasswordForm } from '@/components/ahrms/staff-admin'

export const metadata: Metadata = { title: 'Staff accounts' }

export default async function StaffPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const me = await requireStaff('manageUsers')
  const { show } = await searchParams
  const all = await listStaff()
  const active = all.filter((s) => s.isActive).length
  const deactivated = all.length - active
  // Deactivated accounts keep their records but stay out of the list unless asked for, so they can be reactivated.
  const showDeactivated = show === 'deactivated'
  const staff = showDeactivated ? all : all.filter((s) => s.isActive)

  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="Staff accounts"
        description={`${active} active and ${deactivated} deactivated. Accounts are created here only; there is no public sign-up.`}
      />

      <Reveal label="Create account" className="bg-card">
        <CreateStaffForm />
      </Reveal>

      {deactivated ? (
        <div className="flex justify-end">
          <Link
            href={showDeactivated ? '/admin/users' : '/admin/users?show=deactivated'}
            className={buttonVariants({ variant: 'ghost', size: 'lg', className: 'h-10' })}
          >
            {showDeactivated ? 'Hide deactivated' : `Show deactivated (${deactivated})`}
          </Link>
        </div>
      ) : null}

      <ul className="grid gap-4 xl:grid-cols-2">
        {staff.map((s) => (
          <li key={s.userId} data-user-id={s.userId} className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
            <div className="flex items-start gap-3">
              <span
                aria-hidden
                className={
                  s.isActive
                    ? 'flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground'
                    : 'flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground'
                }
              >
                {initials(s.fullName)}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="flex flex-wrap items-center gap-2 font-semibold text-foreground">
                  {s.fullName}
                  {s.userId === me.userId ? <span className="text-xs font-normal text-muted-foreground">(you)</span> : null}
                  {!s.isActive ? (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">Deactivated</span>
                  ) : null}
                </p>
                <p className="truncate text-sm text-muted-foreground">{s.email}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <RoleBadge role={s.role} />
                  <span>
                    Last sign-in{' '}
                    {s.lastLoginAt ? (
                      <time dateTime={s.lastLoginAt} title={formatDateTime(s.lastLoginAt)}>
                        {formatRelative(s.lastLoginAt)}
                      </time>
                    ) : (
                      'never'
                    )}
                  </span>
                </div>
              </div>
            </div>
            <EditStaffForm
              userId={s.userId}
              role={s.role}
              organizationName={s.organizationName}
              isActive={s.isActive}
              isSelf={s.userId === me.userId}
            />
            <Reveal label="Set temporary password">
              <ResetPasswordForm userId={s.userId} fullName={s.fullName} />
            </Reveal>
          </li>
        ))}
      </ul>
    </>
  )
}

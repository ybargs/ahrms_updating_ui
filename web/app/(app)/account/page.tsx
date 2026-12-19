import type { Metadata } from 'next'
import { Building2, CalendarDays, Mail } from 'lucide-react'
import { requireStaff } from '@/lib/session'
import { getStaffContribution } from '@/lib/data'
import { ROLE_LABEL, formatDate, formatDateTime } from '@/lib/format'
import { PageHeader, Panel, StatCard } from '@/components/ahrms/page'
import { RoleBadge } from '@/components/ahrms/badges'
import { NameForm, PasswordForm } from '@/components/ahrms/account-forms'

export const metadata: Metadata = { title: 'Your account' }

export default async function AccountPage() {
  const me = await requireStaff()
  const c = await getStaffContribution(me.userId)

  return (
    <>
      <PageHeader eyebrow="Account" title="Your account" description="Your role, your organization and the work recorded under your name." />

      <section aria-label="Your contributions" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Incidents reported" value={c.reported} />
        <StatCard label="Evidence added" value={c.evidence} />
        <StatCard label="Disputes filed" value={c.disputesFiled} />
        <StatCard label="Disputes reviewed" value={c.disputesReviewed} />
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <Panel id="profile" className="min-w-0 lg:col-span-2 lg:self-start" title="Profile" description="Only an administrator can change your role, organization or email.">
          <dl className="flex flex-col gap-4 text-sm">
            <div className="flex flex-col gap-1">
              <dt className="text-xs font-medium text-muted-foreground">Role</dt>
              <dd>
                <RoleBadge role={me.role} />
                <span className="sr-only">{ROLE_LABEL[me.role]}</span>
              </dd>
            </div>
            <div className="flex gap-3">
              <Building2 aria-hidden className="mt-0.5 size-4 text-accent" />
              <div>
                <dt className="text-xs font-medium text-muted-foreground">Organization</dt>
                <dd className="text-foreground">{me.organizationName ?? 'Not set'}</dd>
              </div>
            </div>
            <div className="flex gap-3">
              <Mail aria-hidden className="mt-0.5 size-4 text-accent" />
              <div className="min-w-0">
                <dt className="text-xs font-medium text-muted-foreground">Email</dt>
                <dd className="truncate text-foreground">{me.email}</dd>
              </div>
            </div>
            <div className="flex gap-3">
              <CalendarDays aria-hidden className="mt-0.5 size-4 text-accent" />
              <div>
                <dt className="text-xs font-medium text-muted-foreground">Member since</dt>
                <dd className="text-foreground">
                  {formatDate(me.createdAt)}
                  {me.lastLoginAt ? <span className="block text-xs text-muted-foreground">Last sign-in {formatDateTime(me.lastLoginAt)}</span> : null}
                </dd>
              </div>
            </div>
          </dl>
        </Panel>

        <div className="flex min-w-0 flex-col gap-6 lg:col-span-3">
          <Panel id="name" title="Your name">
            <NameForm fullName={me.fullName} />
          </Panel>
          <Panel id="password" title="Change password">
            <PasswordForm />
          </Panel>
        </div>
      </div>
    </>
  )
}

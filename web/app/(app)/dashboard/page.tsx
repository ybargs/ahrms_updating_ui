import type { Metadata } from 'next'
import Link from 'next/link'
import { FilePlus2, Gavel, ScrollText, ShieldAlert, ShieldCheck } from 'lucide-react'
import { requireStaff } from '@/lib/session'
import { can } from '@/lib/permissions'
import {
  getAnimalsNeedingUpdate,
  getDisputeCounts,
  getQueue,
  getRecentActivity,
  getStaffCounts,
  getStatusCounts,
  listDisputes,
  listIncidents,
} from '@/lib/data'
import { ROLE_LABEL, formatRelative } from '@/lib/format'
import { dashboardSections } from '@/lib/view'
import { buttonVariants } from '@/components/ui/button'
import { EmptyState, PageHeader, Panel, StatCard } from '@/components/ahrms/page'
import { DisputeBadge } from '@/components/ahrms/badges'
import { ActivityList, IncidentQueue, PanelLink } from '@/components/ahrms/lists'

export const metadata: Metadata = { title: 'Dashboard' }

function firstName(fullName: string) {
  const parts = fullName.replace(/^(PO\d|SPO\d|Atty\.|Dr\.)\s+/i, '').split(/\s+/)
  return parts[0] ?? fullName
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const staff = await requireStaff()
  const { denied } = await searchParams
  const sections = dashboardSections(staff.role)
  const has = (s: (typeof sections)[number]) => sections.includes(s)
  const seesAllActivity = can(staff.role, 'viewAudit')

  const [counts, disputeCounts, staffCounts, newReports, investigating, myReports, animals, openDisputes, activity] =
    await Promise.all([
      getStatusCounts(),
      getDisputeCounts(),
      has('staff') ? getStaffCounts() : null,
      has('newReports') ? getQueue(['REPORTED'], 5) : [],
      has('investigationQueue') ? getQueue(['UNDER_INVESTIGATION'], 5) : [],
      has('myReports') ? listIncidents({ reportedBy: staff.userId, sort: 'updated' }) : null,
      has('animals') ? getAnimalsNeedingUpdate(6) : null,
      has('disputes') ? listDisputes('open') : [],
      getRecentActivity(seesAllActivity ? { limit: 8 } : { userId: staff.userId, limit: 8 }),
    ])
  const openDisputeTotal = (disputeCounts['Submitted'] ?? 0) + (disputeCounts['Under Review'] ?? 0)

  const actions = [
    can(staff.role, 'createIncident') && { href: '/incidents/new', label: 'Report incident', icon: FilePlus2, primary: true },
    can(staff.role, 'reviewDispute') && { href: '/disputes', label: 'Review disputes', icon: Gavel, primary: !can(staff.role, 'createIncident') },
    can(staff.role, 'viewAudit') && { href: '/audit', label: 'Audit log', icon: ScrollText, primary: false },
    can(staff.role, 'manageUsers') && { href: '/admin/users', label: 'Staff accounts', icon: ShieldCheck, primary: false },
  ].filter(Boolean) as { href: string; label: string; icon: typeof FilePlus2; primary: boolean }[]

  return (
    <>
      {denied ? (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-accent/40 bg-secondary p-4 text-sm text-secondary-foreground">
          <ShieldAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
          <p>
            <span className="font-semibold">You don&apos;t have access to that page.</span> Your role (
            {ROLE_LABEL[staff.role] ?? staff.role}) can&apos;t open it. Ask an administrator if you need it.
          </p>
        </div>
      ) : null}

      <PageHeader
        eyebrow={[ROLE_LABEL[staff.role] ?? staff.role, staff.organizationName].filter(Boolean).join(' · ')}
        title={`Welcome back, ${firstName(staff.fullName)}`}
        description="Every count below comes straight from the case records. Start with the work waiting on you."
        actions={actions.map((a) => (
          <Link key={a.href} href={a.href} className={buttonVariants({ variant: a.primary ? 'default' : 'outline', size: 'lg' })}>
            <a.icon aria-hidden />
            {a.label}
          </Link>
        ))}
      />

      <section aria-label="Case counts" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="New reports" value={counts.REPORTED} hint="Awaiting triage" href="/incidents?status=REPORTED" tone="brand" />
        <StatCard
          label="Under investigation"
          value={counts.UNDER_INVESTIGATION}
          hint="Being worked by police"
          href="/incidents?status=UNDER_INVESTIGATION"
        />
        <StatCard label="Verified" value={counts.VERIFIED} hint="Findings confirmed" href="/incidents?status=VERIFIED" />
        {can(staff.role, 'viewDisputes') ? (
          <StatCard
            label="Open disputes"
            value={openDisputeTotal}
            hint={`${disputeCounts['Submitted'] ?? 0} not yet picked up`}
            href="/disputes"
            tone={openDisputeTotal ? 'alert' : 'default'}
          />
        ) : null}
        {staffCounts ? (
          <StatCard label="Active staff" value={staffCounts.active} hint={`${staffCounts.inactive} deactivated`} href="/admin/users" />
        ) : null}
        {animals ? (
          <StatCard label="Animals in care" value={animals.total} hint="Outcome still open" tone={animals.total ? 'alert' : 'default'} />
        ) : null}
        {myReports ? <StatCard label="Your reports" value={myReports.total} hint="Filed under your name" /> : null}
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-3">
          {has('newReports') ? (
            <Panel
              id="triage"
              title="New reports to triage"
              description="Most severe first, then oldest. Open a case to start the investigation."
              action={<PanelLink href="/incidents?status=REPORTED">All new reports</PanelLink>}
            >
              {newReports.length ? (
                <IncidentQueue items={newReports} label="New reports" />
              ) : (
                <EmptyState compact title="Nothing waiting" description="Every new report has been picked up." />
              )}
            </Panel>
          ) : null}

          {has('investigationQueue') ? (
            <Panel
              id="investigating"
              title="Under investigation"
              description="Cases that need findings before they can be verified or dismissed."
              action={<PanelLink href="/incidents?status=UNDER_INVESTIGATION">All open investigations</PanelLink>}
            >
              {investigating.length ? (
                <IncidentQueue items={investigating} label="Under investigation" />
              ) : (
                <EmptyState compact title="No open investigations" />
              )}
            </Panel>
          ) : null}

          {myReports ? (
            <Panel
              id="mine"
              title="Your recent reports"
              description="Cases you filed, most recently updated first."
              action={<PanelLink href="/incidents">All incidents</PanelLink>}
            >
              {myReports.rows.length ? (
                <IncidentQueue items={myReports.rows.slice(0, 5)} label="Your recent reports" />
              ) : (
                <EmptyState
                  compact
                  title="You haven't filed a report yet"
                  action={
                    <Link href="/incidents/new" className={buttonVariants({ size: 'lg' })}>
                      Report an incident
                    </Link>
                  }
                />
              )}
            </Panel>
          ) : null}

          {animals ? (
            <Panel id="animals" title="Animals needing an update" description="Still under observation, treatment or shelter care.">
              {animals.rows.length ? (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {animals.rows.map((a) => (
                    <li key={a.incidentAnimalId}>
                      <Link
                        href={`/incidents/${a.incidentId}#animals`}
                        className="flex h-full flex-col gap-1 rounded-xl border border-border bg-background p-4 hover:border-accent"
                      >
                        <span className="font-semibold text-foreground">
                          {a.name ?? 'Unnamed'} <span className="font-normal text-muted-foreground">· {a.species}</span>
                        </span>
                        <span className="text-sm text-muted-foreground">{a.conditionOutcome ?? 'Outcome not yet recorded'}</span>
                        <span className="font-mono text-xs text-primary">{a.incidentNo}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState compact title="Every animal has an outcome" />
              )}
            </Panel>
          ) : null}

          {has('disputes') ? (
            <Panel
              id="disputes"
              title="Disputes awaiting a decision"
              description="Oldest first. A dispute challenges how a person is recorded on a case."
              action={<PanelLink href="/disputes">All disputes</PanelLink>}
            >
              {openDisputes.length ? (
                <ul className="flex flex-col divide-y divide-border">
                  {openDisputes.slice(0, 5).map((d) => (
                    <li key={d.disputeId}>
                      <Link
                        href={`/incidents/${d.incidentId}#disputes`}
                        className="group flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                      >
                        <span className="flex min-w-0 flex-col gap-0.5">
                          <span className="text-sm font-semibold text-foreground group-hover:underline">
                            {d.offenderFirst} {d.offenderLast} <span className="font-mono font-normal text-muted-foreground">· {d.incidentNo}</span>
                          </span>
                          <span className="truncate text-sm text-muted-foreground">
                            Filed by {d.submitterName} {formatRelative(d.submittedAt)}
                          </span>
                        </span>
                        <DisputeBadge status={d.disputeStatus} />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState compact title="No open disputes" description="Every dispute has a decision." />
              )}
            </Panel>
          ) : null}
        </div>

        <Panel
          id="activity"
          className="min-w-0 lg:col-span-2 lg:self-start"
          title={seesAllActivity ? 'Recent activity' : 'Your recent activity'}
          description={seesAllActivity ? 'Changes across all cases, newest first.' : 'What you have recorded lately.'}
          action={seesAllActivity ? <PanelLink href="/audit">Audit log</PanelLink> : undefined}
        >
          {activity.length ? (
            <ActivityList items={activity} />
          ) : (
            <EmptyState compact title="No activity yet" description="Your changes to cases will appear here." />
          )}
        </Panel>
      </div>
    </>
  )
}

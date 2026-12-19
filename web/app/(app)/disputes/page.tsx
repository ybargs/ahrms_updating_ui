import type { Metadata } from 'next'
import Link from 'next/link'
import { Search } from 'lucide-react'
import { requireStaff } from '@/lib/session'
import { can, OPEN_DISPUTE_STATUSES } from '@/lib/permissions'
import { listDisputes } from '@/lib/data'
import { OFFENDER_ROLE_LABEL, formatDateTime, formatRelative } from '@/lib/format'
import { filterDisputes, parseDisputeFilter, withQuery, type SearchParams } from '@/lib/view'
import { cn } from '@/lib/utils'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { EmptyState, PageHeader } from '@/components/ahrms/page'
import { DisputeBadge, StatusBadge } from '@/components/ahrms/badges'
import { DisputeReview } from '@/components/ahrms/dispute-review'
import { Reveal } from '@/components/ahrms/incident/reveal'

export const metadata: Metadata = { title: 'Disputes' }

const VIEWS = [
  { value: 'open', label: 'Open' },
  { value: 'resolved', label: 'Decided' },
  { value: 'all', label: 'All' },
] as const

const NOUN = { open: 'open disputes', resolved: 'decided disputes', all: 'disputes' }

export default async function DisputesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const staff = await requireStaff('viewDisputes')
  const sp = await searchParams
  const view = parseDisputeFilter(sp.view)
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim() ?? ''
  const rows = filterDisputes(await listDisputes(view), q)
  const mayReview = can(staff.role, 'reviewDispute')
  const current = { view: view === 'open' ? '' : view, q }

  return (
    <>
      <PageHeader
        eyebrow="Review"
        title="Disputes"
        description={
          mayReview
            ? 'Challenges to how a person is recorded on a case. Pick one up, check the case, and record a decision.'
            : 'Challenges to how a person is recorded on a case. Reviewers decide each one.'
        }
      />

      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 md:flex-row md:items-end md:justify-between">
        <nav aria-label="Dispute views" className="flex gap-1 rounded-xl bg-muted p-1">
          {VIEWS.map((v) => (
            <Link
              key={v.value}
              href={withQuery('/disputes', current, { view: v.value === 'open' ? null : v.value })}
              aria-current={view === v.value ? 'page' : undefined}
              className={cn(
                'rounded-lg px-4 py-2 text-sm font-medium transition-colors',
                view === v.value ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {v.label}
            </Link>
          ))}
        </nav>
        <form method="get" action="/disputes" role="search" aria-label="Search disputes" className="flex items-end gap-2">
          {view !== 'open' ? <input type="hidden" name="view" value={view} /> : null}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="dq" className="sr-only">
              Search disputes
            </Label>
            <div className="relative">
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input id="dq" name="q" type="search" defaultValue={q} placeholder="Case number, person or reason" className="h-10 w-full bg-background pl-9 md:w-72" />
            </div>
          </div>
          <Button type="submit" size="lg" variant="outline" className="h-10">
            Search
          </Button>
        </form>
      </div>

      <section aria-labelledby="dispute-results" className="flex flex-col gap-4">
        <h2 id="dispute-results" className="sr-only">
          Results
        </h2>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          <span className="font-semibold text-foreground">{rows.length}</span> {NOUN[view]}
          {q ? ` matching “${q}”` : ''}
        </p>
        {rows.length ? (
          <ul className="flex flex-col gap-4">
            {rows.map((d) => {
              const open = (OPEN_DISPUTE_STATUSES as string[]).includes(d.disputeStatus)
              return (
                <li key={d.disputeId} className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex flex-col gap-1">
                      <p className="text-lg font-semibold text-foreground">
                        {d.offenderFirst} {d.offenderLast}{' '}
                        <span className="text-sm font-normal text-muted-foreground">· {OFFENDER_ROLE_LABEL[d.offenderRole] ?? d.offenderRole}</span>
                      </p>
                      <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                        <Link href={`/incidents/${d.incidentId}#disputes`} className="font-mono font-semibold text-primary underline-offset-4 hover:underline">
                          {d.incidentNo}
                        </Link>
                        <StatusBadge status={d.incidentStatus} />
                      </p>
                    </div>
                    <DisputeBadge status={d.disputeStatus} />
                  </div>
                  <p className="leading-relaxed text-foreground">{d.reason}</p>
                  <p className="text-xs text-muted-foreground">
                    Filed by {d.submitterName}{' '}
                    <time dateTime={d.submittedAt} title={formatDateTime(d.submittedAt)}>
                      {formatRelative(d.submittedAt)}
                    </time>
                    {d.reviewerName ? ` · ${open ? 'Being reviewed' : 'Decided'} by ${d.reviewerName}` : ''}
                    {d.reviewedAt ? ` on ${formatDateTime(d.reviewedAt)}` : ''}
                  </p>
                  {d.resolution ? (
                    <p className="rounded-xl bg-muted/60 p-3 text-sm leading-relaxed">
                      <span className="font-semibold">Resolution:</span> {d.resolution}
                    </p>
                  ) : null}
                  {open && mayReview ? (
                    <Reveal label={d.disputeStatus === 'Submitted' ? 'Review this dispute' : 'Record the decision'}>
                      <DisputeReview disputeId={d.disputeId} status={d.disputeStatus} />
                    </Reveal>
                  ) : null}
                </li>
              )
            })}
          </ul>
        ) : (
          <EmptyState
            title={q ? 'No disputes match' : view === 'open' ? 'No open disputes' : 'No disputes here'}
            description={q ? 'Try a different case number, name or word.' : view === 'open' ? 'Every dispute has a decision.' : undefined}
            action={
              q ? (
                <Link href={withQuery('/disputes', current, { q: null })} className={buttonVariants({ variant: 'outline', size: 'lg' })}>
                  Clear search
                </Link>
              ) : undefined
            }
          />
        )}
      </section>
    </>
  )
}

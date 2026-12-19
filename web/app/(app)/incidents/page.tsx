import type { Metadata } from 'next'
import Link from 'next/link'
import { FilePlus2, PawPrint, Gavel } from 'lucide-react'
import { requireStaff } from '@/lib/session'
import { can } from '@/lib/permissions'
import { getOffenseTypes, listIncidents } from '@/lib/data'
import { STATUS_LABEL, formatDate, formatRelative } from '@/lib/format'
import { parseIncidentQuery, withQuery, type SearchParams } from '@/lib/view'
import { buttonVariants } from '@/components/ui/button'
import { EmptyState, PageHeader, Pagination } from '@/components/ahrms/page'
import { SeverityMeter, StatusBadge } from '@/components/ahrms/badges'
import { IncidentFilters } from '@/components/ahrms/incident-filters'

export const metadata: Metadata = { title: 'Incidents' }

export default async function IncidentsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const staff = await requireStaff()
  const query = parseIncidentQuery(await searchParams)
  const [result, types] = await Promise.all([listIncidents(query), getOffenseTypes()])
  const { page, ...filters } = query
  const current = { ...filters, page }
  const filtered = Boolean(query.q || query.status || query.type)

  return (
    <>
      <PageHeader
        eyebrow="Case records"
        title="Incidents"
        description={
          query.status
            ? `Showing ${STATUS_LABEL[query.status].toLowerCase()} cases. Open a case to see its full record and next steps.`
            : 'Every reported case. Search, filter and open a case to see its full record and next steps.'
        }
        actions={
          can(staff.role, 'createIncident') ? (
            <Link href="/incidents/new" className={buttonVariants({ size: 'lg' })}>
              <FilePlus2 aria-hidden />
              Report incident
            </Link>
          ) : null
        }
      />

      <IncidentFilters query={filters} types={types} />

      <section aria-labelledby="results-title" className="flex flex-col gap-4">
        <h2 id="results-title" className="sr-only">
          Results
        </h2>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          <span className="font-semibold text-foreground">{result.total}</span> {result.total === 1 ? 'incident' : 'incidents'}
          {filtered ? ' match your filters' : ''}
        </p>

        {result.rows.length ? (
          <ul className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card">
            <li
              aria-hidden
              className="hidden grid-cols-[9rem_minmax(0,1fr)_10rem_9rem_7rem] gap-4 border-b border-border bg-muted/50 px-5 py-2.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase lg:grid"
            >
              <span>Case</span>
              <span>Offense and place</span>
              <span>Status</span>
              <span>Incident date</span>
              <span>Updated</span>
            </li>
            {result.rows.map((r) => (
              <li key={r.incidentId} className="border-b border-border last:border-b-0">
                <Link
                  href={`/incidents/${r.incidentId}`}
                  className="group grid gap-2 px-5 py-4 transition-colors hover:bg-muted/40 lg:grid-cols-[9rem_minmax(0,1fr)_10rem_9rem_7rem] lg:items-center lg:gap-4"
                >
                  <span className="flex items-center justify-between gap-3 lg:block">
                    <span className="font-mono text-sm font-semibold text-foreground group-hover:text-primary group-hover:underline">
                      {r.incidentNo}
                    </span>
                    <span className="lg:hidden">
                      <StatusBadge status={r.status} />
                    </span>
                  </span>
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                      {r.offenseType}
                      <SeverityMeter level={r.severity} />
                    </span>
                    <span className="truncate text-sm text-muted-foreground">{r.location}</span>
                    <span className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      <span>Reported by {r.reporterName}</span>
                      {r.animalCount ? (
                        <span className="inline-flex items-center gap-1">
                          <PawPrint aria-hidden className="size-3.5" />
                          {r.animalCount} {r.animalCount === 1 ? 'animal' : 'animals'}
                        </span>
                      ) : null}
                      {r.openDisputes ? (
                        <span className="inline-flex items-center gap-1 font-medium text-primary">
                          <Gavel aria-hidden className="size-3.5" />
                          {r.openDisputes} open {r.openDisputes === 1 ? 'dispute' : 'disputes'}
                        </span>
                      ) : null}
                    </span>
                  </span>
                  <span className="hidden lg:block">
                    <StatusBadge status={r.status} />
                  </span>
                  <span className="text-sm text-foreground">
                    <span className="text-muted-foreground lg:hidden">Incident date: </span>
                    {formatDate(r.incidentDate)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    <span className="lg:hidden">Updated </span>
                    {formatRelative(r.updatedAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title={filtered ? 'No incidents match' : 'No incidents yet'}
            description={
              filtered ? 'Try a different search term or clear the filters.' : 'Reports filed by police and shelter staff will appear here.'
            }
            action={
              filtered ? (
                <Link href="/incidents" className={buttonVariants({ variant: 'outline', size: 'lg' })}>
                  Clear filters
                </Link>
              ) : undefined
            }
          />
        )}

        <Pagination
          page={result.page}
          pageCount={result.pageCount}
          total={result.total}
          noun="incidents"
          hrefFor={(p) => withQuery('/incidents', current, { page: p })}
        />
      </section>
    </>
  )
}

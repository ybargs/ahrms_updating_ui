import type { Metadata } from 'next'
import Link from 'next/link'
import { requireStaff } from '@/lib/session'
import { listAudit, listStaff } from '@/lib/data'
import { ACTION_LABEL, ENTITY_LABEL, ROLE_LABEL, describeDetails, formatDateTime } from '@/lib/format'
import { parsePage, withQuery, type SearchParams } from '@/lib/view'
import { Button, buttonVariants } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { EmptyState, PageHeader, Pagination } from '@/components/ahrms/page'
import { NativeSelect } from '@/components/ahrms/native-select'

export const metadata: Metadata = { title: 'Audit log' }

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() ?? ''

export default async function AuditPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireStaff('viewAudit')
  const sp = await searchParams
  const filters = { action: one(sp.action), entity: one(sp.entity), user: one(sp.user) }
  const [log, staff] = await Promise.all([listAudit({ ...filters, page: parsePage(sp.page) }), listStaff()])
  const filtered = Boolean(filters.action || filters.entity || filters.user)

  return (
    <>
      <PageHeader
        eyebrow="Accountability"
        title="Audit log"
        description="Every sign-in and every change to a record, newest first. Entries cannot be edited."
      />

      <form method="get" action="/audit" aria-label="Filter the audit log" className="grid gap-3 rounded-2xl border border-border bg-card p-4 md:grid-cols-[repeat(3,minmax(0,1fr))_auto]">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="action">Action</Label>
          <NativeSelect id="action" name="action" defaultValue={filters.action}>
            <option value="">Any action</option>
            {log.actions.map((a) => (
              <option key={a} value={a}>
                {ACTION_LABEL[a] ?? a}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="entity">Record type</Label>
          <NativeSelect id="entity" name="entity" defaultValue={filters.entity}>
            <option value="">Any record</option>
            {log.entities.map((e) => (
              <option key={e} value={e}>
                {ENTITY_LABEL[e] ?? e}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="user">Staff member</Label>
          <NativeSelect id="user" name="user" defaultValue={filters.user}>
            <option value="">Anyone</option>
            {staff.map((s) => (
              <option key={s.userId} value={s.userId}>
                {s.fullName}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex items-end gap-2">
          <Button type="submit" size="lg" className="h-10 flex-1 px-4">
            Apply
          </Button>
          {filtered ? (
            <Link href="/audit" className={buttonVariants({ variant: 'ghost', size: 'lg', className: 'h-10' })}>
              Clear
            </Link>
          ) : null}
        </div>
      </form>

      <section aria-labelledby="audit-results" className="flex flex-col gap-4">
        <h2 id="audit-results" className="sr-only">
          Entries
        </h2>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          <span className="font-semibold text-foreground">{log.total}</span> {log.total === 1 ? 'entry' : 'entries'}
        </p>
        {log.rows.length ? (
          <ol className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card">
            {log.rows.map((r) => {
              const details = describeDetails(r.details)
              return (
                <li
                  key={r.logId}
                  data-log-id={r.logId}
                  className="grid gap-1 border-b border-border px-5 py-3 last:border-b-0 md:grid-cols-[11rem_minmax(0,1fr)_10rem] md:items-start md:gap-4"
                >
                  <time dateTime={r.loggedAt} className="text-xs text-muted-foreground md:pt-0.5">
                    {formatDateTime(r.loggedAt)}
                  </time>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <p className="text-sm text-foreground">
                      <span className="font-semibold">{ACTION_LABEL[r.action] ?? r.action}</span>{' '}
                      <span className="text-muted-foreground">{(ENTITY_LABEL[r.entityType] ?? r.entityType).toLowerCase()}</span>{' '}
                      {r.entityType === 'incidents' && r.entityId ? (
                        <Link href={`/incidents/${r.entityId}`} className="font-mono text-primary underline-offset-4 hover:underline">
                          #{r.entityId}
                        </Link>
                      ) : r.entityId ? (
                        <span className="font-mono text-muted-foreground">#{r.entityId}</span>
                      ) : null}
                    </p>
                    {details ? <p className="truncate text-xs text-muted-foreground">{details}</p> : null}
                  </div>
                  <p className="text-sm text-foreground md:text-right">
                    {r.actorName ?? 'System'}
                    {r.actorRole ? <span className="block text-xs text-muted-foreground">{ROLE_LABEL[r.actorRole] ?? r.actorRole}</span> : null}
                  </p>
                </li>
              )
            })}
          </ol>
        ) : (
          <EmptyState title="No entries match" description="Try a different action, record type or person." />
        )}
        <Pagination
          page={log.page}
          pageCount={log.pageCount}
          total={log.total}
          noun="entries"
          hrefFor={(p) => withQuery('/audit', filters, { page: p })}
        />
      </section>
    </>
  )
}

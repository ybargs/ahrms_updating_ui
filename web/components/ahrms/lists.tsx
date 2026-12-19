import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { ACTION_LABEL, ENTITY_LABEL, describeDetails, formatDate, formatDateTime, formatRelative, initials } from '@/lib/format'
import { SeverityMeter, StatusBadge } from '@/components/ahrms/badges'

export type QueueItem = {
  incidentId: number
  incidentNo: string
  incidentDate: string
  location: string
  status: string
  offenseType: string
  severity: number
}

/** Compact list of cases that link to their detail page. */
export function IncidentQueue({ items, label }: { items: QueueItem[]; label: string }) {
  return (
    <ul aria-label={label} className="flex flex-col divide-y divide-border">
      {items.map((i) => (
        <li key={i.incidentId}>
          <Link
            href={`/incidents/${i.incidentId}`}
            className="group flex flex-col gap-1.5 rounded-lg py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
          >
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm font-semibold text-foreground group-hover:text-primary group-hover:underline">
                  {i.incidentNo}
                </span>
                <SeverityMeter level={i.severity} />
              </span>
              <span className="truncate text-sm text-muted-foreground">
                {i.offenseType} · {i.location} · {formatDate(i.incidentDate)}
              </span>
            </span>
            <StatusBadge status={i.status} />
          </Link>
        </li>
      ))}
    </ul>
  )
}

export type ActivityItem = {
  logId: number
  action: string
  entityType: string
  entityId?: string | null
  loggedAt: string
  details: Record<string, unknown> | null
  actorName: string | null
  actorRole?: string | null
  incidentNo?: string | null
}

// Actions that describe the person themselves, so naming the record ("account") would read oddly.
const SELF_ACTIONS = new Set(['LOGIN', 'PASSWORD_CHANGED', 'PASSWORD_RESET_REQUESTED'])

/** Audit-backed activity feed. Incident entries link to the case. */
export function ActivityList({ items, showDetails = false }: { items: ActivityItem[]; showDetails?: boolean }) {
  return (
    <ol className="flex flex-col gap-4">
      {items.map((a) => {
        const actor = a.actorName ?? 'System'
        const entity = ENTITY_LABEL[a.entityType] ?? a.entityType
        const target =
          a.entityType === 'incidents' && a.entityId ? (
            <Link href={`/incidents/${a.entityId}`} className="font-mono font-semibold text-primary underline-offset-4 hover:underline">
              {a.incidentNo ?? `#${a.entityId}`}
            </Link>
          ) : SELF_ACTIONS.has(a.action) ? null : (
            <span>{entity.toLowerCase()}</span>
          )
        const details = showDetails ? describeDetails(a.details) : ''
        return (
          <li key={a.logId} className="flex gap-3">
            <span
              aria-hidden
              className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground"
            >
              {initials(actor)}
            </span>
            <div className="flex min-w-0 flex-col gap-0.5 text-sm">
              <p className="text-foreground">
                <span className="font-semibold">{actor}</span>{' '}
                <span className="text-muted-foreground">{(ACTION_LABEL[a.action] ?? a.action).toLowerCase()}</span> {target}
              </p>
              {details ? <p className="text-xs text-muted-foreground">{details}</p> : null}
              <time dateTime={a.loggedAt} title={formatDateTime(a.loggedAt)} className="text-xs text-muted-foreground">
                {formatRelative(a.loggedAt)}
              </time>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export function PanelLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline">
      {children}
      <ArrowUpRight aria-hidden className="size-4" />
    </Link>
  )
}

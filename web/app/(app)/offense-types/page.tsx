import type { Metadata } from 'next'
import Link from 'next/link'
import { requireStaff } from '@/lib/session'
import { getOffenseTypeUsage } from '@/lib/data'
import { EmptyState, PageHeader } from '@/components/ahrms/page'
import { SeverityMeter } from '@/components/ahrms/badges'

export const metadata: Metadata = { title: 'Offense types' }

export default async function OffenseTypesPage() {
  await requireStaff('viewOffenseTypes')
  const types = await getOffenseTypeUsage()
  return (
    <>
      <PageHeader
        eyebrow="Reference"
        title="Offense types"
        description="How cases are classified, from most to least severe. Open a type to see its cases."
      />
      {types.length ? (
        <ul className="grid gap-4 md:grid-cols-2">
          {types.map((t) => (
            <li key={t.offenseTypeId}>
              <Link
                href={`/incidents?type=${t.offenseTypeId}`}
                className="group flex h-full flex-col gap-3 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-accent"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-semibold text-foreground group-hover:underline">{t.name}</h2>
                  <SeverityMeter level={t.severityLevel} showLabel />
                </div>
                {t.description ? <p className="text-sm leading-relaxed text-muted-foreground">{t.description}</p> : null}
                <p className="mt-auto text-sm text-foreground">
                  <span className="font-semibold">{t.total}</span> {t.total === 1 ? 'case' : 'cases'}
                  <span className="text-muted-foreground"> · {t.open} still open</span>
                </p>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="No offense types defined" />
      )}
    </>
  )
}

import type { Metadata } from 'next'
import Link from 'next/link'
import { Search } from 'lucide-react'
import { requireStaff } from '@/lib/session'
import { can } from '@/lib/permissions'
import { listOffenders } from '@/lib/data'
import { formatDate, offenderName } from '@/lib/format'
import type { SearchParams } from '@/lib/view'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { EmptyState, PageHeader, Panel } from '@/components/ahrms/page'
import { Reveal } from '@/components/ahrms/incident/reveal'
import { OffenderForm } from '@/components/ahrms/offender-form'

export const metadata: Metadata = { title: 'Offender registry' }

const SEX: Record<string, string> = { M: 'Male', F: 'Female', O: 'Other' }

export default async function OffendersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const staff = await requireStaff('viewOffenders')
  const raw = (await searchParams).q
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? ''
  const rows = await listOffenders(q)
  const mayAdd = can(staff.role, 'manageOffenders')
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date())

  return (
    <>
      <PageHeader
        eyebrow="Registry"
        title="Offender registry"
        description="People recorded against cases. Each record shows how many incidents name them and the most recent one."
      />

      {mayAdd ? (
        <Reveal label="Add a person to the registry" className="bg-card">
          <OffenderForm today={today} />
        </Reveal>
      ) : null}

      <form method="get" action="/offenders" role="search" aria-label="Search the registry" className="flex items-end gap-2">
        <div className="flex flex-1 flex-col gap-1.5 md:max-w-md">
          <Label htmlFor="oq">Search by name, alias or address</Label>
          <div className="relative">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="oq" name="q" type="search" defaultValue={q} className="h-10 bg-card pl-9" />
          </div>
        </div>
        <Button type="submit" size="lg" variant="outline" className="h-10">
          Search
        </Button>
        {q ? (
          <Link href="/offenders" className={buttonVariants({ variant: 'ghost', size: 'lg', className: 'h-10' })}>
            Clear
          </Link>
        ) : null}
      </form>

      <Panel title={`${rows.length} ${rows.length === 1 ? 'person' : 'people'}${q ? ` matching “${q}”` : ''}`}>
        {rows.length ? (
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {rows.map((o) => (
              <li key={o.offenderId} data-offender-id={o.offenderId} className="flex flex-col gap-2 rounded-xl border border-border bg-background p-4">
                <div className="flex flex-col gap-0.5">
                  <p className="font-semibold text-foreground">
                    {offenderName(o)}
                    {o.alias ? <span className="font-normal text-muted-foreground"> “{o.alias}”</span> : null}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {[o.sex ? SEX[o.sex] ?? o.sex : null, o.birthDate ? `Born ${formatDate(o.birthDate)}` : null].filter(Boolean).join(' · ') ||
                      'No personal details recorded'}
                  </p>
                  {o.address ? <p className="text-sm text-muted-foreground">{o.address}</p> : null}
                </div>
                <p className="mt-auto text-xs text-foreground">
                  <span className="font-semibold">{o.incidentCount}</span> {o.incidentCount === 1 ? 'incident' : 'incidents'}
                  {o.lastIncident ? <span className="text-muted-foreground"> · latest {formatDate(o.lastIncident)}</span> : null}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState compact title={q ? 'Nobody matches' : 'The registry is empty'} description={q ? 'Check the spelling or try an alias.' : undefined} />
        )}
      </Panel>
    </>
  )
}

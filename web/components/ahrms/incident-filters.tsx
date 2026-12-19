import Link from 'next/link'
import { Search } from 'lucide-react'
import { INCIDENT_STATUSES } from '@/lib/permissions'
import { STATUS_LABEL } from '@/lib/format'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ahrms/native-select'

type Query = { q: string; status: string; type: string; sort: string }

/** Plain GET form: works without JavaScript and keeps every filter in the URL. */
export function IncidentFilters({
  query,
  types,
}: {
  query: Query
  types: { offenseTypeId: number; name: string }[]
}) {
  const active = Boolean(query.q || query.status || query.type || query.sort)
  return (
    <form
      method="get"
      action="/incidents"
      role="search"
      aria-label="Filter incidents"
      className="grid gap-3 rounded-2xl border border-border bg-card p-4 md:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto]"
    >
      <div className="flex flex-col gap-1.5 md:col-span-2 xl:col-span-1">
        <Label htmlFor="q">Search</Label>
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="q"
            name="q"
            type="search"
            defaultValue={query.q}
            placeholder="Case number, place or narrative"
            className="h-10 bg-background pl-9"
          />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="status">Status</Label>
        <NativeSelect id="status" name="status" defaultValue={query.status}>
          <option value="">Any status</option>
          {INCIDENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="type">Offense type</Label>
        <NativeSelect id="type" name="type" defaultValue={query.type}>
          <option value="">Any offense</option>
          {types.map((t) => (
            <option key={t.offenseTypeId} value={t.offenseTypeId}>
              {t.name}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="sort">Sort by</Label>
        <NativeSelect id="sort" name="sort" defaultValue={query.sort}>
          <option value="">Newest incident</option>
          <option value="oldest">Oldest incident</option>
          <option value="updated">Recently updated</option>
          <option value="severity">Most severe</option>
        </NativeSelect>
      </div>
      <div className="flex items-end gap-2">
        <Button type="submit" size="lg" className="h-10 flex-1 px-4 xl:flex-none">
          Apply
        </Button>
        {active ? (
          <Link href="/incidents" className={buttonVariants({ variant: 'ghost', size: 'lg', className: 'h-10' })}>
            Clear
          </Link>
        ) : null}
      </div>
    </form>
  )
}

import Link from 'next/link'
import { ChevronLeft, ChevronRight, PawPrint } from 'lucide-react'
import { cn } from '@/lib/utils'
import { buttonVariants } from '@/components/ui/button'

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string
  title: string
  description?: React.ReactNode
  actions?: React.ReactNode
}) {
  return (
    <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="flex flex-col gap-1.5">
        {eyebrow ? (
          <p className="text-xs font-semibold tracking-wider text-accent uppercase">{eyebrow}</p>
        ) : null}
        <h1 className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl">{title}</h1>
        {description ? <p className="max-w-2xl text-pretty leading-relaxed text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  )
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
  id,
}: {
  title?: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
  id?: string
}) {
  const headingId = id ? `${id}-title` : undefined
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn('flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 md:p-6', className)}
    >
      {title ? (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 id={headingId} className="text-lg font-semibold text-foreground">
              {title}
            </h2>
            {description ? <p className="text-sm leading-relaxed text-muted-foreground">{description}</p> : null}
          </div>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  )
}

export function EmptyState({
  title,
  description,
  action,
  compact,
}: {
  title: string
  description?: string
  action?: React.ReactNode
  compact?: boolean
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-muted/40 text-center',
        compact ? 'px-4 py-6' : 'px-6 py-12',
      )}
    >
      <span className="flex size-10 items-center justify-center rounded-full bg-secondary text-primary" aria-hidden>
        <PawPrint className="size-5" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="font-semibold text-foreground">{title}</p>
        {description ? <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p> : null}
      </div>
      {action}
    </div>
  )
}

export function Pagination({
  page,
  pageCount,
  total,
  hrefFor,
  noun = 'records',
}: {
  page: number
  pageCount: number
  total: number
  hrefFor: (page: number) => string
  noun?: string
}) {
  if (total === 0) return null
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground">
        Page <span className="font-semibold text-foreground">{page}</span> of {pageCount} · {total} {noun}
      </p>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Link href={hrefFor(page - 1)} className={buttonVariants({ variant: 'outline', size: 'lg' })} rel="prev">
            <ChevronLeft aria-hidden />
            Previous
          </Link>
        ) : (
          <span aria-disabled className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'pointer-events-none opacity-50')}>
            <ChevronLeft aria-hidden />
            Previous
          </span>
        )}
        {page < pageCount ? (
          <Link href={hrefFor(page + 1)} className={buttonVariants({ variant: 'outline', size: 'lg' })} rel="next">
            Next
            <ChevronRight aria-hidden />
          </Link>
        ) : (
          <span aria-disabled className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'pointer-events-none opacity-50')}>
            Next
            <ChevronRight aria-hidden />
          </span>
        )}
      </div>
    </nav>
  )
}

export function StatCard({
  label,
  value,
  hint,
  href,
  tone = 'default',
}: {
  label: string
  value: number | string
  hint?: string
  href?: string
  tone?: 'default' | 'alert' | 'brand'
}) {
  const body = (
    <>
      <span className={cn('text-sm font-medium', tone === 'brand' ? 'text-primary-foreground/80' : 'text-muted-foreground')}>
        {label}
      </span>
      <span className="font-serif text-4xl font-semibold tracking-tight">{value}</span>
      {hint ? (
        <span className={cn('text-xs', tone === 'brand' ? 'text-primary-foreground/75' : 'text-muted-foreground')}>{hint}</span>
      ) : null}
    </>
  )
  const className = cn(
    'flex flex-col gap-1 rounded-2xl border p-5 transition-colors',
    tone === 'brand' && 'border-primary bg-primary text-primary-foreground',
    tone === 'alert' && 'border-accent/50 bg-secondary text-foreground',
    tone === 'default' && 'border-border bg-card text-foreground',
    href && (tone === 'brand' ? 'hover:bg-primary/90' : 'hover:border-accent'),
  )
  return href ? (
    <Link href={href} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  )
}

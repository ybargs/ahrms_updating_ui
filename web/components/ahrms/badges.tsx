import {
  CircleCheck,
  CircleDashed,
  CircleSlash,
  Archive,
  Search,
  ShieldCheck,
  BadgeCheck,
  HeartHandshake,
  Scale,
  Hourglass,
  Eye,
  Check,
  X,
  PencilLine,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { ROLE_LABEL, STATUS_LABEL } from '@/lib/format'

const STATUS_STYLE: Record<string, { icon: LucideIcon; className: string }> = {
  REPORTED: { icon: CircleDashed, className: 'bg-secondary text-secondary-foreground border-secondary' },
  UNDER_INVESTIGATION: { icon: Search, className: 'bg-accent/12 text-[color-mix(in_oklch,var(--accent),var(--foreground)_35%)] border-accent/40' },
  VERIFIED: { icon: CircleCheck, className: 'bg-primary text-primary-foreground border-primary' },
  DISMISSED: { icon: CircleSlash, className: 'bg-muted text-muted-foreground border-border' },
  CLOSED: { icon: Archive, className: 'bg-card text-foreground border-foreground/25' },
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const style = STATUS_STYLE[status] ?? STATUS_STYLE.REPORTED
  const Icon = style.icon
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold whitespace-nowrap',
        style.className,
        className,
      )}
    >
      <Icon aria-hidden className="size-3.5" />
      {STATUS_LABEL[status] ?? status}
    </span>
  )
}

const DISPUTE_STYLE: Record<string, { icon: LucideIcon; className: string }> = {
  Submitted: { icon: Hourglass, className: 'bg-secondary text-secondary-foreground border-secondary' },
  'Under Review': { icon: Eye, className: 'bg-accent/12 text-[color-mix(in_oklch,var(--accent),var(--foreground)_35%)] border-accent/40' },
  Upheld: { icon: Check, className: 'bg-primary text-primary-foreground border-primary' },
  Rejected: { icon: X, className: 'bg-muted text-muted-foreground border-border' },
  Amended: { icon: PencilLine, className: 'bg-card text-foreground border-foreground/25' },
}

export function DisputeBadge({ status }: { status: string }) {
  const style = DISPUTE_STYLE[status] ?? DISPUTE_STYLE.Submitted
  const Icon = style.icon
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold whitespace-nowrap',
        style.className,
      )}
    >
      <Icon aria-hidden className="size-3.5" />
      {status}
    </span>
  )
}

export const ROLE_ICON: Record<string, LucideIcon> = {
  ADMIN: ShieldCheck,
  POLICE_OFFICER: BadgeCheck,
  SHELTER_STAFF: HeartHandshake,
  REVIEWER: Scale,
}

export function RoleBadge({ role, className }: { role: string; className?: string }) {
  const Icon = ROLE_ICON[role] ?? ShieldCheck
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center gap-1.5 rounded-md border border-border bg-card px-2 text-xs font-medium text-foreground whitespace-nowrap',
        className,
      )}
    >
      <Icon aria-hidden className="size-3.5 text-accent" />
      {ROLE_LABEL[role] ?? role}
    </span>
  )
}

export function SeverityMeter({ level, showLabel = false }: { level: number; showLabel?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5" title={`Severity ${level} of 5`}>
      <span className="flex gap-0.5" aria-hidden>
        {[1, 2, 3, 4, 5].map((i) => (
          <span
            key={i}
            className={cn('h-2.5 w-1.5 rounded-full', i <= level ? (level >= 4 ? 'bg-primary' : 'bg-accent') : 'bg-border')}
          />
        ))}
      </span>
      <span className={showLabel ? 'text-xs text-muted-foreground' : 'sr-only'}>Severity {level} of 5</span>
    </span>
  )
}

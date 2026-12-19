import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Native disclosure for secondary forms: keyboard-accessible with no script. */
export function Reveal({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <details className={cn('group rounded-xl border border-dashed border-border bg-background/60', className)}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        {label}
        <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-border px-4 py-4">{children}</div>
    </details>
  )
}

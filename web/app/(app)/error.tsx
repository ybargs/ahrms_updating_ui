'use client'

import { TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-card px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-primary" aria-hidden>
        <TriangleAlert className="size-6" />
      </span>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">We couldn&apos;t load this page</h1>
        <p className="max-w-md leading-relaxed text-muted-foreground">
          The records service did not respond. Your work has not been lost. Try again, and if it keeps happening, contact
          your administrator.
        </p>
      </div>
      <Button size="lg" onClick={reset}>
        Try again
      </Button>
    </div>
  )
}

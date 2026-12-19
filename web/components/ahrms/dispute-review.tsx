'use client'

import { useId, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { resolveDispute, startDisputeReview } from '@/app/actions/disputes'
import { DISPUTE_DECISIONS } from '@/lib/permissions'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { CountedTextarea } from '@/components/ahrms/counted-textarea'
import { FieldHint, FormError } from '@/components/ahrms/form-feedback'
import { useAction } from '@/components/ahrms/use-action'

const DECISION_HINT: Record<string, string> = {
  Upheld: 'The dispute is correct; the record should change.',
  Amended: 'The record stands with corrections.',
  Rejected: 'The record stands as written.',
}

/** Review controls for one open dispute. Only rendered for roles with reviewDispute; the actions re-check. */
export function DisputeReview({ disputeId, status }: { disputeId: number; status: string }) {
  const [decision, setDecision] = useState('')
  const [resolution, setResolution] = useState('')
  const start = useAction()
  const decide = useAction()
  const id = useId()

  return (
    <div className="flex flex-col gap-4">
      {status === 'Submitted' ? (
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" size="lg" className="h-10" disabled={start.pending} onClick={() => start.run(() => startDisputeReview(disputeId))}>
            {start.pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
            Start review
          </Button>
          <span className="text-xs text-muted-foreground">Marks it as under review by you, or decide it straight away below.</span>
        </div>
      ) : null}
      <FormError message={start.error} />
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!decision) return decide.setError('Choose a decision.')
          if (resolution.trim().length < 20) return decide.setError('Write a resolution of at least 20 characters.')
          decide.run(() => resolveDispute(disputeId, decision, resolution))
        }}
        className="flex flex-col gap-3"
      >
        <FormError message={decide.error} />
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium text-foreground">Decision</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {DISPUTE_DECISIONS.map((d) => (
              <label
                key={d}
                className="flex cursor-pointer items-start gap-2 rounded-xl border border-border bg-background p-3 has-checked:border-primary has-checked:bg-secondary has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
              >
                <input type="radio" name={`decision-${disputeId}`} value={d} checked={decision === d} onChange={() => setDecision(d)} className="mt-1 size-4 accent-primary" />
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold">{d}</span>
                  <span className="text-xs text-muted-foreground">{DECISION_HINT[d]}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-col gap-2">
          <Label htmlFor={id}>Resolution</Label>
          <CountedTextarea id={id} value={resolution} onChange={(e) => setResolution(e.target.value)} required minLength={20} maxLength={2000} rows={3} className="bg-background" />
          <FieldHint>Explain the decision for the case record. At least 20 characters.</FieldHint>
        </div>
        <Button type="submit" size="lg" className="h-10 self-start" disabled={decide.pending}>
          {decide.pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
          Record decision
        </Button>
      </form>
    </div>
  )
}

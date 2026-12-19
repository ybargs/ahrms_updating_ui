'use client'

import { useId, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { updateIncidentStatus } from '@/app/actions/incidents'
import { statusNoteRequired } from '@/lib/view'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { CountedTextarea } from '@/components/ahrms/counted-textarea'
import { FieldHint, FormError } from '@/components/ahrms/form-feedback'
import { useAction } from '@/components/ahrms/use-action'

export type StatusOption = { value: string; label: string; hint: string }

export function StatusControl({ incidentId, current, options }: { incidentId: number; current: string; options: StatusOption[] }) {
  const [to, setTo] = useState('')
  const [note, setNote] = useState('')
  const { pending, error, setError, run } = useAction()
  const noteId = useId()
  const needsNote = to ? statusNoteRequired(current, to) : false

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!to) return setError('Choose the next stage for this case.')
    if (needsNote && note.trim().length < 10) return setError('Add a short reason (at least 10 characters) for this change.')
    run(() => updateIncidentStatus(incidentId, to, note), () => {
      setTo('')
      setNote('')
    })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <FormError message={error} />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium text-foreground">Move this case to</legend>
        {options.map((o) => (
          <label
            key={o.value}
            className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background p-3 has-checked:border-primary has-checked:bg-secondary has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input
              type="radio"
              name="to"
              value={o.value}
              checked={to === o.value}
              onChange={() => setTo(o.value)}
              className="mt-1 size-4 accent-primary"
            />
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-foreground">{o.label}</span>
              <span className="text-xs leading-relaxed text-muted-foreground">{o.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="flex flex-col gap-2">
        <Label htmlFor={noteId}>Note {needsNote ? '(required)' : '(optional)'}</Label>
        <CountedTextarea
          id={noteId}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={500}
          rows={3}
          required={needsNote}
          className="bg-background"
          aria-describedby={`${noteId}-hint`}
        />
        <FieldHint id={`${noteId}-hint`}>Saved to the case timeline. A reason is required to dismiss a case or reopen a closed one.</FieldHint>
      </div>
      <Button type="submit" size="lg" className="h-10" disabled={pending}>
        {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
        Change status
      </Button>
    </form>
  )
}

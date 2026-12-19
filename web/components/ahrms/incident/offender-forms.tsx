'use client'

import { useId, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { linkOffender, updateOffenderOutcome } from '@/app/actions/incidents'
import { fileDispute } from '@/app/actions/disputes'
import { OFFENDER_ROLES } from '@/lib/permissions'
import { OFFENDER_ROLE_LABEL } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CountedTextarea } from '@/components/ahrms/counted-textarea'
import { NativeSelect } from '@/components/ahrms/native-select'
import { FieldHint, FormError } from '@/components/ahrms/form-feedback'
import { useAction } from '@/components/ahrms/use-action'

export function LinkOffenderForm({ incidentId, people }: { incidentId: number; people: { offenderId: number; label: string }[] }) {
  const { pending, error, run } = useAction()
  const id = useId()
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const form = e.currentTarget
        const fd = new FormData(form)
        run(
          () =>
            linkOffender(incidentId, {
              offenderId: Number(fd.get('offenderId')),
              role: String(fd.get('role') ?? ''),
              outcome: String(fd.get('outcome') ?? ''),
            }),
          () => form.reset(),
        )
      }}
      className="flex flex-col gap-4"
    >
      <FormError message={error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-person`}>Person from the registry</Label>
          <NativeSelect id={`${id}-person`} name="offenderId" required defaultValue="">
            <option value="" disabled>
              Choose a person
            </option>
            {people.map((p) => (
              <option key={p.offenderId} value={p.offenderId}>
                {p.label}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-role`}>Role in this case</Label>
          <NativeSelect id={`${id}-role`} name="role" required defaultValue="">
            <option value="" disabled>
              Choose a role
            </option>
            {OFFENDER_ROLES.map((r) => (
              <option key={r} value={r}>
                {OFFENDER_ROLE_LABEL[r]}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-outcome`}>Outcome so far (optional)</Label>
        <Input id={`${id}-outcome`} name="outcome" maxLength={100} className="h-10 bg-card" />
        <FieldHint>Not in the registry yet? Add them on the Offender registry page first.</FieldHint>
      </div>
      <Button type="submit" size="lg" className="h-10 self-start" disabled={pending}>
        {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
        Link person
      </Button>
    </form>
  )
}

export function OffenderOutcomeForm({ linkId, current, personName }: { linkId: number; current: string | null; personName: string }) {
  const [outcome, setOutcome] = useState(current ?? '')
  const { pending, error, run } = useAction()
  const id = useId()
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        run(() => updateOffenderOutcome(linkId, outcome))
      }}
      className="flex flex-col gap-2"
    >
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        Outcome for {personName}
      </Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input id={id} value={outcome} onChange={(e) => setOutcome(e.target.value)} minLength={3} maxLength={100} required className="h-10 flex-1 bg-card" />
        <Button type="submit" variant="outline" size="lg" className="h-10" disabled={pending || outcome.trim() === (current ?? '')}>
          {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
          Update outcome
        </Button>
      </div>
      <FormError message={error} />
    </form>
  )
}

export function FileDisputeForm({ linkId, personName }: { linkId: number; personName: string }) {
  const [reason, setReason] = useState('')
  const { pending, error, setError, run } = useAction()
  const id = useId()
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (reason.trim().length < 20) return setError('Explain the dispute in at least 20 characters.')
        run(() => fileDispute(linkId, reason), () => setReason(''))
      }}
      className="flex flex-col gap-3"
    >
      <FormError message={error} />
      <div className="flex flex-col gap-2">
        <Label htmlFor={id}>Why is {personName}&apos;s record disputed?</Label>
        <CountedTextarea id={id} value={reason} onChange={(e) => setReason(e.target.value)} required minLength={20} maxLength={2000} rows={3} className="bg-card" />
        <FieldHint>A reviewer decides whether to uphold, amend or reject it. At least 20 characters.</FieldHint>
      </div>
      <Button type="submit" variant="outline" size="lg" className="h-10 self-start" disabled={pending}>
        {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
        Submit dispute
      </Button>
    </form>
  )
}

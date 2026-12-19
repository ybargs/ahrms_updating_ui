'use client'

import { useId } from 'react'
import { Loader2 } from 'lucide-react'
import { addEvidence } from '@/app/actions/incidents'
import { MEDIA_TYPES } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ahrms/native-select'
import { FieldHint, FormError } from '@/components/ahrms/form-feedback'
import { useAction } from '@/components/ahrms/use-action'

export function AddEvidenceForm({ incidentId }: { incidentId: number }) {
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
            addEvidence(incidentId, {
              sourceLink: String(fd.get('sourceLink') ?? ''),
              mediaType: String(fd.get('mediaType') ?? ''),
              caption: String(fd.get('caption') ?? ''),
            }),
          () => form.reset(),
        )
      }}
      className="flex flex-col gap-4"
    >
      <FormError message={error} />
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-link`}>Storage path or link</Label>
        <Input
          id={`${id}-link`}
          name="sourceLink"
          required
          minLength={3}
          maxLength={500}
          placeholder="evidence/2026/INC-2026-0001/photo-01.jpg"
          aria-describedby={`${id}-link-hint`}
          className="h-10 bg-card"
        />
        <FieldHint id={`${id}-link-hint`}>Files are kept in your agency&apos;s evidence store. Record where this one lives.</FieldHint>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-type`}>Media type</Label>
          <NativeSelect id={`${id}-type`} name="mediaType" required defaultValue="">
            <option value="" disabled>
              Choose a type
            </option>
            {MEDIA_TYPES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-caption`}>Caption</Label>
          <Input id={`${id}-caption`} name="caption" maxLength={255} className="h-10 bg-card" />
        </div>
      </div>
      <Button type="submit" size="lg" className="h-10 self-start" disabled={pending}>
        {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
        Save evidence
      </Button>
    </form>
  )
}

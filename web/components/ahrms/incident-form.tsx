'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { Loader2 } from 'lucide-react'
import { createIncident, type CreateIncidentState } from '@/app/actions/incidents'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CountedTextarea } from '@/components/ahrms/counted-textarea'
import { NativeSelect } from '@/components/ahrms/native-select'
import { FieldError, FieldHint, FormError } from '@/components/ahrms/form-feedback'
import { useUnsavedChangesWarning } from '@/components/ahrms/use-unsaved-changes'

type OffenseType = { offenseTypeId: number; name: string; severityLevel: number; description: string | null }

function invalid(state: CreateIncidentState, field: string) {
  return state?.fieldErrors?.[field]
    ? { 'aria-invalid': true as const, 'aria-describedby': `${field}-error` }
    : {}
}

export function IncidentForm({ types, today, canRecordAnimals }: { types: OffenseType[]; today: string; canRecordAnimals: boolean }) {
  const [state, formAction, pending] = useActionState(createIncident, undefined)
  const err = (f: string) => state?.fieldErrors?.[f]
  const formRef = useUnsavedChangesWarning<HTMLFormElement>()

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-6" noValidate={false}>
      <FormError message={state?.error ?? (state?.fieldErrors ? 'Check the highlighted fields and try again.' : null)} />

      <fieldset className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 md:p-6">
        <legend className="px-1 text-lg font-semibold text-foreground">What happened</legend>

        <div className="flex flex-col gap-2">
          <Label htmlFor="offenseTypeId">Offense type</Label>
          <NativeSelect id="offenseTypeId" name="offenseTypeId" required defaultValue="" {...invalid(state, 'offenseTypeId')}>
            <option value="" disabled>
              Choose the closest match
            </option>
            {types.map((t) => (
              <option key={t.offenseTypeId} value={t.offenseTypeId}>
                {t.name} (severity {t.severityLevel} of 5)
              </option>
            ))}
          </NativeSelect>
          <FieldError id="offenseTypeId-error" message={err('offenseTypeId')} />
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="incidentDate">Date of incident</Label>
            <Input id="incidentDate" name="incidentDate" type="date" required max={today} className="h-10 bg-background" {...invalid(state, 'incidentDate')} />
            <FieldError id="incidentDate-error" message={err('incidentDate')} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="location">Location</Label>
            <Input
              id="location"
              name="location"
              required
              minLength={5}
              maxLength={100}
              placeholder="Barangay, street or landmark, city"
              className="h-10 bg-background"
              {...invalid(state, 'location')}
            />
            <FieldError id="location-error" message={err('location')} />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="description">Narrative</Label>
          <CountedTextarea
            id="description"
            name="description"
            required
            minLength={20}
            maxLength={5000}
            rows={6}
            aria-describedby={err('description') ? 'description-error' : 'description-hint'}
            aria-invalid={err('description') ? true : undefined}
            className="bg-background"
          />
          <FieldHint id="description-hint">Describe what was seen or reported, by whom, and the animal&apos;s condition. At least 20 characters.</FieldHint>
          <FieldError id="description-error" message={err('description')} />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 md:p-6">
        <legend className="px-1 text-lg font-semibold text-foreground">Animal involved (optional)</legend>
        <FieldHint>
          {canRecordAnimals
            ? 'Add the first animal now. You can add more animals and record outcomes from the case page.'
            : 'Add the first animal now. Shelter staff record outcomes from the case page.'}
        </FieldHint>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="species">Species</Label>
            <Input id="species" name="species" maxLength={50} placeholder="Dog, cat, carabao…" className="h-10 bg-background" {...invalid(state, 'species')} />
            <FieldError id="species-error" message={err('species')} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="animalName">Name, if known</Label>
            <Input id="animalName" name="animalName" maxLength={100} className="h-10 bg-background" />
          </div>
        </div>
      </fieldset>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link href="/incidents" className={buttonVariants({ variant: 'outline', size: 'lg', className: 'h-11 px-5' })}>
          Cancel
        </Link>
        <Button type="submit" size="lg" className="h-11 px-5 text-base" disabled={pending}>
          {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
          {pending ? 'Filing report…' : 'File report'}
        </Button>
      </div>
    </form>
  )
}

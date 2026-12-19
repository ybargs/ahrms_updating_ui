'use client'

import { useId, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { addAnimal, updateAnimalOutcome } from '@/app/actions/incidents'
import { ANIMAL_OUTCOMES } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ahrms/native-select'
import { FormError } from '@/components/ahrms/form-feedback'
import { useAction } from '@/components/ahrms/use-action'

function OutcomeOptions() {
  return (
    <>
      {ANIMAL_OUTCOMES.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </>
  )
}

export function AnimalOutcomeForm({ animalId, current, animalLabel }: { animalId: number; current: string | null; animalLabel: string }) {
  const [outcome, setOutcome] = useState(current ?? '')
  const { pending, error, run } = useAction()
  const id = useId()
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        run(() => updateAnimalOutcome(animalId, outcome))
      }}
      className="flex flex-col gap-2"
    >
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        Outcome for {animalLabel}
      </Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <NativeSelect id={id} value={outcome} onChange={(e) => setOutcome(e.target.value)} required className="flex-1">
          <option value="" disabled>
            Choose an outcome
          </option>
          <OutcomeOptions />
        </NativeSelect>
        <Button type="submit" variant="outline" size="lg" className="h-10" disabled={pending || !outcome || outcome === current}>
          {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
          Record outcome
        </Button>
      </div>
      <FormError message={error} />
    </form>
  )
}

export function AddAnimalForm({ incidentId }: { incidentId: number }) {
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
            addAnimal(incidentId, {
              species: String(fd.get('species') ?? ''),
              name: String(fd.get('name') ?? ''),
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
          <Label htmlFor={`${id}-species`}>Species</Label>
          <Input id={`${id}-species`} name="species" required minLength={2} maxLength={50} className="h-10 bg-card" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-name`}>Name, if known</Label>
          <Input id={`${id}-name`} name="name" maxLength={100} className="h-10 bg-card" />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-outcome`}>Current condition or outcome</Label>
        <NativeSelect id={`${id}-outcome`} name="outcome" defaultValue="">
          <option value="">Not yet known</option>
          <OutcomeOptions />
        </NativeSelect>
      </div>
      <Button type="submit" size="lg" className="h-10 self-start" disabled={pending}>
        {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
        Add animal
      </Button>
    </form>
  )
}

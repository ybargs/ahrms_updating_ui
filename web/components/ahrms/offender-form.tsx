'use client'

import { useId } from 'react'
import { Loader2 } from 'lucide-react'
import { createOffender } from '@/app/actions/users'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ahrms/native-select'
import { FormError } from '@/components/ahrms/form-feedback'
import { useAction } from '@/components/ahrms/use-action'

export function OffenderForm({ today }: { today: string }) {
  const { pending, error, run } = useAction()
  const id = useId()
  const field = (name: string) => `${id}-${name}`
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const form = e.currentTarget
        const fd = new FormData(form)
        const v = (k: string) => String(fd.get(k) ?? '')
        run(
          () =>
            createOffender({
              firstName: v('firstName'),
              middleName: v('middleName'),
              lastName: v('lastName'),
              alias: v('alias'),
              sex: v('sex'),
              birthDate: v('birthDate'),
              address: v('address'),
            }),
          () => form.reset(),
        )
      }}
      className="flex flex-col gap-4"
    >
      <FormError message={error} />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor={field('first')}>First name</Label>
          <Input id={field('first')} name="firstName" required maxLength={50} className="h-10 bg-card" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={field('middle')}>Middle name</Label>
          <Input id={field('middle')} name="middleName" maxLength={50} className="h-10 bg-card" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={field('last')}>Last name</Label>
          <Input id={field('last')} name="lastName" required maxLength={50} className="h-10 bg-card" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor={field('alias')}>Alias</Label>
          <Input id={field('alias')} name="alias" maxLength={50} className="h-10 bg-card" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={field('sex')}>Sex</Label>
          <NativeSelect id={field('sex')} name="sex" defaultValue="">
            <option value="">Not recorded</option>
            <option value="M">Male</option>
            <option value="F">Female</option>
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={field('birth')}>Birth date</Label>
          <Input id={field('birth')} name="birthDate" type="date" max={today} className="h-10 bg-card" />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={field('address')}>Address</Label>
        <Input id={field('address')} name="address" maxLength={250} className="h-10 bg-card" />
      </div>
      <Button type="submit" size="lg" className="h-10 self-start" disabled={pending}>
        {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
        Add to registry
      </Button>
    </form>
  )
}

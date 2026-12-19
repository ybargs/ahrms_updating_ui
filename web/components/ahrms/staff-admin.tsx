'use client'

import { useId, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { createStaff, resetStaffPassword, updateStaff } from '@/app/actions/users'
import { ROLES } from '@/lib/permissions'
import { ROLE_LABEL } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { NativeSelect } from '@/components/ahrms/native-select'
import { FieldHint, FormError } from '@/components/ahrms/form-feedback'
import { useAction } from '@/components/ahrms/use-action'

function RoleOptions() {
  return (
    <>
      {ROLES.map((r) => (
        <option key={r} value={r}>
          {ROLE_LABEL[r]}
        </option>
      ))}
    </>
  )
}

export function CreateStaffForm() {
  const { pending, error, run } = useAction()
  const id = useId()
  const f = (n: string) => `${id}-${n}`
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const form = e.currentTarget
        const fd = new FormData(form)
        const v = (k: string) => String(fd.get(k) ?? '')
        run(
          () =>
            createStaff({
              fullName: v('fullName'),
              email: v('email'),
              role: v('role'),
              organizationName: v('organizationName'),
              temporaryPassword: v('temporaryPassword'),
            }),
          () => form.reset(),
        )
      }}
      className="flex flex-col gap-4"
    >
      <FormError message={error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor={f('name')}>Full name</Label>
          <Input id={f('name')} name="fullName" required minLength={3} maxLength={100} className="h-10 bg-card" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={f('email')}>Work email</Label>
          <Input id={f('email')} name="email" type="email" required maxLength={100} autoComplete="off" className="h-10 bg-card" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={f('role')}>Role</Label>
          <NativeSelect id={f('role')} name="role" required defaultValue="">
            <option value="" disabled>
              Choose a role
            </option>
            <RoleOptions />
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={f('org')}>Organization</Label>
          <Input id={f('org')} name="organizationName" maxLength={100} className="h-10 bg-card" />
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:max-w-sm">
        <Label htmlFor={f('pw')}>Temporary password</Label>
        <Input id={f('pw')} name="temporaryPassword" type="text" required minLength={10} autoComplete="new-password" className="h-10 bg-card font-mono" />
        <FieldHint>At least 10 characters. Share it privately; they should change it after signing in.</FieldHint>
      </div>
      <Button type="submit" size="lg" className="h-10 self-start" disabled={pending}>
        {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
        Create account
      </Button>
    </form>
  )
}

export function EditStaffForm({
  userId,
  role,
  organizationName,
  isActive,
  isSelf,
}: {
  userId: number
  role: string
  organizationName: string | null
  isActive: boolean
  isSelf: boolean
}) {
  const [r, setRole] = useState(role)
  const [org, setOrg] = useState(organizationName ?? '')
  const [active, setActive] = useState(isActive)
  const { pending, error, run } = useAction()
  const id = useId()
  const dirty = r !== role || org !== (organizationName ?? '') || active !== isActive
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        run(() => updateStaff(userId, { role: r, organizationName: org, isActive: active }))
      }}
      className="flex flex-col gap-3"
    >
      <FormError message={error} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-role`}>Role</Label>
          <NativeSelect id={`${id}-role`} value={r} onChange={(e) => setRole(e.target.value)} disabled={isSelf}>
            <RoleOptions />
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-org`}>Organization</Label>
          <Input id={`${id}-org`} value={org} onChange={(e) => setOrg(e.target.value)} maxLength={100} className="h-10 bg-card" />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Switch id={`${id}-active`} checked={active} onCheckedChange={setActive} disabled={isSelf} aria-describedby={isSelf ? `${id}-self` : undefined} />
          <Label htmlFor={`${id}-active`}>{active ? 'Active' : 'Deactivated'}</Label>
        </div>
        <Button type="submit" variant="outline" size="lg" className="h-10" disabled={pending || !dirty}>
          {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
          Save changes
        </Button>
      </div>
      {isSelf ? (
        <FieldHint id={`${id}-self`}>You can&apos;t change your own role or deactivate yourself.</FieldHint>
      ) : (
        <FieldHint>Deactivating signs the person out everywhere and blocks new sign-ins.</FieldHint>
      )}
    </form>
  )
}

export function ResetPasswordForm({ userId, fullName }: { userId: number; fullName: string }) {
  const [pw, setPw] = useState('')
  const { pending, error, setError, run } = useAction()
  const id = useId()
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (pw.length < 10) return setError('The temporary password needs at least 10 characters.')
        run(() => resetStaffPassword(userId, pw), () => setPw(''))
      }}
      className="flex flex-col gap-3"
    >
      <FormError message={error} />
      <div className="flex flex-col gap-2">
        <Label htmlFor={id}>New temporary password for {fullName}</Label>
        <Input id={id} value={pw} onChange={(e) => setPw(e.target.value)} minLength={10} required autoComplete="new-password" className="h-10 bg-card font-mono" />
        <FieldHint>Their other sessions are signed out.</FieldHint>
      </div>
      <Button type="submit" variant="outline" size="lg" className="h-10 self-start" disabled={pending}>
        {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
        Set temporary password
      </Button>
    </form>
  )
}

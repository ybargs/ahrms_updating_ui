'use client'

import { useId, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { authClient } from '@/lib/auth-client'
import { recordPasswordChanged, updateOwnName } from '@/app/actions/users'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { FieldHint, FormError } from '@/components/ahrms/form-feedback'
import { PasswordInput } from '@/components/ahrms/password-input'
import { useAction } from '@/components/ahrms/use-action'

export function NameForm({ fullName }: { fullName: string }) {
  const [name, setName] = useState(fullName)
  const { pending, error, run } = useAction()
  const id = useId()
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        run(() => updateOwnName(name))
      }}
      className="flex flex-col gap-3"
    >
      <FormError message={error} />
      <div className="flex flex-col gap-2">
        <Label htmlFor={id}>Full name</Label>
        <Input id={id} value={name} onChange={(e) => setName(e.target.value)} required minLength={3} maxLength={100} autoComplete="name" className="h-10 bg-background" />
        <FieldHint>Shown on reports, evidence and the audit log.</FieldHint>
      </div>
      <Button type="submit" size="lg" className="h-10 self-start" disabled={pending || name.trim() === fullName}>
        {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
        Save name
      </Button>
    </form>
  )
}

export function PasswordForm() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const id = useId()

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const fd = new FormData(form)
    const current = String(fd.get('current') ?? '')
    const next = String(fd.get('next') ?? '')
    const confirm = String(fd.get('confirm') ?? '')
    setError(null)
    if (next.length < 10) return setError('Your new password needs at least 10 characters.')
    if (next !== confirm) return setError('The new passwords don’t match.')
    if (next === current) return setError('Choose a password different from your current one.')
    setPending(true)
    const { error } = await authClient.changePassword({ currentPassword: current, newPassword: next, revokeOtherSessions: true })
    setPending(false)
    if (error) {
      setError(error.status === 400 || error.status === 401 ? 'Your current password is not correct.' : 'We couldn’t change your password. Try again.')
      return
    }
    await recordPasswordChanged()
    form.reset()
    toast.success('Password changed. Your other sessions were signed out.')
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <FormError message={error} />
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-current`}>Current password</Label>
        <PasswordInput id={`${id}-current`} name="current" required autoComplete="current-password" className="h-10 bg-background" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-next`}>New password</Label>
          <PasswordInput id={`${id}-next`} name="next" required minLength={10} autoComplete="new-password" className="h-10 bg-background" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-confirm`}>Confirm new password</Label>
          <PasswordInput id={`${id}-confirm`} name="confirm" required minLength={10} autoComplete="new-password" className="h-10 bg-background" />
        </div>
      </div>
      <FieldHint>At least 10 characters. Changing it signs you out on other devices.</FieldHint>
      <Button type="submit" size="lg" className="h-10 self-start" disabled={pending}>
        {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
        Change password
      </Button>
    </form>
  )
}

'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Loader2, MailCheck } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { FormError } from '@/components/ahrms/form-feedback'
import { PasswordInput } from '@/components/ahrms/password-input'

export function SignInForm() {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setPending(true)
    setError(null)
    const { error } = await authClient.signIn.email({
      email: String(form.get('email')),
      password: String(form.get('password')),
    })
    if (error) {
      setPending(false)
      setError(
        error.status === 429
          ? 'Too many attempts. Wait a minute and try again.'
          : 'That email and password combination was not recognised, or the account is inactive.',
      )
      return
    }
    router.push('/dashboard')
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate={false}>
        <FormError message={error} />
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Work email</Label>
          <Input id="email" name="email" type="email" autoComplete="username" required className="h-11 bg-card" />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link href="/forgot-password" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
              Forgot password?
            </Link>
          </div>
          <PasswordInput id="password" name="password" autoComplete="current-password" required className="h-11 bg-card" />
        </div>
        <Button type="submit" size="lg" className="h-11 text-base" disabled={pending}>
          {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
          {pending ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Accounts are issued by your agency administrator. There is no public sign-up.
      </p>
    </div>
  )
}

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setPending(true)
    setError(null)
    const { error } = await authClient.requestPasswordReset({
      email: String(form.get('email')),
      redirectTo: '/reset-password',
    })
    setPending(false)
    if (error && error.status === 429) {
      setError('Too many requests. Wait a minute and try again.')
      return
    }
    // Always show the same confirmation so the form never reveals which emails exist.
    setSent(true)
  }

  if (sent) {
    return (
      <div role="status" className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
        <span className="flex size-10 items-center justify-center rounded-full bg-secondary text-primary" aria-hidden>
          <MailCheck className="size-5" />
        </span>
        <div className="flex flex-col gap-1.5">
          <p className="font-semibold">Check with your administrator</p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            If an active account uses that email, a reset link has been issued and the request was logged. Links expire after
            one hour. If nothing arrives, your administrator can set a temporary password from Staff accounts.
          </p>
        </div>
        <Link href="/sign-in" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <FormError message={error} />
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Work email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required className="h-11 bg-card" />
      </div>
      <Button type="submit" size="lg" className="h-11 text-base" disabled={pending}>
        {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
        Send reset link
      </Button>
      <Link href="/sign-in" className="text-center text-sm font-medium text-primary underline-offset-4 hover:underline">
        Back to sign in
      </Link>
    </form>
  )
}

export function ResetPasswordForm({ token }: { token: string | null }) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!token) {
    return (
      <div className="flex flex-col gap-4">
        <FormError message="This reset link is missing or has expired. Request a new one." />
        <Link href="/forgot-password" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
          Request a new link
        </Link>
      </div>
    )
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const password = String(form.get('password'))
    if (password !== String(form.get('confirm'))) {
      setError('The two passwords do not match.')
      return
    }
    setPending(true)
    setError(null)
    const { error } = await authClient.resetPassword({ newPassword: password, token: token! })
    setPending(false)
    if (error) {
      setError('This reset link is invalid or has expired. Request a new one.')
      return
    }
    router.push('/sign-in?reset=1')
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <FormError message={error} />
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">New password</Label>
        <PasswordInput id="password" name="password" autoComplete="new-password" minLength={10} required className="h-11 bg-card" />
        <p className="text-xs text-muted-foreground">At least 10 characters.</p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="confirm">Confirm new password</Label>
        <PasswordInput id="confirm" name="confirm" autoComplete="new-password" minLength={10} required className="h-11 bg-card" />
      </div>
      <Button type="submit" size="lg" className="h-11 text-base" disabled={pending}>
        {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
        Set new password
      </Button>
    </form>
  )
}

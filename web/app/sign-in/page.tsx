import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { CircleCheck } from 'lucide-react'
import { getStaff } from '@/lib/session'
import { AuthShell } from '@/components/ahrms/auth-shell'
import { SignInForm } from '@/components/ahrms/auth-forms'

export const metadata: Metadata = { title: 'Sign in' }

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ reset?: string }> }) {
  if (await getStaff()) redirect('/dashboard')
  const { reset } = await searchParams
  return (
    <AuthShell title="Welcome back" description="Sign in to review cases, record outcomes and keep animals safe.">
      {reset ? (
        <p role="status" className="flex items-center gap-2 rounded-lg bg-secondary p-3 text-sm text-secondary-foreground">
          <CircleCheck aria-hidden className="size-4" />
          Password updated. Sign in with your new password.
        </p>
      ) : null}
      <SignInForm />
    </AuthShell>
  )
}

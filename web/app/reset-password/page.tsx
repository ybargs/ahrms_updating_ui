import type { Metadata } from 'next'
import { AuthShell } from '@/components/ahrms/auth-shell'
import { ResetPasswordForm } from '@/components/ahrms/auth-forms'

export const metadata: Metadata = { title: 'Choose a new password' }

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token, error } = await searchParams
  return (
    <AuthShell title="Choose a new password" description="Pick something you haven't used before. You'll sign in again afterwards.">
      <ResetPasswordForm token={error ? null : (token ?? null)} />
    </AuthShell>
  )
}

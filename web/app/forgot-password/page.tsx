import type { Metadata } from 'next'
import { AuthShell } from '@/components/ahrms/auth-shell'
import { ForgotPasswordForm } from '@/components/ahrms/auth-forms'

export const metadata: Metadata = { title: 'Reset password' }

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Reset your password"
      description="Enter the email on your staff account and we'll issue a one-hour reset link."
    >
      <ForgotPasswordForm />
    </AuthShell>
  )
}

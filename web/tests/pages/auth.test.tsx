import { afterEach, describe, expect, it, vi } from 'vitest'
import SignInPage from '@/app/sign-in/page'
import ForgotPasswordPage from '@/app/forgot-password/page'
import { asRole } from '../helpers/session'
import { params, render } from '../helpers/render'

afterEach(() => vi.restoreAllMocks())

describe('/sign-in', () => {
  it('shows no demo accounts or password hints', async () => {
    await asRole('none')
    const { text } = render(await SignInPage({ searchParams: params({}) }))
    expect(text).not.toContain('Synthetic demo accounts')
    expect(text).not.toContain('maria.villanueva@ahrms.test')
    expect(text).not.toContain('LOGIN_PASSWORD')
    expect(text).not.toContain('AhrmsDemo!2026')
  })

  it('sends a signed-in person to the dashboard', async () => {
    await asRole('ADMIN')
    await expect(SignInPage({ searchParams: params({}) })).rejects.toThrow('REDIRECT:/dashboard')
  })
})

describe('/forgot-password', () => {
  it('shares the sign-in visual shell', () => {
    const { html } = render(ForgotPasswordPage())
    expect(html).toContain('data-auth-shell')
  })
})

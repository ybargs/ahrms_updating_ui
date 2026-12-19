import { afterEach, describe, expect, it, vi } from 'vitest'
import AppLayout from '@/app/(app)/layout'
import NewIncidentPage from '@/app/(app)/incidents/new/page'
import AccountPage from '@/app/(app)/account/page'
import { asRole } from '../helpers/session'
import { render } from '../helpers/render'

afterEach(() => vi.restoreAllMocks())

describe('course lessons applied to the app shell and forms', () => {
  it('ends every signed-in page with a footer landmark (HTML5 semantic layout)', async () => {
    await asRole('POLICE_OFFICER')
    const { html, text } = render(await AppLayout({ children: <p>body</p> }))
    expect(html).toMatch(/<footer[^>]*>/)
    expect(text).toContain('Times are Philippine Standard Time (UTC+8)')
  })

  it('shows a live character counter under the incident narrative (JavaScript DOM events)', async () => {
    await asRole('POLICE_OFFICER')
    const { html, text } = render(await NewIncidentPage())
    expect(text).toContain('0 / 5,000 characters · 20 more needed')
    expect(html).toContain('aria-live="polite"')
  })

  it('lets staff show or hide each password field on the account page', async () => {
    await asRole('REVIEWER')
    const { html } = render(await AccountPage())
    expect(html.match(/aria-label="Show password"/g)).toHaveLength(3)
  })
})

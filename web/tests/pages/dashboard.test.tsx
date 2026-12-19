import { afterEach, describe, expect, it, vi } from 'vitest'
import DashboardPage from '@/app/(app)/dashboard/page'
import { asRole } from '../helpers/session'
import { params, render } from '../helpers/render'

afterEach(() => vi.restoreAllMocks())

async function dashboard(sp: Record<string, string> = {}) {
  return render(await DashboardPage({ searchParams: params(sp) }))
}

describe('dashboard', () => {
  it('shows counts taken from the records', async () => {
    await asRole('ADMIN')
    const { text } = await dashboard()
    expect(text).toContain('New reports 8')
    expect(text).toContain('Under investigation 10')
    expect(text).toContain('Verified 22')
    expect(text).toContain('Open disputes 6')
    expect(text).toContain('Active staff 13')
  })

  it('gives reviewers the dispute queue and audit access, not animal work', async () => {
    await asRole('REVIEWER')
    const { text, html } = await dashboard()
    expect(text).toContain('Disputes awaiting a decision')
    expect(text).not.toContain('Animals needing an update')
    expect(text).not.toContain('Active staff')
    expect(html).toContain('href="/audit"')
    expect(html).not.toContain('href="/incidents/new"')
  })

  it('gives shelter staff their reports and animals needing an update', async () => {
    await asRole('SHELTER_STAFF')
    const { text, html } = await dashboard()
    expect(text).toContain('Animals needing an update')
    expect(text).toContain('Your recent reports')
    expect(text).not.toContain('Disputes awaiting a decision')
    expect(html).toContain('href="/incidents/new"')
    expect(text).not.toContain('Open disputes')
    expect(html).not.toContain('href="/disputes"')
  })

  it('gives police the triage and investigation queues', async () => {
    await asRole('POLICE_OFFICER')
    const { text } = await dashboard()
    expect(text).toContain('New reports to triage')
    expect(text).toContain('Under investigation')
    expect(text).not.toContain('Active staff')
  })

  it('explains a refused page', async () => {
    await asRole('POLICE_OFFICER')
    const { text } = await dashboard({ denied: '1' })
    expect(text).toContain("You don't have access to that page")
  })
})

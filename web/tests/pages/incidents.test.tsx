import { afterEach, describe, expect, it, vi } from 'vitest'
import IncidentsPage from '@/app/(app)/incidents/page'
import { asRole } from '../helpers/session'
import { params, render } from '../helpers/render'

afterEach(() => vi.restoreAllMocks())

async function list(sp: Record<string, string> = {}) {
  return render(await IncidentsPage({ searchParams: params(sp) }))
}

const caseLinks = (html: string) => html.match(/href="\/incidents\/\d+"/g) ?? []

describe('incidents list', () => {
  it('filters by status and pages through results', async () => {
    await asRole('POLICE_OFFICER')
    const { html, text } = await list({ status: 'VERIFIED' })
    expect(caseLinks(html)).toHaveLength(12)
    expect(text).toContain('22 incidents')
    expect(html).toContain('href="/incidents?status=VERIFIED&amp;page=2"')
  })

  it('shows an empty state when nothing matches', async () => {
    await asRole('POLICE_OFFICER')
    const { text } = await list({ q: 'zzzz-no-match' })
    expect(text).toContain('No incidents match')
  })

  it('treats junk filters as no filter', async () => {
    await asRole('REVIEWER')
    const { html, text } = await list({ status: 'FOO', page: 'abc', type: '-3' })
    expect(caseLinks(html)).toHaveLength(12)
    expect(text).toContain('60 incidents')
  })

  it('offers reporting only to roles that may file incidents', async () => {
    await asRole('REVIEWER')
    expect((await list()).html).not.toContain('href="/incidents/new"')
    await asRole('SHELTER_STAFF')
    expect((await list()).html).toContain('href="/incidents/new"')
  })
})

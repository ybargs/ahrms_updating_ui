import { afterEach, describe, expect, it, vi } from 'vitest'
import OffendersPage from '@/app/(app)/offenders/page'
import OffenseTypesPage from '@/app/(app)/offense-types/page'
import AuditPage from '@/app/(app)/audit/page'
import { asRole } from '../helpers/session'
import { params, render } from '../helpers/render'

afterEach(() => vi.restoreAllMocks())

const offenderRows = (html: string) => html.match(/data-offender-id="\d+"/g) ?? []
const auditRows = (html: string) => html.match(/data-log-id="\d+"/g) ?? []

describe('/offenders', () => {
  it('lists the registry and narrows by search', async () => {
    await asRole('POLICE_OFFICER')
    expect(offenderRows(render(await OffendersPage({ searchParams: params({}) })).html)).toHaveLength(30)
    const narrowed = offenderRows(render(await OffendersPage({ searchParams: params({ q: 'Soriano' }) })).html)
    expect(narrowed.length).toBeGreaterThan(0)
    expect(narrowed.length).toBeLessThan(30)
  })

  it('offers adding people to the roles that may open it', async () => {
    for (const role of ['ADMIN', 'POLICE_OFFICER'] as const) {
      await asRole(role)
      expect(render(await OffendersPage({ searchParams: params({}) })).text).toContain('Add to registry')
    }
  })

  it('refuses shelter staff and reviewers', async () => {
    for (const role of ['SHELTER_STAFF', 'REVIEWER'] as const) {
      await asRole(role)
      await expect(OffendersPage({ searchParams: params({}) })).rejects.toThrow('REDIRECT:/dashboard?denied=1')
    }
  })
})

describe('/offense-types', () => {
  it('lists every offense type with a link to its cases', async () => {
    await asRole('SHELTER_STAFF')
    const { html } = render(await OffenseTypesPage())
    expect(html.match(/href="\/incidents\?type=\d+"/g)).toHaveLength(8)
  })

  it('refuses reviewers', async () => {
    await asRole('REVIEWER')
    await expect(OffenseTypesPage()).rejects.toThrow('REDIRECT:/dashboard?denied=1')
  })
})

describe('/audit', () => {
  it('refuses roles without audit access', async () => {
    await asRole('POLICE_OFFICER')
    await expect(AuditPage({ searchParams: params({}) })).rejects.toThrow('REDIRECT:/dashboard?denied=1')
  })

  it('pages the log for reviewers and filters by action', async () => {
    await asRole('REVIEWER')
    const { html, text } = render(await AuditPage({ searchParams: params({}) }))
    expect(auditRows(html)).toHaveLength(25)
    expect(text).toContain('477 entries')
    const logins = render(await AuditPage({ searchParams: params({ action: 'LOGIN' }) }))
    expect(logins.text).not.toContain('477 entries')
    expect(auditRows(logins.html).length).toBeGreaterThan(0)
  })
})

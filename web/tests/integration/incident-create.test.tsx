import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'
import { resetDb } from '../helpers/reset'
import { pool } from '@/lib/db'
import { createIncident } from '@/app/actions/incidents'
import NewIncidentPage from '@/app/(app)/incidents/new/page'
import { asRole } from '../helpers/session'
import { render } from '../helpers/render'

afterEach(() => vi.restoreAllMocks())
afterAll(resetDb)

function form(over: Record<string, string> = {}) {
  const fd = new FormData()
  const values = {
    offenseTypeId: '2',
    incidentDate: '2026-12-01',
    location: 'Brgy. San Antonio, Pasig',
    description: 'A dog was left chained in the sun without water for two days.',
    species: 'Dog',
    animalName: 'Bantay',
    ...over,
  }
  for (const [k, v] of Object.entries(values)) fd.set(k, v)
  return fd
}

describe('/incidents/new', () => {
  it('refuses roles that may not file incidents', async () => {
    await asRole('REVIEWER')
    await expect(NewIncidentPage()).rejects.toThrow('REDIRECT:/dashboard?denied=1')
  })

  it('offers every offense type to shelter staff', async () => {
    await asRole('SHELTER_STAFF')
    const { html } = render(await NewIncidentPage())
    expect(html.match(/<option value="\d+"/g)).toHaveLength(8)
    expect(html).toContain('maxLength="100"')
  })
})

describe('createIncident', () => {
  it('returns a field error for a location longer than the schema allows', async () => {
    await asRole('SHELTER_STAFF')
    const state = await createIncident(undefined, form({ location: 'x'.repeat(101) }))
    expect(state?.fieldErrors?.location).toBe('Keep the location under 100 characters.')
  })

  it('files the report, audits it and opens the new case', async () => {
    await asRole('SHELTER_STAFF')
    let redirect = ''
    try {
      await createIncident(undefined, form())
    } catch (e) {
      redirect = (e as Error).message
    }
    const match = redirect.match(/^REDIRECT:\/incidents\/(\d+)\?created=1$/)
    expect(match).not.toBeNull()
    const [rows] = await pool.query(
      `select action, user_id from audit_logs where entity_type = 'incidents' and entity_id = ?`,
      [match![1]],
    )
    expect(rows).toEqual([{ action: 'CREATE', user_id: 8 }])
  })
})

import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'
import mysql, { type RowDataPacket } from 'mysql2/promise'
import IncidentPage from '@/app/(app)/incidents/[id]/page'
import { updateIncidentStatus } from '@/app/actions/incidents'
import { asRole } from '../helpers/session'
import { params, render } from '../helpers/render'
import { resetDb } from '../helpers/reset'

afterEach(() => vi.restoreAllMocks())
afterAll(resetDb)

async function detail(id: string, sp: Record<string, string> = {}) {
  return render(await IncidentPage({ params: params({ id }), searchParams: params(sp) }))
}

describe('/incidents/[id]', () => {
  it('returns not found for a non-numeric or unknown id', async () => {
    await asRole('ADMIN')
    await expect(IncidentPage({ params: params({ id: 'abc' }), searchParams: params({}) })).rejects.toThrow('NOT_FOUND')
    await expect(IncidentPage({ params: params({ id: '99999' }), searchParams: params({}) })).rejects.toThrow('NOT_FOUND')
  })

  it('organizes the report, people, animals, evidence, disputes and timeline', async () => {
    await asRole('REVIEWER')
    const { text } = await detail('1')
    expect(text).toContain('INC-2026-0001')
    for (const heading of ['Narrative', 'People involved', 'Animals', 'Evidence', 'Disputes', 'Timeline']) {
      expect(text).toContain(heading)
    }
  })

  it('lets only an administrator reopen a closed case', async () => {
    await asRole('ADMIN')
    expect((await detail('6')).text).toContain('Reopen investigation')
    await asRole('POLICE_OFFICER')
    const police = await detail('6')
    expect(police.text).not.toContain('Reopen investigation')
    expect(police.text).toContain('Only an administrator can reopen')
  })

  it('gives shelter staff animal outcomes and evidence but no status change', async () => {
    await asRole('SHELTER_STAFF')
    const { text } = await detail('1')
    expect(text).toContain('Record outcome')
    expect(text).toContain('Add evidence')
    expect(text).not.toContain('Change status')
    expect(text).not.toContain('Link a person')
  })

  it('gives reviewers no case-editing controls', async () => {
    await asRole('REVIEWER')
    const { text } = await detail('1')
    for (const control of ['Change status', 'Record outcome', 'Add evidence', 'Link a person', 'File a dispute', 'Add animal']) {
      expect(text).not.toContain(control)
    }
  })

  it('gives police status, people, evidence and dispute filing', async () => {
    await asRole('POLICE_OFFICER')
    const { text } = await detail('1')
    for (const control of ['Change status', 'Link a person', 'Add evidence', 'File a dispute']) expect(text).toContain(control)
    expect(text).not.toContain('Add animal')
  })

  it('confirms a newly filed report', async () => {
    await asRole('SHELTER_STAFF')
    expect((await detail('1', { created: '1' })).text).toContain('Report filed')
  })
})

describe('updateIncidentStatus', () => {
  it('reports a conflict when the case changed while the officer was working', async () => {
    await asRole('POLICE_OFFICER')
    // Another user holds the case row, then moves it on while this officer's change waits.
    const other = await mysql.createConnection({ uri: process.env.DATABASE_URL })
    const [rows] = await other.query<RowDataPacket[]>(
      `select incident_id from incidents where status = 'REPORTED' order by incident_id limit 1`,
    )
    const id = rows[0].incident_id as number
    await other.beginTransaction()
    await other.query('select 1 from incidents where incident_id = ? for update', [id])
    const pending = updateIncidentStatus(id, 'UNDER_INVESTIGATION', '')
    await new Promise((r) => setTimeout(r, 300))
    await other.query(`update incidents set status = 'DISMISSED' where incident_id = ?`, [id])
    await other.commit()
    await other.end()
    expect(await pending).toEqual({
      ok: false,
      error: 'This case changed while you were working. Refresh and try again.',
    })
    const check = await mysql.createConnection({ uri: process.env.DATABASE_URL })
    const [audit] = await check.query<RowDataPacket[]>(
      `select count(*) as n from audit_logs where entity_type = 'incidents' and entity_id = ? and json_unquote(json_extract(details_json, '$.to_status')) = 'UNDER_INVESTIGATION'`,
      [String(id)],
    )
    await check.end()
    expect(audit[0].n).toBe(0)
  })

  it('requires a reason to reopen a closed case', async () => {
    await asRole('ADMIN')
    expect(await updateIncidentStatus(6, 'UNDER_INVESTIGATION', 'short')).toEqual({
      ok: false,
      error: 'Add a short reason (at least 10 characters) for this change.',
    })
  })
})

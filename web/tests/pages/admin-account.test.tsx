import type { RowDataPacket } from 'mysql2'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { pool } from '@/lib/db'
import StaffPage from '@/app/(app)/admin/users/page'
import AccountPage from '@/app/(app)/account/page'
import { asRole } from '../helpers/session'
import { params, render } from '../helpers/render'

afterEach(() => vi.restoreAllMocks())

describe('/admin/users', () => {
  it('is for administrators only', async () => {
    await asRole('REVIEWER')
    await expect(StaffPage({ searchParams: params({}) })).rejects.toThrow('REDIRECT:/dashboard?denied=1')
    await asRole('POLICE_OFFICER')
    await expect(StaffPage({ searchParams: params({}) })).rejects.toThrow('REDIRECT:/dashboard?denied=1')
  })

  it('lists active staff with their controls and hides deactivated accounts', async () => {
    await asRole('ADMIN')
    const { html, text } = render(await StaffPage({ searchParams: params({}) }))
    expect(html.match(/data-user-id="\d+"/g)).toHaveLength(13)
    expect(text).not.toContain('kenneth.ortega@ahrms.test')
    expect(text).toContain('Show deactivated (1)')
    expect(text).toContain('Create account')
    expect(text).toContain('Set temporary password')
  })

  it('shows deactivated accounts on request so they can be reactivated', async () => {
    await asRole('ADMIN')
    const { html, text } = render(await StaffPage({ searchParams: params({ show: 'deactivated' }) }))
    expect(html.match(/data-user-id="\d+"/g)).toHaveLength(14)
    expect(text).toContain('kenneth.ortega@ahrms.test')
    expect(text).toContain('Hide deactivated')
  })

  it('gives deactivated staff no sign-in', async () => {
    const [rows] = await pool.query<RowDataPacket[]>(
      "select count(*) as n from `user` where lower(email) = 'kenneth.ortega@ahrms.test'",
    )
    expect(rows[0].n).toBe(0)
  })
})

describe('/account', () => {
  it('shows role, organization and the person’s own contribution counts', async () => {
    await asRole('SHELTER_STAFF')
    const [rows] = await pool.query<RowDataPacket[]>(
      `select (select count(*) from incidents where reported_by = 8) as reported, (select count(*) from evidence where uploaded_by = 8) as evidence`,
    )
    const { text } = render(await AccountPage())
    expect(text).toContain('Shelter staff')
    expect(text).toContain('Quezon City Animal Shelter')
    expect(text).toContain(`Incidents reported ${rows[0].reported}`)
    expect(text).toContain(`Evidence added ${rows[0].evidence}`)
    expect(text).toContain('Change password')
    expect(text).toContain('Only an administrator can change your role')
  })
})

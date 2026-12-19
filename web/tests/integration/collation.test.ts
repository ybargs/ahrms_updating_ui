// XAMPP's my.ini forces utf8mb4_general_ci on every connection while the ahrms tables use
// utf8mb4_unicode_ci. Comparing a column with a string built on the connection (CAST ... AS CHAR)
// then fails with "Illegal mix of collations". This file runs the app's queries on such connections.
import { describe, expect, it } from 'vitest'
import type { PoolConnection } from 'mysql2/promise'
import { pool } from '@/lib/db'
import * as data from '@/lib/data'

pool.on('connection', (conn: PoolConnection) => {
  void conn.query("SET collation_connection = 'utf8mb4_general_ci'")
})

describe('queries on a utf8mb4_general_ci connection', () => {
  it('loads recent activity with case numbers', async () => {
    const rows = await data.getRecentActivity({ limit: 50 })
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.some((r) => r.entityType === 'incidents' && r.incidentNo?.startsWith('INC-'))).toBe(true)
  })

  it('loads every other page query', async () => {
    await data.getOffenseTypes()
    await data.getOffenseTypeUsage()
    await data.listIncidents({ q: 'inc', status: 'REPORTED', sort: 'updated' })
    await data.listIncidents({ q: 'Quezon', sort: 'severity' })
    expect(await data.getIncidentDetail(1)).not.toBeNull()
    await data.listOffenderOptions()
    await data.getStatusCounts()
    await data.getDisputeCounts()
    await data.getStaffCounts()
    await data.getRecentActivity({ userId: 8, limit: 8 })
    await data.getQueue(['REPORTED', 'UNDER_INVESTIGATION'])
    await data.getAnimalsNeedingUpdate()
    await data.getAnimalOutcomeSummary()
    await data.listDisputes('all')
    await data.listAudit({ action: 'UPDATE', entity: 'incidents', user: '1' })
    await data.listOffenders('a')
    await data.getOffender(1)
    await data.listStaff()
    await data.getStaffContribution(8)
  })
})

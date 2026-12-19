import { describe, expect, it } from 'vitest'
import { parseJsonColumn } from '@/lib/db/schema'

describe('parseJsonColumn', () => {
  it('parses JSON text as MariaDB returns it', () => {
    expect(parseJsonColumn('{"incident_id":5}')).toEqual({ incident_id: 5 })
  })
  it('passes through objects as MySQL 8 returns them', () => {
    expect(parseJsonColumn({ a: 1 })).toEqual({ a: 1 })
  })
  it('keeps a page working when a row holds text that is not JSON', () => {
    expect(parseJsonColumn('not json')).toEqual({ text: 'not json' })
    expect(parseJsonColumn('')).toBeNull()
    expect(parseJsonColumn(null)).toBeNull()
  })
})

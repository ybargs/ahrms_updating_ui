import { describe, expect, it } from 'vitest'
import { nextStatuses } from '@/lib/permissions'

describe('nextStatuses', () => {
  it('lets only an administrator reopen a closed case', () => {
    expect(nextStatuses('ADMIN', 'CLOSED')).toEqual(['UNDER_INVESTIGATION'])
    expect(nextStatuses('POLICE_OFFICER', 'CLOSED')).toEqual([])
  })
  it('gives shelter staff and reviewers no status changes', () => {
    expect(nextStatuses('SHELTER_STAFF', 'REPORTED')).toEqual([])
    expect(nextStatuses('REVIEWER', 'UNDER_INVESTIGATION')).toEqual([])
  })
  it('follows the transition table for police', () => {
    expect(nextStatuses('POLICE_OFFICER', 'REPORTED')).toEqual(['UNDER_INVESTIGATION', 'DISMISSED'])
    expect(nextStatuses('POLICE_OFFICER', 'VERIFIED')).toEqual(['CLOSED'])
  })
})

import { describe, expect, it } from 'vitest'
import {
  dashboardSections,
  filterDisputes,
  parseDisputeFilter,
  parseIncidentQuery,
  statusNoteRequired,
  withQuery,
} from '@/lib/view'
import type { DisputeRow } from '@/lib/data'

describe('parseIncidentQuery', () => {
  it('turns junk values into defaults', () => {
    expect(parseIncidentQuery({ page: 'abc', status: 'FOO', type: '-1', sort: 'random', q: ['  dog ', 'cat'] })).toEqual({
      q: 'dog',
      status: '',
      type: '',
      sort: '',
      page: 1,
    })
  })
  it('keeps valid values', () => {
    expect(parseIncidentQuery({ page: '3', status: 'VERIFIED', type: '4', sort: 'severity', q: 'Taguig' })).toEqual({
      q: 'Taguig',
      status: 'VERIFIED',
      type: '4',
      sort: 'severity',
      page: 3,
    })
  })
  it('never returns a page below 1', () => {
    expect(parseIncidentQuery({ page: '0' }).page).toBe(1)
    expect(parseIncidentQuery({ page: '2.5' }).page).toBe(1)
  })
})

describe('withQuery', () => {
  it('drops empty values and resets the page when a filter changes', () => {
    expect(withQuery('/incidents', { q: 'dog', page: '3', status: '' }, { status: 'VERIFIED' })).toBe(
      '/incidents?q=dog&status=VERIFIED',
    )
  })
  it('keeps the other filters when only the page changes', () => {
    expect(withQuery('/incidents', { q: 'dog', status: 'VERIFIED' }, { page: 2 })).toBe('/incidents?q=dog&status=VERIFIED&page=2')
  })
  it('returns the bare path when nothing is left', () => {
    expect(withQuery('/incidents', { q: 'dog' }, { q: null })).toBe('/incidents')
  })
})

describe('parseDisputeFilter', () => {
  it('defaults to open', () => {
    expect(parseDisputeFilter(undefined)).toBe('open')
    expect(parseDisputeFilter('bogus')).toBe('open')
    expect(parseDisputeFilter('resolved')).toBe('resolved')
    expect(parseDisputeFilter('all')).toBe('all')
  })
})

describe('dashboardSections', () => {
  it('matches each role to its work', () => {
    expect(dashboardSections('POLICE_OFFICER')).toEqual(['newReports', 'investigationQueue', 'disputes'])
    expect(dashboardSections('SHELTER_STAFF')).toEqual(['myReports', 'animals'])
    expect(dashboardSections('REVIEWER')).toEqual(['disputes'])
    expect(dashboardSections('ADMIN')).toEqual(['newReports', 'investigationQueue', 'animals', 'disputes', 'staff'])
    expect(dashboardSections('UNKNOWN')).toEqual([])
  })
})

describe('statusNoteRequired', () => {
  it('requires a note to dismiss or to reopen a closed case', () => {
    expect(statusNoteRequired('REPORTED', 'DISMISSED')).toBe(true)
    expect(statusNoteRequired('CLOSED', 'UNDER_INVESTIGATION')).toBe(true)
    expect(statusNoteRequired('REPORTED', 'UNDER_INVESTIGATION')).toBe(false)
  })
})

describe('filterDisputes', () => {
  const row = (over: Partial<DisputeRow>) =>
    ({ incidentNo: 'INC-2026-0001', offenderFirst: 'Juan', offenderLast: 'Dela Cruz', reason: 'Wrong person', ...over }) as DisputeRow
  const rows = [row({}), row({ incidentNo: 'INC-2026-0042', offenderFirst: 'Ana', offenderLast: 'Reyes', reason: 'Alibi' })]
  it('matches case number, offender name and reason without case', () => {
    expect(filterDisputes(rows, '0042')).toHaveLength(1)
    expect(filterDisputes(rows, 'dela cruz')).toHaveLength(1)
    expect(filterDisputes(rows, 'ALIBI')).toHaveLength(1)
    expect(filterDisputes(rows, '  ')).toHaveLength(2)
  })
})

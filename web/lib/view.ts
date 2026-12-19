// Pure helpers that turn URL input and roles into what a page shows. No database access.
import type { DisputeRow } from '@/lib/data'
import { INCIDENT_STATUSES } from '@/lib/permissions'

export type SearchParams = Record<string, string | string[] | undefined>

const INCIDENT_SORTS = ['oldest', 'updated', 'severity'] as const

function first(v: string | string[] | undefined) {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? ''
}

export function parsePage(v: string | string[] | undefined) {
  const n = Number(first(v))
  return Number.isInteger(n) && n >= 1 ? n : 1
}

export function parseIncidentQuery(sp: SearchParams) {
  const status = first(sp.status)
  const type = first(sp.type)
  const sort = first(sp.sort)
  const typeId = Number(type)
  return {
    q: first(sp.q),
    status: (INCIDENT_STATUSES as readonly string[]).includes(status) ? status : '',
    type: Number.isInteger(typeId) && typeId > 0 ? type : '',
    sort: (INCIDENT_SORTS as readonly string[]).includes(sort) ? sort : '',
    page: parsePage(sp.page),
  }
}

/** Builds a link to `path` with the current filters plus `patch`; changing a filter returns to page 1. */
export function withQuery(
  path: string,
  current: Record<string, string | number | undefined>,
  patch: Record<string, string | number | null>,
) {
  const next: Record<string, string> = {}
  for (const [k, v] of Object.entries(current)) if (v !== undefined && v !== '') next[k] = String(v)
  if (Object.keys(patch).some((k) => k !== 'page')) delete next.page
  for (const [k, v] of Object.entries(patch)) {
    if (v === null || v === '') delete next[k]
    else next[k] = String(v)
  }
  if (next.page === '1') delete next.page
  const qs = new URLSearchParams(next).toString()
  return qs ? `${path}?${qs}` : path
}

export function parseDisputeFilter(v: string | string[] | undefined): 'open' | 'resolved' | 'all' {
  const s = first(v)
  return s === 'resolved' || s === 'all' ? s : 'open'
}

export type DashboardSection = 'newReports' | 'investigationQueue' | 'myReports' | 'animals' | 'disputes' | 'staff'

const SECTIONS: Record<string, DashboardSection[]> = {
  ADMIN: ['newReports', 'investigationQueue', 'animals', 'disputes', 'staff'],
  POLICE_OFFICER: ['newReports', 'investigationQueue', 'disputes'],
  SHELTER_STAFF: ['myReports', 'animals'],
  REVIEWER: ['disputes'],
}

export function dashboardSections(role: string): DashboardSection[] {
  return SECTIONS[role] ?? []
}

/** Mirrors updateIncidentStatus: dismissing or reopening a closed case needs a reason. */
export function statusNoteRequired(from: string, to: string) {
  return to === 'DISMISSED' || from === 'CLOSED'
}

export function filterDisputes(rows: DisputeRow[], q: string) {
  const term = q.trim().toLowerCase()
  if (!term) return rows
  return rows.filter((r) =>
    [r.incidentNo, `${r.offenderFirst} ${r.offenderLast}`, r.reason].some((v) => v.toLowerCase().includes(term)),
  )
}

const TZ = 'Asia/Manila'

/** Database timestamps are Philippine local time without a zone. */
export function parseLocal(value: string) {
  const v = value.trim().replace(' ', 'T')
  return new Date(v.length <= 10 ? `${v}T00:00:00+08:00` : `${v}+08:00`)
}

export function formatDate(value: string | null | undefined) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('en-PH', { timeZone: TZ, dateStyle: 'medium' }).format(parseLocal(value))
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('en-PH', {
    timeZone: TZ,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(parseLocal(value))
}

export function formatRelative(value: string | null | undefined, now = new Date()) {
  if (!value) return '—'
  const diff = (parseLocal(value).getTime() - now.getTime()) / 1000
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ]
  for (const [unit, secs] of units) {
    if (Math.abs(diff) >= secs) return rtf.format(Math.round(diff / secs), unit)
  }
  return 'just now'
}

export const STATUS_LABEL: Record<string, string> = {
  REPORTED: 'Reported',
  UNDER_INVESTIGATION: 'Under investigation',
  VERIFIED: 'Verified',
  DISMISSED: 'Dismissed',
  CLOSED: 'Closed',
}

export const ROLE_LABEL: Record<string, string> = {
  ADMIN: 'Administrator',
  POLICE_OFFICER: 'Police officer',
  SHELTER_STAFF: 'Shelter staff',
  REVIEWER: 'Reviewer',
}

export const OFFENDER_ROLE_LABEL: Record<string, string> = {
  ALLEGED_OFFENDER: 'Alleged offender',
  SUSPECT: 'Suspect',
  ACCOMPLICE: 'Accomplice',
}

export const ACTION_LABEL: Record<string, string> = {
  CREATE: 'Created',
  UPDATE: 'Updated',
  VIEW: 'Viewed',
  VERIFY: 'Verified',
  DISMISS: 'Dismissed',
  EXPORT: 'Exported',
  LOGIN: 'Signed in',
  PASSWORD_RESET_REQUESTED: 'Requested password reset',
  PASSWORD_CHANGED: 'Changed password',
  DEACTIVATE: 'Deactivated',
  ACTIVATE: 'Reactivated',
}

export const ENTITY_LABEL: Record<string, string> = {
  incidents: 'Incident',
  evidence: 'Evidence',
  disputes: 'Dispute',
  offenders: 'Offender',
  users: 'Account',
  incident_animals: 'Animal record',
  incident_offenders: 'Offender link',
}

export function offenderName(o: { firstName: string; middleName?: string | null; lastName: string }) {
  return [o.firstName, o.middleName ? `${o.middleName[0]}.` : null, o.lastName].filter(Boolean).join(' ')
}

export function initials(name: string) {
  return name
    .replace(/^(PO\d|SPO\d|Atty\.|Dr\.)\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
}

export function describeDetails(details: Record<string, unknown> | null | undefined) {
  if (!details) return ''
  return Object.entries(details)
    .filter(([, v]) => v !== null && v !== undefined && v !== '')
    .map(([k, v]) => {
      const key = k.replace(/_/g, ' ')
      const val = typeof v === 'string' && STATUS_LABEL[v] ? STATUS_LABEL[v] : String(v)
      return `${key}: ${val}`
    })
    .join(' · ')
}

export const ANIMAL_OUTCOMES = [
  'Under veterinary observation',
  'Under veterinary treatment',
  'Rescued - shelter care',
  'Recovered - returned to rescuer',
  'Recovered - adopted',
  'Returned to owner',
  'Released after rehabilitation',
  'Turned over to wildlife authority',
  'No injury found',
  "Euthanized on veterinarian's advice",
  'Deceased',
] as const

export const OPEN_ANIMAL_OUTCOMES = ['Under veterinary observation', 'Under veterinary treatment', 'Rescued - shelter care']

export const MEDIA_TYPES = [
  { value: 'image/jpeg', label: 'Photo (JPEG)' },
  { value: 'image/png', label: 'Image (PNG)' },
  { value: 'application/pdf', label: 'Document (PDF)' },
  { value: 'video/mp4', label: 'Video (MP4)' },
] as const

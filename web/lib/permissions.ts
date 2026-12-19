export const ROLES = ['ADMIN', 'POLICE_OFFICER', 'SHELTER_STAFF', 'REVIEWER'] as const
export type Role = (typeof ROLES)[number]

export const INCIDENT_STATUSES = ['REPORTED', 'UNDER_INVESTIGATION', 'VERIFIED', 'DISMISSED', 'CLOSED'] as const
export type IncidentStatus = (typeof INCIDENT_STATUSES)[number]

export const DISPUTE_STATUSES = ['Submitted', 'Under Review', 'Upheld', 'Rejected', 'Amended'] as const
export type DisputeStatus = (typeof DISPUTE_STATUSES)[number]
export const OPEN_DISPUTE_STATUSES: DisputeStatus[] = ['Submitted', 'Under Review']
export const DISPUTE_DECISIONS: DisputeStatus[] = ['Upheld', 'Rejected', 'Amended']

export const OFFENDER_ROLES = ['ALLEGED_OFFENDER', 'SUSPECT', 'ACCOMPLICE'] as const

const PERMISSIONS = {
  createIncident: ['ADMIN', 'POLICE_OFFICER', 'SHELTER_STAFF'],
  updateIncidentStatus: ['ADMIN', 'POLICE_OFFICER'],
  manageAnimals: ['ADMIN', 'SHELTER_STAFF'],
  addEvidence: ['ADMIN', 'POLICE_OFFICER', 'SHELTER_STAFF'],
  manageOffenders: ['ADMIN', 'POLICE_OFFICER'],
  fileDispute: ['ADMIN', 'POLICE_OFFICER'],
  reviewDispute: ['ADMIN', 'REVIEWER'],
  viewAudit: ['ADMIN', 'REVIEWER'],
  manageUsers: ['ADMIN'],
  // Read access to the shared pages, limited to the roles whose work needs them.
  viewDisputes: ['ADMIN', 'POLICE_OFFICER', 'REVIEWER'],
  viewOffenders: ['ADMIN', 'POLICE_OFFICER'],
  viewOffenseTypes: ['ADMIN', 'POLICE_OFFICER', 'SHELTER_STAFF'],
} as const satisfies Record<string, readonly Role[]>

export type Permission = keyof typeof PERMISSIONS

export function can(role: string, permission: Permission) {
  return (PERMISSIONS[permission] as readonly string[]).includes(role)
}

const TRANSITIONS: Record<IncidentStatus, IncidentStatus[]> = {
  REPORTED: ['UNDER_INVESTIGATION', 'DISMISSED'],
  UNDER_INVESTIGATION: ['VERIFIED', 'DISMISSED'],
  VERIFIED: ['CLOSED'],
  DISMISSED: ['UNDER_INVESTIGATION', 'CLOSED'],
  CLOSED: [],
}

export function nextStatuses(role: string, current: string): IncidentStatus[] {
  if (!can(role, 'updateIncidentStatus')) return []
  const base = TRANSITIONS[current as IncidentStatus] ?? []
  // Only administrators may reopen a closed case.
  if (current === 'CLOSED' && role === 'ADMIN') return ['UNDER_INVESTIGATION']
  return base
}

// Calls every server action as every role, the way a crafted request would, without using the UI.
// Roles outside the permission get the refusal; permitted roles get past it (and then fail validation
// on purpose, so this file writes nothing).
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as incidents from '@/app/actions/incidents'
import * as disputes from '@/app/actions/disputes'
import * as users from '@/app/actions/users'
import { ROLES, can, type Permission } from '@/lib/permissions'
import { asRole } from '../helpers/session'

afterEach(() => vi.restoreAllMocks())

const NONE = 999999
const errorOf = (result: unknown) => (result as { error?: string } | undefined)?.error
type Case = { name: string; permission: Permission; refusal: string; call: () => Promise<unknown> }

const CASES: Case[] = [
  { name: 'createIncident', permission: 'createIncident', refusal: 'You do not have permission to file incidents.', call: () => incidents.createIncident(undefined, new FormData()) },
  { name: 'updateIncidentStatus', permission: 'updateIncidentStatus', refusal: 'You do not have permission to do that.', call: () => incidents.updateIncidentStatus(NONE, 'CLOSED', '') },
  { name: 'addAnimal', permission: 'manageAnimals', refusal: 'You do not have permission to do that.', call: () => incidents.addAnimal(NONE, { species: 'Dog', name: '', outcome: '' }) },
  { name: 'updateAnimalOutcome', permission: 'manageAnimals', refusal: 'You do not have permission to do that.', call: () => incidents.updateAnimalOutcome(NONE, '') },
  { name: 'addEvidence', permission: 'addEvidence', refusal: 'You do not have permission to do that.', call: () => incidents.addEvidence(NONE, { sourceLink: '', mediaType: '', caption: '' }) },
  { name: 'linkOffender', permission: 'manageOffenders', refusal: 'You do not have permission to do that.', call: () => incidents.linkOffender(NONE, { offenderId: NONE, role: 'SUSPECT', outcome: '' }) },
  { name: 'updateOffenderOutcome', permission: 'manageOffenders', refusal: 'You do not have permission to do that.', call: () => incidents.updateOffenderOutcome(NONE, '') },
  { name: 'createOffender', permission: 'manageOffenders', refusal: 'You do not have permission to add people to the registry.', call: () => users.createOffender({ firstName: '', middleName: '', lastName: '', alias: '', sex: '', birthDate: '', address: '' }) },
  { name: 'fileDispute', permission: 'fileDispute', refusal: 'You do not have permission to file disputes.', call: () => disputes.fileDispute(NONE, '') },
  { name: 'startDisputeReview', permission: 'reviewDispute', refusal: 'Only reviewers can review disputes.', call: () => disputes.startDisputeReview(NONE) },
  { name: 'resolveDispute', permission: 'reviewDispute', refusal: 'Only reviewers can resolve disputes.', call: () => disputes.resolveDispute(NONE, 'Bogus', '') },
  { name: 'createStaff', permission: 'manageUsers', refusal: 'Only administrators can create accounts.', call: () => users.createStaff({ fullName: '', email: '', role: 'ADMIN', organizationName: '', temporaryPassword: '' }) },
  { name: 'updateStaff', permission: 'manageUsers', refusal: 'Only administrators can change accounts.', call: () => users.updateStaff(NONE, { role: 'ADMIN', organizationName: '', isActive: true }) },
  { name: 'resetStaffPassword', permission: 'manageUsers', refusal: 'Only administrators can reset passwords.', call: () => users.resetStaffPassword(NONE, 'x') },
]

describe.each(ROLES)('%s', (role) => {
  it.each(CASES)('$name is allowed only when the role has its permission', async ({ permission, refusal, call }) => {
    await asRole(role)
    const error = errorOf(await call())
    if (can(role, permission)) expect(error).not.toBe(refusal)
    else expect(error).toBe(refusal)
  })
})

describe('signed out', () => {
  it.each(CASES)('$name is refused', async ({ refusal, call }) => {
    await asRole('none')
    expect(errorOf(await call())).toBe(refusal)
  })
})

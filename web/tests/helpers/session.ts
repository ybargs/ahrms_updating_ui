import { eq } from 'drizzle-orm'
import { vi } from 'vitest'
import { db } from '@/lib/db'
import { users, type Staff } from '@/lib/db/schema'
import { can, type Permission, type Role } from '@/lib/permissions'
import * as session from '@/lib/session'

/** Seeded staff used for each role (github.com/ybargs/ahrms_updating_ui data/csv/users.csv). */
export const SEEDED: Record<Role, number> = { ADMIN: 1, POLICE_OFFICER: 3, SHELTER_STAFF: 8, REVIEWER: 13 }

/**
 * Signs the test in as a seeded staff member by replacing the session lookup only.
 * Permission checks still run through the real `can()` exactly as lib/session does.
 */
export async function asRole(role: Role | 'none'): Promise<Staff | null> {
  const staff =
    role === 'none' ? null : ((await db.select().from(users).where(eq(users.userId, SEEDED[role])).limit(1))[0] ?? null)
  vi.spyOn(session, 'getStaff').mockResolvedValue(staff)
  vi.spyOn(session, 'authorize').mockImplementation(async (permission?: Permission) => {
    if (!staff) return null
    if (permission && !can(staff.role, permission)) return null
    return staff
  })
  vi.spyOn(session, 'requireStaff').mockImplementation(async (permission?: Permission) => {
    if (!staff) throw new Error('REDIRECT:/sign-in')
    if (permission && !can(staff.role, permission)) throw new Error('REDIRECT:/dashboard?denied=1')
    return staff
  })
  return staff
}

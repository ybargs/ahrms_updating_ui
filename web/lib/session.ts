import { cache } from 'react'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { eq, sql } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { users, type Staff } from '@/lib/db/schema'
import { can, type Permission } from '@/lib/permissions'

/**
 * Resolves the verified Better Auth session to the AHRMS staff record.
 * The binding is by email and is created only by the seed migration or an administrator.
 */
export const getStaff = cache(async (): Promise<Staff | null> => {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return null
  const [staff] = await db
    .select()
    .from(users)
    .where(eq(sql`lower(${users.email})`, session.user.email.toLowerCase()))
    .limit(1)
  if (!staff || !staff.isActive) return null
  return staff
})

export const hasSession = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() })
  return Boolean(session?.user)
})

export async function requireStaff(permission?: Permission): Promise<Staff> {
  const staff = await getStaff()
  if (!staff) redirect('/sign-in')
  if (permission && !can(staff.role, permission)) redirect('/dashboard?denied=1')
  return staff
}

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string }

/** For server actions: returns the staff member only when authorized for the operation. */
export async function authorize(permission?: Permission): Promise<Staff | null> {
  const staff = await getStaff()
  if (!staff) return null
  if (permission && !can(staff.role, permission)) return null
  return staff
}

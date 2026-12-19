'use server'

import { eq, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { db, manilaNow, pool } from '@/lib/db'
import { offenders, user as authUser, users } from '@/lib/db/schema'
import { writeAudit } from '@/lib/audit'
import { authorize, type ActionResult } from '@/lib/session'
import { ROLES } from '@/lib/permissions'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

async function authUserIdFor(email: string) {
  const [row] = await db
    .select({ id: authUser.id })
    .from(authUser)
    .where(eq(sql`lower(${authUser.email})`, email.toLowerCase()))
    .limit(1)
  return row?.id ?? null
}

export async function createStaff(input: {
  fullName: string
  email: string
  role: string
  organizationName: string
  temporaryPassword: string
}): Promise<ActionResult> {
  const admin = await authorize('manageUsers')
  if (!admin) return { ok: false, error: 'Only administrators can create accounts.' }
  const fullName = input.fullName.trim().slice(0, 100)
  const email = input.email.trim().toLowerCase().slice(0, 100)
  const organizationName = input.organizationName.trim().slice(0, 100)
  if (fullName.length < 3) return { ok: false, error: 'Enter the full name.' }
  if (!EMAIL.test(email)) return { ok: false, error: 'Enter a valid email address.' }
  if (!(ROLES as readonly string[]).includes(input.role)) return { ok: false, error: 'Choose a role.' }
  if (input.temporaryPassword.length < 10) return { ok: false, error: 'The temporary password needs at least 10 characters.' }

  const [taken] = await db.select({ id: users.userId }).from(users).where(eq(sql`lower(${users.email})`, email)).limit(1)
  if (taken || (await authUserIdFor(email))) return { ok: false, error: 'An account with this email already exists.' }

  const ctx = await auth.$context
  const hash = await ctx.password.hash(input.temporaryPassword)
  const created = await ctx.internalAdapter.createUser({ email, name: fullName, emailVerified: true }, { method: 'admin' })
  await ctx.internalAdapter.linkAccount({ userId: created.id, providerId: 'credential', accountId: created.id, password: hash })
  const [row] = await db
    .insert(users)
    .values({ role: input.role, organizationName: organizationName || null, fullName, email, passwordHash: hash, createdAt: manilaNow })
    .$returningId()
  await writeAudit({ userId: admin.userId, action: 'CREATE', entityType: 'users', entityId: row.userId, details: { role: input.role } })
  revalidatePath('/admin/users')
  return { ok: true, message: `Account created for ${fullName}. Share the temporary password securely.` }
}

export async function updateStaff(
  userId: number,
  input: { role: string; organizationName: string; isActive: boolean },
): Promise<ActionResult> {
  const admin = await authorize('manageUsers')
  if (!admin) return { ok: false, error: 'Only administrators can change accounts.' }
  if (!(ROLES as readonly string[]).includes(input.role)) return { ok: false, error: 'Choose a role.' }
  const [target] = await db.select().from(users).where(eq(users.userId, userId)).limit(1)
  if (!target) return { ok: false, error: 'Account not found.' }
  if (target.userId === admin.userId && (!input.isActive || input.role !== 'ADMIN')) {
    return { ok: false, error: 'You cannot remove your own administrator access.' }
  }
  await db
    .update(users)
    .set({
      role: input.role,
      organizationName: input.organizationName.trim().slice(0, 100) || null,
      isActive: input.isActive,
      updatedAt: manilaNow,
    })
    .where(eq(users.userId, userId))

  if (target.isActive && !input.isActive) {
    const authId = await authUserIdFor(target.email)
    if (authId) await pool.query("DELETE FROM session WHERE `userId` = ?", [authId])
  }
  const action = target.isActive !== input.isActive ? (input.isActive ? 'ACTIVATE' : 'DEACTIVATE') : 'UPDATE'
  await writeAudit({
    userId: admin.userId,
    action,
    entityType: 'users',
    entityId: userId,
    details: target.role !== input.role ? { from_role: target.role, to_role: input.role } : undefined,
  })
  revalidatePath('/admin/users')
  return { ok: true, message: 'Account updated.' }
}

export async function resetStaffPassword(userId: number, temporaryPassword: string): Promise<ActionResult> {
  const admin = await authorize('manageUsers')
  if (!admin) return { ok: false, error: 'Only administrators can reset passwords.' }
  if (temporaryPassword.length < 10) return { ok: false, error: 'The temporary password needs at least 10 characters.' }
  const [target] = await db.select().from(users).where(eq(users.userId, userId)).limit(1)
  if (!target) return { ok: false, error: 'Account not found.' }
  const authId = await authUserIdFor(target.email)
  if (!authId) return { ok: false, error: 'This account has no sign-in credentials yet.' }
  const ctx = await auth.$context
  const hash = await ctx.password.hash(temporaryPassword)
  await ctx.internalAdapter.updatePassword(authId, hash)
  await pool.query("DELETE FROM session WHERE `userId` = ?", [authId])
  await db.update(users).set({ passwordHash: hash, updatedAt: manilaNow }).where(eq(users.userId, userId))
  await writeAudit({ userId: admin.userId, action: 'UPDATE', entityType: 'users', entityId: userId, details: { password: 'reset by administrator' } })
  return { ok: true, message: `Temporary password set for ${target.fullName}. Their other sessions were signed out.` }
}

export async function updateOwnName(fullName: string): Promise<ActionResult> {
  const me = await authorize()
  if (!me) return { ok: false, error: 'Please sign in again.' }
  const clean = fullName.trim().slice(0, 100)
  if (clean.length < 3) return { ok: false, error: 'Enter your full name.' }
  await db.update(users).set({ fullName: clean, updatedAt: manilaNow }).where(eq(users.userId, me.userId))
  await db.update(authUser).set({ name: clean }).where(eq(sql`lower(${authUser.email})`, me.email.toLowerCase()))
  await writeAudit({ userId: me.userId, action: 'UPDATE', entityType: 'users', entityId: me.userId, details: { field: 'full name' } })
  revalidatePath('/', 'layout')
  return { ok: true, message: 'Profile updated.' }
}

export async function recordPasswordChanged(): Promise<void> {
  const me = await authorize()
  if (!me) return
  await writeAudit({ userId: me.userId, action: 'PASSWORD_CHANGED', entityType: 'users', entityId: me.userId })
}

export async function createOffender(input: {
  firstName: string
  middleName: string
  lastName: string
  alias: string
  sex: string
  birthDate: string
  address: string
}): Promise<ActionResult> {
  const staff = await authorize('manageOffenders')
  if (!staff) return { ok: false, error: 'You do not have permission to add people to the registry.' }
  const firstName = input.firstName.trim().slice(0, 50)
  const lastName = input.lastName.trim().slice(0, 50)
  if (!firstName || !lastName) return { ok: false, error: 'First and last name are required.' }
  const sex = ['M', 'F'].includes(input.sex) ? input.sex : null
  const birthDate = /^\d{4}-\d{2}-\d{2}$/.test(input.birthDate) ? input.birthDate : null
  if (birthDate && Date.parse(birthDate) > Date.now()) return { ok: false, error: 'Birth date cannot be in the future.' }
  const [row] = await db
    .insert(offenders)
    .values({
      firstName,
      lastName,
      middleName: input.middleName.trim().slice(0, 50) || null,
      alias: input.alias.trim().slice(0, 50) || null,
      sex,
      birthDate,
      address: input.address.trim().slice(0, 255) || null,
    })
    .$returningId()
  await writeAudit({ userId: staff.userId, action: 'CREATE', entityType: 'offenders', entityId: row.offenderId })
  revalidatePath('/offenders')
  return { ok: true, message: `${firstName} ${lastName} added to the registry.` }
}

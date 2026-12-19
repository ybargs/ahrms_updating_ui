'use server'

import { and, eq, inArray } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { db, manilaNow } from '@/lib/db'
import { disputes, incidentOffenders } from '@/lib/db/schema'
import { writeAudit } from '@/lib/audit'
import { authorize, type ActionResult } from '@/lib/session'
import { DISPUTE_DECISIONS, OPEN_DISPUTE_STATUSES } from '@/lib/permissions'

export async function fileDispute(incidentOffenderId: number, reason: string): Promise<ActionResult> {
  const staff = await authorize('fileDispute')
  if (!staff) return { ok: false, error: 'You do not have permission to file disputes.' }
  const clean = reason.trim().slice(0, 2000)
  if (clean.length < 20) return { ok: false, error: 'Explain the dispute in at least 20 characters.' }
  const [link] = await db
    .select()
    .from(incidentOffenders)
    .where(eq(incidentOffenders.incidentOffenderId, incidentOffenderId))
    .limit(1)
  if (!link) return { ok: false, error: 'Record not found.' }
  const [open] = await db
    .select({ id: disputes.disputeId })
    .from(disputes)
    .where(and(eq(disputes.incidentOffenderId, incidentOffenderId), inArray(disputes.disputeStatus, OPEN_DISPUTE_STATUSES)))
    .limit(1)
  if (open) return { ok: false, error: 'There is already an open dispute for this person on this case.' }
  const [row] = await db
    .insert(disputes)
    .values({ incidentOffenderId, submittedBy: staff.userId, disputeStatus: 'Submitted', reason: clean, submittedAt: manilaNow })
    .$returningId()
  await writeAudit({
    userId: staff.userId,
    action: 'CREATE',
    entityType: 'disputes',
    entityId: row.disputeId,
    details: { incident_id: link.incidentId },
  })
  revalidatePath(`/incidents/${link.incidentId}`)
  revalidatePath('/disputes')
  revalidatePath('/dashboard')
  return { ok: true, message: 'Dispute submitted for review.' }
}

export async function startDisputeReview(disputeId: number): Promise<ActionResult> {
  const staff = await authorize('reviewDispute')
  if (!staff) return { ok: false, error: 'Only reviewers can review disputes.' }
  const [updated] = await db
    .update(disputes)
    .set({ disputeStatus: 'Under Review', reviewedBy: staff.userId })
    .where(and(eq(disputes.disputeId, disputeId), eq(disputes.disputeStatus, 'Submitted')))
  if (!updated.affectedRows) return { ok: false, error: 'This dispute is no longer awaiting review.' }
  await writeAudit({
    userId: staff.userId,
    action: 'UPDATE',
    entityType: 'disputes',
    entityId: disputeId,
    details: { to_status: 'Under Review' },
  })
  revalidatePath('/disputes')
  revalidatePath('/dashboard')
  return { ok: true, message: 'You are now reviewing this dispute.' }
}

export async function resolveDispute(disputeId: number, decision: string, resolution: string): Promise<ActionResult> {
  const staff = await authorize('reviewDispute')
  if (!staff) return { ok: false, error: 'Only reviewers can resolve disputes.' }
  if (!(DISPUTE_DECISIONS as string[]).includes(decision)) return { ok: false, error: 'Choose a decision.' }
  const clean = resolution.trim().slice(0, 2000)
  if (clean.length < 20) return { ok: false, error: 'Write a resolution of at least 20 characters.' }
  const [updated] = await db
    .update(disputes)
    .set({ disputeStatus: decision, resolution: clean, reviewedBy: staff.userId, reviewedAt: manilaNow })
    .where(and(eq(disputes.disputeId, disputeId), inArray(disputes.disputeStatus, OPEN_DISPUTE_STATUSES)))
  if (!updated.affectedRows) return { ok: false, error: 'This dispute has already been decided.' }
  const [link] = await db
    .select({ incidentId: incidentOffenders.incidentId })
    .from(disputes)
    .innerJoin(incidentOffenders, eq(incidentOffenders.incidentOffenderId, disputes.incidentOffenderId))
    .where(eq(disputes.disputeId, disputeId))
  await writeAudit({
    userId: staff.userId,
    action: 'UPDATE',
    entityType: 'disputes',
    entityId: disputeId,
    details: { to_status: decision, incident_id: link?.incidentId ?? null },
  })
  revalidatePath('/disputes')
  revalidatePath('/dashboard')
  if (link) revalidatePath(`/incidents/${link.incidentId}`)
  return { ok: true, message: `Dispute marked ${decision.toLowerCase()}.` }
}

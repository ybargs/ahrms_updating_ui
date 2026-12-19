'use server'

import { and, eq, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db, manilaNow } from '@/lib/db'
import {
  evidence,
  incidentAnimals,
  incidentOffenders,
  incidents,
  offenders,
  offenseTypes,
} from '@/lib/db/schema'
import { writeAudit } from '@/lib/audit'
import { authorize, type ActionResult } from '@/lib/session'
import { nextStatuses, OFFENDER_ROLES } from '@/lib/permissions'
import { ANIMAL_OUTCOMES, MEDIA_TYPES } from '@/lib/format'

const DENIED: ActionResult = { ok: false, error: 'You do not have permission to do that.' }

function text(value: FormDataEntryValue | null, max: number) {
  const v = typeof value === 'string' ? value.trim() : ''
  return v.length > max ? v.slice(0, max) : v
}

async function incidentExists(id: number) {
  const [row] = await db
    .select({ id: incidents.incidentId, status: incidents.status })
    .from(incidents)
    .where(eq(incidents.incidentId, id))
    .limit(1)
  return row ?? null
}

export type CreateIncidentState = { error?: string; fieldErrors?: Record<string, string> } | undefined

export async function createIncident(_prev: CreateIncidentState, formData: FormData): Promise<CreateIncidentState> {
  const staff = await authorize('createIncident')
  if (!staff) return { error: 'You do not have permission to file incidents.' }

  const offenseTypeId = Number(formData.get('offenseTypeId'))
  const incidentDate = text(formData.get('incidentDate'), 10)
  const location = text(formData.get('location'), 1000)
  const description = text(formData.get('description'), 5000)
  const species = text(formData.get('species'), 50)
  const animalName = text(formData.get('animalName'), 100)

  const fieldErrors: Record<string, string> = {}
  const [type] = Number.isInteger(offenseTypeId)
    ? await db.select().from(offenseTypes).where(eq(offenseTypes.offenseTypeId, offenseTypeId)).limit(1)
    : []
  if (!type) fieldErrors.offenseTypeId = 'Choose an offense type.'
  if (!/^\d{4}-\d{2}-\d{2}$/.test(incidentDate) || Number.isNaN(Date.parse(incidentDate))) {
    fieldErrors.incidentDate = 'Enter the date of the incident.'
  } else if (new Date(`${incidentDate}T00:00:00+08:00`).getTime() > Date.now()) {
    fieldErrors.incidentDate = 'The incident date cannot be in the future.'
  }
  if (location.length < 5) fieldErrors.location = 'Describe where it happened (at least 5 characters).'
  else if (location.length > 100) fieldErrors.location = 'Keep the location under 100 characters.'
  if (description.length < 20) fieldErrors.description = 'Add a narrative of at least 20 characters.'
  if (animalName && !species) fieldErrors.species = 'Add the species for the named animal.'
  if (Object.keys(fieldErrors).length) return { fieldErrors }

  const created = await db.transaction(async (tx) => {
    // Serialize case-number allocation so two reports never share a number: the locking read
    // holds this year's range of case numbers until the transaction ends.
    const year = incidentDate.slice(0, 4)
    const [{ maxNo }] = await tx
      .select({
        maxNo: sql<number>`coalesce(max(cast(substring_index(${incidents.incidentNo}, '-', -1) as unsigned)), 0)`,
      })
      .from(incidents)
      .where(sql`${incidents.incidentNo} like ${`INC-${year}-%`}`)
      .for('update')
    const incidentNo = `INC-${year}-${String(Number(maxNo) + 1).padStart(4, '0')}`
    const [row] = await tx
      .insert(incidents)
      .values({
        incidentNo,
        reportedBy: staff.userId,
        offenseTypeId,
        incidentDate,
        location,
        description,
        status: 'REPORTED',
        createdAt: manilaNow,
      })
      .$returningId()
    if (species) {
      await tx.insert(incidentAnimals).values({ incidentId: row.incidentId, species, name: animalName || null })
    }
    await writeAudit(
      { userId: staff.userId, action: 'CREATE', entityType: 'incidents', entityId: row.incidentId, details: { incident_no: incidentNo } },
      tx,
    )
    return row
  })

  revalidatePath('/incidents')
  revalidatePath('/dashboard')
  redirect(`/incidents/${created.incidentId}?created=1`)
}

export async function updateIncidentStatus(incidentId: number, toStatus: string, note: string): Promise<ActionResult> {
  const staff = await authorize('updateIncidentStatus')
  if (!staff) return DENIED
  const current = await incidentExists(incidentId)
  if (!current) return { ok: false, error: 'Incident not found.' }
  if (!nextStatuses(staff.role, current.status).includes(toStatus as never)) {
    return { ok: false, error: 'That status change is not allowed from the current stage.' }
  }
  const cleanNote = note.trim().slice(0, 500)
  if ((toStatus === 'DISMISSED' || current.status === 'CLOSED') && cleanNote.length < 10) {
    return { ok: false, error: 'Add a short reason (at least 10 characters) for this change.' }
  }
  const changed = await db.transaction(async (tx) => {
    const [moved] = await tx
      .update(incidents)
      .set({ status: toStatus, updatedAt: manilaNow })
      .where(and(eq(incidents.incidentId, incidentId), eq(incidents.status, current.status)))
    // Someone else moved the case after it was read: record nothing.
    if (!moved.affectedRows) return false
    await writeAudit(
      {
        userId: staff.userId,
        action: toStatus === 'VERIFIED' ? 'VERIFY' : toStatus === 'DISMISSED' ? 'DISMISS' : 'UPDATE',
        entityType: 'incidents',
        entityId: incidentId,
        details: { from_status: current.status, to_status: toStatus, note: cleanNote || null },
      },
      tx,
    )
    return true
  })
  if (!changed) return { ok: false, error: 'This case changed while you were working. Refresh and try again.' }
  revalidatePath(`/incidents/${incidentId}`)
  revalidatePath('/incidents')
  revalidatePath('/dashboard')
  return { ok: true, message: 'Status updated.' }
}

export async function addAnimal(incidentId: number, input: { species: string; name: string; outcome: string }): Promise<ActionResult> {
  const staff = await authorize('manageAnimals')
  if (!staff) return DENIED
  if (!(await incidentExists(incidentId))) return { ok: false, error: 'Incident not found.' }
  const species = input.species.trim().slice(0, 50)
  if (species.length < 2) return { ok: false, error: 'Species is required.' }
  const outcome = input.outcome && (ANIMAL_OUTCOMES as readonly string[]).includes(input.outcome) ? input.outcome : null
  const [row] = await db
    .insert(incidentAnimals)
    .values({ incidentId, species, name: input.name.trim().slice(0, 100) || null, conditionOutcome: outcome })
    .$returningId()
  await writeAudit({
    userId: staff.userId,
    action: 'CREATE',
    entityType: 'incident_animals',
    entityId: row.incidentAnimalId,
    details: { incident_id: incidentId, species },
  })
  revalidatePath(`/incidents/${incidentId}`)
  return { ok: true, message: 'Animal added to the case.' }
}

export async function updateAnimalOutcome(incidentAnimalId: number, outcome: string): Promise<ActionResult> {
  const staff = await authorize('manageAnimals')
  if (!staff) return DENIED
  if (!(ANIMAL_OUTCOMES as readonly string[]).includes(outcome)) return { ok: false, error: 'Choose a valid outcome.' }
  const [animal] = await db
    .select()
    .from(incidentAnimals)
    .where(eq(incidentAnimals.incidentAnimalId, incidentAnimalId))
    .limit(1)
  if (!animal) return { ok: false, error: 'Animal record not found.' }
  await db.update(incidentAnimals).set({ conditionOutcome: outcome }).where(eq(incidentAnimals.incidentAnimalId, incidentAnimalId))
  await writeAudit({
    userId: staff.userId,
    action: 'UPDATE',
    entityType: 'incident_animals',
    entityId: incidentAnimalId,
    details: { incident_id: animal.incidentId, from: animal.conditionOutcome, outcome },
  })
  revalidatePath(`/incidents/${animal.incidentId}`)
  revalidatePath('/dashboard')
  return { ok: true, message: 'Outcome recorded.' }
}

export async function addEvidence(
  incidentId: number,
  input: { sourceLink: string; mediaType: string; caption: string },
): Promise<ActionResult> {
  const staff = await authorize('addEvidence')
  if (!staff) return DENIED
  if (!(await incidentExists(incidentId))) return { ok: false, error: 'Incident not found.' }
  const sourceLink = input.sourceLink.trim().slice(0, 500)
  if (sourceLink.length < 3) return { ok: false, error: 'Enter the storage path or link for this evidence.' }
  if (/^\s*javascript:/i.test(sourceLink)) return { ok: false, error: 'That link is not allowed.' }
  if (!MEDIA_TYPES.some((m) => m.value === input.mediaType)) return { ok: false, error: 'Choose a media type.' }
  const [row] = await db
    .insert(evidence)
    .values({
      incidentId,
      uploadedBy: staff.userId,
      sourceLink,
      mediaType: input.mediaType,
      caption: input.caption.trim().slice(0, 255) || null,
      uploadedAt: manilaNow,
    })
    .$returningId()
  await writeAudit({
    userId: staff.userId,
    action: 'CREATE',
    entityType: 'evidence',
    entityId: row.evidenceId,
    details: { incident_id: incidentId, media_type: input.mediaType },
  })
  revalidatePath(`/incidents/${incidentId}`)
  return { ok: true, message: 'Evidence recorded.' }
}

export async function linkOffender(
  incidentId: number,
  input: { offenderId: number; role: string; outcome: string },
): Promise<ActionResult> {
  const staff = await authorize('manageOffenders')
  if (!staff) return DENIED
  if (!(await incidentExists(incidentId))) return { ok: false, error: 'Incident not found.' }
  if (!(OFFENDER_ROLES as readonly string[]).includes(input.role)) return { ok: false, error: 'Choose a role.' }
  const [person] = await db.select({ id: offenders.offenderId }).from(offenders).where(eq(offenders.offenderId, input.offenderId)).limit(1)
  if (!person) return { ok: false, error: 'Choose a person from the registry.' }
  const [existing] = await db
    .select({ id: incidentOffenders.incidentOffenderId })
    .from(incidentOffenders)
    .where(and(eq(incidentOffenders.incidentId, incidentId), eq(incidentOffenders.offenderId, input.offenderId)))
    .limit(1)
  if (existing) return { ok: false, error: 'This person is already linked to the case.' }
  const [row] = await db
    .insert(incidentOffenders)
    .values({ incidentId, offenderId: input.offenderId, role: input.role, outcome: input.outcome.trim().slice(0, 100) || null })
    .$returningId()
  await writeAudit({
    userId: staff.userId,
    action: 'CREATE',
    entityType: 'incident_offenders',
    entityId: row.incidentOffenderId,
    details: { incident_id: incidentId, offender_id: input.offenderId, role: input.role },
  })
  revalidatePath(`/incidents/${incidentId}`)
  return { ok: true, message: 'Person linked to the case.' }
}

export async function updateOffenderOutcome(incidentOffenderId: number, outcome: string): Promise<ActionResult> {
  const staff = await authorize('manageOffenders')
  if (!staff) return DENIED
  const [link] = await db
    .select()
    .from(incidentOffenders)
    .where(eq(incidentOffenders.incidentOffenderId, incidentOffenderId))
    .limit(1)
  if (!link) return { ok: false, error: 'Record not found.' }
  const clean = outcome.trim().slice(0, 100)
  if (clean.length < 3) return { ok: false, error: 'Describe the outcome.' }
  await db.update(incidentOffenders).set({ outcome: clean }).where(eq(incidentOffenders.incidentOffenderId, incidentOffenderId))
  await writeAudit({
    userId: staff.userId,
    action: 'UPDATE',
    entityType: 'incident_offenders',
    entityId: incidentOffenderId,
    details: { incident_id: link.incidentId, outcome: clean },
  })
  revalidatePath(`/incidents/${link.incidentId}`)
  return { ok: true, message: 'Outcome updated.' }
}

import { and, asc, count, desc, eq, inArray, isNull, like as sqlLike, or, sql, type SQL } from 'drizzle-orm'
import { alias } from 'drizzle-orm/mysql-core'
import { db } from '@/lib/db'
import {
  auditLogs,
  disputes,
  evidence,
  incidentAnimals,
  incidentOffenders,
  incidents,
  offenders,
  offenseTypes,
  users,
} from '@/lib/db/schema'
import { INCIDENT_STATUSES, OPEN_DISPUTE_STATUSES } from '@/lib/permissions'
import { OPEN_ANIMAL_OUTCOMES } from '@/lib/format'

export const PAGE_SIZE = 12

function like(q: string) {
  return `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`
}

// ---------- Reference data ----------
export async function getOffenseTypes() {
  return db.select().from(offenseTypes).orderBy(desc(offenseTypes.severityLevel), asc(offenseTypes.name))
}

export async function getOffenseTypeUsage() {
  return db
    .select({
      offenseTypeId: offenseTypes.offenseTypeId,
      name: offenseTypes.name,
      description: offenseTypes.description,
      severityLevel: offenseTypes.severityLevel,
      total: sql<number>`cast(count(${incidents.incidentId}) as signed)`,
      open: sql<number>`cast(coalesce(sum(${incidents.status} in ('REPORTED','UNDER_INVESTIGATION')), 0) as signed)`,
    })
    .from(offenseTypes)
    .leftJoin(incidents, eq(incidents.offenseTypeId, offenseTypes.offenseTypeId))
    // Every selected column is grouped, so servers with ONLY_FULL_GROUP_BY accept it.
    .groupBy(offenseTypes.offenseTypeId, offenseTypes.name, offenseTypes.description, offenseTypes.severityLevel)
    .orderBy(desc(offenseTypes.severityLevel), asc(offenseTypes.name))
}

// ---------- Incidents ----------
export type IncidentFilters = {
  q?: string
  status?: string
  type?: string
  sort?: string
  page?: number
  reportedBy?: number
}

const reporter = alias(users, 'reporter')

export async function listIncidents(f: IncidentFilters) {
  const conditions: (SQL | undefined)[] = []
  const q = f.q?.trim()
  if (q) {
    conditions.push(
      or(
        sqlLike(incidents.incidentNo, like(q)),
        sqlLike(incidents.location, like(q)),
        sqlLike(incidents.description, like(q)),
      ),
    )
  }
  if (f.status && (INCIDENT_STATUSES as readonly string[]).includes(f.status)) {
    conditions.push(eq(incidents.status, f.status))
  }
  const typeId = Number(f.type)
  if (Number.isInteger(typeId) && typeId > 0) conditions.push(eq(incidents.offenseTypeId, typeId))
  if (f.reportedBy) conditions.push(eq(incidents.reportedBy, f.reportedBy))
  const where = and(...conditions)

  const order =
    f.sort === 'oldest'
      ? [asc(incidents.incidentDate), asc(incidents.incidentId)]
      : f.sort === 'updated'
        ? [desc(sql`coalesce(${incidents.updatedAt}, ${incidents.createdAt})`)]
        : f.sort === 'severity'
          ? [desc(offenseTypes.severityLevel), desc(incidents.incidentDate)]
          : [desc(incidents.incidentDate), desc(incidents.incidentId)]

  const page = Math.max(1, f.page ?? 1)

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        incidentId: incidents.incidentId,
        incidentNo: incidents.incidentNo,
        incidentDate: incidents.incidentDate,
        location: incidents.location,
        description: incidents.description,
        status: incidents.status,
        updatedAt: sql<string>`coalesce(${incidents.updatedAt}, ${incidents.createdAt})`,
        offenseType: offenseTypes.name,
        severity: offenseTypes.severityLevel,
        reporterName: reporter.fullName,
        animalCount: sql<number>`(select count(*) from incident_animals a where a.incident_id = ${incidents.incidentId})`,
        openDisputes: sql<number>`(select count(*) from disputes d join incident_offenders l on l.incident_offender_id = d.incident_offender_id where l.incident_id = ${incidents.incidentId} and d.dispute_status in ('Submitted','Under Review'))`,
      })
      .from(incidents)
      .innerJoin(offenseTypes, eq(offenseTypes.offenseTypeId, incidents.offenseTypeId))
      .innerJoin(reporter, eq(reporter.userId, incidents.reportedBy))
      .where(where)
      .orderBy(...order)
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db
      .select({ total: count() })
      .from(incidents)
      .innerJoin(offenseTypes, eq(offenseTypes.offenseTypeId, incidents.offenseTypeId))
      .where(where),
  ])
  return { rows, total, page, pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)) }
}

export type IncidentRow = Awaited<ReturnType<typeof listIncidents>>['rows'][number]

const submitter = alias(users, 'submitter')
const reviewer = alias(users, 'reviewer')
const uploader = alias(users, 'uploader')
const actor = alias(users, 'actor')

export async function getIncidentDetail(id: number) {
  const [incident] = await db
    .select({
      incidentId: incidents.incidentId,
      incidentNo: incidents.incidentNo,
      incidentDate: incidents.incidentDate,
      location: incidents.location,
      description: incidents.description,
      status: incidents.status,
      createdAt: incidents.createdAt,
      updatedAt: incidents.updatedAt,
      offenseTypeId: incidents.offenseTypeId,
      offenseType: offenseTypes.name,
      offenseDescription: offenseTypes.description,
      severity: offenseTypes.severityLevel,
      reporterId: reporter.userId,
      reporterName: reporter.fullName,
      reporterRole: reporter.role,
      reporterOrg: reporter.organizationName,
    })
    .from(incidents)
    .innerJoin(offenseTypes, eq(offenseTypes.offenseTypeId, incidents.offenseTypeId))
    .innerJoin(reporter, eq(reporter.userId, incidents.reportedBy))
    .where(eq(incidents.incidentId, id))
    .limit(1)
  if (!incident) return null

  const [people, animals, files, disputeRows, timeline] = await Promise.all([
    db
      .select({
        incidentOffenderId: incidentOffenders.incidentOffenderId,
        role: incidentOffenders.role,
        outcome: incidentOffenders.outcome,
        offenderId: offenders.offenderId,
        firstName: offenders.firstName,
        middleName: offenders.middleName,
        lastName: offenders.lastName,
        alias: offenders.alias,
        sex: offenders.sex,
        birthDate: offenders.birthDate,
        address: offenders.address,
      })
      .from(incidentOffenders)
      .innerJoin(offenders, eq(offenders.offenderId, incidentOffenders.offenderId))
      .where(eq(incidentOffenders.incidentId, id))
      .orderBy(asc(incidentOffenders.incidentOffenderId)),
    db
      .select()
      .from(incidentAnimals)
      .where(eq(incidentAnimals.incidentId, id))
      .orderBy(asc(incidentAnimals.incidentAnimalId)),
    db
      .select({
        evidenceId: evidence.evidenceId,
        sourceLink: evidence.sourceLink,
        mediaType: evidence.mediaType,
        caption: evidence.caption,
        uploadedAt: evidence.uploadedAt,
        uploaderName: uploader.fullName,
      })
      .from(evidence)
      .innerJoin(uploader, eq(uploader.userId, evidence.uploadedBy))
      .where(eq(evidence.incidentId, id))
      .orderBy(desc(evidence.uploadedAt)),
    db
      .select({
        disputeId: disputes.disputeId,
        incidentOffenderId: disputes.incidentOffenderId,
        disputeStatus: disputes.disputeStatus,
        reason: disputes.reason,
        resolution: disputes.resolution,
        submittedAt: disputes.submittedAt,
        reviewedAt: disputes.reviewedAt,
        submitterName: submitter.fullName,
        reviewerName: reviewer.fullName,
        offenderFirst: offenders.firstName,
        offenderLast: offenders.lastName,
      })
      .from(disputes)
      .innerJoin(incidentOffenders, eq(incidentOffenders.incidentOffenderId, disputes.incidentOffenderId))
      .innerJoin(offenders, eq(offenders.offenderId, incidentOffenders.offenderId))
      .innerJoin(submitter, eq(submitter.userId, disputes.submittedBy))
      .leftJoin(reviewer, eq(reviewer.userId, disputes.reviewedBy))
      .where(eq(incidentOffenders.incidentId, id))
      .orderBy(desc(disputes.submittedAt)),
    db
      .select({
        logId: auditLogs.logId,
        action: auditLogs.action,
        entityType: auditLogs.entityType,
        loggedAt: auditLogs.loggedAt,
        details: auditLogs.detailsJson,
        actorName: actor.fullName,
        actorRole: actor.role,
      })
      .from(auditLogs)
      .leftJoin(actor, eq(actor.userId, auditLogs.userId))
      .where(
        or(
          and(eq(auditLogs.entityType, 'incidents'), eq(auditLogs.entityId, String(id))),
          sql`json_unquote(json_extract(${auditLogs.detailsJson}, '$.incident_id')) = ${String(id)}`,
        ),
      )
      .orderBy(desc(auditLogs.loggedAt))
      .limit(40),
  ])

  return { incident, people, animals, files, disputes: disputeRows, timeline }
}

export type IncidentDetail = NonNullable<Awaited<ReturnType<typeof getIncidentDetail>>>

export async function listOffenderOptions() {
  return db
    .select({
      offenderId: offenders.offenderId,
      firstName: offenders.firstName,
      middleName: offenders.middleName,
      lastName: offenders.lastName,
      alias: offenders.alias,
    })
    .from(offenders)
    .orderBy(asc(offenders.lastName), asc(offenders.firstName))
}

// ---------- Dashboards ----------
export async function getStatusCounts(reportedBy?: number) {
  const rows = await db
    .select({ status: incidents.status, n: count() })
    .from(incidents)
    .where(reportedBy ? eq(incidents.reportedBy, reportedBy) : undefined)
    .groupBy(incidents.status)
  const map = Object.fromEntries(INCIDENT_STATUSES.map((s) => [s, 0])) as Record<string, number>
  for (const r of rows) map[r.status] = r.n
  return map
}

export async function getDisputeCounts() {
  const rows = await db.select({ s: disputes.disputeStatus, n: count() }).from(disputes).groupBy(disputes.disputeStatus)
  return Object.fromEntries(rows.map((r) => [r.s, r.n])) as Record<string, number>
}

export async function getStaffCounts() {
  const [row] = await db
    .select({
      active: sql<number>`cast(coalesce(sum(${users.isActive} = 1), 0) as signed)`,
      inactive: sql<number>`cast(coalesce(sum(${users.isActive} = 0), 0) as signed)`,
    })
    .from(users)
  return row
}

export async function getRecentActivity(opts: { userId?: number; limit?: number } = {}) {
  return db
    .select({
      logId: auditLogs.logId,
      action: auditLogs.action,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      loggedAt: auditLogs.loggedAt,
      details: auditLogs.detailsJson,
      actorName: actor.fullName,
      actorRole: actor.role,
      incidentNo: sql<string | null>`(select i.incident_no from incidents i where ${auditLogs.entityType} = 'incidents' and i.incident_id = cast(${auditLogs.entityId} as unsigned))`,
    })
    .from(auditLogs)
    .leftJoin(actor, eq(actor.userId, auditLogs.userId))
    .where(opts.userId ? eq(auditLogs.userId, opts.userId) : sql`${auditLogs.action} <> 'VIEW'`)
    .orderBy(desc(auditLogs.loggedAt), desc(auditLogs.logId))
    .limit(opts.limit ?? 8)
}

export async function getQueue(statuses: string[], limit = 5) {
  return db
    .select({
      incidentId: incidents.incidentId,
      incidentNo: incidents.incidentNo,
      incidentDate: incidents.incidentDate,
      location: incidents.location,
      status: incidents.status,
      offenseType: offenseTypes.name,
      severity: offenseTypes.severityLevel,
      createdAt: incidents.createdAt,
    })
    .from(incidents)
    .innerJoin(offenseTypes, eq(offenseTypes.offenseTypeId, incidents.offenseTypeId))
    .where(inArray(incidents.status, statuses))
    .orderBy(desc(offenseTypes.severityLevel), asc(incidents.createdAt))
    .limit(limit)
}

export async function getAnimalsNeedingUpdate(limit = 6) {
  const where = or(isNull(incidentAnimals.conditionOutcome), inArray(incidentAnimals.conditionOutcome, OPEN_ANIMAL_OUTCOMES))
  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        incidentAnimalId: incidentAnimals.incidentAnimalId,
        species: incidentAnimals.species,
        name: incidentAnimals.name,
        conditionOutcome: incidentAnimals.conditionOutcome,
        incidentId: incidents.incidentId,
        incidentNo: incidents.incidentNo,
        location: incidents.location,
      })
      .from(incidentAnimals)
      .innerJoin(incidents, eq(incidents.incidentId, incidentAnimals.incidentId))
      .where(where)
      .orderBy(desc(incidents.incidentDate))
      .limit(limit),
    db.select({ total: count() }).from(incidentAnimals).where(where),
  ])
  return { rows, total }
}

export async function getAnimalOutcomeSummary() {
  return db
    .select({ outcome: sql<string>`coalesce(${incidentAnimals.conditionOutcome}, 'Not yet recorded')`, n: count() })
    .from(incidentAnimals)
    .groupBy(sql`1`)
    .orderBy(desc(count()))
}

// ---------- Disputes ----------
export async function listDisputes(filter: 'open' | 'resolved' | 'all' = 'open') {
  const where =
    filter === 'open'
      ? inArray(disputes.disputeStatus, OPEN_DISPUTE_STATUSES)
      : filter === 'resolved'
        ? sql`${disputes.disputeStatus} not in ('Submitted','Under Review')`
        : undefined
  return db
    .select({
      disputeId: disputes.disputeId,
      disputeStatus: disputes.disputeStatus,
      reason: disputes.reason,
      resolution: disputes.resolution,
      submittedAt: disputes.submittedAt,
      reviewedAt: disputes.reviewedAt,
      submitterName: submitter.fullName,
      reviewerName: reviewer.fullName,
      offenderFirst: offenders.firstName,
      offenderLast: offenders.lastName,
      offenderRole: incidentOffenders.role,
      incidentId: incidents.incidentId,
      incidentNo: incidents.incidentNo,
      incidentStatus: incidents.status,
    })
    .from(disputes)
    .innerJoin(incidentOffenders, eq(incidentOffenders.incidentOffenderId, disputes.incidentOffenderId))
    .innerJoin(offenders, eq(offenders.offenderId, incidentOffenders.offenderId))
    .innerJoin(incidents, eq(incidents.incidentId, incidentOffenders.incidentId))
    .innerJoin(submitter, eq(submitter.userId, disputes.submittedBy))
    .leftJoin(reviewer, eq(reviewer.userId, disputes.reviewedBy))
    .where(where)
    .orderBy(filter === 'open' ? asc(disputes.submittedAt) : desc(sql`coalesce(${disputes.reviewedAt}, ${disputes.submittedAt})`))
}

export type DisputeRow = Awaited<ReturnType<typeof listDisputes>>[number]

// ---------- Audit ----------
export async function listAudit(f: { action?: string; entity?: string; user?: string; page?: number }) {
  const conditions: (SQL | undefined)[] = []
  if (f.action) conditions.push(eq(auditLogs.action, f.action))
  if (f.entity) conditions.push(eq(auditLogs.entityType, f.entity))
  const uid = Number(f.user)
  if (Number.isInteger(uid) && uid > 0) conditions.push(eq(auditLogs.userId, uid))
  const where = and(...conditions)
  const page = Math.max(1, f.page ?? 1)
  const size = 25
  const [rows, [{ total }], actions, entities] = await Promise.all([
    db
      .select({
        logId: auditLogs.logId,
        action: auditLogs.action,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        loggedAt: auditLogs.loggedAt,
        requestId: auditLogs.requestId,
        details: auditLogs.detailsJson,
        actorName: actor.fullName,
        actorRole: actor.role,
      })
      .from(auditLogs)
      .leftJoin(actor, eq(actor.userId, auditLogs.userId))
      .where(where)
      .orderBy(desc(auditLogs.loggedAt), desc(auditLogs.logId))
      .limit(size)
      .offset((page - 1) * size),
    db.select({ total: count() }).from(auditLogs).where(where),
    db.selectDistinct({ v: auditLogs.action }).from(auditLogs).orderBy(asc(auditLogs.action)),
    db.selectDistinct({ v: auditLogs.entityType }).from(auditLogs).orderBy(asc(auditLogs.entityType)),
  ])
  return {
    rows,
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / size)),
    actions: actions.map((a) => a.v),
    entities: entities.map((e) => e.v),
  }
}

// ---------- Offenders ----------
export async function listOffenders(q?: string) {
  const term = q?.trim()
  return db
    .select({
      offenderId: offenders.offenderId,
      firstName: offenders.firstName,
      middleName: offenders.middleName,
      lastName: offenders.lastName,
      alias: offenders.alias,
      sex: offenders.sex,
      birthDate: offenders.birthDate,
      address: offenders.address,
      incidentCount: sql<number>`(select count(*) from incident_offenders l where l.offender_id = ${offenders.offenderId})`,
      lastIncident: sql<string | null>`(select date_format(max(i.incident_date), '%Y-%m-%d') from incident_offenders l join incidents i on i.incident_id = l.incident_id where l.offender_id = ${offenders.offenderId})`,
    })
    .from(offenders)
    .where(
      term
        ? or(
            sqlLike(offenders.firstName, like(term)),
            sqlLike(offenders.lastName, like(term)),
            sqlLike(offenders.alias, like(term)),
            sqlLike(offenders.address, like(term)),
          )
        : undefined,
    )
    .orderBy(asc(offenders.lastName), asc(offenders.firstName))
}

export async function getOffender(id: number) {
  const [offender] = await db.select().from(offenders).where(eq(offenders.offenderId, id)).limit(1)
  if (!offender) return null
  const links = await db
    .select({
      incidentOffenderId: incidentOffenders.incidentOffenderId,
      role: incidentOffenders.role,
      outcome: incidentOffenders.outcome,
      incidentId: incidents.incidentId,
      incidentNo: incidents.incidentNo,
      incidentDate: incidents.incidentDate,
      location: incidents.location,
      status: incidents.status,
      offenseType: offenseTypes.name,
    })
    .from(incidentOffenders)
    .innerJoin(incidents, eq(incidents.incidentId, incidentOffenders.incidentId))
    .innerJoin(offenseTypes, eq(offenseTypes.offenseTypeId, incidents.offenseTypeId))
    .where(eq(incidentOffenders.offenderId, id))
    .orderBy(desc(incidents.incidentDate))
  return { offender, links }
}

// ---------- Staff ----------
export async function listStaff() {
  return db
    .select({
      userId: users.userId,
      role: users.role,
      organizationName: users.organizationName,
      fullName: users.fullName,
      email: users.email,
      isActive: users.isActive,
      createdAt: users.createdAt,
      lastLoginAt: users.lastLoginAt,
    })
    .from(users)
    .orderBy(asc(users.role), asc(users.fullName))
}

export async function getStaffContribution(userId: number) {
  const [row] = await db
    .select({
      reported: sql<number>`(select count(*) from incidents where reported_by = ${userId})`,
      evidence: sql<number>`(select count(*) from evidence where uploaded_by = ${userId})`,
      disputesFiled: sql<number>`(select count(*) from disputes where submitted_by = ${userId})`,
      disputesReviewed: sql<number>`(select count(*) from disputes where reviewed_by = ${userId})`,
    })
    .from(sql`(select 1) as one`)
  return row
}

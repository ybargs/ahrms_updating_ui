import {
  bigint,
  boolean,
  char,
  date,
  customType,
  datetime,
  int,
  mysqlTable,
  text,
  tinyint,
  varchar,
} from 'drizzle-orm/mysql-core'

// ---- Better Auth tables (camelCase columns are Better Auth defaults) ----
export const user = mysqlTable('user', {
  id: varchar('id', { length: 36 }).primaryKey(),
  name: text('name').notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  createdAt: datetime('createdAt').notNull(),
  updatedAt: datetime('updatedAt').notNull(),
})

// ---- AHRMS tables (mirrors github.com/ybargs/ahrms_updating_ui sql/01_schema.sql) ----
// Timestamps are stored without time zone in Philippine local time, so they are read as strings.
// MariaDB (XAMPP) stores JSON as LONGTEXT and hands it back as a string; MySQL 8 hands back an object.
// A row whose text is not valid JSON (for example one edited by hand in phpMyAdmin) is kept as { text }
// so one bad row cannot take down the dashboard or the audit log.
export function parseJsonColumn(value: unknown): Record<string, unknown> | null {
  if (value === null || value === undefined || value === '') return null
  if (typeof value !== 'string') return value as Record<string, unknown>
  try {
    const parsed: unknown = JSON.parse(value)
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : { value: parsed }
  } catch {
    return { text: value }
  }
}

const jsonText = customType<{ data: Record<string, unknown> | null; driverData: string | object | null }>({
  dataType: () => 'json',
  toDriver: (value) => JSON.stringify(value),
  fromDriver: parseJsonColumn,
})

const ts = (name: string) => datetime(name, { mode: 'string' })

export const users = mysqlTable('users', {
  userId: int('user_id').primaryKey().autoincrement(),
  role: varchar('role', { length: 30 }).notNull(),
  organizationName: varchar('organization_name', { length: 100 }),
  fullName: varchar('full_name', { length: 100 }).notNull(),
  email: varchar('email', { length: 100 }).notNull(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: ts('created_at').notNull(),
  updatedAt: ts('updated_at'),
  lastLoginAt: ts('last_login_at'),
})

export const offenders = mysqlTable('offenders', {
  offenderId: int('offender_id').primaryKey().autoincrement(),
  firstName: varchar('first_name', { length: 100 }).notNull(),
  middleName: varchar('middle_name', { length: 100 }),
  lastName: varchar('last_name', { length: 100 }).notNull(),
  alias: varchar('alias', { length: 100 }),
  birthDate: date('birth_date', { mode: 'string' }),
  sex: char('sex', { length: 1 }),
  address: varchar('address', { length: 250 }),
})

export const offenseTypes = mysqlTable('offense_types', {
  offenseTypeId: int('offense_type_id').primaryKey().autoincrement(),
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description'),
  severityLevel: tinyint('severity_level').notNull(),
})

export const incidents = mysqlTable('incidents', {
  incidentId: int('incident_id').primaryKey().autoincrement(),
  incidentNo: varchar('incident_no', { length: 15 }).notNull(),
  reportedBy: int('reported_by').notNull(),
  offenseTypeId: int('offense_type_id').notNull(),
  incidentDate: date('incident_date', { mode: 'string' }).notNull(),
  location: varchar('location', { length: 100 }).notNull(),
  description: text('description').notNull(),
  status: varchar('status', { length: 30 }).notNull(),
  createdAt: ts('created_at').notNull(),
  updatedAt: ts('updated_at'),
})

export const incidentOffenders = mysqlTable('incident_offenders', {
  incidentOffenderId: int('incident_offender_id').primaryKey().autoincrement(),
  incidentId: int('incident_id').notNull(),
  offenderId: int('offender_id').notNull(),
  role: varchar('role', { length: 30 }).notNull(),
  outcome: varchar('outcome', { length: 100 }),
})

export const incidentAnimals = mysqlTable('incident_animals', {
  incidentAnimalId: int('incident_animal_id').primaryKey().autoincrement(),
  incidentId: int('incident_id').notNull(),
  species: varchar('species', { length: 60 }).notNull(),
  name: varchar('name', { length: 100 }),
  conditionOutcome: varchar('condition_outcome', { length: 100 }),
})

export const evidence = mysqlTable('evidence', {
  evidenceId: int('evidence_id').primaryKey().autoincrement(),
  incidentId: int('incident_id').notNull(),
  uploadedBy: int('uploaded_by').notNull(),
  sourceLink: varchar('source_link', { length: 500 }).notNull(),
  mediaType: varchar('media_type', { length: 100 }).notNull(),
  caption: varchar('caption', { length: 500 }),
  uploadedAt: ts('uploaded_at').notNull(),
})

export const disputes = mysqlTable('disputes', {
  disputeId: int('dispute_id').primaryKey().autoincrement(),
  incidentOffenderId: int('incident_offender_id').notNull(),
  submittedBy: int('submitted_by').notNull(),
  reviewedBy: int('reviewed_by'),
  disputeStatus: varchar('dispute_status', { length: 30 }).notNull(),
  reason: text('reason').notNull(),
  resolution: text('resolution'),
  submittedAt: ts('submitted_at').notNull(),
  reviewedAt: ts('reviewed_at'),
})

export const auditLogs = mysqlTable('audit_logs', {
  logId: bigint('log_id', { mode: 'number' }).primaryKey().autoincrement(),
  userId: int('user_id'),
  action: varchar('action', { length: 50 }).notNull(),
  entityType: varchar('entity_type', { length: 50 }).notNull(),
  entityId: varchar('entity_id', { length: 64 }),
  loggedAt: ts('logged_at').notNull(),
  requestId: varchar('request_id', { length: 64 }),
  detailsJson: jsonText('details_json'),
})

export type Staff = typeof users.$inferSelect

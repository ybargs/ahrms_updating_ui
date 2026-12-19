import crypto from 'node:crypto'
import { db, manilaNow } from '@/lib/db'
import { auditLogs } from '@/lib/db/schema'

type Executor = Pick<typeof db, 'insert'>

export async function writeAudit(
  entry: {
    userId: number
    action: string
    entityType: string
    entityId: number | string | null
    details?: Record<string, unknown>
  },
  executor: Executor = db,
) {
  await executor.insert(auditLogs).values({
    userId: entry.userId,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId === null ? null : String(entry.entityId),
    loggedAt: manilaNow,
    requestId: crypto.randomBytes(8).toString('hex'),
    detailsJson: entry.details ?? null,
  })
}

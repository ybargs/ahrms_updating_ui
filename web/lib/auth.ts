import { betterAuth } from 'better-auth'
import crypto from 'node:crypto'
import type { RowDataPacket } from 'mysql2'
import { pool } from '@/lib/db'

async function findStaff(betterAuthUserId: string) {
  const [rows] = await pool.query<(RowDataPacket & { user_id: number; is_active: number })[]>(
    'SELECT s.user_id, s.is_active FROM users s JOIN `user` u ON lower(u.email) = lower(s.email) WHERE u.id = ?',
    [betterAuthUserId],
  )
  const row = rows[0]
  return row ? { user_id: row.user_id, is_active: Boolean(row.is_active) } : null
}

async function audit(userId: number | null, action: string, details: Record<string, unknown>) {
  await pool.query(
    `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, logged_at, request_id, details_json)
     VALUES (?, ?, 'users', ?, UTC_TIMESTAMP() + INTERVAL 8 HOUR, ?, ?)`,
    [userId, action, userId ? String(userId) : null, crypto.randomBytes(8).toString('hex'), JSON.stringify(details)],
  )
}

export const auth = betterAuth({
  database: pool,
  baseURL:
    process.env.BETTER_AUTH_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : process.env.V0_RUNTIME_URL),
  emailAndPassword: {
    enabled: true,
    // Staff accounts are provisioned by administrators only.
    disableSignUp: true,
    minPasswordLength: 10,
    revokeSessionsOnPasswordReset: true,
    async sendResetPassword({ user, url }) {
      // No email provider is connected yet. The request is recorded for administrators;
      // in development the link is printed to the server log so the flow can be tested.
      const staff = await findStaff(user.id)
      await audit(staff?.user_id ?? null, 'PASSWORD_RESET_REQUESTED', { channel: 'email' })
      if (process.env.NODE_ENV === 'development') {
        console.info(`[AHRMS] Password reset link for ${user.email}: ${url}`)
      }
    },
  },
  databaseHooks: {
    session: {
      create: {
        async before(session) {
          const staff = await findStaff(session.userId)
          // Deactivated or unmapped accounts may not start a session.
          if (!staff || !staff.is_active) return false
          return { data: session }
        },
        async after(session) {
          const staff = await findStaff(session.userId)
          if (!staff) return
          await pool.query('UPDATE users SET last_login_at = UTC_TIMESTAMP() + INTERVAL 8 HOUR WHERE user_id = ?', [
            staff.user_id,
          ])
          await audit(staff.user_id, 'LOGIN', { result: 'success' })
        },
      },
    },
  },
  trustedOrigins: [
    ...(process.env.NODE_ENV === 'development'
      ? [
          'http://localhost:3000',
          ...(process.env.V0_RUNTIME_URL ? [process.env.V0_RUNTIME_URL] : []),
          ...(process.env.V0_DEV_APP_URL ? [process.env.V0_DEV_APP_URL] : []),
          ...(process.env.V0_BUILD_URL ? [process.env.V0_BUILD_URL] : []),
          ...(process.env.V0_SANDBOX_URL ? [process.env.V0_SANDBOX_URL] : []),
        ]
      : []),
    ...(process.env.NODE_ENV === 'production'
      ? [
          ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
          ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
            ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
            : []),
        ]
      : []),
  ],
  session: {
    expiresIn: 60 * 60 * 12,
    updateAge: 60 * 60,
  },
  ...(process.env.NODE_ENV === 'development'
    ? {
        advanced: {
          // Required by the cross-site v0 preview iframe. Without these
          // attributes, login succeeds but the next request appears signed out.
          defaultCookieAttributes: {
            sameSite: 'none' as const,
            secure: true,
          },
        },
      }
    : {}),
})

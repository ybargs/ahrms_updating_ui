// Gives every active staff member in the AHRMS `users` table a Better Auth sign-in with LOGIN_PASSWORD.
// Deactivated staff get none, so they cannot sign in even if reactivated by mistake in phpMyAdmin.
// Staff who already have a login are skipped, so it is safe to run again after adding people in phpMyAdmin.
// Run scripts/migrate-auth.mjs first.
// Usage: DATABASE_URL=mysql://root:@localhost:3306/ahrms LOGIN_PASSWORD='...' node scripts/create-logins.mjs
import crypto from 'node:crypto'
import mysql from 'mysql2/promise'
import { hashPassword } from 'better-auth/crypto'

const PASSWORD = process.env.LOGIN_PASSWORD
if (!PASSWORD || PASSWORD.length < 10) throw new Error('Set LOGIN_PASSWORD (10+ characters, the app minimum)')

const conn = await mysql.createConnection({ uri: process.env.DATABASE_URL })
try {
  await conn.beginTransaction()
  const [staff] = await conn.query('SELECT full_name, email FROM users WHERE is_active = 1')
  const hash = await hashPassword(PASSWORD)
  let created = 0
  for (const u of staff) {
    const [exists] = await conn.query('SELECT 1 FROM `user` WHERE lower(email) = lower(?)', [u.email])
    if (exists.length) continue
    const id = crypto.randomUUID()
    await conn.query(
      'INSERT INTO `user` (id, name, email, emailVerified, createdAt, updatedAt) VALUES (?, ?, ?, true, NOW(), NOW())',
      [id, u.full_name, u.email.toLowerCase()],
    )
    await conn.query(
      'INSERT INTO account (id, accountId, providerId, userId, password, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, NOW(), NOW())',
      [crypto.randomUUID(), id, 'credential', id, hash],
    )
    created++
  }
  await conn.commit()
  console.log(`logins created: ${created} (${staff.length - created} already had one)`)
} catch (e) {
  await conn.rollback()
  throw e
} finally {
  await conn.end()
}

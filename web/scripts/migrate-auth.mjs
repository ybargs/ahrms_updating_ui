// Creates Better Auth's own tables (user, session, account, verification) in the AHRMS MySQL
// database, using Better Auth's migration API with the options that matter to the schema.
// The group's 9 tables are not touched, and tables that already exist are left alone.
//
// Better Auth writes its date columns as TIMESTAMP. On XAMPP's MariaDB (explicit_defaults_for_timestamp
// off, strict sql_mode) a NOT NULL TIMESTAMP without a default is rejected ("Invalid default value"),
// so the generated SQL is run with DATETIME instead, which has no such implicit defaults.
// Usage: node --env-file=.env.local scripts/migrate-auth.mjs
import mysql from 'mysql2/promise'
import { betterAuth } from 'better-auth'
import { getMigrations } from 'better-auth/db/migration'

const pool = mysql.createPool({ uri: process.env.DATABASE_URL })
try {
  const options = { database: pool, emailAndPassword: { enabled: true } }
  betterAuth(options)
  const { toBeCreated, toBeAdded, compileMigrations } = await getMigrations(options)
  console.log('tables to create:', toBeCreated.map((t) => t.table).join(', ') || 'none')
  console.log('tables to alter:', toBeAdded.map((t) => t.table).join(', ') || 'none')
  const statements = (await compileMigrations())
    .split(/;\s*(?:\n|$)/)
    .map((s) => s.trim())
    .filter(Boolean)
    // Lowercase `timestamp` is the column type; CURRENT_TIMESTAMP defaults are uppercase and stay.
    .map((s) => s.replace(/\btimestamp\b/g, 'datetime'))
  for (const statement of statements) await pool.query(statement)
  console.log(statements.length ? `done: ${statements.length} statements` : 'nothing to do')
} finally {
  await pool.end()
}

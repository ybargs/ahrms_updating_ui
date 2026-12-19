import { drizzle } from 'drizzle-orm/mysql2'
import { sql } from 'drizzle-orm'
import mysql from 'mysql2/promise'
import * as schema from './schema'

const globalForDb = globalThis as unknown as { ahrmsPool?: mysql.Pool }

// DATABASE_URL looks like mysql://root:@localhost:3306/ahrms (XAMPP's default root login has no password).
export const pool = globalForDb.ahrmsPool ?? mysql.createPool({ uri: process.env.DATABASE_URL, connectionLimit: 10 })
if (process.env.NODE_ENV !== 'production') globalForDb.ahrmsPool = pool

export const db = drizzle(pool, { schema, mode: 'default' })

/**
 * Records are kept in Philippine local time to match the seeded data. UTC+8 is used directly
 * (the Philippines has no daylight saving), so MySQL's time zone tables are not needed.
 */
export const manilaNow = sql`(UTC_TIMESTAMP() + INTERVAL 8 HOUR)`

import { reseedTestDb } from '../setup/sql-files'

/** Restores the seeded records after a test file that writes, so later files see the group's data again. */
export async function resetDb() {
  await reseedTestDb(process.env.DATABASE_URL!)
}

// Rebuilds the test database from the group's SQL files before the suite runs.
import { buildTestDb } from './sql-files'

export default async function setup() {
  if (process.env.SKIP_DB_SETUP) return
  await buildTestDb(process.env.TEST_DATABASE_URL ?? 'mysql://root:@127.0.0.1:3306/ahrms_test')
}

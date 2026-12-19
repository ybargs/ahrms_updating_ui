// Runs the group's own SQL files (../sql) against the test database named in the URL.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import mysql from 'mysql2/promise'

export const WEB_ROOT = path.resolve(__dirname, '../..')
const SQL_DIR = process.env.AHRMS_SQL_DIR ?? path.resolve(WEB_ROOT, '../sql')
export const TEST_LOGIN_PASSWORD = 'AhrmsDemo!2026'

/** Reads a group SQL file and points its `ahrms` database name at the test database instead. */
function sqlFor(file: string, database: string) {
  return fs
    .readFileSync(path.join(SQL_DIR, file), 'utf8')
    .replace(/\b(DATABASE(?: IF EXISTS)?|USE)\s+ahrms\b/g, `$1 ${database}`)
}

async function run(url: string, sql: string) {
  const u = new URL(url)
  const conn = await mysql.createConnection({
    host: u.hostname,
    port: Number(u.port || 3306),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    multipleStatements: true,
  })
  try {
    await conn.query(sql)
  } finally {
    await conn.end()
  }
}

function databaseOf(url: string) {
  const name = new URL(url).pathname.slice(1)
  if (!/^ahrms_test\w*$/.test(name)) throw new Error(`Refusing to rebuild "${name}": test databases must be named ahrms_test…`)
  return name
}

function node(script: string, url: string) {
  execFileSync('node', [path.join(WEB_ROOT, 'scripts', script)], {
    env: { ...process.env, DATABASE_URL: url, LOGIN_PASSWORD: TEST_LOGIN_PASSWORD },
    stdio: 'ignore',
  })
}

/** Drops and recreates the test database from sql/01_schema.sql and sql/02_seed_data.sql, then adds logins. */
export async function buildTestDb(url: string) {
  const db = databaseOf(url)
  await run(url, sqlFor('01_schema.sql', db))
  await run(url, sqlFor('02_seed_data.sql', db))
  node('migrate-auth.mjs', url)
  node('create-logins.mjs', url)
}

/** Restores the seeded rows (the seed file truncates its own tables first) and the logins. */
export async function reseedTestDb(url: string) {
  const db = databaseOf(url)
  await run(
    url,
    `USE ${db}; SET FOREIGN_KEY_CHECKS = 0; TRUNCATE TABLE session; TRUNCATE TABLE account; TRUNCATE TABLE verification; TRUNCATE TABLE \`user\`; SET FOREIGN_KEY_CHECKS = 1;`,
  )
  await run(url, sqlFor('02_seed_data.sql', db))
  node('create-logins.mjs', url)
}

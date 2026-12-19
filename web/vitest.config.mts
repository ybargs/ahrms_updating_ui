import path from 'node:path'
import { defineConfig } from 'vitest/config'

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'mysql://root:@127.0.0.1:3306/ahrms_test'

export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname) } },
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.{ts,tsx}'],
    setupFiles: ['tests/setup/next-mocks.ts'],
    globalSetup: ['tests/setup/db.ts'],
    env: { DATABASE_URL: TEST_DATABASE_URL, TEST_DATABASE_URL, BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret', BETTER_AUTH_URL: 'http://localhost:3000' },
    // One shared database: run files one at a time so writes in one file never race another.
    fileParallelism: false,
    testTimeout: 20000,
  },
})

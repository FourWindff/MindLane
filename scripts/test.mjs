/* eslint-env node */

/**
 * Test runner: runs Vitest with the current Node.js runtime.
 */
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const vitestPath = path.join(rootDir, 'node_modules', 'vitest', 'vitest.mjs')

const result = spawnSync(process.execPath, [vitestPath, ...process.argv.slice(2)], {
  stdio: 'inherit',
  cwd: rootDir,
  env: {
    ...process.env,
    NODE_OPTIONS: '--max-old-space-size=4096',
  },
})

process.exit(result.status ?? 1)

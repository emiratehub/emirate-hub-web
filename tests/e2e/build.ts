/** `npm run e2e:build` (#205): the normal build, with the browser tests' own folders (tests/e2e/dirs.ts). */
import { spawnSync } from 'node:child_process'

import { withE2eDirs } from './dirs'

const env = { ...process.env }
withE2eDirs(env)
const { status } = spawnSync('npm', ['run', 'build'], { stdio: 'inherit', env })
process.exit(status ?? 1)

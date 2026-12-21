/**
 * `npm run release:pack -- --version v2026.12.22-1 [--commit <sha>]` (REQ-060, ADR-0030). After `next build`, puts
 * the standalone server, static and public files and release.json into release-<version>.tar.gz.
 */
import { parseArgs } from 'node:util'

import { packRelease } from '../../src/release/pack'

const { values } = parseArgs({ options: { version: { type: 'string' }, commit: { type: 'string', default: process.env.GITHUB_SHA ?? 'local' } } })
if (!values.version) throw new Error('Say which version: --version v2026.12.22-1')
packRelease({ root: process.cwd(), version: values.version, commit: values.commit ?? 'local', now: new Date() }).then(
  (out) => console.log(`Packed ${out}`),
  (error: Error) => {
    console.error(error.message)
    process.exit(1)
  },
)

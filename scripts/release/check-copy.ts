/**
 * `npm run release:check-copy -- --dir FOLDER` (REQ-060, ADR-0030 Q96). Stops the release build when the saved
 * copy fetched from the live site can't be built from.
 */
import { parseArgs } from 'node:util'

import { checkCopy } from '../../src/release/check-copy'

const { values } = parseArgs({ options: { dir: { type: 'string' } } })
if (!values.dir) throw new Error('Say where the copy is: --dir FOLDER')
checkCopy(values.dir).then((result) => {
  if (result.ok) console.log('The saved copy can be built from.')
  else {
    console.error(result.reason)
    process.exit(1)
  }
})

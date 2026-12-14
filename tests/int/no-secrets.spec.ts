import { execFileSync } from 'node:child_process'
import { expect, it } from 'vitest'

const tracked = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n')

const envOrKeyFile = /(^|\/)\.env(?!\.example$)|\.(pem|key)$/i
// Sensitive notes are named "PRIVATE-…" in capitals. The ordinary word "private" is fine.
const privateNotes = /(^|\/)PRIVATE/

it('REQ-055: no environment, key or private file is tracked', () => {
  const bad = tracked.filter((f) => envOrKeyFile.test(f) || privateNotes.test(f))
  expect(bad).toEqual([])
})

import { expect, it } from 'vitest'

import { startServer } from '../../../src/server-start'

const fakePayload = {} as never
const run = async ({ env = { REFRESH_SECRET: 'set' } as Record<string, string | undefined>, hasCopy = true, payloadUp = true } = {}) => {
  const seen = { warnings: [] as string[], errors: [] as string[], payloadStarted: 0, copiesWritten: 0 }
  await startServer({
    env,
    startPayload: async () => {
      if (!payloadUp) throw new Error('connect ECONNREFUSED')
      seen.payloadStarted++
      return fakePayload
    },
    hasCopy: async () => hasCopy,
    writeCopy: async () => {
      seen.copiesWritten++
    },
    log: { warn: (m) => seen.warnings.push(m), error: (m) => seen.errors.push(m) },
  })
  return seen
}

it('REQ-079: the server starts Payload, and so its schedule timer, when it starts', async () => {
  expect((await run()).payloadStarted).toBe(1)
})

it('REQ-079: with no REFRESH_SECRET, the server warns at start that scheduled changes cannot refresh the website', async () => {
  expect((await run()).warnings).toEqual([])
  const { warnings } = await run({ env: {} })
  expect(warnings).toEqual([expect.stringMatching(/REFRESH_SECRET/)])
})

it('REQ-068: with no saved copy, the server writes one at start, and leaves an existing one alone', async () => {
  expect((await run({ hasCopy: false })).copiesWritten).toBe(1)
  expect((await run({ hasCopy: true })).copiesWritten).toBe(0)
})

it('REQ-068: with Payload down, the server still starts and says why schedules are off', async () => {
  const seen = await run({ payloadUp: false, hasCopy: false })
  expect(seen.copiesWritten).toBe(0)
  expect(seen.errors).toEqual([expect.stringMatching(/Payload/)])
})

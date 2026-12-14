import { describe, expect, it } from 'vitest'

import { checkTraceability } from '../../src/traceability/check'

const req = (id: string, status: string) => `| ${id} | Text | Owner | 1 | ${status} |`
const row = (id: string, test: string, state: string) =>
  `| ${id} | 0001 | #1 | #2 | – | ${test} | ${state} |`
const run = (
  requirements: string,
  traceability: string,
  testFiles: Record<string, string> = {},
) => checkTraceability({ requirements, traceability, testFiles })

const proof = '`login.spec.ts` › REQ-001'
const loginTest = { 'login.spec.ts': "it('REQ-001: admin signs in', () => {})" }

describe('checkTraceability', () => {
  it('accepts a requirement that is agreed but not built', () => {
    expect(run(req('REQ-001', 'Accepted'), row('REQ-001', '–', 'Accepted'))).toEqual([])
  })
  it('accepts a finished requirement with a named test', () => {
    expect(run(req('REQ-001', 'Done'), row('REQ-001', proof, 'Done'), loginTest)).toEqual([])
  })
  it('accepts a recorded manual check', () => {
    expect(
      run(req('REQ-023', 'Done'), row('REQ-023', 'Manual: compared 1 Feb 2027', 'Done')),
    ).toEqual([])
  })
  it('reports a requirement with no row', () => {
    expect(run(req('REQ-001', 'Accepted'), '')).toHaveLength(1)
  })
  it('reports a row for an unknown requirement', () => {
    expect(run('', row('REQ-009', '–', 'Accepted'))).toHaveLength(1)
  })
  it('reports a status that disagrees', () => {
    expect(run(req('REQ-001', 'Accepted'), row('REQ-001', proof, 'Done'), loginTest)).toHaveLength(1)
  })
  it('reports Done with no proof', () => {
    expect(run(req('REQ-001', 'Done'), row('REQ-001', '–', 'Done'))).toHaveLength(1)
  })
  it('reports Done when the test was renamed', () => {
    const files = { 'login.spec.ts': "it('admin signs in', () => {})" }
    expect(run(req('REQ-001', 'Done'), row('REQ-001', proof, 'Done'), files)).toHaveLength(1)
  })
  it('reports Done when the test file was deleted', () => {
    expect(run(req('REQ-001', 'Done'), row('REQ-001', proof, 'Done'))).toHaveLength(1)
  })
})

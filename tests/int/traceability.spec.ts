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

  const done = (test: string, source?: string) =>
    run(
      req('REQ-001', 'Done'),
      row('REQ-001', test, 'Done'),
      source === undefined ? {} : { 'login.spec.ts': source },
    )

  it.each([
    ['in a line comment', "// it('REQ-001: admin signs in', () => {})"],
    ['in a block comment', "/* it('REQ-001: admin signs in', () => {}) */"],
    ['in a skipped group', "describe.skip('login', () => { it('REQ-001: signs in', () => {}) })"],
    ['beside a test marked only', "it.only('other', () => {}); it('REQ-001: signs in', () => {})"],
  ])('reports Done when the test is %s', (_, source) => {
    expect(done(proof, source)).toHaveLength(1)
  })
  it('still finds a test after a web address', () => {
    const source = "const url = 'https://example.com'; it('REQ-001: signs in', () => {})"
    expect(done(proof, source)).toEqual([])
  })
  it('reports proof that belongs to another requirement', () => {
    const problems = run(
      [req('REQ-001', 'Done'), req('REQ-002', 'Accepted')].join('\n'),
      [row('REQ-001', '`a.spec.ts` › REQ-002', 'Done'), row('REQ-002', '–', 'Accepted')].join('\n'),
      { 'a.spec.ts': "it('REQ-002: other', () => {})" },
    )
    expect(problems).toHaveLength(1)
  })
  it('reports a manual check with no details', () => {
    expect(done('Manual:')).toHaveLength(1)
  })
})

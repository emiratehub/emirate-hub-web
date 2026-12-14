/**
 * ADR-0017: checks that requirements, the traceability table and the tests agree.
 * Pure functions, so the check itself is tested (tests/int/traceability.spec.ts).
 */

export type Requirement = { id: string; status: string }
export type Row = { id: string; test: string; state: string }

const REQ = /REQ-\d{3}/g

/** Rows of a markdown table whose first cell is a REQ id. */
const tableRows = (markdown: string) =>
  markdown
    .split('\n')
    .filter((line) => /^\|\s*REQ-\d{3}\s*\|/.test(line))
    .map((line) =>
      line
        .slice(1, line.endsWith('|') ? -1 : undefined)
        .split('|')
        .map((cell) => cell.trim()),
    )

/** docs/requirements.md: | ID | Requirement | Source | Phase | Status | */
export const parseRequirements = (markdown: string): Requirement[] =>
  tableRows(markdown).map((cells) => ({ id: cells[0], status: cells.at(-1) ?? '' }))

/** docs/traceability.md: | REQ | ADR | Issue | PR | Release | Test | State | */
export const parseTraceability = (markdown: string): Row[] =>
  tableRows(markdown).map((cells) => ({
    id: cells[0],
    test: cells.at(-2) ?? '',
    state: cells.at(-1) ?? '',
  }))

/** Crude on purpose: if it ever removes too much, the check fails instead of passing. */
const withoutComments = (source: string) =>
  source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1')

/** True if some tests in the file may not run, so the file can't be used as proof. */
const maySkipTests = (source: string) =>
  /\b(?:describe|it|test)\.(?:skip|skipIf|runIf|todo|fixme|only)\b/.test(withoutComments(source))

/** REQ ids named in describe()/it() titles of one test file. */
export const testTitleIds = (source: string): Set<string> => {
  const ids = new Set<string>()
  const title = /\b(?:describe|it|test)\(\s*(['"`])((?:\\.|(?!\1)[\s\S])*?)\1/g
  for (const match of withoutComments(source).matchAll(title)) {
    for (const id of match[2].match(REQ) ?? []) ids.add(id)
  }
  return ids
}

/** Returns one message per problem; an empty list means everything agrees. */
export const checkTraceability = ({
  requirements,
  traceability,
  testFiles,
}: {
  requirements: string
  traceability: string
  /** Test file name (e.g. "header.spec.ts") → its source. */
  testFiles: Record<string, string>
}): string[] => {
  const problems: string[] = []
  const reqs = parseRequirements(requirements)
  const rows = parseTraceability(traceability)
  const known = new Set(reqs.map((r) => r.id))

  const count = (list: { id: string }[], id: string) => list.filter((x) => x.id === id).length
  for (const r of reqs) {
    if (count(reqs, r.id) > 1) problems.push(`${r.id} is listed more than once in requirements.md.`)
    const n = count(rows, r.id)
    if (n === 0) problems.push(`${r.id} has no row in traceability.md.`)
    if (n > 1) problems.push(`${r.id} has ${n} rows in traceability.md.`)
  }

  const titles = Object.fromEntries(
    Object.entries(testFiles).map(([file, source]) => [file, testTitleIds(source)]),
  )

  for (const row of rows) {
    if (!known.has(row.id)) {
      problems.push(`traceability.md has a row for ${row.id}, which isn't in requirements.md.`)
      continue
    }
    const status = reqs.find((r) => r.id === row.id)!.status
    if ((status === 'Done') !== (row.state === 'Done')) {
      problems.push(
        `${row.id} is "${status}" in requirements.md but "${row.state}" in traceability.md.`,
      )
    }
    if (/^Manual:\s*\S/i.test(row.test)) continue
    const parts = [...row.test.matchAll(/`([^`]+\.spec\.ts)`\s*›\s*(REQ-\d{3})/g)]
    if (parts.length === 0) {
      if (status === 'Done' || row.state.startsWith('Done')) {
        problems.push(
          `${row.id} has no test in traceability.md (name one, or write "Manual:" and what was checked).`,
        )
      }
      continue
    }
    for (const [, file, id] of parts) {
      if (id !== row.id) problems.push(`${row.id}: its proof names ${id} instead.`)
      else if (!titles[file]) problems.push(`${row.id}: test file ${file} doesn't exist.`)
      else if (!titles[file].has(id)) problems.push(`${row.id}: ${file} has no test titled ${id}.`)
      else if (maySkipTests(testFiles[file])) {
        problems.push(`${row.id}: ${file} skips tests, so it can't be used as proof.`)
      }
    }
  }

  for (const [file, ids] of Object.entries(titles)) {
    for (const id of ids) {
      if (!known.has(id)) problems.push(`${file} names ${id}, which isn't in requirements.md.`)
    }
  }
  return problems
}

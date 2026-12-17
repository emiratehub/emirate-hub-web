import { readFileSync } from 'node:fs'

import { expect, it } from 'vitest'

it('C3 (ADR-0029): the website loads only the fonts its styles use', () => {
  const layout = readFileSync('app/(site)/layout.tsx', 'utf8')
  const css = readFileSync('app/(site)/globals.css', 'utf8')
  const loaded = [...layout.matchAll(/variable: "(--font-[a-z-]+)"/g)].map((match) => match[1])
  expect(loaded.length).toBeGreaterThan(0)
  for (const variable of loaded) expect(css, variable).toContain(`var(${variable})`)
  expect(layout).not.toMatch(/Geist/)
})

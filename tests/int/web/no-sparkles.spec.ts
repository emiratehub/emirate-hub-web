import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

import { expect, it } from 'vitest'

import { services } from '../../../src/cms/collections/Services'

// #191 (ADR-0029 Q74, Q75): the owner felt the sparkle icon looks like AI.
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? files(path) : /\.tsx?$/.test(name) ? [path] : []
  })

it('REQ-066 (#191, Q74): no page on the website shows the sparkle icon', () => {
  const shown = ['app', 'components'].flatMap(files).filter((path) => /Sparkle/.test(readFileSync(path, 'utf8')))
  expect(shown).toEqual([])
})

it('REQ-066 (#191, Q75): editors can no longer choose sparkles as a price card icon', () => {
  expect(JSON.stringify(services.fields)).not.toMatch(/sparkles/i)
})

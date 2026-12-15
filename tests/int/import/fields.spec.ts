import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'

import type { Field } from 'payload'
import { afterAll, beforeAll, expect, it } from 'vitest'

import { checkFields, FIELDS, fieldPaths, unknownFields } from '../../../src/import/fields'
import { fieldsDoc } from '../../../src/import/fields-doc'
import type { SanityDoc } from '../../../src/import/snapshot'
import { type Cms, startCms } from '../cms/helpers'

/** The field names in today's Sanity content, recorded by `npm run import:fields -- --from`. */
const TODAY = JSON.parse(readFileSync('tests/fixtures/sanity-fields.json', 'utf8')) as Record<string, string[]>

/** An item with each field of a type set, so it has exactly those paths. */
const itemWith = (type: string, paths: string[]): SanityDoc => {
  const doc: SanityDoc = { _id: randomUUID(), _type: type }
  for (const path of paths) {
    let at: Record<string, unknown> = doc
    const parts = path.split('.')
    parts.forEach((part, n) => {
      const many = part.endsWith('[]')
      const key = many ? part.slice(0, -2) : part
      if (n === parts.length - 1) at[key] = many ? ['x'] : 'x'
      else if (many) at = ((at[key] ??= [{}]) as Record<string, unknown>[])[0]
      else at = (at[key] ??= {}) as Record<string, unknown>
    })
  }
  return doc
}
const today = () => Object.entries(TODAY).map(([type, paths]) => itemWith(type, paths))

let cms: Cms
beforeAll(async () => {
  cms = await startCms()
})
afterAll(() => cms?.stop())

it('REQ-020: every field in today\'s Sanity content is copied or dropped with a reason', () => {
  expect(Object.values(TODAY).flat().length).toBeGreaterThan(500)
  expect(unknownFields(today())).toEqual([])
  expect(() => checkFields(today())).not.toThrow()
})

it('REQ-020: each recorded field name is listed as it is', () => {
  for (const [type, paths] of Object.entries(TODAY)) {
    const rules = FIELDS[type]
    if (typeof rules?.dropped === 'string') continue
    for (const path of paths) expect(rules, `${type}.${path}`).toHaveProperty([path])
  }
})

it('a list of pictures is one field, as editors see it', () => {
  const picture = { _type: 'image', asset: { _ref: 'image-x' } }
  expect(fieldPaths({ _id: 'a', _type: 't', pictures: [picture, picture] })).toEqual(['pictures'])
})

it('REQ-020: a field nobody listed stops the import, by name', () => {
  const docs = [...today(), itemWith('emirateHomeHero', ['heading.newPart']), itemWith('brandNewType', ['title'])]
  expect(unknownFields(docs)).toEqual(['brandNewType (the whole type)', 'emirateHomeHero.heading.newPart'])
  expect(() => checkFields(docs)).toThrow(/nothing was imported: .*emirateHomeHero\.heading\.newPart/)
})

it('REQ-020: every reason is written out, and every field it names exists in Payload', () => {
  const pathsOf = (fields: Field[], prefix = ''): string[] =>
    fields.flatMap((field) => {
      if (field.type === 'collapsible' || field.type === 'row') return pathsOf(field.fields, prefix)
      if (!('name' in field)) return []
      const path = `${prefix}${field.name}`
      if (field.type === 'group') return pathsOf(field.fields, `${path}.`)
      if (field.type === 'array') return pathsOf(field.fields, `${path}[].`)
      return [path]
    })
  const { collections, globals } = cms.payload.config
  const known = new Set(
    [...collections, ...globals].flatMap(({ slug, fields }) => [...pathsOf(fields), '_status'].map((p) => `${slug}.${p}`)),
  )
  for (const [type, rules] of Object.entries(FIELDS)) {
    if (typeof rules.dropped === 'string') continue
    for (const [path, rule] of Object.entries(rules)) {
      if ('to' in rule) expect(known, `${type}.${path} → ${rule.to}`).toContain(rule.to)
      else expect(rule.dropped.length, `${type}.${path}`).toBeGreaterThan(10)
    }
  }
})

it('treats a picture or web name as one field, as editors see it', () => {
  const doc = {
    _id: 'a',
    _type: 't',
    image: { _type: 'image', asset: { _ref: 'image-x' }, hotspot: { x: 1 } },
    slug: { _type: 'slug', current: 'visa' },
    cards: [{ title: 'A', features: ['x', 'y'] }],
  }
  expect(fieldPaths(doc).sort()).toEqual(['cards[].features', 'cards[].title', 'image', 'slug'])
})

it('the public table matches the field map', () => {
  expect(readFileSync('docs/import-fields.md', 'utf8')).toBe(fieldsDoc())
})

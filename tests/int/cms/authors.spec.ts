import { afterAll, beforeAll, expect, it } from 'vitest'

import type { Post } from '../../../payload-types'
import { moveAuthors } from '../../../src/cms/move-authors'
import { type Cms, startCms, writing } from './helpers'

let cms: Cms
beforeAll(async () => {
  cms = await startCms()
})
afterAll(() => cms?.stop())

it('REQ-082: the import makes one author per distinct name and links each post', async () => {
  // Posts saved before this change hold the author as typed boxes.
  const posts = cms.payload.db.collections.posts.collection
  const typed = (title: string, author: object | undefined) => ({
    title, webName: title, excerpt: 'E', content: writing('Hi'), _status: 'draft', createdAt: new Date(), updatedAt: new Date(),
    ...(author && { author }),
  })
  await posts.insertMany([
    typed('one', { name: 'Sara Khan', role: 'Tax Advisor' }),
    typed('two', { name: ' sara khan ' }),
    typed('three', { name: 'Omar' }),
    typed('four', {}),
    typed('five', undefined),
  ])

  expect(await moveAuthors(cms.payload)).toEqual({ created: ['Sara Khan', 'Omar'], linked: 3 })
  const authors = await cms.payload.find({ collection: 'authors', sort: 'name' })
  expect(authors.docs.map((a) => [a.name, a.role ?? null])).toEqual([['Omar', null], ['Sara Khan', 'Tax Advisor']])

  const byTitle = Object.fromEntries(
    (await cms.payload.find({ collection: 'posts', depth: 1 })).docs.map((post: Post) => [
      post.title,
      post.author && typeof post.author === 'object' ? post.author.name : (post.author ?? null),
    ]),
  )
  expect(byTitle).toEqual({ one: 'Sara Khan', two: 'Sara Khan', three: 'Omar', four: null, five: null })

  // Running it again changes nothing.
  expect(await moveAuthors(cms.payload)).toEqual({ created: [], linked: 0 })
})

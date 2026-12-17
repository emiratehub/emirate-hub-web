import { afterAll, beforeAll, expect, it } from 'vitest'

import { addAuthor, addPicture, addStaff, type Cms, startCms } from './helpers'

let cms: Cms
let staff: Awaited<ReturnType<typeof addStaff>>

beforeAll(async () => {
  cms = await startCms()
  staff = await addStaff(cms)
})
afterAll(() => cms?.stop())

it('REQ-050: when two people save the same thing at once, the one who loses is told to try again', async () => {
  const { boss, ed } = staff
  const id = (await boss('POST', '/categories', { title: 'Guides', position: 1 })).body.doc.id
  const results = await Promise.all(
    Array.from({ length: 6 }, (_, i) => (i % 2 ? boss : ed)('PATCH', `/categories/${id}`, { title: `Guides ${i}` })),
  )
  for (const { status, body } of results) {
    if (status === 200) continue
    expect(status, JSON.stringify(body)).toBe(409)
    expect(body.errors[0].message).toMatch(/try again/i)
  }
  expect(results.some((r) => r.status === 200)).toBe(true)
})

it('REQ-050: a post cannot be published with a picture that is binned at the same moment; one of them is refused', async () => {
  const { boss, ed } = staff
  const first = await addPicture(cms, 'First')
  const category = (await boss('POST', '/categories', { title: 'Race', position: 2 })).body.doc.id
  const writing = { root: { type: 'root', version: 1, direction: 'ltr', format: '', indent: 0, children: [{ type: 'paragraph', version: 1, direction: 'ltr', format: '', indent: 0, textFormat: 0, textStyle: '', children: [{ type: 'text', version: 1, text: 'Hi', format: 0, mode: 'normal', style: '', detail: 0 }] }] } }
  const author = await addAuthor(cms, 'Race writer')
  const post = (await ed('POST', '/posts', { title: 'Race', excerpt: 'E', image: first, category, author, content: writing, _status: 'published' })).body.doc.id
  let bothWent = 0
  for (let round = 0; round < 10; round++) {
    const picture = await addPicture(cms, `Round ${round}`)
    const [publish, bin] = await Promise.all([
      ed('PATCH', `/posts/${post}`, { image: picture, _status: 'published' }),
      boss('PATCH', `/media/${picture}`, { deletedAt: new Date().toISOString() }),
    ])
    if (publish.status === 200 && bin.status === 200) bothWent++
    for (const res of [publish, bin]) if (res.status !== 200) expect(res.status, JSON.stringify(res.body)).toBeLessThan(500)
    await ed('PATCH', `/posts/${post}`, { image: first, _status: 'published' })
  }
  expect(bothWent, 'times a published post ended up with a binned picture').toBe(0)
})

it('REQ-050: the mark a save leaves on a picture is never sent out, even to admins', async () => {
  const { boss } = staff
  const picture = await addPicture(cms, 'Marked')
  await boss('POST', '/categories', { title: 'Marks', position: 3, picture })
  await cms.payload.db.updateOne({ collection: 'media', id: picture, data: { usedAt: new Date().toISOString() } })
  for (const call of [boss, cms.call]) expect(JSON.stringify((await call('GET', `/media/${picture}`)).body)).not.toContain('usedAt')
})

it('REQ-050: publishing a draft by sending only its status still guards the picture it uses', async () => {
  const { boss, ed } = staff
  const category = (await boss('POST', '/categories', { title: 'Status only', position: 4 })).body.doc.id
  const writing = { root: { type: 'root', version: 1, direction: 'ltr', format: '', indent: 0, children: [{ type: 'paragraph', version: 1, direction: 'ltr', format: '', indent: 0, textFormat: 0, textStyle: '', children: [{ type: 'text', version: 1, text: 'Hi', format: 0, mode: 'normal', style: '', detail: 0 }] }] } }
  let bothWent = 0
  for (let round = 0; round < 10; round++) {
    const picture = await addPicture(cms, `Status ${round}`)
    const post = (await ed('POST', '/posts?draft=true', { title: `Status ${round}`, excerpt: 'E', image: picture, category, author: await addAuthor(cms, `Writer ${round}`), content: writing, _status: 'draft' })).body.doc.id
    const [publish, bin] = await Promise.all([
      ed('PATCH', `/posts/${post}`, { _status: 'published' }),
      boss('PATCH', `/media/${picture}`, { deletedAt: new Date().toISOString() }),
    ])
    if (publish.status === 200 && bin.status === 200) bothWent++
    await cms.payload.delete({ collection: 'posts', id: post })
  }
  expect(bothWent, 'times a published post ended up with a binned picture').toBe(0)
})

it('REQ-050: saving something that uses a picture leaves the picture\'s "updated" time alone', async () => {
  const { boss } = staff
  const picture = await addPicture(cms, 'Kept time')
  const before = (await cms.payload.db.findOne<{ id: string; updatedAt: string }>({ collection: 'media', where: { id: { equals: picture } } }))!.updatedAt
  await new Promise((r) => setTimeout(r, 20))
  await boss('POST', '/categories', { title: 'Kept time', position: 5, picture })
  const after = (await cms.payload.db.findOne<{ id: string; updatedAt: string }>({ collection: 'media', where: { id: { equals: picture } } }))!.updatedAt
  expect(after).toBe(before)
})

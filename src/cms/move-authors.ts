import type { Payload } from 'payload'

/**
 * REQ-082 (ADR-0029 Q36): posts saved before the Authors list held the author as typed boxes. This
 * makes one author per distinct name (ignoring case and spaces), with the first role and picture
 * found, and links each post to it. Running it again changes nothing.
 */
export const moveAuthors = async (payload: Payload) => {
  const posts = payload.db.collections.posts.collection
  const versions = payload.db.versions?.posts?.collection
  const typed = await posts.find({ 'author.name': { $type: 'string' } }).toArray()
  const key = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase()

  const existing = await payload.find({ collection: 'authors', limit: 0, depth: 0, pagination: false })
  const ids = new Map(existing.docs.map((author) => [key(author.name), author.id]))
  const created: string[] = []

  for (const post of typed) {
    const { name, role, picture } = post.author as { name: string; role?: string; picture?: unknown }
    if (!name.trim()) continue
    if (!ids.has(key(name))) {
      const author = await payload.create({
        collection: 'authors',
        data: { name: name.trim().replace(/\s+/g, ' '), role: role || undefined, photo: typeof picture === 'string' ? picture : undefined },
      })
      ids.set(key(name), author.id)
      created.push(author.name)
    }
  }

  let linked = 0
  for (const post of typed) {
    const id = ids.get(key((post.author as { name: string }).name))
    await posts.updateOne({ _id: post._id }, id ? { $set: { author: id } } : { $unset: { author: '' } })
    if (id) linked += 1
  }
  // Typed boxes left without a name, and those inside older versions, would no longer read as a link.
  await posts.updateMany({ author: { $type: 'object' } }, { $unset: { author: '' } })
  await versions?.updateMany({ 'version.author': { $type: 'object' } }, { $unset: { 'version.author': '' } })
  return { created, linked }
}
